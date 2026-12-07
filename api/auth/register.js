if (!process.env.SUPABASE_URL) {
  try {
    const fs = require('fs');
    const path = require('path');
    const envPath = path.join(process.cwd(), '.env');
    if (fs.existsSync(envPath)) {
      fs.readFileSync(envPath, 'utf8').split(/\r?\n/).forEach(line => {
        const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
        if (match && !process.env[match[1]]) {
          process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
        }
      });
    }
  } catch (e) {}
}

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function sendJson(res, statusCode, data) {
  res.status(statusCode).json(data);
}

function isDuplicateEmailError(status, payload) {
  const message = String(payload?.msg || payload?.message || payload?.error_description || '').toLowerCase();
  return /already\s+(been\s+)?registered|already\s+exists|user\s+exists|user.*email.*registered|email.*registered|email\s+(already\s+)?exists|duplicate key|duplicate email/.test(message);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { success: false, error: 'Method tidak didukung.' });
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return sendJson(res, 503, { success: false, error: 'Supabase belum dikonfigurasi.' });
  }

  try {
    const { name, email: rawEmail, password } = req.body || {};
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

    // Check if device or email is blocked
    const storageRes = await fetch(`${SUPABASE_URL}/rest/v1/app_storage?select=key,value&key=in.(joki_blocked_devices,joki_blocked_users)`, {
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
      }
    });
    if (storageRes.ok) {
      const rows = await storageRes.json();
      const blockedDevices = rows.find(r => r.key === 'joki_blocked_devices')?.value || [];
      const blockedUsers = rows.find(r => r.key === 'joki_blocked_users')?.value || [];
      
      const reqDeviceId = String(req.headers['x-device-id'] || req.body?.deviceId || '').trim();
      if (reqDeviceId && blockedDevices.some(d => d && d.deviceId === reqDeviceId)) {
        return sendJson(res, 403, { success: false, error: 'Perangkat (HP) ini telah diblokir oleh Admin. Tidak dapat mendaftar akun baru.' });
      }
      if (blockedUsers.some(u => u && (u.email === email))) {
        return sendJson(res, 403, { success: false, error: 'Akun dengan email ini telah diblokir oleh Admin.' });
      }
    }

    // Create user via Supabase Admin API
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

    // Login immediately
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
      return sendJson(res, 200, { success: true, needsLogin: true, message: 'Akun berhasil dibuat. Silakan login.' });
    }

    return sendJson(res, 200, { success: true, session: loginData });
  } catch (err) {
    console.error('[Register Error]', err.message);
    return sendJson(res, 500, { success: false, error: 'Terjadi kesalahan saat mendaftar.' });
  }
};
