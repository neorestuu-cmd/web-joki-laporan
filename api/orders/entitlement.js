const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const ADMIN_EMAILS = new Set(['deva@admin.com', 'neo@admin.com', 'binar@admin.com']);

function send(res, status, body) {
  return res.status(status).json(body);
}

async function getUser(token) {
  if (!token || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return null;
  const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${token}`
    }
  });
  return response.ok ? response.json() : null;
}

async function getPaymentOrders() {
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/app_storage?select=value&key=eq.joki_payment_orders`,
    {
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
      }
    }
  );
  if (!response.ok) throw new Error(`Supabase HTTP ${response.status}`);
  const rows = await response.json();
  return Array.isArray(rows?.[0]?.value) ? rows[0].value : [];
}

module.exports = async (req, res) => {
  if (req.method !== 'GET') return send(res, 405, { success: false, error: 'Method not allowed.' });

  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const user = await getUser(token);
  if (!user) return send(res, 401, { success: false, entitled: false, error: 'Login diperlukan.' });

  const email = String(user.email || '').toLowerCase();
  const isAdmin = ADMIN_EMAILS.has(email) ||
    ['admin', 'superadmin'].includes(String(user.app_metadata?.role || '').toLowerCase());

  if (req.query?.adminCheck === '1') {
    return send(res, 200, { success: true, isAdmin });
  }

  const orderId = String(req.query?.id || '').trim();
  if (!orderId) return send(res, 400, { success: false, entitled: false, error: 'ID pesanan diperlukan.' });

  try {
    const orders = await getPaymentOrders();
    const order = orders.find(item => item && item.id === orderId);
    if (!order || (!isAdmin && order.userId !== user.id)) {
      return send(res, 404, { success: false, entitled: false, error: 'Pesanan tidak ditemukan.' });
    }

    const paid = ['paid', 'completed'].includes(String(order.status || '').toLowerCase());
    const plan = String(order.plan || order.planId || '').toLowerCase();
    return send(res, 200, {
      success: true,
      entitled: paid,
      plan,
      downloadable: paid && ['pro', 'premium'].includes(plan),
      ai: paid && plan === 'premium'
    });
  } catch (error) {
    console.error('[Entitlement Error]', error.message);
    return send(res, 503, { success: false, entitled: false, error: 'Status pembayaran belum dapat diverifikasi.' });
  }
};
