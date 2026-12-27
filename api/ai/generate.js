// api/ai/generate.js - Vercel Serverless Function (Node 24 native fetch)
// SECURITY: API keys MUST be set via Vercel Environment Variables
// Never hardcode secrets in source code.

const {
  GeminiError,
  executeWithFailover,
  getPoolStatus
} = require('./_gemini-key-manager.js');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

// ==================== MULTI API KEY ROTATION ====================
// Pool 4 API key. Jika satu quota habis/invalid, otomatis beralih ke key berikutnya.
// Di Vercel: atur GEMINI_API_KEY_1 ... GEMINI_API_KEY_4 di Environment Variables.
const GEMINI_API_KEY_POOL = [
  process.env.GEMINI_API_KEY_1 || '',
  process.env.GEMINI_API_KEY_2 || '',
  process.env.GEMINI_API_KEY_3 || '',
  process.env.GEMINI_API_KEY_4 || '',
  ...(GEMINI_API_KEY ? [GEMINI_API_KEY] : [])
].filter(Boolean).filter((k, i, a) => a.indexOf(k) === i); // hapus duplikat

let _poolCache = { ts: 0, keys: [] };
async function getActiveGeminiPool() {
  const now = Date.now();
  if (now - _poolCache.ts < 30000 && _poolCache.keys.length > 0) return _poolCache.keys;
  let dbKeys = [];
  if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/app_storage?select=value&key=eq.joki_gemini_api_pool&limit=1`, {
        headers: { apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` }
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

// Sticky index — key terakhir yang berhasil dicoba pertama di request berikutnya
// (Catatan: di Vercel serverless setiap cold start reset; bisa pakai KV store jika perlu persist)
let _currentKeyIndex = 0;

function isKeyExhaustedError(errMsg) {
  const m = String(errMsg || '').toLowerCase();
  return m.includes('quota') || m.includes('rate limit') || m.includes('resource_exhausted')
    || m.includes('too many requests') || m.includes('billing') || m.includes('api_key_invalid')
    || m.includes('api key not valid') || m.includes('permission_denied') || m.includes('403')
    || m.includes('429');
}

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const recentRequests = new Map();

// Models known to work reliably with Google AI Studio (ordered by speed & reliability)
const CANDIDATE_MODELS = [
  process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  'gemini-2.5-flash',
  'gemini-1.5-flash',
  'gemini-3.5-flash-lite'
];

