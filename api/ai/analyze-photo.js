// api/ai/analyze-photo.js - Vercel Serverless Function for AI Photo Analysis (Gemini Vision)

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
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
let _currentKeyIndex = 0;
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
const recentRequests = new Map();

function isKeyExhaustedError(errMsg) {
  const m = String(errMsg || '').toLowerCase();
  return m.includes('quota') || m.includes('rate limit') || m.includes('resource_exhausted')
    || m.includes('too many requests') || m.includes('billing') || m.includes('api_key_invalid')
    || m.includes('api key not valid') || m.includes('permission_denied') || m.includes('403')
    || m.includes('429');
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method tidak didukung.' });

  // Basic rate limit per IP (max 15 requests / minute)
  const ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const prev = recentRequests.get(ip) || [];
  const recent = prev.filter(ts => now - ts < 60000);
  if (recent.length >= 15) {
    return res.status(429).json({ success: false, error: 'Terlalu banyak permintaan analisis foto. Coba lagi sebentar.' });
  }
  recent.push(now);
  recentRequests.set(ip, recent);

  try {
    const { imageBase64, mimeType, context } = req.body || {};
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ success: false, error: 'imageBase64 wajib disertakan.' });
    }
    if (imageBase64.length > 11_000_000) {
      return res.status(413).json({ success: false, error: 'Ukuran foto terlalu besar (maks ~8MB).' });
    }
    const activePool = await getActiveGeminiPool();
    if (activePool.length === 0) {
      return res.status(503).json({ success: false, error: 'API Key Gemini belum dikonfigurasi di server.' });
    }

    const imgMime = mimeType && ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(mimeType)
      ? mimeType : 'image/jpeg';

    const ctx = context || {};
    const jurusan = ctx.jurusan || 'tidak diketahui';
    const perusahaan = ctx.namaPerusahaan || ctx.perusahaan || '';
    const bidang = ctx.bidangUsaha || ctx.bidang || '';
    const bab = ctx.bab || 'BAB III';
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

    const visionModels = [
      process.env.GEMINI_MODEL || 'gemini-2.0-flash',
      'gemini-2.5-flash',
      'gemini-1.5-flash',
      'gemini-3.5-flash-lite'
    ].filter((m, i, a) => m && a.indexOf(m) === i);

    const requestId = String(req.body?.requestId || req.headers['x-request-id'] || '').trim();
    const { analysis: analysisData, model } = await executeWithFailover(async (apiKey) => {
      let modelErr = null;
      for (const model of visionModels) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 40000);
        try {
          const apiRes = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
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
            }),
            signal: controller.signal
          });
          const parsed = await apiRes.json().catch(() => ({}));
          if (!apiRes.ok) {
            const err = new Error(parsed.error?.message || `HTTP ${apiRes.status}`);
            err.status = apiRes.status;
            modelErr = err;
            if ([400, 401, 403, 429, 500, 503].includes(apiRes.status)) throw err;
            continue;
          }
          const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text || '';
          let parsedAnalysis;
          try {
            const cleaned = text.replace(/^```json\s*/i, '').replace(/\s*```$/, '').trim();
            parsedAnalysis = JSON.parse(cleaned);
          } catch {
            parsedAnalysis = {
              deskripsiVisual: text.substring(0, 500),
              aktivitasYangTerlihat: 'Tidak dapat diparsing',
              objekPerangkat: [],
              caption: `Gambar ${babAngka}.${nomorGambar} Dokumentasi kegiatan PKL.`,
              narasi: text.substring(0, 400),
              tingkatKejelasan: 'cukup jelas',
              catatan: 'Respons AI tidak dapat diparsing sebagai JSON.'
            };
          }
          return { analysis: parsedAnalysis, model };
        } catch (err) {
          if (err.name === 'AbortError') {
            err.isTimeout = true;
            err.status = 504;
          }
          modelErr = err;
          if ([400, 401, 403, 429, 500, 503, 504].includes(err.status) || err.isTimeout) {
            throw err;
          }
        } finally {
          clearTimeout(timer);
        }
      }
      throw modelErr || new Error('Semua model AI Vision gagal merespons.');
    }, { extraKeys: activePool, requestId });

    return res.status(200).json({ success: true, analysis: analysisData, model });
  } catch (err) {
    return res.status(err.status || 500).json({
      success: false,
      code: err.code || 'VISION_ERROR',
      error: err.message || 'Layanan AI Vision gagal.'
    });
  }
};
