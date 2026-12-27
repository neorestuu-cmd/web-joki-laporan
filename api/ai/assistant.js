// api/ai/assistant.js - Vercel Serverless Function for Contextual AI Report Assistant
// Quota: persisted to Supabase user_storage when user is authenticated; falls back to in-memory per-IP.

const { executeWithFailover } = require('./_gemini-key-manager.js');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_API_KEY_POOL = [
  process.env.GEMINI_API_KEY_1 || '',
  process.env.GEMINI_API_KEY_2 || '',
  process.env.GEMINI_API_KEY_3 || '',
  process.env.GEMINI_API_KEY_4 || '',
  ...(GEMINI_API_KEY ? [GEMINI_API_KEY] : [])
].filter(Boolean).filter((k, i, a) => a.indexOf(k) === i);

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

let _currentKeyIndex = 0;
let _poolCache = { ts: 0, keys: [] };

async function getActiveGeminiPool() {
  const now = Date.now();
  if (now - _poolCache.ts < 30000 && _poolCache.keys.length > 0) return _poolCache.keys;
  let dbKeys = [];
  if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/app_storage?select=value&key=eq.joki_gemini_api_pool&limit=1`, {
        headers: { apikey: SUPABASE_SERVICE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_KEY}` }
      });
      if (r.ok) {
        const rows = await r.json();
        const pool = Array.isArray(rows?.[0]?.value) ? rows[0].value : [];
        dbKeys = pool.filter(k => k && k.active !== false && k.key).map(k => String(k.key).trim());
      }
    } catch (_) {}
  }
  const merged = [...GEMINI_API_KEY_POOL, ...dbKeys].filter(Boolean).filter((k, i, a) => a.indexOf(k) === i);
  _poolCache = { ts: now, keys: merged };
  return merged;
}
// In-memory fallback quota (per-IP, resets on cold start)
const rateMap = new Map();
const inMemoryQuota = new Map();

function isKeyExhaustedError(errMsg) {
  const m = String(errMsg || '').toLowerCase();
  return m.includes('quota') || m.includes('rate limit') || m.includes('resource_exhausted')
    || m.includes('too many requests') || m.includes('billing') || m.includes('api_key_invalid')
    || m.includes('api key not valid') || m.includes('permission_denied') || m.includes('403')
    || m.includes('429');
}

// ==================== SUPABASE QUOTA HELPERS ====================

async function getSupabaseUser(bearerToken) {
  if (!bearerToken || !SUPABASE_URL || !SUPABASE_SERVICE_KEY) return null;
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_SERVICE_KEY, Authorization: `Bearer ${bearerToken}` }
    });
    if (!r.ok) return null;
    const u = await r.json();
    return u?.id ? u : null;
  } catch { return null; }
}

async function getSupabaseQuota(userId, dayKey) {
  if (!userId || !SUPABASE_URL || !SUPABASE_SERVICE_KEY) return null;
  try {
    const key = encodeURIComponent(`ai_quota_${dayKey}`);
    const r = await fetch(
      `${SUPABASE_URL}/rest/v1/user_storage?select=value&user_id=eq.${userId}&key=eq.ai_quota_${dayKey}&limit=1`,
      { headers: { apikey: SUPABASE_SERVICE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_KEY}` } }
    );
    if (!r.ok) return null;
    const rows = await r.json();
    return rows?.[0]?.value ?? null;
  } catch { return null; }
}

async function setSupabaseQuota(userId, dayKey, value) {
  if (!userId || !SUPABASE_URL || !SUPABASE_SERVICE_KEY) return;
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/user_storage`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates'
      },
      body: JSON.stringify({ user_id: userId, key: `ai_quota_${dayKey}`, value })
    });
  } catch { /* non-critical */ }
}

const ADMIN_EMAILS = new Set(['deva@admin.com', 'neo@admin.com', 'binar@admin.com']);