async function callGeminiWithModel(model, promptText, key, jsonMode = true) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);

  try {
    const genConfig = {
      temperature: 0.8,
      topP: 0.85,
      maxOutputTokens: 4096
    };
    if (jsonMode) {
      genConfig.responseMimeType = 'application/json';
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: genConfig
      }),
      signal: controller.signal
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errMsg = data.error?.message || `HTTP ${res.status}`;
      const err = new Error(`[${model}] ${errMsg}`);
      err.status = res.status;
      throw err;
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      const err = new Error(`[${model}] Model returned empty candidates`);
      err.status = 502;
      throw err;
    }
    return { text, model };
  } catch (err) {
    if (err.name === 'AbortError') {
      err.isTimeout = true;
      err.status = 504;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * callGemini: Failover otomatis Key 1 -> Key 2 -> Key 3 -> Key 4 + fallback model.
 */
async function callGemini(promptText, overrideKey = '', jsonMode = true, requestId = '') {
  let lastError = null;

  // Jika user mengirim key sendiri, coba key-nya dulu
  if (overrideKey) {
    for (const model of CANDIDATE_MODELS) {
      try {
        return await callGeminiWithModel(model, promptText, overrideKey, jsonMode);
      } catch (err) {
        lastError = err;
        if (err.status === 400) throw err;
        if (err.status === 401 || err.status === 403 || err.status === 429) break;
      }
    }
  }

  const extraPool = await getActiveGeminiPool();
  return executeWithFailover(async (apiKey) => {
    let modelErr = null;
    for (const model of CANDIDATE_MODELS) {
      try {
        return await callGeminiWithModel(model, promptText, apiKey, jsonMode);
      } catch (err) {
        modelErr = err;
        // Error level key/request (400/401/403/429/500/503/timeout) langsung serahkan ke key manager
        if ([400, 401, 403, 429, 500, 503, 504].includes(err.status) || err.isTimeout) {
          throw err;
        }
        // Mis. 404 model tidak tersedia -> coba model kandidat berikutnya
      }
    }
    throw modelErr || lastError || new Error('Tidak ada model Gemini yang merespons.');
  }, { extraKeys: extraPool, requestId });
}

async function getAuthenticatedUser(token) {
  if (!token || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return null;
  const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${token}`
    }
  });
  if (!response.ok) return null;
  return response.json();
}

async function hasPaidAiEntitlement(userId) {
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/app_storage?select=value&key=eq.joki_payment_orders`,
    {
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
      }
    }
  );
  if (!response.ok) return false;
  const rows = await response.json();
  return rows.some(row => Array.isArray(row.value) && row.value.some(order =>
    order.userId === userId &&
    String(order.plan || '').toLowerCase() === 'premium' &&
    ['paid', 'completed'].includes(String(order.status || '').toLowerCase())
  ));
}

async function parseRequestBody(req) {
  if (req.body) {
    if (typeof req.body === 'object') return req.body;
    if (typeof req.body === 'string') {
      try { return JSON.parse(req.body); } catch (_) { return {}; }
    }
  }

  return new Promise((resolve) => {
    let data = '';
    req.on('data', chunk => { data += chunk; });
    req.on('end', () => {
      try {
        resolve(JSON.parse(data || '{}'));
      } catch (_) {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

module.exports = async (req, res) => {
  // CORS: allow requests from our domain and localhost
  const allowedOrigins = [
    'https://web-joki-laporan.vercel.app',
    'https://jokilaporan-mobile.vercel.app',
    'http://localhost:3000',
    'http://localhost:3124',
    'http://127.0.0.1:3000'
  ];
  const origin = req.headers.origin || '';
  if (allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
    res.setHeader('Access-Control-Allow-Origin', origin || '*');
  } else {
    res.setHeader('Access-Control-Allow-Origin', 'https://web-joki-laporan.vercel.app');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-gemini-key');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method === 'GET') {
    const activePool = await getActiveGeminiPool();
    return res.status(200).json({
      status: activePool.length > 0 ? 'online' : 'offline',
      service: 'JokiLaporan AI Proxy',
      hasKey: activePool.length > 0,
      poolSize: activePool.length
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed. Gunakan POST.' });
  }

  try {
    const body = await parseRequestBody(req);
    const prompt = body && body.prompt;
    const requestedPlan = String(body?.plan || '').toLowerCase();
    const clientKey = (body && body.clientKey) || req.headers['x-gemini-key'] || '';
    // jsonMode: true (default) = force JSON response from Gemini (for narrative generation)
    // jsonMode: false = allow plain text response (for reviseText / activity description)
    const jsonMode = body?.jsonMode !== false;

    const authorization = req.headers.authorization || '';
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
    let user = null;
    if (token) {
      user = await getAuthenticatedUser(token);
    }

    const isAdmin = user && (
      ['admin', 'superadmin'].includes(String(user.app_metadata?.role || '').toLowerCase()) ||
      ['deva@admin.com', 'neo@admin.com', 'binar@admin.com'].includes(String(user.email || '').toLowerCase())
    );

    // Rate limiting identifier
    const rateId = user ? user.id : (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'guest');
    const now = Date.now();
    const recent = (recentRequests.get(rateId) || []).filter(time => now - time < 60000);
    const quota = isAdmin ? 50 : user ? 25 : 10;
    if (recent.length >= quota) {
      return res.status(429).json({ success: false, error: 'Batas penggunaan AI sementara tercapai. Tunggu 1 menit.' });
    }
    recent.push(now);
    recentRequests.set(rateId, recent);

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ success: false, error: 'Prompt tidak boleh kosong.' });
    }
    if (prompt.length > 15000) {
      return res.status(413).json({ success: false, error: 'Teks terlalu panjang untuk ditulis ulang.' });
    }

    const requestId = String(body?.requestId || req.headers['x-request-id'] || '').trim();
    const result = await callGemini(prompt.trim(), clientKey, jsonMode, requestId);
    return res.status(200).json({
      success: true,
      text: result.text,
      model: result.model
    });

  } catch (err) {
    const isTimeout = Boolean(err.isTimeout || err.name === 'AbortError' || err.status === 504);
    const statusCode = err.status || (isTimeout ? 504 : 500);
    const errMsg = isTimeout ? 'Request ke Gemini AI timeout.' : (err.message || 'Terjadi kesalahan sistem AI.');
    console.error('[AI Error]', statusCode, errMsg);
    return res.status(statusCode).json({
      success: false,
      code: err.code || (isTimeout ? 'TIMEOUT' : 'AI_ERROR'),
      error: errMsg
    });
  }
};
