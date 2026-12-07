const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const TABLE = 'app_storage';

function sendJson(res, statusCode, data) {
  res.status(statusCode).json(data);
}

function configured() {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
}

async function authenticated(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return false;
  const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${token}`
    }
  });
  if (!response.ok) return null;
  const user = await response.json();
  const email = String(user.email || '').toLowerCase();
  return {
    id: user.id,
    isAdmin: ['deva@admin.com', 'neo@admin.com', 'binar@admin.com'].includes(email) ||
      user.app_metadata?.role === 'admin' ||
      user.app_metadata?.role === 'superadmin'
  };
}

async function supabaseRequest(path, options = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const rawBody = response.status === 204 ? '' : await response.text();
  let body = null;
  if (rawBody.trim()) {
    try {
      body = JSON.parse(rawBody);
    } catch (error) {
      throw new Error(`Supabase mengirim respons JSON tidak valid: ${error.message}`);
    }
  }
  if (!response.ok) {
    throw new Error(body?.message || body?.hint || `Supabase HTTP ${response.status}`);
  }
  return body;
}

module.exports = async function handler(req, res) {
  if (!configured()) {
    return sendJson(res, 503, { success: false, error: 'Supabase belum dikonfigurasi di environment server.' });
  }

  const actor = await authenticated(req);
  if (!actor) {
    return sendJson(res, 401, { success: false, error: 'Login diperlukan untuk mengakses penyimpanan.' });
  }

  if (!actor.isAdmin && req.method === 'GET') {
    try {
      const data = await supabaseRequest(`${TABLE}?select=key,value&key=in.(joki_blocked_devices,joki_blocked_users,joki_db_plans)`);
      return sendJson(res, 200, { success: true, data: Array.isArray(data) ? data : [] });
    } catch {
      return sendJson(res, 200, { success: true, data: [] });
    }
  }
  if (!actor.isAdmin && req.method === 'PUT' && req.body?.key !== 'joki_payment_orders') {
    return sendJson(res, 403, { success: false, error: 'Penyimpanan bersama hanya dapat diakses admin.' });
  }

  try {
    if (req.method === 'GET') {
      const data = await supabaseRequest(`${TABLE}?select=key,value`);
      return sendJson(res, 200, { success: true, data });
    }

    if (req.method === 'PUT') {
      const { key, value } = req.body || {};
      if (typeof key !== 'string' || !key.startsWith('joki_')) {
        return sendJson(res, 400, { success: false, error: 'Key storage tidak valid.' });
      }

      let storedValue = value;
      if (!actor.isAdmin && key === 'joki_payment_orders') {
        if (!Array.isArray(value)) {
          return sendJson(res, 400, { success: false, error: 'Format pesanan pembayaran tidak valid.' });
        }
        const existing = await supabaseRequest(`${TABLE}?select=value&key=eq.${encodeURIComponent(key)}`);
        const existingOrders = Array.isArray(existing?.[0]?.value) ? existing[0].value : [];
        const ownOrders = value
          .filter(order => order && order.userId === actor.id)
          .map(order => ({ ...order, status: 'pending', userId: actor.id }));
        storedValue = [
          ...existingOrders.filter(order => order.userId !== actor.id),
          ...ownOrders
        ];
      }

      if (storedValue === null) {
        await supabaseRequest(`${TABLE}?key=eq.${encodeURIComponent(key)}`, { method: 'DELETE' });
      } else {
        await supabaseRequest(TABLE, {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify({ key, value: storedValue })
        });
      }
      return sendJson(res, 200, { success: true });
    }

    res.setHeader('Allow', 'GET, PUT');
    return sendJson(res, 405, { success: false, error: 'Method tidak didukung.' });
  } catch (error) {
    console.error('[Supabase Storage Error]', error.message);
    return sendJson(res, 500, { success: false, error: error.message });
  }
};
