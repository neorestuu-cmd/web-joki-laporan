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
const TABLE = 'app_storage';
const ADMIN_EMAILS = new Set(['deva@admin.com', 'neo@admin.com', 'binar@admin.com']);

function sendJson(res, statusCode, data) {
  res.status(statusCode).json(data);
}

async function authenticated(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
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
    user,
    isAdmin: ADMIN_EMAILS.has(email) ||
      user.app_metadata?.role === 'admin' ||
      user.app_metadata?.role === 'superadmin'
  };
}

async function getStorageKey(key) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}?select=value&key=eq.${encodeURIComponent(key)}`, {
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
    }
  });
  if (!response.ok) return null;
  const rows = await response.json();
  return rows?.[0]?.value || null;
}

async function setStorageKey(key, value) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal'
    },
    body: JSON.stringify({ key, value })
  });
  return response.ok;
}

async function appendAuditLog(entry) {
  try {
    const existing = await getStorageKey('joki_audit_logs');
    const list = Array.isArray(existing) ? existing : [];
    list.unshift({
      id: 'log_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      createdAt: new Date().toISOString(),
      eventAction: String(entry.eventAction || 'activity').slice(0, 60),
      category: String(entry.category || 'general').slice(0, 30),
      severity: ['info', 'warning', 'danger'].includes(entry.severity) ? entry.severity : 'info',
      userId: String(entry.userId || '').slice(0, 80),
      email: String(entry.email || '').toLowerCase().slice(0, 120),
      ip: String(entry.ip || '').slice(0, 64),
      deviceId: String(entry.deviceId || '').slice(0, 80),
      page: String(entry.page || '').slice(0, 120),
      detail: String(entry.detail || '').slice(0, 500)
    });
    await setStorageKey('joki_audit_logs', list.slice(0, 600));
  } catch (err) {
    console.warn('[AuditLog Error]', err.message);
  }
}

function getClientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
}

module.exports = async function handler(req, res) {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return sendJson(res, 503, { success: false, error: 'Supabase belum dikonfigurasi.' });
  }

  const action = req.query.action || req.body?.action;

  // 1. PUBLIC: Check if device or account is blocked
  if (action === 'check-status') {
    try {
      const deviceId = String(req.query.deviceId || req.body?.deviceId || '').trim();
      const email = String(req.query.email || req.body?.email || '').trim().toLowerCase();
      const userId = String(req.query.userId || req.body?.userId || '').trim();

      const [blockedDevices, blockedUsers] = await Promise.all([
        getStorageKey('joki_blocked_devices').then(v => Array.isArray(v) ? v : []),
        getStorageKey('joki_blocked_users').then(v => Array.isArray(v) ? v : [])
      ]);

      const deviceBlocked = deviceId ? blockedDevices.find(d => d && d.deviceId === deviceId) : null;
      if (deviceBlocked) {
        return sendJson(res, 200, {
          success: true,
          blocked: true,
          type: 'device',
          reason: deviceBlocked.reason || 'Perangkat (HP) ini telah diblokir oleh Admin.'
        });
      }

      const userBlocked = blockedUsers.find(u => u && ((email && u.email === email) || (userId && u.userId === userId)));
      if (userBlocked) {
        return sendJson(res, 200, {
          success: true,
          blocked: true,
          type: 'account',
          reason: userBlocked.reason || 'Akun ini telah dinonaktifkan/diblokir oleh Admin.'
        });
      }

      return sendJson(res, 200, { success: true, blocked: false });
    } catch (err) {
      console.error('[Security Check Error]', err.message);
      return sendJson(res, 500, { success: false, error: err.message });
    }
  }

  // 2. USER AUTHENTICATED: Log device access
  if (action === 'log-device' && req.method === 'POST') {
    const actor = await authenticated(req);
    if (!actor) return sendJson(res, 401, { success: false, error: 'Login diperlukan.' });

    try {
      const { deviceId, deviceName, deviceType, browser, os, screen, brand, model, osVersion } = req.body || {};
      if (!deviceId) return sendJson(res, 400, { success: false, error: 'Device ID wajib disertakan.' });

      const [blockedDevices, blockedUsers, userDevices, usersList] = await Promise.all([
        getStorageKey('joki_blocked_devices').then(v => Array.isArray(v) ? v : []),
        getStorageKey('joki_blocked_users').then(v => Array.isArray(v) ? v : []),
        getStorageKey('joki_user_devices').then(v => Array.isArray(v) ? v : []),
        getStorageKey('joki_users').then(v => Array.isArray(v) ? v : [])
      ]);

      // Check if device or user is blocked
      const isDeviceBlocked = blockedDevices.some(d => d && d.deviceId === deviceId);
      const isUserBlocked = blockedUsers.some(u => u && (u.email === actor.email || u.userId === actor.id));

      if (isDeviceBlocked) {
        return sendJson(res, 403, {
          success: false,
          blocked: true,
          type: 'device',
          error: 'Perangkat (HP) ini telah diblokir oleh Admin.'
        });
      }
      if (isUserBlocked) {
        return sendJson(res, 403, {
          success: false,
          blocked: true,
          type: 'account',
          error: 'Akun Anda telah dinonaktifkan/diblokir oleh Admin.'
        });
      }

      // Update or insert device entry
      const now = new Date().toISOString();
      const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || '';
      const existingIdx = userDevices.findIndex(d => d && d.userId === actor.id && d.deviceId === deviceId);
      const deviceInfo = {
        userId: actor.id,
        userEmail: actor.email,
        deviceId,
        deviceName: deviceName || 'Perangkat Tidak Dikenal',
        deviceType: deviceType || 'hp',
        brand: brand || '',
        model: model || '',
        browser: browser || 'Unknown',
        os: os || 'Unknown',
        osVersion: osVersion || '',
        screen: screen || '',
        lastLogin: now,
        ip: clientIp
      };

      if (existingIdx >= 0) {
        userDevices[existingIdx] = { ...userDevices[existingIdx], ...deviceInfo };
      } else {
        userDevices.push(deviceInfo);
      }
      await setStorageKey('joki_user_devices', userDevices);

      // Sync into joki_users so it always has latest info
      const uIdx = usersList.findIndex(u => u && (u.id === actor.id || u.email === actor.email));
      const authUserMeta = actor.user?.user_metadata || {};
      const updatedUser = {
        id: actor.id,
        name: authUserMeta.name || actor.email.split('@')[0],
        email: actor.email,
        role: actor.isAdmin ? 'admin' : (authUserMeta.role || 'student'),
        plan: authUserMeta.plan || 'free',
        lastDevice: deviceInfo,
        lastLogin: now,
        createdAt: actor.user?.created_at || now,
        isBlocked: false
      };
      if (uIdx >= 0) {
        usersList[uIdx] = { ...usersList[uIdx], ...updatedUser };
      } else {
        usersList.push(updatedUser);
      }
      await setStorageKey('joki_users', usersList);

      return sendJson(res, 200, { success: true, blocked: false });
    } catch (err) {
      console.error('[Log Device Error]', err.message);
      return sendJson(res, 500, { success: false, error: err.message });
    }
  }

  // 2b. PUBLIC/AUTH: Log client activity for anti-fraud monitoring
  if (action === 'log-activity' && req.method === 'POST') {
    try {
      const actor = await authenticated(req);
      const body = req.body || {};
      await appendAuditLog({
        eventAction: body.eventAction || 'activity',
        category: body.category || 'general',
        severity: body.severity || 'info',
        userId: actor?.id || '',
        email: actor?.email || body.email || '',
        ip: getClientIp(req),
        deviceId: req.headers['x-device-id'] || body.deviceId || '',
        page: body.page || '',
        detail: body.detail || ''
      });
      return sendJson(res, 200, { success: true });
    } catch (err) {
      return sendJson(res, 500, { success: false, error: err.message });
    }
  }

  // ALL ACTIONS BELOW REQUIRE ADMIN ACCESS
  const actor = await authenticated(req);
  if (!actor || !actor.isAdmin) {
    return sendJson(res, 403, { success: false, error: 'Akses khusus Admin.' });
  }

  // 3. ADMIN: Get full users, devices, and blocked lists
  if (action === 'admin-data') {
    try {
      // 1. Fetch Supabase Auth users
      const authUsersRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
        headers: {
          apikey: SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
        }
      });
      const authUsersData = authUsersRes.ok ? await authUsersRes.json() : { users: [] };
      const rawAuthUsers = authUsersData.users || [];

      // 2. Fetch storage data
      const [blockedDevices, blockedUsers, userDevices, jokiUsers] = await Promise.all([
        getStorageKey('joki_blocked_devices').then(v => Array.isArray(v) ? v : []),
        getStorageKey('joki_blocked_users').then(v => Array.isArray(v) ? v : []),
        getStorageKey('joki_user_devices').then(v => Array.isArray(v) ? v : []),
        getStorageKey('joki_users').then(v => Array.isArray(v) ? v : [])
      ]);

      const blockedUserEmails = new Set(blockedUsers.map(u => String(u.email || '').toLowerCase()));
      const blockedUserIds = new Set(blockedUsers.map(u => u.userId || u.id));
      const blockedDeviceIds = new Set(blockedDevices.map(d => d.deviceId));

      // Combine users from Auth + jokiUsers
      const combinedUsersMap = new Map();

      // First add jokiUsers
      jokiUsers.forEach(u => {
        if (!u || !u.email) return;
        const email = u.email.toLowerCase();
        combinedUsersMap.set(email, {
          ...u,
          isBlocked: blockedUserEmails.has(email) || blockedUserIds.has(u.id) || Boolean(u.isBlocked)
        });
      });

      // Overlay with Supabase Auth users
      rawAuthUsers.forEach(u => {
        const email = String(u.email || '').toLowerCase();
        const existing = combinedUsersMap.get(email) || {};
        const meta = u.user_metadata || {};
        const appMeta = u.app_metadata || {};
        const isBannedInAuth = Boolean(u.banned_until && new Date(u.banned_until) > new Date());
        const isBlocked = isBannedInAuth || blockedUserEmails.has(email) || blockedUserIds.has(u.id);

        // Find devices for this user
        const devices = userDevices.filter(d => d && (d.userId === u.id || String(d.userEmail || '').toLowerCase() === email));
        devices.sort((a, b) => new Date(b.lastLogin || 0) - new Date(a.lastLogin || 0));
        const lastDevice = devices[0] || existing.lastDevice || null;

        combinedUsersMap.set(email, {
          id: u.id,
          name: meta.name || existing.name || email.split('@')[0],
          email,
          role: appMeta.role === 'superadmin'
            ? 'superadmin'
            : (ADMIN_EMAILS.has(email) || appMeta.role === 'admin' ? 'admin' : (meta.role || existing.role || 'student')),
          plan: meta.plan || existing.plan || 'free',
          revisions: meta.revisions || existing.revisions || 0,
          createdAt: u.created_at || existing.createdAt,
          lastSignInAt: u.last_sign_in_at || existing.lastLogin,
          isBlocked,
          bannedUntil: u.banned_until,
          lastDevice: lastDevice ? {
            ...lastDevice,
            isDeviceBlocked: blockedDeviceIds.has(lastDevice.deviceId)
          } : null,
          devices: devices.map(d => ({
            ...d,
            isDeviceBlocked: blockedDeviceIds.has(d.deviceId)
          }))
        });
      });

      const usersList = Array.from(combinedUsersMap.values());
      usersList.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

      return sendJson(res, 200, {
        success: true,
        users: usersList,
        blockedDevices,
        blockedUsers,
        userDevices
      });
    } catch (err) {
      console.error('[Admin Data Error]', err.message);
      return sendJson(res, 500, { success: false, error: err.message });
    }
  }

  // 4. ADMIN: Toggle block user account
  if (action === 'toggle-user-block' && req.method === 'POST') {
    try {
      const { userId, email, block, reason } = req.body || {};
      if (!userId && !email) {
        return sendJson(res, 400, { success: false, error: 'User ID atau email wajib disertakan.' });
      }

      const cleanEmail = String(email || '').trim().toLowerCase();
      if (ADMIN_EMAILS.has(cleanEmail)) {
        return sendJson(res, 400, { success: false, error: 'Akun Super Admin tidak dapat diblokir.' });
      }

      const [blockedUsers, jokiUsers] = await Promise.all([
        getStorageKey('joki_blocked_users').then(v => Array.isArray(v) ? v : []),
        getStorageKey('joki_users').then(v => Array.isArray(v) ? v : [])
      ]);

      let newBlockedUsers;
      if (block) {
        // Add to blocked users
        const exists = blockedUsers.some(u => (userId && u.userId === userId) || (cleanEmail && u.email === cleanEmail));
        if (!exists) {
          blockedUsers.push({
            userId,
            email: cleanEmail,
            reason: reason || 'Diblokir oleh administrator.',
            blockedAt: new Date().toISOString(),
            blockedBy: actor.email
          });
        }
        newBlockedUsers = blockedUsers;
      } else {
        // Remove from blocked users
        newBlockedUsers = blockedUsers.filter(u => !(
          (userId && u.userId === userId) || (cleanEmail && u.email === cleanEmail)
        ));
      }

      await setStorageKey('joki_blocked_users', newBlockedUsers);

      // Update joki_users
      const updatedJokiUsers = jokiUsers.map(u => {
        if ((userId && u.id === userId) || (cleanEmail && u.email === cleanEmail)) {
          return { ...u, isBlocked: Boolean(block) };
        }
        return u;
      });
      await setStorageKey('joki_users', updatedJokiUsers);

      // Also call Supabase Auth Admin API to update ban_duration if userId is provided
      if (userId) {
        try {
          await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
            method: 'PUT',
            headers: {
              apikey: SUPABASE_SERVICE_ROLE_KEY,
              Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              ban_duration: block ? '876000h' : 'none'
            })
          });
        } catch (authBanErr) {
          console.warn('[Supabase Auth Ban Error]', authBanErr.message);
        }
      }

      return sendJson(res, 200, {
        success: true,
        isBlocked: Boolean(block),
        message: block ? 'Akun berhasil diblokir.' : 'Blokir akun berhasil dibuka.'
      });
    } catch (err) {
      console.error('[Toggle User Block Error]', err.message);
      return sendJson(res, 500, { success: false, error: err.message });
    }
  }

  // 5. ADMIN: Toggle block device / phone
  if (action === 'toggle-device-block' && req.method === 'POST') {
    try {
      const { deviceId, deviceName, userEmail, block, reason } = req.body || {};
      if (!deviceId) {
        return sendJson(res, 400, { success: false, error: 'Device ID wajib disertakan.' });
      }

      const blockedDevices = await getStorageKey('joki_blocked_devices').then(v => Array.isArray(v) ? v : []);
      let newBlockedDevices;

      if (block) {
        const exists = blockedDevices.some(d => d && d.deviceId === deviceId);
        if (!exists) {
          blockedDevices.push({
            deviceId,
            deviceName: deviceName || 'Perangkat HP',
            userEmail: userEmail || '',
            reason: reason || 'Perangkat diblokir oleh administrator.',
            blockedAt: new Date().toISOString(),
            blockedBy: actor.email
          });
        }
        newBlockedDevices = blockedDevices;
      } else {
        newBlockedDevices = blockedDevices.filter(d => d && d.deviceId !== deviceId);
      }

      await setStorageKey('joki_blocked_devices', newBlockedDevices);

      await appendAuditLog({
        eventAction: block ? 'block_device' : 'unblock_device',
        category: 'security',
        severity: 'warning',
        userId: actor.id,
        email: actor.email,
        ip: getClientIp(req),
        deviceId,
        detail: `${block ? 'Memblokir' : 'Membuka blokir'} perangkat ${deviceName || deviceId} (${userEmail || '-'})`
      });

      return sendJson(res, 200, {
        success: true,
        isBlocked: Boolean(block),
        message: block ? 'Perangkat (HP) berhasil diblokir.' : 'Blokir perangkat (HP) berhasil dibuka.'
      });
    } catch (err) {
      console.error('[Toggle Device Block Error]', err.message);
      return sendJson(res, 500, { success: false, error: err.message });
    }
  }

  // 6. ADMIN: Get activity & anti-fraud audit logs
  if (action === 'get-audit-logs') {
    try {
      const logs = await getStorageKey('joki_audit_logs').then(v => Array.isArray(v) ? v : []);
      const today = new Date().toISOString().slice(0, 10);
      const summary = {
        total: logs.length,
        suspiciousCount: logs.filter(l => l.severity === 'danger').length,
        warningCount: logs.filter(l => l.severity === 'warning').length,
        todayCount: logs.filter(l => String(l.createdAt || '').startsWith(today)).length
      };
      return sendJson(res, 200, { success: true, logs, summary });
    } catch (err) {
      return sendJson(res, 500, { success: false, error: err.message });
    }
  }

  // 7. ADMIN: Create Super Admin / Admin account
  if (action === 'create-superadmin' && req.method === 'POST') {
    try {
      const { name, email: rawEmail, password, role: rawRole } = req.body || {};
      const email = String(rawEmail || '').trim().toLowerCase();
      const targetRole = rawRole === 'admin' ? 'admin' : 'superadmin';

      if (!name || !email || !password) {
        return sendJson(res, 400, { success: false, error: 'Nama, email, dan password wajib diisi.' });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return sendJson(res, 400, { success: false, error: 'Format email tidak valid.' });
      }
      if (String(password).length < 8) {
        return sendJson(res, 400, { success: false, error: 'Password Super Admin minimal 8 karakter.' });
      }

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
          user_metadata: { name: String(name).trim(), role: targetRole },
          app_metadata: { role: targetRole }
        })
      });
      const createData = await createRes.json().catch(() => ({}));
      if (!createRes.ok) {
        const msg = createData.msg || createData.message || createData.error_description || 'Gagal membuat akun Super Admin.';
        return sendJson(res, createRes.status, { success: false, error: msg });
      }

      // Sync to joki_users cache
      const jokiUsers = await getStorageKey('joki_users').then(v => Array.isArray(v) ? v : []);
      const newEntry = {
        id: createData.id,
        name: String(name).trim(),
        email,
        role: targetRole,
        plan: 'premium',
        createdAt: createData.created_at || new Date().toISOString(),
        createdBy: actor.email
      };
      const idx = jokiUsers.findIndex(u => String(u?.email || '').toLowerCase() === email);
      if (idx >= 0) jokiUsers[idx] = { ...jokiUsers[idx], ...newEntry };
      else jokiUsers.unshift(newEntry);
      await setStorageKey('joki_users', jokiUsers);

      await appendAuditLog({
        eventAction: 'create_superadmin',
        category: 'admin',
        severity: 'warning',
        userId: actor.id,
        email: actor.email,
        ip: getClientIp(req),
        detail: `Membuat akun ${targetRole.toUpperCase()} baru: ${email} (${String(name).trim()})`
      });

      return sendJson(res, 200, {
        success: true,
        user: newEntry,
        message: `Akun ${targetRole === 'superadmin' ? 'Super Admin' : 'Admin'} (${email}) berhasil dibuat dan langsung aktif.`
      });
    } catch (err) {
      console.error('[Create SuperAdmin Error]', err.message);
      return sendJson(res, 500, { success: false, error: err.message });
    }
  }

  // 8. ADMIN: Dynamic Gemini API Key Pool (get / add / toggle / delete / test)
  const maskKey = (k) => {
    const s = String(k || '').trim();
    if (s.length <= 10) return '****';
    return `${s.slice(0, 6)}••••${s.slice(-4)}`;
  };
  const getEnvKeyCount = () => [
    process.env.GEMINI_API_KEY_1,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3,
    process.env.GEMINI_API_KEY_4,
    process.env.GEMINI_API_KEY
  ].filter(Boolean).filter((k, i, a) => a.indexOf(k) === i).length;

  async function testSingleGeminiKey(apiKey) {
    const models = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.5-flash'];
    let lastErr = 'Gagal menghubungi Gemini';
    for (const model of models) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: 'Halo' }] }] })
        });
        const d = await r.json().catch(() => ({}));
        if (r.ok) return { ok: true, model };
        lastErr = d.error?.message || `HTTP ${r.status}`;
        if (String(lastErr).toLowerCase().includes('api key not valid') || String(lastErr).toLowerCase().includes('api_key_invalid')) {
          return { ok: false, error: lastErr };
        }
      } catch (e) {
        lastErr = e.message;
      }
    }
    return { ok: false, error: lastErr };
  }

  if (action === 'get-ai-keys') {
    const pool = await getStorageKey('joki_gemini_api_pool').then(v => Array.isArray(v) ? v : []);
    return sendJson(res, 200, {
      success: true,
      envCount: getEnvKeyCount(),
      keys: pool.map(k => ({
        id: k.id,
        label: k.label || 'API Key',
        maskedKey: maskKey(k.key),
        active: k.active !== false,
        addedAt: k.addedAt || '',
        addedBy: k.addedBy || '-'
      }))
    });
  }

  if (action === 'add-ai-key' && req.method === 'POST') {
    const { label, key, testFirst } = req.body || {};
    const cleanKey = String(key || '').trim();
    if (cleanKey.length < 15) {
      return sendJson(res, 400, { success: false, error: 'Format API Key Gemini tidak valid.' });
    }
    if (testFirst !== false) {
      const check = await testSingleGeminiKey(cleanKey);
      if (!check.ok) {
        return sendJson(res, 400, { success: false, error: `Tes API Key gagal: ${check.error}` });
      }
    }
    const pool = await getStorageKey('joki_gemini_api_pool').then(v => Array.isArray(v) ? v : []);
    if (pool.some(item => item && item.key === cleanKey)) {
      return sendJson(res, 409, { success: false, error: 'API Key ini sudah ada di dalam pool.' });
    }
    pool.unshift({
      id: 'gkey_' + Date.now(),
      label: String(label || `Key Dashboard #${pool.length + 1}`).trim().slice(0, 60),
      key: cleanKey,
      active: true,
      addedAt: new Date().toISOString(),
      addedBy: actor.email
    });
    await setStorageKey('joki_gemini_api_pool', pool);
    if (global.__geminiPoolCache) global.__geminiPoolCache.ts = 0;

    await appendAuditLog({
      eventAction: 'add_gemini_key',
      category: 'admin',
      severity: 'warning',
      userId: actor.id,
      email: actor.email,
      ip: getClientIp(req),
      detail: `Menambahkan Gemini API Key baru (${maskKey(cleanKey)})`
    });
    return sendJson(res, 200, { success: true, message: 'API Key Gemini berhasil ditambahkan ke pool & langsung aktif!' });
  }

  if (action === 'toggle-ai-key' && req.method === 'POST') {
    const { id, active } = req.body || {};
    const pool = await getStorageKey('joki_gemini_api_pool').then(v => Array.isArray(v) ? v : []);
    const updated = pool.map(item => item && item.id === id ? { ...item, active: Boolean(active) } : item);
    await setStorageKey('joki_gemini_api_pool', updated);
    if (global.__geminiPoolCache) global.__geminiPoolCache.ts = 0;
    return sendJson(res, 200, { success: true, message: active ? 'API Key diaktifkan.' : 'API Key dinonaktifkan.' });
  }

  if (action === 'delete-ai-key' && req.method === 'POST') {
    const { id } = req.body || {};
    const pool = await getStorageKey('joki_gemini_api_pool').then(v => Array.isArray(v) ? v : []);
    const target = pool.find(item => item && item.id === id);
    const updated = pool.filter(item => item && item.id !== id);
    await setStorageKey('joki_gemini_api_pool', updated);
    if (global.__geminiPoolCache) global.__geminiPoolCache.ts = 0;
    await appendAuditLog({
      eventAction: 'delete_gemini_key',
      category: 'admin',
      severity: 'warning',
      userId: actor.id,
      email: actor.email,
      ip: getClientIp(req),
      detail: `Menghapus Gemini API Key (${target ? maskKey(target.key) : id})`
    });
    return sendJson(res, 200, { success: true, message: 'API Key dihapus dari pool.' });
  }

  if (action === 'test-ai-key' && req.method === 'POST') {
    const { id, key } = req.body || {};
    let targetKey = String(key || '').trim();
    if (!targetKey && id) {
      const pool = await getStorageKey('joki_gemini_api_pool').then(v => Array.isArray(v) ? v : []);
      targetKey = pool.find(item => item && item.id === id)?.key || '';
    }
    if (!targetKey) return sendJson(res, 400, { success: false, error: 'API Key tidak ditemukan.' });
    const check = await testSingleGeminiKey(targetKey);
    return sendJson(res, check.ok ? 200 : 400, check.ok
      ? { success: true, message: `Koneksi berhasil (${check.model})` }
      : { success: false, error: check.error });
  }

  return sendJson(res, 400, { success: false, error: 'Action tidak dikenal.' });
};
