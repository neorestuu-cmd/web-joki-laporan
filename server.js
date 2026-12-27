const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

function loadLocalEnv() {
  ['.env', '.env.local'].forEach(file => {
    const envPath = path.join(__dirname, file);
    if (!fs.existsSync(envPath)) return;
    fs.readFileSync(envPath, 'utf8').split(/\r?\n/).forEach(line => {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (match && match[2] !== '') {
        process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
      }
    });
  });
}

loadLocalEnv();

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};

// Backward compatibility: redirect old admin paths → new admin/ subfolder
const LEGACY_REDIRECTS = {
  '/favicon.svg':          '/assets/favicon.svg',
  '/admin.html':           '/admin/index.html',
  '/admin':                '/admin/index.html',
  '/admin-plans.html':     '/admin/plans.html',
  '/admin-schools.html':   '/admin/schools.html',
  '/admin-templates.html': '/admin/templates.html',
  '/admin-users.html':     '/admin/users.html',
};

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

const { executeWithFailover, getPoolStatus } = require('./api/ai/_gemini-key-manager.js');

// ==================== MULTI API KEY ROTATION ====================
// Daftar API key Gemini. Urutan: key 1 dicoba pertama.
// Jika quota habis / error, otomatis lanjut ke key berikutnya.
const GEMINI_API_KEY_POOL = [
  process.env.GEMINI_API_KEY_1 || '',
  process.env.GEMINI_API_KEY_2 || '',
  process.env.GEMINI_API_KEY_3 || '',
  process.env.GEMINI_API_KEY_4 || '',
  ...(GEMINI_API_KEY ? [GEMINI_API_KEY] : [])  // tambahkan juga key dari .env utama jika ada
].filter(Boolean).filter((k, i, a) => a.indexOf(k) === i); // hapus duplikat

// Index key yang terakhir berhasil (sticky — tidak reset tiap request)
let _currentKeyIndex = 0;

if (!global.__geminiPoolCache) global.__geminiPoolCache = { ts: 0, keys: [] };
async function getActiveGeminiPool() {
  const now = Date.now();
  if (now - global.__geminiPoolCache.ts < 30000 && global.__geminiPoolCache.keys.length > 0) {
    return global.__geminiPoolCache.keys;
  }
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
  global.__geminiPoolCache = { ts: now, keys: merged };
  return merged;
}

// Deteksi error yang berarti key ini sudah tidak bisa digunakan
function isKeyExhaustedError(errMsg) {
  const m = String(errMsg || '').toLowerCase();
  return m.includes('quota') || m.includes('rate limit') || m.includes('resource_exhausted')
    || m.includes('too many requests') || m.includes('billing') || m.includes('api_key_invalid')
    || m.includes('api key not valid') || m.includes('permission_denied') || m.includes('403')
    || m.includes('429');
}

const CANDIDATE_MODELS = [
  process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  'gemini-2.5-flash',
  'gemini-1.5-flash',
  'gemini-3.5-flash-lite'
].filter((m, i, a) => m && a.indexOf(m) === i);
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const ADMIN_EMAILS = new Set(['deva@admin.com', 'neo@admin.com', 'binar@admin.com']);

async function getRequestActor(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return null;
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
    email,
    isAdmin: ADMIN_EMAILS.has(email) ||
      user.app_metadata?.role === 'admin' ||
      user.app_metadata?.role === 'superadmin'
  };
}

