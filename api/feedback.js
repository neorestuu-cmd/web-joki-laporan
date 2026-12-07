// api/feedback.js - Vercel Serverless Function for User Feedback (stored in Supabase app_storage)
// POST: accepts type, rating, message, page, jurusan, userAgent
// GET: admin-only — returns { success, items }

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const ADMIN_EMAILS = new Set(['deva@admin.com', 'neo@admin.com', 'binar@admin.com']);

async function isAdminRequest(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return false;
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${token}` }
    });
    if (!r.ok) return false;
    const user = await r.json();
    const email = String(user.email || '').toLowerCase();
    return ADMIN_EMAILS.has(email) || user.app_metadata?.role === 'admin' || user.app_metadata?.role === 'superadmin';
  } catch { return false; }
}

async function fetchFeedbackList() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return [];
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_storage?select=value&key=eq.joki_user_feedback`, {
      headers: { apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` }
    });
    const rows = r.ok ? await r.json() : [];
    return Array.isArray(rows[0]?.value) ? rows[0].value : [];
  } catch { return []; }
}

async function saveFeedbackList(list) {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return;
  await fetch(`${SUPABASE_URL}/rest/v1/app_storage`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal'
    },
    body: JSON.stringify({ key: 'joki_user_feedback', value: list.slice(0, 500) })
  });
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  // ── GET: Admin-only feedback list ──
  if (req.method === 'GET') {
    if (!(await isAdminRequest(req))) {
      return res.status(403).json({ success: false, error: 'Akses admin diperlukan.' });
    }
    const items = await fetchFeedbackList();
    return res.status(200).json({ success: true, items, count: items.length });
  }

  // ── POST: Submit feedback ──
  if (req.method === 'POST') {
    const body = req.body || {};
    const message = String(body.message || '').trim();
    if (message.length < 5) {
      return res.status(400).json({ success: false, error: 'Pesan feedback minimal 5 karakter.' });
    }

    const rating = Number(body.rating) || 0;
    const entry = {
      id: 'fb_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      type: String(body.type || body.category || 'saran').slice(0, 40).toLowerCase(),
      rating: (rating >= 1 && rating <= 5) ? rating : null,
      message: message.slice(0, 2000),
      page: String(body.page || '/').slice(0, 120),
      jurusan: String(body.jurusan || '').slice(0, 100),
      userAgent: String(body.userAgent || req.headers['user-agent'] || '').slice(0, 200),
      createdAt: new Date().toISOString()
    };

    const list = await fetchFeedbackList();
    list.unshift(entry);
    await saveFeedbackList(list);

    return res.status(200).json({ success: true, id: entry.id });
  }

  return res.status(405).json({ success: false, error: 'Method tidak didukung.' });
}
