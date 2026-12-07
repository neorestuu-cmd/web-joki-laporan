/**
 * JokiLaporan.id — Per-User Storage API (/api/user-storage)
 * Menyimpan & mengambil data per-akun di Supabase (cross-device sync)
 * 
 * GET  /api/user-storage          → ambil semua data user yang login
 * GET  /api/user-storage?since=ts  → ambil data yang berubah sejak timestamp
 * PUT  /api/user-storage          → simpan/update { key, value }
 * DELETE /api/user-storage?key=xx → hapus key tertentu
 */

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const TABLE = 'user_storage';

// Key yang boleh di-sync per user (whitelist)
const ALLOWED_KEYS = new Set([
  'joki_orders',
  'joki_form_data',
  'joki_selected_plan',
  'joki_reward_tokens',
  'joki_payment_orders',
  'joki_wizard_autosave',
  'joki_current_user',
]);

// Prefix key draft yang diizinkan
const ALLOWED_PREFIXES = ['joki_draft_', 'joki_form_'];

function sendJson(res, statusCode, data) {
  res.status(statusCode).json(data);
}

function configured() {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
}

async function getAuthUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return null;
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${token}`
      }
    });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

function isKeyAllowed(key) {
  if (ALLOWED_KEYS.has(key)) return true;
  return ALLOWED_PREFIXES.some(prefix => key.startsWith(prefix));
}

async function supabaseRequest(path, options = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: options.prefer || '',
      ...(options.headers || {})
    }
  });
  const rawBody = response.status === 204 ? '' : await response.text();
  let body = null;
  if (rawBody.trim()) {
    try { body = JSON.parse(rawBody); }
    catch (e) { throw new Error(`Supabase JSON tidak valid: ${e.message}`); }
  }
  if (!response.ok) {
    throw new Error(body?.message || body?.hint || `Supabase HTTP ${response.status}`);
  }
  return body;
}

module.exports = async function handler(req, res) {
  // CORS untuk development
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  if (!configured()) {
    return sendJson(res, 503, { success: false, error: 'Supabase belum dikonfigurasi.' });
  }

  const actor = await getAuthUser(req);
  if (!actor) {
    return sendJson(res, 401, { success: false, error: 'Login diperlukan.' });
  }

  const userId = actor.id;

  try {
    // ── GET: Ambil semua data user (atau yang berubah sejak `since`) ──
    if (req.method === 'GET') {
      const since = req.query?.since;
      let query = `${TABLE}?select=key,value,updated_at&user_id=eq.${encodeURIComponent(userId)}&order=updated_at.asc`;
      if (since) {
        query += `&updated_at=gt.${encodeURIComponent(since)}`;
      }
      const data = await supabaseRequest(query);
      return sendJson(res, 200, { success: true, data: Array.isArray(data) ? data : [] });
    }

    // ── PUT: Simpan/update satu key ──
    if (req.method === 'PUT') {
      const { key, value } = req.body || {};
      if (typeof key !== 'string' || !key.startsWith('joki_')) {
        return sendJson(res, 400, { success: false, error: 'Key tidak valid.' });
      }
      if (!isKeyAllowed(key)) {
        return sendJson(res, 403, { success: false, error: `Key "${key}" tidak diizinkan.` });
      }

      if (value === null || value === undefined) {
        // Hapus key
        await supabaseRequest(
          `${TABLE}?user_id=eq.${encodeURIComponent(userId)}&key=eq.${encodeURIComponent(key)}`,
          { method: 'DELETE' }
        );
      } else {
        // Upsert
        await supabaseRequest(TABLE, {
          method: 'POST',
          prefer: 'resolution=merge-duplicates,return=minimal',
          body: JSON.stringify({ user_id: userId, key, value })
        });
      }
      return sendJson(res, 200, { success: true });
    }

    // ── DELETE: Hapus key tertentu ──
    if (req.method === 'DELETE') {
      const key = req.query?.key;
      if (!key) return sendJson(res, 400, { success: false, error: 'Parameter key diperlukan.' });
      await supabaseRequest(
        `${TABLE}?user_id=eq.${encodeURIComponent(userId)}&key=eq.${encodeURIComponent(key)}`,
        { method: 'DELETE' }
      );
      return sendJson(res, 200, { success: true });
    }

    res.setHeader('Allow', 'GET, PUT, DELETE');
    return sendJson(res, 405, { success: false, error: 'Method tidak didukung.' });
  } catch (error) {
    console.error('[User Storage Error]', error.message);
    return sendJson(res, 500, { success: false, error: error.message });
  }
};