async function hasPremiumEntitlement(actor, orderId) {
  if (actor?.isAdmin) return true;
  if (!actor?.id || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return false;
  const query = orderId
    ? `&value->id=eq.${encodeURIComponent(orderId)}`
    : '';
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/app_storage?select=value&key=eq.joki_payment_orders${query}`,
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
    order.userId === actor.id &&
    (!orderId || order.id === orderId) &&
    String(order.plan || '').toLowerCase() === 'premium' &&
    ['paid', 'completed'].includes(String(order.status || '').toLowerCase())
  ));
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(data));
}

function getSupabaseErrorMessage(errorData) {
  return [
    errorData?.code,
    errorData?.error_code,
    errorData?.msg,
    errorData?.message,
    errorData?.error_description
  ].filter(Boolean).join(' ').toLowerCase();
}

function isDuplicateEmailError(statusCode, errorData) {
  const message = getSupabaseErrorMessage(errorData);
  return /already\s+(been\s+)?registered|already\s+exists|user\s+exists|user.*email.*registered|email.*registered|email\s+(already\s+)?exists|duplicate key|duplicate email/.test(message)
    || (statusCode === 409 && message.includes('email'));
}

async function callGeminiSingle(model, promptText, apiKey) {
  const activeKey = apiKey || (GEMINI_API_KEY_POOL[_currentKeyIndex] || GEMINI_API_KEY_POOL[0]);
  const isJsonExpected = promptText.includes('JSON') || promptText.includes('format keluaran HARUS berupa objek JSON');
  const generationConfig = {
    temperature: 0.4,
    topP: 0.85,
    maxOutputTokens: 4096
  };
  if (isJsonExpected) {
    generationConfig.responseMimeType = 'application/json';
  }

  const payload = JSON.stringify({
    contents: [
      {
        parts: [
          { text: promptText }
        ]
      }
    ],
    generationConfig
  });

  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'generativelanguage.googleapis.com',
      port: 443,
      path: `/v1beta/models/${model}:generateContent?key=${activeKey}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      },
      timeout: 25000
    };

    const apiReq = https.request(options, (apiRes) => {
      let rawData = '';
      apiRes.on('data', chunk => rawData += chunk);
      apiRes.on('end', () => {
        try {
          const parsed = JSON.parse(rawData);
          if (apiRes.statusCode !== 200) {
            const err = new Error(parsed.error?.message || `HTTP ${apiRes.statusCode}`);
            err.status = apiRes.statusCode;
            return reject(err);
          }
          const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text || '';
          resolve(text);
        } catch (err) {
          reject(new Error('Gagal memproses respon AI dari server: ' + err.message));
        }
      });
    });

    apiReq.on('timeout', () => {
      apiReq.destroy();
      const err = new Error('Request ke Google Gemini timeout (25s).');
      err.isTimeout = true;
      err.status = 504;
      reject(err);
    });

    apiReq.on('error', (err) => reject(err));
    apiReq.write(payload);
    apiReq.end();
  });
}

/**
 * callGemini: Failover otomatis Key 1 -> Key 2 -> Key 3 -> Key 4 + fallback model.
 */
async function callGemini(promptText, requestId = '') {
  const activePool = await getActiveGeminiPool();
  return executeWithFailover(async (apiKey) => {
    let modelErr = null;
    for (const model of CANDIDATE_MODELS) {
      try {
        return await callGeminiSingle(model, promptText, apiKey);
      } catch (err) {
        modelErr = err;
        const msg = String(err?.message || '');
        const inferredStatus = Number(err?.status || 0) || (
          /\b400\b/.test(msg) ? 400 :
          /\b401\b/.test(msg) ? 401 :
          /\b403\b/.test(msg) ? 403 :
          /\b429\b/.test(msg) ? 429 :
          /\b503\b/.test(msg) ? 503 :
          /\b500\b/.test(msg) ? 500 : 0
        );
        if (inferredStatus) err.status = inferredStatus;
        if ([400, 401, 403, 429, 500, 503, 504].includes(inferredStatus) || err?.isTimeout) {
          throw err;
        }
      }
    }
    throw modelErr || new Error('Semua model Gemini gagal merespons.');
  }, { extraKeys: activePool, requestId });
}

