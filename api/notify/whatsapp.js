/**
 * api/notify/whatsapp.js
 * Vercel Serverless Function — Kirim notifikasi WA otomatis via Fonnte API
 *
 * POST /api/notify/whatsapp
 * Body: { orderId, status, clientWa, clientName, plan, note? }
 *
 * Env var yang dibutuhkan:
 *   FONNTE_TOKEN  — dari dashboard fonnte.com (gratis)
 *   ADMIN_WA_NUMBER — nomor WA admin (opsional, default 6287758175436)
 */

const FONNTE_TOKEN = process.env.FONNTE_TOKEN || '';
const ADMIN_WA     = process.env.ADMIN_WA_NUMBER || '6287758175436';
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const ADMIN_EMAILS = new Set(['deva@admin.com', 'neo@admin.com', 'binar@admin.com']);

async function requireAdmin(req) {
  const header = req.headers.authorization || '';
  const accessToken = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!accessToken || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return false;
  const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${accessToken}`
    }
  });
  if (!response.ok) return false;
  const user = await response.json();
  const email = String(user.email || '').toLowerCase();
  return ADMIN_EMAILS.has(email) || user.app_metadata?.role === 'admin' || user.app_metadata?.role === 'superadmin';
}

// ─── Teks pesan per status ────────────────────────────────────────────────────
function buildMessage(status, data) {
  const { orderId, clientName, plan, note } = data;
  const planLabel = {
    pro:     'Pro (Rp 30.000)',
    premium: 'Premium AI (Rp 50.000)',
    basic:   'Basic (Gratis)',
    free:    'Basic (Gratis)'
  }[plan] || plan;

  const resultUrl = `/result.html?id=${encodeURIComponent(orderId)}`;

  if (status === 'paid') {
    return (
      `✅ *Pembayaran Dikonfirmasi!*\n\n` +
      `Halo ${clientName || 'Kak'} 👋\n\n` +
      `Pembayaran laporan PKL kamu sudah *dikonfirmasi* oleh admin JokiLaporan.id!\n\n` +
      `📋 *Detail Pesanan:*\n` +
      `• ID: \`${orderId}\`\n` +
      `• Paket: *${planLabel}*\n` +
      `• Status: ✅ Lunas & Aktif\n\n` +
      `🎉 Kamu sekarang bisa *mengunduh file Word (.DOCX) & PDF bersih* tanpa watermark!\n\n` +
      `👉 Klik link ini:\n${resultUrl}\n\n` +
      `Terima kasih sudah mempercayakan laporan PKL kamu ke JokiLaporan.id 🙏\n` +
      `_Tim JokiLaporan.id_`
    );
  }

  if (status === 'rejected') {
    const reason = note || 'Bukti transfer tidak valid atau nominal tidak sesuai.';
    return (
      `❌ *Pembayaran Belum Dapat Disetujui*\n\n` +
      `Halo ${clientName || 'Kak'} 👋\n\n` +
      `Maaf, pembayaran pesanan laporan PKL kamu belum dapat disetujui.\n\n` +
      `📋 *Detail:*\n` +
      `• ID: \`${orderId}\`\n` +
      `• Paket: *${planLabel}*\n\n` +
      `📝 *Catatan Admin:*\n${reason}\n\n` +
      `Silakan hubungi admin kami melalui WhatsApp untuk bantuan:\n` +
      `👉 wa.me/${ADMIN_WA}\n\n` +
      `_Tim JokiLaporan.id_`
    );
  }

  return (
    `⏳ *Status Pesanan Diperbarui*\n\n` +
    `Halo ${clientName || 'Kak'}, status pesanan \`${orderId}\` berubah ke: *${status}*.\n\n` +
    `_Tim JokiLaporan.id_`
  );
}

// ─── Handler ─────────────────────────────────────────────────────────────────
module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', 'https://jokilaporan-mobile.vercel.app');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();

  if (!(await requireAdmin(req))) {
    return res.status(403).json({ ok: false, error: 'Akses admin diperlukan.' });
  }

  if (req.method === 'GET') {
    const { action } = req.query || {};
    const token = FONNTE_TOKEN;
    if (!token) return res.status(200).json({ ok: false, reason: 'No token configured' });

    if (action === 'qr') {
      try {
        const qrRes = await fetch('https://api.fonnte.com/qr', {
          method: 'POST',
          headers: { 'Authorization': token }
        });
        const qrData = await qrRes.json();
        return res.status(200).json(qrData);
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    }

    if (action === 'status') {
      try {
        const sRes = await fetch('https://api.fonnte.com/device', {
          method: 'POST',
          headers: { 'Authorization': token }
        });
        const sData = await sRes.json();
        return res.status(200).json(sData);
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    }

    return res.status(400).json({ error: 'Unknown action' });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const body = req.body || {};
    const { orderId, status, clientWa, clientName, plan, note } = body;
    const token = FONNTE_TOKEN;

    // Kalau token belum di-set, skip tanpa error (soft fail)
    if (!token) {
      console.warn('[notify/wa] FONNTE_TOKEN not set — skipping automated notification');
      return res.status(200).json({ ok: false, skipped: true, reason: 'FONNTE_TOKEN not configured' });
    }

    if (!orderId || !status) {
      return res.status(400).json({ error: 'orderId and status are required' });
    }

    if (!clientWa) {
      console.warn('[notify/wa] No clientWa — skipping');
      return res.status(200).json({ ok: false, skipped: true, reason: 'No WA number provided' });
    }

    // Normalisasi nomor: hapus non-digit, ganti awalan 0 → 62
    const waNumber = clientWa.replace(/\D/g, '').replace(/^0/, '62');
    if (waNumber.length < 10) {
      return res.status(400).json({ error: 'Invalid WA number format' });
    }

    const message = buildMessage(status, { orderId, clientName, plan, note });

    // Kirim via Fonnte REST API
    const fRes = await fetch('https://api.fonnte.com/send', {
      method: 'POST',
      headers: {
        'Authorization': token,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        target: waNumber,
        message,
        countryCode: '62',
        delay: 1,
        schedule: 0,
        typing: false
      })
    });

    const result = await fRes.json();

    if (!fRes.ok || result.status === false) {
      console.error('[notify/wa] Fonnte error:', result);
      return res.status(500).json({ ok: false, error: result.reason || result.message || 'Fonnte error' });
    }

    console.log(`[notify/wa] ✅ Sent to ${waNumber} | order=${orderId} | status=${status}`);
    return res.status(200).json({ ok: true, target: waNumber, orderId, status });

  } catch (err) {
    console.error('[notify/wa] Unhandled error:', err);
    return res.status(500).json({ ok: false, error: err.message });
  }
}