async function resolveVerifiedPlan(supaUser) {
  if (!supaUser) return 'basic';
  const email = String(supaUser.email || '').toLowerCase();
  const role = String(supaUser.app_metadata?.role || '').toLowerCase();
  if (ADMIN_EMAILS.has(email) || role === 'admin' || role === 'superadmin') {
    return 'premium';
  }
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) return 'basic';
  try {
    const r = await fetch(
      `${SUPABASE_URL}/rest/v1/app_storage?select=value&key=eq.joki_payment_orders`,
      { headers: { apikey: SUPABASE_SERVICE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_KEY}` } }
    );
    if (!r.ok) return 'basic';
    const rows = await r.json();
    let highest = 'basic';
    for (const row of rows) {
      if (!Array.isArray(row.value)) continue;
      for (const order of row.value) {
        if (order?.userId !== supaUser.id) continue;
        if (!['paid', 'completed'].includes(String(order.status || '').toLowerCase())) continue;
        const p = String(order.plan || order.planId || '').toLowerCase();
        if (p === 'premium') return 'premium';
        if (p === 'pro') highest = 'pro';
      }
    }
    return highest;
  } catch { return 'basic'; }
}

function setCorsHeaders(req, res, methods = 'POST, OPTIONS') {
  const allowedOrigins = [
    'https://web-joki-laporan.vercel.app',
    'https://jokilaporan-mobile.vercel.app',
    'http://localhost:3000',
    'http://localhost:3124',
    'http://127.0.0.1:3000'
  ];
  const origin = req.headers.origin || '';
  if (allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else {
    res.setHeader('Access-Control-Allow-Origin', 'https://web-joki-laporan.vercel.app');
  }
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

async function appendAuditEvent(entry) {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) return;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_storage?select=value&key=eq.joki_audit_logs&limit=1`, {
      headers: { apikey: SUPABASE_SERVICE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_KEY}` }
    });
    const rows = r.ok ? await r.json() : [];
    const list = Array.isArray(rows?.[0]?.value) ? rows[0].value : [];
    list.unshift({
      id: 'log_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      createdAt: new Date().toISOString(),
      ...entry
    });
    await fetch(`${SUPABASE_URL}/rest/v1/app_storage`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify({ key: 'joki_audit_logs', value: list.slice(0, 600) })
    });
  } catch { /* non-critical */ }
}

// ==================== MAIN HANDLER ====================

module.exports = async function handler(req, res) {
  setCorsHeaders(req, res, 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method tidak didukung.' });

  // ── Rate limit per-IP (window 1 menit, max 25 req) ──
  const ip = (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  const now = Date.now();
  const hits = (rateMap.get(ip) || []).filter(t => now - t < 60000);
  if (hits.length >= 25) {
    return res.status(429).json({ success: false, error: 'Terlalu banyak permintaan. Coba lagi 1 menit lagi.' });
  }
  hits.push(now);
  rateMap.set(ip, hits);

  try {
    const payload = req.body || {};
    const message = String(payload.message || '').trim().slice(0, 2000);
    if (!message) return res.status(400).json({ success: false, error: 'Pesan wajib diisi.' });
    const activePool = await getActiveGeminiPool();
    if (activePool.length === 0) {
      return res.status(503).json({ success: false, error: 'API Key Gemini belum dikonfigurasi.' });
    }

    // ── Quota check (server-verified plan, prevents client spoofing) ──
    const authHeader = req.headers.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const supaUser = await getSupabaseUser(bearerToken);
    const plan = await resolveVerifiedPlan(supaUser);
    const requestedPlan = String(payload.plan || 'basic').toLowerCase();
    if ((requestedPlan === 'premium' || requestedPlan === 'pro') && plan === 'basic') {
      appendAuditEvent({
        eventAction: 'plan_spoof_attempt',
        category: 'security',
        severity: 'danger',
        userId: supaUser?.id || '',
        email: supaUser?.email || '',
        ip,
        detail: `Client mengirim plan="${requestedPlan}" padahal hak akses terverifikasi "${plan}"`
      });
    }
    const quotaLimit = plan === 'premium' ? 100 : plan === 'pro' ? 25 : 8;
    const today = new Date().toISOString().slice(0, 10);
    const dayKey = `${today}_${plan}`;

    let usedBefore = 0;
    let quotaSource = 'memory';

    if (supaUser) {
      // Persistent quota from Supabase
      quotaSource = 'supabase';
      const stored = await getSupabaseQuota(supaUser.id, dayKey);
      usedBefore = typeof stored === 'number' ? stored : 0;
    } else {
      // Fallback: in-memory per-IP
      const ipDayKey = `${today}_${ip}_${plan}`;
      usedBefore = inMemoryQuota.get(ipDayKey) || 0;
    }

    if (usedBefore >= quotaLimit) {
      return res.status(429).json({
        success: false,
        error: `Kuota harian AI Asisten paket ${plan.toUpperCase()} (${quotaLimit}x/hari) telah tercapai. Kuota reset setiap tengah malam.`,
        quota: { used: usedBefore, limit: quotaLimit, remaining: 0, source: quotaSource }
      });
    }

    // ── Build prompt ──
    const ctx = payload.context || {};
    const actionMode = String(payload.actionMode || 'tanya').slice(0, 40);
    const history = Array.isArray(payload.history) ? payload.history.slice(-6) : [];
    const historyText = history.length
      ? history.map(h => `${h.role === 'user' ? 'Pengguna' : 'Asisten'}: ${String(h.text || '').slice(0, 350)}`).join('\n')
      : '';

    // Build jurusan context if provided
    const jurusanCtx = ctx.jurusan
      ? `\nJurusan: ${String(ctx.jurusan).slice(0, 100)}`
      : '';

    const prompt = `Kamu adalah AI Asisten Laporan PKL/Akademik di JokiLaporan.id.
Aturan wajib:
- Gunakan konteks laporan aktif yang diberikan.
- Jangan mengarang fakta, nama, tanggal, atau data yang tidak ada di konteks.
- Gunakan bahasa Indonesia formal yang natural dan akademis.
- Sesuaikan terminologi dengan jurusan siswa jika relevan.
- Jika informasi tidak cukup untuk menjawab, nyatakan keterbatasan dengan jelas.
- Jika ada teks terpilih, fokuskan respons pada teks tersebut sesuai mode.

Konteks Laporan Aktif:
- Jenis: ${ctx.reportType || 'PKL'}
- Nama Siswa: ${String(ctx.namaSiswa || '-').slice(0, 80)}${jurusanCtx}
- Tempat PKL: ${String(ctx.namaPerusahaan || '-').slice(0, 120)}
- BAB Aktif: ${String(ctx.currentSection || 'all').slice(0, 40)}
- Judul: ${String(ctx.judul || '-').slice(0, 150)}
- Kegiatan: ${String(ctx.activitiesSummary || '-').slice(0, 600)}
${ctx.guidelinesSummary ? `- Pedoman Sekolah: ${String(ctx.guidelinesSummary).slice(0, 400)}` : ''}
${ctx.sectionSnippet ? `\nCuplikan isi BAB Aktif:\n"""${String(ctx.sectionSnippet).slice(0, 900)}"""` : ''}
${ctx.selectedText ? `\nTeks yang dipilih pengguna:\n"""${String(ctx.selectedText).slice(0, 1200)}"""` : ''}
${historyText ? `\nRiwayat percakapan:\n${historyText}` : ''}

Mode: ${actionMode}
Permintaan: """${message}"""

Balas HANYA dengan JSON valid (tanpa markdown fence):
{"answer":"jawaban lengkap untuk pengguna","suggestedText":"teks siap pakai untuk laporan jika relevan, kosong jika tidak perlu","needsClarification":false}`;

    // ── Call Gemini with centralized failover Key 1 -> Key 2 -> Key 3 -> Key 4 ──
    const models = [
      process.env.GEMINI_MODEL || 'gemini-2.0-flash',
      'gemini-2.5-flash',
      'gemini-1.5-flash',
      'gemini-3.5-flash-lite'
    ];
    let parsed;
    try {
      parsed = await executeWithFailover(async (apiKey) => {
        let modelErr = null;
        for (const model of models) {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 35000);
          let r, data;
          try {
            r = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                  temperature: 0.4, topP: 0.85, maxOutputTokens: 2048,
                  responseMimeType: 'application/json'
                }
              }),
              signal: controller.signal
            });
            data = await r.json().catch(() => ({}));
          } catch (err) {
            if (err.name === 'AbortError') { err.isTimeout = true; err.status = 504; }
            modelErr = err;
            throw err;
          } finally { clearTimeout(timer); }

          if (!r.ok) {
            const e = new Error(data.error?.message || `HTTP ${r.status}`);
            e.status = r.status;
            modelErr = e;
            if ([400, 401, 403, 429, 500, 503].includes(r.status)) throw e;
            continue;
          }

          const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
          try {
            return JSON.parse(raw.replace(/^```json\s*/i, '').replace(/\s*```$/, '').trim());
          } catch {
            return { answer: raw, suggestedText: '', needsClarification: false };
          }
        }
        throw modelErr || new Error('Semua model AI gagal merespons.');
      }, { extraKeys: activePool, requestId: String(payload.requestId || req.headers['x-request-id'] || '').trim() });
    } catch (err) {
      return res.status(err.status || 503).json({
        success: false,
        code: err.code || 'AI_UNAVAILABLE',
        error: err.message || 'Kuota layanan AI sedang tidak tersedia.'
      });
    }

    // ── Update quota ──
    const usedAfter = usedBefore + 1;
    if (supaUser) {
      await setSupabaseQuota(supaUser.id, dayKey, usedAfter);
    } else {
      const ipDayKey = `${today}_${ip}_${plan}`;
      inMemoryQuota.set(ipDayKey, usedAfter);
    }

    return res.status(200).json({
      success: true,
      result: parsed,
      quota: {
        used: usedAfter,
        limit: quotaLimit,
        remaining: Math.max(0, quotaLimit - usedAfter),
        source: quotaSource
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}