const server = http.createServer(async (req, res) => {
  // CORS Preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  let reqPath = decodeURIComponent(req.url.split('?')[0]);

  // ==================== API ROUTES ====================
  if (reqPath === '/api/health') {
    const poolStatus = getPoolStatus();
    return sendJson(res, 200, {
      status: 'ok',
      serverTime: new Date().toISOString(),
      aiReady: poolStatus.serviceAvailable,
      aiKeysTotal: poolStatus.totalKeys,
      aiKeysAvailable: poolStatus.availableKeys,
      supabaseReady: Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY)
    });
  }

  // Safe AI key pool status (NEVER returns raw API key values)
  if (reqPath === '/api/ai/status' && req.method === 'GET') {
    return sendJson(res, 200, getPoolStatus());
  }

  if (reqPath === '/api/orders/entitlement' && req.method === 'GET' &&
      new URL(req.url, 'http://localhost').searchParams.get('adminCheck') === '1') {
    const actor = await getRequestActor(req);
    if (!actor) return sendJson(res, 401, { success: false, isAdmin: false, error: 'Login diperlukan.' });
    return sendJson(res, 200, { success: true, isAdmin: actor.isAdmin });
  }

  if (reqPath === '/api/auth/security') {
    const securityHandler = require('./api/auth/security.js');
    const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    req.query = Object.fromEntries(urlObj.searchParams.entries());
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        req.body = body ? JSON.parse(body) : {};
      } catch {
        req.body = {};
      }
      res.status = (code) => { res.statusCode = code; return res; };
      res.json = (data) => {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(data));
      };
      await securityHandler(req, res);
    });
    return;
  }

  // ==================== AUTH: REGISTER VIA SERVER (email auto-confirmed) ====================
  if (reqPath === '/api/auth/register' && req.method === 'POST') {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return sendJson(res, 503, { success: false, error: 'Supabase belum dikonfigurasi.' });
    }
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const { name, email: rawEmail, password } = JSON.parse(body || '{}');
        const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
        if (!name || !email || !password) {
          return sendJson(res, 400, { success: false, error: 'Nama, email, dan password wajib diisi.' });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return sendJson(res, 400, { success: false, error: 'Format email tidak valid.' });
        }
        if (password.length < 6) {
          return sendJson(res, 400, { success: false, error: 'Password minimal 6 karakter.' });
        }

        // Create user via Supabase Admin API — email_confirm: true means no email verification needed
        const createRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
          method: 'POST',
          headers: {
            apikey: SUPABASE_SERVICE_ROLE_KEY,
            Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            email,
            password,
            email_confirm: true,
            user_metadata: { name, role: 'student' }
          })
        });
        const createData = await createRes.json();
        if (!createRes.ok) {
          const errMsg = createData.msg || createData.message || createData.error_description || 'Pendaftaran gagal.';
          if (isDuplicateEmailError(createRes.status, createData)) {
            return sendJson(res, 409, { success: false, error: 'Email sudah terdaftar. Silakan gunakan email lain atau login.' });
          }
          return sendJson(res, createRes.status, { success: false, error: errMsg });
        }

        // Now login immediately to get access_token
        const loginRes = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
          method: 'POST',
          headers: {
            apikey: SUPABASE_SERVICE_ROLE_KEY,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ email, password })
        });
        const loginData = await loginRes.json();
        if (!loginRes.ok) {
          // User created but login failed — still return success so user can login manually
          return sendJson(res, 200, { success: true, needsLogin: true, message: 'Akun berhasil dibuat. Silakan login.' });
        }
        return sendJson(res, 200, { success: true, session: loginData });
      } catch (err) {
        console.error('[Register Error]', err.message);
        return sendJson(res, 500, { success: false, error: 'Terjadi kesalahan saat mendaftar.' });
      }
    });
    return;
  }

  if (reqPath === '/api/storage') {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return sendJson(res, 503, { success: false, error: 'Supabase belum dikonfigurasi di environment server.' });
    }
    const actor = await getRequestActor(req);
    if (!actor) return sendJson(res, 401, { success: false, error: 'Login diperlukan untuk mengakses penyimpanan.' });
    if (!actor.isAdmin) {
      if (req.method === 'GET') return sendJson(res, 200, { success: true, data: [] });
      return sendJson(res, 403, { success: false, error: 'Penyimpanan bersama hanya dapat diakses admin.' });
    }

    const supabaseRequest = async (endpoint, options = {}) => {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/${endpoint}`, {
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
      if (!response.ok) throw new Error(body?.message || body?.hint || `Supabase HTTP ${response.status}`);
      return body;
    };

    if (req.method === 'GET') {
      try {
        const data = await supabaseRequest('app_storage?select=key,value');
        return sendJson(res, 200, { success: true, data });
      } catch (err) {
        console.error('[Supabase Storage Error]', err.message);
        return sendJson(res, 500, { success: false, error: err.message });
      }
    }

    if (req.method === 'PUT') {
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', async () => {
        try {
          const { key, value } = JSON.parse(body || '{}');
          if (typeof key !== 'string' || !key.startsWith('joki_')) {
            return sendJson(res, 400, { success: false, error: 'Key storage tidak valid.' });
          }
          if (value === null) {
            await supabaseRequest(`app_storage?key=eq.${encodeURIComponent(key)}`, { method: 'DELETE' });
          } else {
            await supabaseRequest('app_storage', {
              method: 'POST',
              headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
              body: JSON.stringify({ key, value })
            });
          }
          return sendJson(res, 200, { success: true });
        } catch (err) {
          console.error('[Supabase Storage Error]', err.message);
          return sendJson(res, 500, { success: false, error: err.message });
        }
      });
      return;
    }

    res.setHeader('Allow', 'GET, PUT');
    return sendJson(res, 405, { success: false, error: 'Method tidak didukung.' });
  }

  // ==================== AI ASISTEN KONTEKSTUAL (WITH RATE LIMIT & QUOTA) ====================
  if (reqPath === '/api/ai/assistant' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        const message = String(payload.message || '').trim().slice(0, 2000);
        if (!message) {
          return sendJson(res, 400, { success: false, error: 'Pesan untuk AI Asisten wajib diisi.' });
        }

        // Rate limiting per IP (maks 25 req/menit)
        if (!global.__aiAssistantRateMap) global.__aiAssistantRateMap = new Map();
        const ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'local';
        const now = Date.now();
        const prevHits = (global.__aiAssistantRateMap.get(ip) || []).filter(t => now - t < 60000);
        if (prevHits.length >= 25) {
          return sendJson(res, 429, { success: false, error: 'Terlalu banyak permintaan ke AI Asisten. Tunggu sebentar.' });
        }
        prevHits.push(now);
        global.__aiAssistantRateMap.set(ip, prevHits);

        // Kuota harian berbasis paket terverifikasi (server-side, cegah manipulasi plan dari client)
        const actor = await getRequestActor(req);
        let plan = 'basic';
        if (actor) {
          if (actor.isAdmin || await hasPremiumEntitlement(actor)) {
            plan = 'premium';
          }
        }
        const quotaLimit = plan === 'premium' ? 100 : (plan === 'pro' ? 25 : 8);
        const dayKey = new Date().toISOString().slice(0, 10) + '_' + ip + '_' + plan;
        if (!global.__aiAssistantQuotaMap) global.__aiAssistantQuotaMap = new Map();
        const usedBefore = global.__aiAssistantQuotaMap.get(dayKey) || 0;
        if (usedBefore >= quotaLimit) {
          return sendJson(res, 429, {
            success: false,
            error: `Kuota harian AI Asisten untuk paket ${plan.toUpperCase()} (${quotaLimit}x/hari) telah tercapai.`,
            quota: { used: usedBefore, limit: quotaLimit, remaining: 0 }
          });
        }

        const ctx = payload.context || {};
        const actionMode = String(payload.actionMode || 'tanya').slice(0, 40);
        const history = Array.isArray(payload.history) ? payload.history.slice(-6) : [];
        const historyText = history.map(h => `${h.role === 'user' ? 'Pengguna' : 'Asisten'}: ${String(h.text || '').slice(0, 350)}`).join('\n');

        const prompt = `Kamu adalah AI Asisten Laporan PKL/Akademik di JokiLaporan.id.
Aturan ketat:
- Gunakan informasi konteks laporan aktif di bawah; jangan meminta pengguna mengulang data yang sudah ada.
- Jangan mengarang pengalaman, nama alat, tanggal, atau fakta yang tidak ada di konteks/masukan pengguna.
- Bahasa Indonesia formal yang natural dan sesuai tingkat laporan sekolah/kampus.
- Sesuaikan jawaban dengan jurusan dan BAB yang sedang dibuka.

Konteks Laporan Aktif:
- Jenis: ${ctx.reportType || 'PKL'}
- Nama: ${String(ctx.namaSiswa || '-').slice(0, 80)}
- Jurusan: ${String(ctx.jurusan || '-').slice(0, 100)}
- Tempat PKL/Usaha: ${String(ctx.namaPerusahaan || '-').slice(0, 120)}
- Judul/Topik: ${String(ctx.judul || '-').slice(0, 160)}
- Bagian/BAB aktif: ${String(ctx.currentSection || 'all').slice(0, 40)}
- Kegiatan tercatat: ${String(ctx.activitiesSummary || '-').slice(0, 600)}
${ctx.guidelinesSummary ? `- Pedoman sekolah: ${String(ctx.guidelinesSummary).slice(0, 400)}` : ''}
${ctx.sectionSnippet ? `- Cuplikan isi bagian aktif: ${String(ctx.sectionSnippet).slice(0, 900)}` : ''}
${ctx.selectedText ? `\nTeks yang sedang dipilih pengguna:\n"""${String(ctx.selectedText).slice(0, 1200)}"""` : ''}
${historyText ? `\nRiwayat percakapan singkat:\n${historyText}` : ''}

Mode aksi: ${actionMode}
Permintaan pengguna:
"""${message}"""

Balas HANYA JSON valid:
{
  "answer": "penjelasan/jawaban jelas dan ringkas untuk pengguna",
  "suggestedText": "teks paragraf/revisi/kesimpulan/saran siap pakai ke laporan (kosongkan string jika hanya tanya jawab)",
  "needsClarification": false
}`;

        const requestId = String(payload.requestId || req.headers['x-request-id'] || '').trim();
        const raw = await callGemini(prompt, requestId);
        let parsed;
        try {
          const cleaned = String(raw || '').replace(/^```json\s*/i, '').replace(/\s*```$/, '').trim();
          parsed = JSON.parse(cleaned);
        } catch {
          parsed = { answer: String(raw || '').trim(), suggestedText: '', needsClarification: false };
        }

        // Kurangi kuota HANYA setelah berhasil
        const usedAfter = usedBefore + 1;
        global.__aiAssistantQuotaMap.set(dayKey, usedAfter);

        return sendJson(res, 200, {
          success: true,
          result: parsed,
          quota: { used: usedAfter, limit: quotaLimit, remaining: Math.max(0, quotaLimit - usedAfter) }
        });
      } catch (err) {
        return sendJson(res, err.status || 500, {
          success: false,
          code: err.code || 'AI_ASSISTANT_ERROR',
          error: err.message
        });
      }
    });
    return;
  }

  if (reqPath === '/api/ai/generate' && req.method === 'GET') {
    const activePool = await getActiveGeminiPool();
    return sendJson(res, 200, {
      status: activePool.length > 0 ? 'online' : 'offline',
      hasKey: activePool.length > 0,
      poolSize: activePool.length,
      models: CANDIDATE_MODELS
    });
  }

  if (reqPath === '/api/ai/generate' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        const prompt = payload.prompt;
        const jsonMode = payload.jsonMode !== false;
        if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
          return sendJson(res, 400, { success: false, error: 'Parameter prompt wajib disertakan.' });
        }

        const requestId = String(payload.requestId || req.headers['x-request-id'] || '').trim();

        // 1. Coba panggil Gemini dengan rotasi multi-key otomatis
        let localErr = null;
        try {
          const generatedText = await callGemini(prompt, requestId);
          return sendJson(res, 200, { success: true, text: generatedText, model: 'gemini-rotasi' });
        } catch (geminiErr) {
          localErr = geminiErr;
          if (geminiErr.status === 400) {
            return sendJson(res, 400, {
              success: false,
              code: geminiErr.code || 'BAD_REQUEST',
              error: geminiErr.message
            });
          }
          console.warn('[server.js] Semua API Key Gemini lokal gagal, fallback ke Vercel proxy:', geminiErr.message);
        }

        // 2. Fallback proxy ke production Vercel AI (sudah terpasang official key di cloud)
        try {
          const vRes = await fetch('https://web-joki-laporan.vercel.app/api/ai/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: payload.prompt,
              plan: payload.plan || 'premium',
              clientKey: payload.clientKey || '',
              jsonMode,
              requestId
            })
          });
          const vData = await vRes.json();
          if (vRes.ok) {
            return sendJson(res, vRes.status, vData);
          }
          if (localErr) {
            return sendJson(res, localErr.status || vRes.status, {
              success: false,
              code: localErr.code || 'AI_UNAVAILABLE',
              error: localErr.message
            });
          }
          return sendJson(res, vRes.status, vData);
        } catch (proxyErr) {
          console.error('[server.js] Proxy ke Vercel AI gagal:', proxyErr.message);
          return sendJson(res, localErr?.status || 503, {
            success: false,
            code: localErr?.code || 'AI_UNAVAILABLE',
            error: localErr?.message || ('Layanan AI proxy tidak dapat dihubungi: ' + proxyErr.message)
          });
        }
      } catch (err) {
        console.error('[AI API Error]', err.message);
        return sendJson(res, 500, { success: false, error: err.message });
      }
    });
    return;
  }

  // ==================== AI: ANALYZE PHOTO (VISION) ====================
  if (reqPath === '/api/ai/analyze-photo' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        const { imageBase64, mimeType, context } = payload;

        if (!imageBase64 || typeof imageBase64 !== 'string') {
          return sendJson(res, 400, { success: false, error: 'imageBase64 wajib disertakan.' });
        }
        // Validasi ukuran (maks 8MB base64 ~ 6MB file)
        if (imageBase64.length > 11_000_000) {
          return sendJson(res, 413, { success: false, error: 'Ukuran foto terlalu besar (maks ~8MB). Kompres terlebih dahulu.' });
        }
        const imgMime = mimeType && ['image/jpeg','image/png','image/webp','image/gif'].includes(mimeType)
          ? mimeType : 'image/jpeg';

        // Konteks laporan
        const ctx = context || {};
        const jurusan   = ctx.jurusan   || 'tidak diketahui';
        const perusahaan= ctx.namaPerusahaan || ctx.perusahaan || '';
        const bidang    = ctx.bidangUsaha || ctx.bidang || '';
        const bab       = ctx.bab        || 'BAB III';
        const activityName = ctx.activityName || '';
        const activityDesc = ctx.activityDesc || '';
        const nomorGambar = Number(ctx.nomorGambar) || 1;
        const babAngka = (() => {
          const numMatch = bab.match(/\d+/);
          if (numMatch) return numMatch[0];
          const romMap = { I: '1', II: '2', III: '3', IV: '4', V: '5', VI: '6', VII: '7', VIII: '8' };
          const romMatch = bab.toUpperCase().match(/\b(VIII|VII|VI|IV|V|III|II|I)\b/);
          if (romMatch) return romMap[romMatch[1]] || '3';
          if (/lampiran/i.test(bab)) return 'L';
          return '3';
        })();

        const systemPrompt = `Kamu adalah asisten penyusun laporan PKL/magang di Indonesia. \
Tugasmu menganalisis foto dokumentasi kegiatan dan menghasilkan teks untuk laporan akademik. \
Gunakan bahasa Indonesia formal yang baik dan benar. \
Jangan mengarang informasi yang tidak terlihat dari foto. \
Jika foto buram atau tidak jelas, nyatakan ketidakpastian secara eksplisit.`;

        const userPrompt = `Analisis foto dokumentasi kegiatan PKL berikut.

Konteks laporan:
- Jurusan: ${jurusan}
- Tempat PKL: ${perusahaan || 'tidak diketahui'}
- Bidang pekerjaan: ${bidang || 'tidak diketahui'}
- Bagian laporan: ${bab}${activityName ? `\n- Nama kegiatan yang diisi siswa: ${activityName}` : ''}${activityDesc ? `\n- Catatan kegiatan siswa: ${activityDesc.substring(0, 300)}` : ''}

Nomor gambar saat ini: Gambar ${babAngka}.${nomorGambar}

Instruksi penting:
1. Deskripsikan hanya apa yang JELAS terlihat di foto. Jangan mengarang.
2. Jika foto buram/tidak jelas, nyatakan hal itu dengan jujur.
3. Sesuaikan bahasa dan istilah teknis dengan jurusan "${jurusan}".
4. Caption harus sesuai format laporan: "Gambar ${babAngka}.${nomorGambar} [deskripsi singkat]."
5. Narasi harus natural, tidak kaku, berbeda dari caption, panjang 2-4 kalimat.

Balas HANYA dengan JSON valid (tanpa markdown, tanpa komentar):
{
  "deskripsiVisual": "apa yang terlihat di foto secara objektif",
  "aktivitasYangTerlihat": "aktivitas yang sedang dilakukan (atau 'Tidak dapat dipastikan' jika tidak jelas)",
  "objekPerangkat": ["daftar perangkat/alat/benda yang terlihat"],
  "caption": "Gambar ${babAngka}.${nomorGambar} ...",
  "narasi": "narasi kegiatan 2-4 kalimat untuk laporan",
  "tingkatKejelasan": "jelas|cukup jelas|kurang jelas|tidak jelas",
  "catatan": "catatan tambahan jika ada keraguan atau foto tidak cukup jelas (kosongkan jika foto jelas)"
}`;

        // Panggil Gemini Vision dengan centralized failover
        const visionModels = [
          process.env.GEMINI_MODEL || 'gemini-2.0-flash',
          'gemini-2.5-flash',
          'gemini-1.5-flash',
          'gemini-3.5-flash-lite'
        ].filter((m, i, a) => m && a.indexOf(m) === i);

        const activeVisionPool = await getActiveGeminiPool();
        const requestId = String(payload.requestId || req.headers['x-request-id'] || '').trim();

        const { analysis: analysisData, model } = await executeWithFailover(async (apiKey) => {
          let modelErr = null;
          for (const model of visionModels) {
            try {
              const visionPayload = JSON.stringify({
                system_instruction: { parts: [{ text: systemPrompt }] },
                contents: [{
                  parts: [
                    { text: userPrompt },
                    { inline_data: { mime_type: imgMime, data: imageBase64 } }
                  ]
                }],
                generationConfig: {
                  temperature: 0.3,
                  topP: 0.85,
                  maxOutputTokens: 2048,
                  responseMimeType: 'application/json'
                }
              });

              const result = await new Promise((resolve, reject) => {
                const opts = {
                  hostname: 'generativelanguage.googleapis.com',
                  port: 443,
                  path: `/v1beta/models/${model}:generateContent?key=${apiKey}`,
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(visionPayload)
                  },
                  timeout: 40000
                };
                const apiReq = https.request(opts, apiRes => {
                  let raw = '';
                  apiRes.on('data', c => raw += c);
                  apiRes.on('end', () => {
                    try {
                      const parsed = JSON.parse(raw);
                      if (apiRes.statusCode !== 200) {
                        const err = new Error(parsed.error?.message || `HTTP ${apiRes.statusCode}`);
                        err.status = apiRes.statusCode;
                        return reject(err);
                      }
                      const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text || '';
                      resolve(text);
                    } catch (e) {
                      reject(new Error('Gagal parse respons Vision AI: ' + e.message));
                    }
                  });
                });
                apiReq.on('timeout', () => {
                  apiReq.destroy();
                  const err = new Error('Vision API timeout.');
                  err.isTimeout = true;
                  err.status = 504;
                  reject(err);
                });
                apiReq.on('error', reject);
                apiReq.write(visionPayload);
                apiReq.end();
              });

              let parsedAnalysis;
              try {
                const cleaned = result.replace(/^```json\s*/i, '').replace(/\s*```$/,'').trim();
                parsedAnalysis = JSON.parse(cleaned);
              } catch {
                parsedAnalysis = {
                  deskripsiVisual: result.substring(0, 500),
                  aktivitasYangTerlihat: 'Tidak dapat diparsing',
                  objekPerangkat: [],
                  caption: `Gambar ${babAngka}.${nomorGambar} Dokumentasi kegiatan PKL.`,
                  narasi: result.substring(0, 400),
                  tingkatKejelasan: 'cukup jelas',
                  catatan: 'Respons AI tidak dapat diparsing sebagai JSON.'
                };
              }

              return { analysis: parsedAnalysis, model };
            } catch (err) {
              modelErr = err;
              if ([400, 401, 403, 429, 500, 503, 504].includes(err.status) || err.isTimeout) {
                throw err;
              }
            }
          }
          throw modelErr || new Error('Semua model AI Vision gagal merespons.');
        }, { extraKeys: activeVisionPool, requestId });

        return sendJson(res, 200, { success: true, analysis: analysisData, model });

      } catch (err) {
        console.error('[analyze-photo] Error:', err.message);
        return sendJson(res, err.status || 500, {
          success: false,
          code: err.code || 'VISION_ERROR',
          error: err.message || 'Terjadi kesalahan server.'
        });
      }
    });
    return;
  }

  // ==================== FEEDBACK PENGGUNA ====================
  if (reqPath === '/api/feedback' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const { category, message, page, timestamp } = JSON.parse(body || '{}');
        if (!message || typeof message !== 'string' || message.trim().length < 5) {
          return sendJson(res, 400, { success: false, error: 'Pesan feedback minimal 5 karakter.' });
        }
        const entry = {
          id: 'fb_' + Date.now(),
          category: String(category || 'saran').slice(0, 40),
          message: message.trim().slice(0, 2000),
          page: String(page || '/').slice(0, 120),
          timestamp: timestamp || new Date().toISOString()
        };

        // Simpan ke file lokal data/feedback.json (fallback aman bila Supabase tidak dipakai)
        const fbDir = path.join(__dirname, 'data');
        const fbFile = path.join(fbDir, 'feedback.json');
        if (!fs.existsSync(fbDir)) fs.mkdirSync(fbDir, { recursive: true });
        let list = [];
        if (fs.existsSync(fbFile)) {
          try { list = JSON.parse(fs.readFileSync(fbFile, 'utf8')); } catch { list = []; }
        }
        if (!Array.isArray(list)) list = [];
        list.unshift(entry);
        fs.writeFileSync(fbFile, JSON.stringify(list.slice(0, 200), null, 2), 'utf8');

        return sendJson(res, 200, { success: true, id: entry.id });
      } catch (err) {
        return sendJson(res, 500, { success: false, error: err.message });
      }
    });
    return;
  }

  if (reqPath === '/api/feedback' && req.method === 'GET') {
    const actor = await getRequestActor(req);
    if (!actor?.isAdmin) return sendJson(res, 403, { success: false, error: 'Akses admin diperlukan.' });
    const fbFile = path.join(__dirname, 'data', 'feedback.json');
    let list = [];
    if (fs.existsSync(fbFile)) {
      try { list = JSON.parse(fs.readFileSync(fbFile, 'utf8')); } catch { list = []; }
    }
    return sendJson(res, 200, { success: true, data: list });
  }

  if (reqPath === '/api/notify/whatsapp' && req.method === 'GET') {
    const actor = await getRequestActor(req);
    if (!actor?.isAdmin) return sendJson(res, 403, { ok: false, error: 'Akses admin diperlukan.' });
    const urlObj = new URL(req.url, `http://${req.headers.host}`);
    const action = urlObj.searchParams.get('action');
    const token = process.env.FONNTE_TOKEN || '';

    if (action === 'qr') {
      try {
        const qrRes = await fetch('https://api.fonnte.com/qr', {
          method: 'POST',
          headers: { 'Authorization': token }
        });
        const qrData = await qrRes.json();
        return sendJson(res, 200, qrData);
      } catch (err) {
        return sendJson(res, 500, { error: err.message });
      }
    }

    if (action === 'status') {
      try {
        const sRes = await fetch('https://api.fonnte.com/device', {
          method: 'POST',
          headers: { 'Authorization': token }
        });
        const sData = await sRes.json();
        return sendJson(res, 200, sData);
      } catch (err) {
        return sendJson(res, 500, { error: err.message });
      }
    }

    return sendJson(res, 400, { error: 'Unknown action' });
  }

  if (reqPath === '/api/notify/whatsapp' && req.method === 'POST') {
    const actor = await getRequestActor(req);
    if (!actor?.isAdmin) return sendJson(res, 403, { ok: false, error: 'Akses admin diperlukan.' });
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        const token = process.env.FONNTE_TOKEN || '';
        const { orderId, status, clientWa, clientName, plan, note } = payload;

        if (!orderId || !status) {
          return sendJson(res, 400, { error: 'orderId and status are required' });
        }
        if (!clientWa) {
          return sendJson(res, 200, { ok: false, skipped: true, reason: 'No WA number provided' });
        }
        if (!token) {
          console.warn('[notify/wa] FONNTE_TOKEN not configured — soft skipping');
          return sendJson(res, 200, { ok: false, skipped: true, reason: 'FONNTE_TOKEN not configured' });
        }

        const waNumber = clientWa.replace(/\D/g, '').replace(/^0/, '62');
        const planLabel = { pro: 'Pro (Rp 30.000)', premium: 'Premium AI (Rp 50.000)', basic: 'Basic (Gratis)', free: 'Basic (Gratis)' }[plan] || plan;
        const resultUrl = `/result.html?id=${encodeURIComponent(orderId)}`;
        
        let msg = '';
        if (status === 'paid') {
          msg = `✅ *Pembayaran Dikonfirmasi!*\n\nHalo ${clientName || 'Kak'} 👋\n\nPembayaran laporan PKL kamu sudah *dikonfirmasi* oleh admin JokiLaporan.id!\n\n📋 *Detail Pesanan:*\n• ID: \`${orderId}\`\n• Paket: *${planLabel}*\n• Status: ✅ Lunas & Aktif\n\n🎉 Kamu sekarang bisa *mengunduh file Word (.DOCX) & PDF bersih* tanpa watermark!\n\n👉 Klik link ini untuk unduh naskah:\n${resultUrl}\n\nTerima kasih sudah mempercayakan laporan PKL kamu ke JokiLaporan.id 🙏\n_Tim JokiLaporan.id_`;
        } else {
          msg = `❌ *Pembayaran Belum Disetujui*\n\nHalo ${clientName || 'Kak'} 👋\n\nPembayaran pesanan \`${orderId}\` belum dapat disetujui.\nCatatan: ${note || 'Bukti transfer tidak sesuai'}.\nHubungi admin via WhatsApp jika butuh bantuan.\n\n_Tim JokiLaporan.id_`;
        }

        const fRes = await fetch('https://api.fonnte.com/send', {
          method: 'POST',
          headers: { 'Authorization': token, 'Content-Type': 'application/json' },
          body: JSON.stringify({ target: waNumber, message: msg, countryCode: '62', delay: 1, schedule: 0, typing: false })
        });
        const result = await fRes.json();
        return sendJson(res, 200, result);
      } catch (err) {
        console.error('[Notify WA Error]', err.message);
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    });
    return;
  }

  // Default root → index.html
  if (reqPath === '/') reqPath = '/index.html';

  // Handle legacy admin redirects
  if (LEGACY_REDIRECTS[reqPath]) {
    res.writeHead(301, { Location: LEGACY_REDIRECTS[reqPath] });
    res.end();
    return;
  }

  // Handle /admin/ directory index
  if (reqPath === '/admin/') {
    res.writeHead(301, { Location: '/admin/index.html' });
    res.end();
    return;
  }

  let filePath = path.join(__dirname, reqPath);
  if (!path.extname(filePath) && fs.existsSync(filePath + '.html')) {
    filePath = filePath + '.html';
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`
        <!DOCTYPE html><html lang="id"><head><meta charset="UTF-8">
        <title>404 — JokiLaporan.id</title>
        <style>body{font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#0d0d1a;color:#e2e8f0;text-align:center}
        h1{font-size:4rem;margin:0;color:#7c3aed}p{color:#94a3b8}a{color:#a78bfa}</style></head>
        <body><div><h1>404</h1><p>Halaman <code>${reqPath}</code> tidak ditemukan.</p>
        <a href="/">← Kembali ke Beranda</a></div></body></html>
      `);
    } else {
      const ext = path.extname(filePath).toLowerCase();
      const contentType = mimeTypes[ext] || 'application/octet-stream';
      const headers = {
        'Content-Type': contentType,
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      };
      if (filePath.endsWith('sw.js')) {
        headers['Service-Worker-Allowed'] = '/';
      }
      res.writeHead(200, headers);
      res.end(content);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log('╔════════════════════════════════════════╗');
  console.log('║     JokiLaporan.id — Dev Server        ║');
  console.log('╠════════════════════════════════════════╣');
  console.log(`║  http://localhost:${PORT}                   ║`);
  console.log('║  Admin: http://localhost:' + PORT + '/admin/   ║');
  console.log('╚════════════════════════════════════════╝');
});
