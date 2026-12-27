/**
 * JokiLaporan.id — Core App Module (app.js)
 * Handles: Auth, Notifications, Orders, Utilities
 */

const APP = (() => {
  // ==================== CONSTANTS ====================
  const KEYS = {
    users: 'joki_users',
    currentUser: 'joki_current_user',
    authSession: 'joki_supabase_session',
    orders: 'joki_orders',
    formData: 'joki_form_data',
    draftData: 'joki_draft_',
    plan: 'joki_selected_plan',
    rewardTokens: 'joki_reward_tokens',
    blockedDevices: 'joki_blocked_devices',
    blockedUsers: 'joki_blocked_users',
    userDevices: 'joki_user_devices'
  };

  const PLANS = (typeof PACKAGES !== 'undefined') ? {
    free: { ...PACKAGES.basic, maxReports: PACKAGES.basic.reportLimit, rewardRequired: true },
    basic: { ...PACKAGES.basic, maxReports: PACKAGES.basic.reportLimit, rewardRequired: true },
    pro: { ...PACKAGES.pro, maxReports: PACKAGES.pro.reportLimit, rewardRequired: false },
    premium: { ...PACKAGES.premium, maxReports: PACKAGES.premium.reportLimit, rewardRequired: false }
  } : {
    free: {
      id: 'free', name: 'Basic', price: 0, priceStr: 'Gratis',
      maxReports: 1, maxActivities: 10, maxPhotos: 20,
      canDocx: false, canPdfNoWatermark: false, revisions: 0,
      hasAi: false,
      rewardRequired: true
    },
    basic: {
      id: 'basic', name: 'Basic', price: 0, priceStr: 'Gratis',
      maxReports: 1, maxActivities: 10, maxPhotos: 20,
      canDocx: false, canPdfNoWatermark: false, revisions: 0,
      hasAi: false,
      rewardRequired: true
    },
    pro: {
      id: 'pro', name: 'Pro', price: 30000, priceStr: 'Rp 30.000',
      maxReports: 1, maxActivities: 50, maxPhotos: 100,
      canDocx: true, canPdfNoWatermark: true, revisions: 5,
      hasAi: false,
      rewardRequired: false
    },
    premium: {
      id: 'premium', name: 'Premium (AI-Assisted)', price: 50000, priceStr: 'Rp 50.000',
      maxReports: 3, maxActivities: -1, maxPhotos: -1,
      canDocx: true, canPdfNoWatermark: true, revisions: 10,
      hasAi: true,
      rewardRequired: false
    }
  };

  const SUPABASE_URL = 'https://yylmssucqswwmhpgyuhc.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_RqwU3bqCwGqNA6oAvb8EgQ_j0HQxpFW';
  const ADMIN_EMAILS = new Set([
    'deva@admin.com',
    'neo@admin.com',
    'binar@admin.com'
  ]);

  function isAdminUser(user) {
    const email = String(user?.email || '').trim().toLowerCase();
    return user?.role === 'admin' || user?.role === 'superadmin' || ADMIN_EMAILS.has(email);
  }

  // ==================== STORAGE HELPERS ====================
  const storage = {
    get: (key) => {
      try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
    },
    set: (key, val) => {
      try {
        const serialized = JSON.stringify(val);
        localStorage.setItem(key, serialized);
        remoteStorage.queue(key, val);
        // Sync per-user ke Supabase (cross-device)
        if (typeof userSync !== 'undefined') userSync.queue(key, val);
        return true;
      } catch { return false; }
    },
    remove: (key) => {
      localStorage.removeItem(key);
      remoteStorage.queue(key, null);
      // Hapus dari Supabase per-user juga
      if (typeof userSync !== 'undefined') userSync.queue(key, null);
    }
  };

  // ==================== PER-USER CROSS-DEVICE SYNC ====================
  // Data user disimpan ke Supabase per-akun, bukan shared storage.
  // Polling setiap 15 detik mendeteksi perubahan dari device lain.
  const userSync = (() => {
    const USER_SYNC_ENDPOINT = '/api/user-storage';
    const SYNC_INTERVAL_MS = 15000; // 15 detik
    const SYNC_KEY_PREFIX = 'joki_';
    let lastSyncedAt = null;  // ISO timestamp sync terakhir
    let syncTimer = null;
    let pushTimer = null;
    const pendingPush = new Map();
    let isConfigured = false;

    // Key data per-user yang harus di-sync antar device
    const SYNC_KEYS = new Set([
      'joki_orders',
      'joki_form_data',
      'joki_selected_plan',
      'joki_reward_tokens',
      'joki_payment_orders',
      'joki_wizard_autosave',
    ]);
    const SYNC_PREFIXES = ['joki_draft_', 'joki_form_'];

    function isSyncKey(key) {
      if (SYNC_KEYS.has(key)) return true;
      return SYNC_PREFIXES.some(p => key.startsWith(p));
    }

    function authHeaders() {
      try {
        const session = JSON.parse(localStorage.getItem(KEYS.authSession) || 'null');
        return session?.access_token
          ? { Authorization: `Bearer ${session.access_token}` }
          : {};
      } catch { return {}; }
    }

    // Ambil semua data user dari server → masukkan ke localStorage
    async function hydrate() {
      const headers = authHeaders();
      if (!headers.Authorization) return;
      try {
        const res = await fetch(USER_SYNC_ENDPOINT, { headers });
        if (!res.ok) return;
        const payload = await res.json();
        if (!Array.isArray(payload.data)) return;
        payload.data.forEach(({ key, value, updated_at }) => {
          if (key && value !== null && value !== undefined) {
            localStorage.setItem(key, JSON.stringify(value));
          }
          if (updated_at && (!lastSyncedAt || updated_at > lastSyncedAt)) {
            lastSyncedAt = updated_at;
          }
        });
        window.dispatchEvent(new CustomEvent('usersync-hydrated'));
        console.log('[UserSync] Data berhasil dimuat dari server.');
      } catch (err) {
        console.warn('[UserSync] Gagal hydrate:', err.message);
      }
    }

    // Poll perubahan dari device lain sejak lastSyncedAt
    async function poll() {
      const headers = authHeaders();
      if (!headers.Authorization) return;
      try {
        const url = lastSyncedAt
          ? `${USER_SYNC_ENDPOINT}?since=${encodeURIComponent(lastSyncedAt)}`
          : USER_SYNC_ENDPOINT;
        const res = await fetch(url, { headers });
        if (!res.ok) return;
        const payload = await res.json();
        if (!Array.isArray(payload.data) || payload.data.length === 0) return;

        let hasChanges = false;
        payload.data.forEach(({ key, value, updated_at }) => {
          // Hanya terapkan jika beda dari local (hindari loop)
          const localRaw = localStorage.getItem(key);
          const remoteRaw = JSON.stringify(value);
          if (localRaw !== remoteRaw) {
            if (value !== null && value !== undefined) {
              localStorage.setItem(key, remoteRaw);
            } else {
              localStorage.removeItem(key);
            }
            hasChanges = true;
          }
          if (updated_at && (!lastSyncedAt || updated_at > lastSyncedAt)) {
            lastSyncedAt = updated_at;
          }
        });

        if (hasChanges) {
          console.log('[UserSync] Perubahan dari device lain diterima.');
          window.dispatchEvent(new CustomEvent('usersync-updated'));
        }
      } catch (err) {
        console.warn('[UserSync] Poll gagal:', err.message);
      }
    }

    // Kirim perubahan ke server (debounced 300ms)
    function queue(key, value) {
      if (!isConfigured || !key.startsWith(SYNC_KEY_PREFIX)) return;
      if (!isSyncKey(key)) return;
      pendingPush.set(key, value);
      clearTimeout(pushTimer);
      pushTimer = setTimeout(flush, 300);
    }

    async function flush() {
      const headers = authHeaders();
      if (!headers.Authorization) return;
      const entries = Array.from(pendingPush.entries());
      pendingPush.clear();
      for (const [key, value] of entries) {
        try {
          await fetch(USER_SYNC_ENDPOINT, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', ...headers },
            body: JSON.stringify({ key, value: value === null ? null : value })
          });
        } catch (err) {
          console.warn(`[UserSync] Gagal push ${key}:`, err.message);
        }
      }
    }

    function startPolling() {
      clearInterval(syncTimer);
      syncTimer = setInterval(poll, SYNC_INTERVAL_MS);
    }

    function stopPolling() {
      clearInterval(syncTimer);
      syncTimer = null;
    }

    async function init() {
      isConfigured = true;
      await hydrate();
      startPolling();
    }

    // Stop polling saat tab tidak aktif (hemat resource)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopPolling();
      else { poll(); startPolling(); }
    });

    return { init, queue, hydrate, flush };
  })();

  // Legacy remoteStorage (untuk backwards compat admin shared storage)
  const remoteStorage = (() => {
    const prefix = 'joki_';
    let configured = false;
    let timer = null;
    const pending = new Map();

    function queue(key, value) {
      if (!configured || !key.startsWith(prefix)) return;
      pending.set(key, value);
      clearTimeout(timer);
      timer = setTimeout(flush, 250);
    }

    async function flush() {
      const entries = Array.from(pending.entries());
      pending.clear();
      for (const [key, value] of entries) {
        try {
          const response = await fetch('/api/storage', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              ...authHeaders()
            },
            body: JSON.stringify({ key, value })
          });
          if (!response.ok) {
            console.warn(`[Supabase] Gagal menyimpan ${key}: HTTP ${response.status}`);
          }
        } catch (error) {
          console.warn('[Supabase] Sinkronisasi tertunda:', error.message);
        }
      }
    }

    function authHeaders() {
      try {
        const session = JSON.parse(localStorage.getItem(KEYS.authSession) || 'null');
        return session?.access_token
          ? { Authorization: `Bearer ${session.access_token}` }
          : {};
      } catch {
        return {};
      }
    }

    async function hydrate() {
      try {
        const response = await fetch('/api/storage', { headers: authHeaders() });
        if (response.status === 404 || response.status === 503) return;
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json();
        if (!Array.isArray(payload.data)) return;
        payload.data.forEach(({ key, value }) => {
          if (key.startsWith(prefix) && value !== null) {
            localStorage.setItem(key, JSON.stringify(value));
          }
        });
        window.dispatchEvent(new CustomEvent('supabase-hydrated'));
      } catch (error) {
        console.warn('[Supabase] Data remote belum dapat dimuat:', error.message);
      }
    }

    function init() {
      configured = true;
      hydrate();
    }

    return { init, queue };
  })();

  remoteStorage.init();
  // ==================== DEVICE DETECTION & SECURITY ====================
  const device = {
    getDeviceId() {
      let id = '';
      try {
        id = localStorage.getItem('joki_device_id') || '';
        if (!id) {
          const m = document.cookie.match(/joki_device_id=([^;]+)/);
          if (m) id = decodeURIComponent(m[1]);
        }
      } catch (e) { }

      if (!id) {
        const nav = window.navigator || {};
        const screen = window.screen || {};
        const seed = [
          nav.userAgent || '',
          nav.language || '',
          (screen.width || 0) + 'x' + (screen.height || 0),
          screen.colorDepth || '',
          new Date().getTimezoneOffset(),
          Math.random().toString(36).substring(2, 9),
          Date.now()
        ].join('|');

        let hash = 0;
        for (let i = 0; i < seed.length; i++) {
          hash = ((hash << 5) - hash) + seed.charCodeAt(i);
          hash |= 0;
        }
        id = 'dev_' + Math.abs(hash).toString(36) + '_' + Math.random().toString(36).substring(2, 8);
        try {
          localStorage.setItem('joki_device_id', id);
          document.cookie = `joki_device_id=${id};path=/;max-age=315360000;SameSite=Lax`;
        } catch (e) { }
      }
      return id;
    },

    getDeviceInfo() {
      const ua = navigator.userAgent || '';
      const screen = window.screen || {};
      const width = window.innerWidth || screen.width || 0;
      const height = window.innerHeight || screen.height || 0;

      let os = 'Unknown OS';
      let osVersion = '';
      let deviceName = 'Perangkat Komputer';
      let deviceType = 'desktop';
      let brand = '';
      let model = '';

      const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
      const isMobileScreen = width <= 768;

      // ──────────── iOS / iPadOS ────────────
      if (/iPhone/i.test(ua)) {
        deviceType = 'hp';
        brand = 'Apple';
        const iosMatch = ua.match(/OS (\d+[_.]\d+(?:[_.]\d+)?)/);
        osVersion = iosMatch ? iosMatch[1].replace(/_/g, '.') : '';
        os = `iOS ${osVersion}`.trim();

        // Perkiraan model iPhone dari versi iOS
        const maj = parseInt(osVersion) || 0;
        if (maj >= 18) model = 'iPhone 16 Series';
        else if (maj >= 17) model = 'iPhone 15 Series';
        else if (maj >= 16) model = 'iPhone 14 Series';
        else if (maj >= 15) model = 'iPhone 13 Series';
        else if (maj >= 14) model = 'iPhone 12 Series';
        else model = 'iPhone';

        deviceName = `📱 Apple ${model} (${os})`;

        // ──────────── iPad ────────────
      } else if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) {
        deviceType = 'tablet';
        brand = 'Apple';
        const iosMatch = ua.match(/OS (\d+[_.]\d+)/);
        osVersion = iosMatch ? iosMatch[1].replace('_', '.') : '';
        os = `iPadOS ${osVersion}`.trim();
        deviceName = `📱 Apple iPad (${os})`;

        // ──────────── Android ────────────
      } else if (/Android/i.test(ua)) {
        deviceType = isMobileScreen || isMobileUA ? 'hp' : 'tablet';
        const andMatch = ua.match(/Android\s+([0-9.]+)/i);
        osVersion = andMatch ? andMatch[1] : '';
        os = `Android ${osVersion}`.trim();

        // ── Ekstrak nama model dari Build (paling akurat) ──
        // Contoh UA: "... (Linux; Android 13; SM-A546E Build/TP1A..."
        const buildMatch = ua.match(/;\s*([^;)]+?)\s*(?:Build|build)\//);
        const rawModel = buildMatch ? buildMatch[1].trim() : '';

        // ── Samsung ──
        if (/Samsung|SM-[A-Z][0-9A-Z]+/i.test(ua)) {
          brand = 'Samsung';
          const smMatch = ua.match(/SM-([A-Z][0-9A-Z]+)/i);
          const smCode = smMatch ? smMatch[1].toUpperCase() : '';
          // Mapping kode → nama produk Samsung
          const samsungMap = {
            A: 'Galaxy A', S: 'Galaxy S', M: 'Galaxy M', F: 'Galaxy F',
            J: 'Galaxy J', G: 'Galaxy', N: 'Galaxy Note', X: 'Galaxy X'
          };
          const series = samsungMap[smCode[0]] || 'Galaxy';
          const num = smCode.replace(/^[A-Z]/, '').replace(/[A-Z]+$/, '');
          model = smCode ? `${series}${num ? ' ' + num : ''} (${smCode})` : (rawModel || 'Galaxy');
          deviceName = `📱 Samsung ${model} · Android ${osVersion}`;

          // ── Xiaomi / Redmi / POCO ──
        } else if (/Redmi|POCO|Xiaomi|HM\s|MI\s|Mi\s[0-9]/i.test(ua)) {
          brand = 'Xiaomi';
          if (/POCO/i.test(ua)) brand = 'POCO';
          else if (/Redmi/i.test(ua)) brand = 'Redmi';
          // Coba ekstrak nama model langsung
          const xiaoModel = ua.match(/(Redmi\s+\w+\s*\w*|POCO\s+\w+\s*\w*|Xiaomi\s+\w+\s*\w*|MI\s+\w+)/i);
          model = xiaoModel ? xiaoModel[1].trim() : (rawModel || brand);
          deviceName = `📱 ${model} · Android ${osVersion}`;

          // ── OPPO / OnePlus / Realme ──
        } else if (/CPH[0-9]+|RMX[0-9]+|OPPO|OnePlus|EB[0-9]/i.test(ua)) {
          if (/Realme|RMX/i.test(ua)) { brand = 'Realme'; }
          else if (/OnePlus/i.test(ua)) { brand = 'OnePlus'; }
          else { brand = 'OPPO'; }
          const opModel = ua.match(/(Realme\s*\w+|OnePlus\s*\w+|OPPO\s*\w+|CPH[0-9A-Z]+|RMX[0-9A-Z]+)/i);
          model = opModel ? opModel[1].trim() : (rawModel || brand);
          deviceName = `📱 ${model} · Android ${osVersion}`;

          // ── Vivo ──
        } else if (/vivo|V[0-9]{4}[A-Z]*/i.test(ua)) {
          brand = 'Vivo';
          const vivoModel = ua.match(/(vivo\s*\w+|V[0-9]{4}[A-Z]*)/i);
          model = vivoModel ? vivoModel[1].trim() : (rawModel || 'Vivo');
          deviceName = `📱 ${model} · Android ${osVersion}`;

          // ── Infinix ──
        } else if (/Infinix|X[0-9]{3,4}[A-Z]*/i.test(ua)) {
          brand = 'Infinix';
          const infModel = ua.match(/(Infinix\s*\w+|X[0-9]{3,4}[A-Z]*)/i);
          model = infModel ? infModel[1].trim() : (rawModel || 'Infinix');
          deviceName = `📱 ${model} · Android ${osVersion}`;

          // ── TECNO ──
        } else if (/TECNO|Tecno/i.test(ua)) {
          brand = 'TECNO';
          const tecModel = ua.match(/(TECNO\s*\w+)/i);
          model = tecModel ? tecModel[1].trim() : (rawModel || 'TECNO');
          deviceName = `📱 ${model} · Android ${osVersion}`;

          // ── Google Pixel ──
        } else if (/Pixel\s*[0-9a-z]/i.test(ua)) {
          brand = 'Google';
          const pxModel = ua.match(/(Pixel\s+[0-9]+[a-z\s]*)/i);
          model = pxModel ? pxModel[1].trim() : (rawModel || 'Pixel');
          deviceName = `📱 Google ${model} · Android ${osVersion}`;

          // ── Huawei / Honor ──
        } else if (/Huawei|HUAWEI|Honor|ELS-|CLT-|VOG-/i.test(ua)) {
          if (/Honor/i.test(ua)) { brand = 'Honor'; }
          else { brand = 'Huawei'; }
          const hwModel = ua.match(/(Huawei\s*\w+|Honor\s*\w+|ELS-[A-Z0-9]+|CLT-[A-Z0-9]+)/i);
          model = hwModel ? hwModel[1].trim() : (rawModel || brand);
          deviceName = `📱 ${model} · Android ${osVersion}`;

          // ── Asus / ROG ──
        } else if (/Asus|ASUS|ROG Phone/i.test(ua)) {
          brand = /ROG/i.test(ua) ? 'ASUS ROG' : 'ASUS';
          const asusModel = ua.match(/(ROG\s+Phone\s*[0-9]+|ZenFone\s*[0-9]+|ASUS_[A-Z0-9]+)/i);
          model = asusModel ? asusModel[1].trim() : (rawModel || brand);
          deviceName = `📱 ${model} · Android ${osVersion}`;

          // ── Motorola ──
        } else if (/Moto[^r]|Motorola|XT[0-9]{4}/i.test(ua)) {
          brand = 'Motorola';
          const motoModel = ua.match(/(Moto\s*[A-Z0-9]+(?:\s+\w+)*|XT[0-9]{4})/i);
          model = motoModel ? motoModel[1].trim() : (rawModel || 'Moto');
          deviceName = `📱 Motorola ${model} · Android ${osVersion}`;

          // ── Nokia ──
        } else if (/Nokia/i.test(ua)) {
          brand = 'Nokia';
          const nokModel = ua.match(/(Nokia\s*[A-Z0-9.]+)/i);
          model = nokModel ? nokModel[1].trim() : (rawModel || 'Nokia');
          deviceName = `📱 ${model} · Android ${osVersion}`;

          // ── Generic dengan rawModel ──
        } else {
          brand = 'Android';
          model = rawModel || 'HP Android';
          deviceName = `📱 ${model} · Android ${osVersion}`;
        }

        // ──────────── Windows ────────────
      } else if (/Windows NT/i.test(ua)) {
        deviceType = 'desktop';
        brand = 'PC/Laptop';
        const ntMatch = ua.match(/Windows NT ([0-9.]+)/);
        const ntVer = ntMatch ? parseFloat(ntMatch[1]) : 0;
        if (ntVer >= 10.0) {
          // NT 10.0 bisa Windows 10 atau 11 — cek via userAgentData bila ada
          const winBuild = ua.match(/Windows NT 10\.0.*?;\s*(Win64|WOW64)/i);
          osVersion = ntVer >= 10.0 ? '10/11' : ntVer.toString();
          os = `Windows ${osVersion}`;
        } else if (ntVer >= 6.3) { os = 'Windows 8.1'; osVersion = '8.1'; }
        else if (ntVer >= 6.2) { os = 'Windows 8'; osVersion = '8'; }
        else if (ntVer >= 6.1) { os = 'Windows 7'; osVersion = '7'; }
        else { os = `Windows (NT ${ntVer})`; osVersion = String(ntVer); }
        // Coba deteksi merek laptop dari UA (opsional, jarang ada)
        deviceName = `💻 ${os}`;

        // ──────────── macOS ────────────
      } else if (/Macintosh|Mac OS X/i.test(ua)) {
        deviceType = 'desktop';
        brand = 'Apple';
        const macMatch = ua.match(/Mac OS X ([0-9_]+)/);
        osVersion = macMatch ? macMatch[1].replace(/_/g, '.') : '';
        os = `macOS ${osVersion}`.trim();
        deviceName = `💻 Apple Mac (${os})`;

        // ──────────── Linux ────────────
      } else if (/Linux/i.test(ua)) {
        deviceType = 'desktop';
        brand = 'Linux';
        os = 'Linux';
        deviceName = '💻 Komputer (Linux)';

        // ──────────── Chrome OS ────────────
      } else if (/CrOS/i.test(ua)) {
        deviceType = 'desktop';
        brand = 'Google';
        os = 'Chrome OS';
        deviceName = '💻 Chromebook (Chrome OS)';
      }

      // ──────────── Browser Detection (dengan versi) ────────────
      let browser = 'Browser';
      let browserVersion = '';

      const edgeMatch = ua.match(/Edg\/([0-9.]+)/i);
      const chromeMatch = ua.match(/Chrome\/([0-9.]+)/i);
      const safariMatch = ua.match(/Version\/([0-9.]+).*Safari/i);
      const ffMatch = ua.match(/Firefox\/([0-9.]+)/i);
      const samsungMatch = ua.match(/SamsungBrowser\/([0-9.]+)/i);
      const operaMatch = ua.match(/OPR\/([0-9.]+)/i) || ua.match(/Opera\/([0-9.]+)/i);
      const ucMatch = ua.match(/UCBrowser\/([0-9.]+)/i);
      const miuiMatch = ua.match(/MiuiBrowser\/([0-9.]+)/i);

      if (edgeMatch) {
        browser = 'Microsoft Edge';
        browserVersion = edgeMatch[1].split('.')[0];
      } else if (operaMatch) {
        browser = 'Opera';
        browserVersion = operaMatch[1].split('.')[0];
      } else if (samsungMatch) {
        browser = 'Samsung Internet';
        browserVersion = samsungMatch[1].split('.')[0];
      } else if (ucMatch) {
        browser = 'UC Browser';
        browserVersion = ucMatch[1].split('.')[0];
      } else if (miuiMatch) {
        browser = 'MIUI Browser';
        browserVersion = miuiMatch[1].split('.')[0];
      } else if (chromeMatch && !/Edg\//i.test(ua)) {
        browser = isMobileUA ? 'Chrome Mobile' : 'Chrome';
        browserVersion = chromeMatch[1].split('.')[0];
      } else if (safariMatch && !/Chrome/i.test(ua)) {
        browser = isMobileUA ? 'Safari Mobile' : 'Safari';
        browserVersion = safariMatch[1].split('.')[0];
      } else if (ffMatch) {
        browser = 'Firefox';
        browserVersion = ffMatch[1].split('.')[0];
      }

      const browserLabel = browserVersion ? `${browser} ${browserVersion}` : browser;

      return {
        deviceId: this.getDeviceId(),
        deviceName,
        deviceType,
        brand,
        model,
        os,
        osVersion,
        browser: browserLabel,
        screen: `${screen.width || width}x${screen.height || height}`,
        userAgent: ua
      };
    },

    async checkSecurity({ deviceId, email, userId } = {}) {
      const dId = deviceId || this.getDeviceId();
      try {
        const localBlockedDevices = storage.get(KEYS.blockedDevices) || [];
        if (localBlockedDevices.some(d => d && d.deviceId === dId)) {
          return { blocked: true, type: 'device', reason: 'Perangkat (HP) ini telah diblokir oleh Admin.' };
        }
        if (email || userId) {
          const localBlockedUsers = storage.get(KEYS.blockedUsers) || [];
          const cleanEmail = String(email || '').toLowerCase();
          if (localBlockedUsers.some(u => u && ((cleanEmail && u.email === cleanEmail) || (userId && u.userId === userId)))) {
            return { blocked: true, type: 'account', reason: 'Akun Anda telah dinonaktifkan/diblokir oleh Admin.' };
          }
        }
      } catch (e) { }

      try {
        const params = new URLSearchParams({ action: 'check-status', deviceId: dId });
        if (email) params.append('email', email);
        if (userId) params.append('userId', userId);
        const res = await fetch(`/api/auth/security?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          if (data && data.blocked) return data;
        }
      } catch (err) { }

      return { blocked: false };
    },

    async logDeviceLogin(user) {
      if (!user) return { success: true };
      try {
        const session = storage.get(KEYS.authSession);
        const token = session?.access_token;
        if (!token) return { success: true };
        const info = this.getDeviceInfo();
        const res = await fetch('/api/auth/security', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            action: 'log-device',
            ...info
          })
        });
        return await res.json();
      } catch (e) {
        return { success: true };
      }
    }
  };

  // ==================== AUTH ====================
  const auth = {
    async register(name, email, password) {
      try {
        email = email.trim().toLowerCase();
        const sec = await device.checkSecurity({ email });
        if (sec.blocked) {
          return {
            success: false,
            error: sec.type === 'device'
              ? '⛔ Perangkat (HP) ini telah diblokir oleh Admin. Tidak dapat mendaftar.'
              : '⛔ Email ini telah diblokir oleh Admin.'
          };
        }
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-device-id': device.getDeviceId()
          },
          body: JSON.stringify({ name, email, password, deviceId: device.getDeviceId() })
        });
        const payload = await response.json();
        if (!payload.success) {
          return { success: false, error: payload.error || 'Pendaftaran gagal.' };
        }
        if (payload.needsLogin) {
          // Account created but auto-login failed —  tell user to login manually
          return { success: false, error: payload.message || 'Akun berhasil dibuat. Silakan login.' };
        }
        // Auto-login successful: session contains Supabase token
        const sessionRes = auth.setSession(payload.session);
        if (sessionRes.success) {
          await device.logDeviceLogin(sessionRes.user);
        }
        return sessionRes;
      } catch (err) {
        return { success: false, error: 'Gagal menghubungi server. Coba lagi.' };
      }
    },

    async login(email, password) {
      email = email.trim().toLowerCase();
      // Pre-check security
      const sec = await device.checkSecurity({ email });
      if (sec.blocked) {
        return {
          success: false,
          error: sec.type === 'device'
            ? '⛔ Perangkat (HP) ini telah diblokir oleh Admin. Akses masuk ditolak.'
            : '⛔ Akun Anda telah diblokir/dinonaktifkan oleh Admin. Akses ditolak.'
        };
      }

      const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });
      const payload = await response.json();
      if (!response.ok) {
        const errText = String(payload.error_description || payload.msg || '').toLowerCase();
        if (errText.includes('banned') || errText.includes('blocked') || errText.includes('inactive')) {
          return { success: false, error: '⛔ Akun Anda telah dinonaktifkan/diblokir oleh Admin.' };
        }
        return { success: false, error: payload.error_description || payload.msg || 'Login gagal.' };
      }

      const sessionRes = auth.setSession(payload);
      if (sessionRes.success) {
        // Record device login on server
        const logRes = await device.logDeviceLogin(sessionRes.user);
        if (logRes && logRes.blocked) {
          auth.logout();
          return {
            success: false,
            error: logRes.type === 'device'
              ? '⛔ Perangkat (HP) ini telah diblokir oleh Admin.'
              : '⛔ Akun Anda telah diblokir oleh Admin.'
          };
        }
      }
      return sessionRes;
    },

    async requestPasswordReset(email) {
      email = email.trim().toLowerCase();
      const response = await fetch(`${SUPABASE_URL}/auth/v1/recover`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email,
          redirect_to: `${window.location.origin}/reset-password.html`
        })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        return { success: false, error: payload.error_description || payload.msg || 'Email reset gagal dikirim.' };
      }
      return { success: true };
    },

    async updatePassword(password, accessToken) {
      const token = accessToken || storage.get(KEYS.authSession)?.access_token;
      if (!token) return { success: false, error: 'Tautan reset password sudah tidak berlaku.' };
      const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
        method: 'PUT',
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ password })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        return { success: false, error: payload.error_description || payload.msg || 'Password gagal diperbarui.' };
      }
      return { success: true };
    },

    setSession(payload) {
      const authUser = payload.user;
      const metadata = authUser?.user_metadata || {};
      const appMetadata = authUser?.app_metadata || {};
      const resolvedRole = appMetadata.role === 'superadmin'
        ? 'superadmin'
        : (appMetadata.role === 'admin' || ADMIN_EMAILS.has(authUser.email?.toLowerCase()) ? 'admin' : 'student');
      const user = {
        id: authUser.id,
        name: metadata.name || authUser.email.split('@')[0],
        email: authUser.email,
        role: resolvedRole,
        plan: metadata.plan || 'free',
        revisions: metadata.revisions || 0,
        createdAt: authUser.created_at
      };
      storage.set(KEYS.authSession, {
        access_token: payload.access_token,
        refresh_token: payload.refresh_token,
        expires_at: payload.expires_at
      });
      storage.set(KEYS.currentUser, user);
      // Segera hydrate data lintas device setelah login
      setTimeout(() => userSync.init(), 100);
      return { success: true, user };
    },

    async restoreSession() {
      const session = storage.get(KEYS.authSession);
      if (!session?.access_token) return null;
      try {
        let activeSession = session;
        let response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
          headers: {
            apikey: SUPABASE_PUBLISHABLE_KEY,
            Authorization: `Bearer ${activeSession.access_token}`
          }
        });

        if (response.status === 401 && activeSession.refresh_token) {
          const refreshRes = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
            method: 'POST',
            headers: {
              apikey: SUPABASE_PUBLISHABLE_KEY,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ refresh_token: activeSession.refresh_token })
          });
          if (refreshRes.ok) {
            const refreshed = await refreshRes.json();
            if (refreshed?.access_token && refreshed?.user) {
              const saved = auth.setSession(refreshed);
              return saved.user;
            }
          }
        }

        if (response.status === 401 || response.status === 403) {
          storage.remove(KEYS.authSession);
          storage.remove(KEYS.currentUser);
          return null;
        }
        if (!response.ok) {
          return auth.getUser();
        }
        const authUser = await response.json();

        // Check if user is banned
        if (authUser.banned_until && new Date(authUser.banned_until) > new Date()) {
          auth.logout();
          alert('⛔ Akun Anda telah diblokir/dinonaktifkan oleh Admin.');
          return null;
        }

        const sec = await device.checkSecurity({ email: authUser.email, userId: authUser.id });
        if (sec.blocked) {
          auth.logout();
          alert(sec.type === 'device'
            ? '⛔ Perangkat (HP) ini telah diblokir oleh Admin.'
            : '⛔ Akun Anda telah dinonaktifkan/diblokir oleh Admin.');
          return null;
        }

        const user = auth.setSession({
          ...activeSession,
          user: authUser
        });

        // Background device sync
        device.logDeviceLogin(user.user).then(res => {
          if (res && res.blocked) {
            auth.logout();
            alert('⛔ Akses telah diblokir oleh Admin.');
          }
        }).catch(() => { });

        return user.user;
      } catch (error) {
        return auth.getUser();
      }
    },

    logout() {
      const session = storage.get(KEYS.authSession);
      if (session?.access_token) {
        fetch(`${SUPABASE_URL}/auth/v1/logout`, {
          method: 'POST',
          headers: {
            apikey: SUPABASE_PUBLISHABLE_KEY,
            Authorization: `Bearer ${session.access_token}`
          }
        }).catch(error => console.warn('[Supabase Auth] Logout gagal:', error.message));
      }
      storage.remove(KEYS.authSession);
      storage.remove(KEYS.currentUser);
      window.location.href = '/index.html';
    },

    getUser() { return storage.get(KEYS.currentUser); },
    getAccessToken() { return storage.get(KEYS.authSession)?.access_token || ''; },

    updateUser(updates) {
      const user = auth.getUser();
      if (!user) return false;
      const updated = { ...user, ...updates };
      storage.set(KEYS.currentUser, updated);
      return true;
    },

    getPlan() {
      const user = auth.getUser();
      if (isAdminUser(user)) {
        return {
          ...PLANS.premium,
          id: 'admin',
          name: 'Admin (Semua Fitur)',
          maxActivities: -1,
          maxPhotos: -1,
          maxReports: -1,
          canDocx: true,
          canPdfNoWatermark: true,
          hasAi: true,
          aiAssisted: true,
          rewardRequired: false
        };
      }
      return PLANS[user?.plan || 'free'] || PLANS.free;
    }
  };

  // ==================== ORDERS ====================
  const orders = {
    getAll() { return storage.get(KEYS.orders) || []; },

    getById(id) {
      return orders.getAll().find(o => o.id === id) || null;
    },

    getUserOrders() {
      const user = auth.getUser();
      if (!user) return [];
      return orders.getAll().filter(o => o.userId === user.id).reverse();
    },

    create(planId, formData) {
      const user = auth.getUser();
      const plan = PLANS[planId] || PLANS.free;
      const allOrders = orders.getAll();
      const isFree = (planId === 'free' || planId === 'basic');
      const order = {
        id: 'ORD-' + Date.now(),
        userId: user?.id || 'guest',
        planId,
        planName: plan.name,
        formData,
        status: isFree ? 'unpaid' : 'pending',
        createdAt: new Date().toISOString()
      };
      allOrders.push(order);
      storage.set(KEYS.orders, allOrders);
      return order;
    },

    updateStatus(id, newStatus) {
      const allOrders = orders.getAll();
      const idx = allOrders.findIndex(o => o.id === id);
      if (idx !== -1) {
        allOrders[idx].status = newStatus;
        storage.set(KEYS.orders, allOrders);
        return true;
      }
      return false;
    },

    isPaid(orderId, planId) {
      if (!orderId) return false;
      const allOrders = orders.getAll();
      const ord = allOrders.find(o => o.id === orderId);

      // Check payment orders (from manual transfer / DANA / SeaBank)
      const payOrders = storage.get('joki_payment_orders') || [];
      const payOrd = payOrders.find(o => o.id === orderId);

      if (payOrd && payOrd.status === 'paid') return true;
      if (ord && (ord.status === 'paid' || ord.status === 'completed')) return true;

      // For free/basic, check reward tokens
      const pId = planId || ord?.planId || payOrd?.plan;
      if (pId === 'free' || pId === 'basic') {
        const tokens = storage.get(KEYS.rewardTokens) || [];
        const hasValidToken = tokens.some(t =>
          (t.orderId === orderId || t.feature === 'pdf' || t.type === 'pdf') &&
          new Date(t.expiresAt || 0) > new Date()
        );
        if (hasValidToken) return true;
      }

      return false;
    }
  };

  // ==================== DRAFT / FORM DATA ====================
  const draft = {
    save(reportId, data) {
      storage.set(KEYS.draftData + reportId, { ...data, savedAt: new Date().toISOString() });
    },
    load(reportId) { return storage.get(KEYS.draftData + reportId); },
    remove(reportId) { storage.remove(KEYS.draftData + reportId); },

    saveFormData(data) { storage.set(KEYS.formData, data); },
    loadFormData() { return storage.get(KEYS.formData); },
    clearFormData() { storage.remove(KEYS.formData); }
  };

  // ==================== PLAN/CART ====================
  const cart = {
    setSelectedPlan(plan) { storage.set(KEYS.plan, plan); },
    getSelectedPlan() { return storage.get(KEYS.plan); }
  };

  // ==================== REWARD TOKENS ====================
  const reward = {
    earn(feature) {
      const tokens = storage.get(KEYS.rewardTokens) || [];
      const token = {
        id: 'tok_' + Date.now(),
        feature,
        earnedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        used: false
      };
      tokens.push(token);
      storage.set(KEYS.rewardTokens, tokens);
      return token;
    },

    consume(feature) {
      const tokens = storage.get(KEYS.rewardTokens) || [];
      const valid = tokens.find(t =>
        t.feature === feature &&
        !t.used &&
        new Date(t.expiresAt) > new Date()
      );
      if (valid) {
        valid.used = true;
        storage.set(KEYS.rewardTokens, tokens);
        return true;
      }
      return false;
    },

    hasToken(feature) {
      const tokens = storage.get(KEYS.rewardTokens) || [];
      return tokens.some(t =>
        t.feature === feature &&
        !t.used &&
        new Date(t.expiresAt) > new Date()
      );
    }
  };

  // ==================== NOTIFICATIONS ====================
  let toastContainer = null;

  function ensureToastContainer() {
    if (!toastContainer) {
      toastContainer = document.getElementById('toast-container');
      if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.id = 'toast-container';
        document.body.appendChild(toastContainer);
      }
    }
    return toastContainer;
  }

  function notify(message, type = 'info', duration = 4000) {
    const container = ensureToastContainer();
    const icons = {
      success: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toast-icon"><polyline points="20 6 9 17 4 12"/></svg>`,
      error: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toast-icon"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
      info: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toast-icon"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
      warning: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toast-icon"><triangle points="10.29 3.86 1.82 18 22.18 18" cx="12" cy="12"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`
    };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `${icons[type] || icons.info}<span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'fadeOut 0.3s ease forwards';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  // ==================== NAVBAR SETUP ====================
  function toggleMobileNav() {
    const links = document.querySelector('.navbar-links');
    if (links) {
      links.classList.toggle('mobile-open');
    }
  }

  function setupNavbar() {
    const user = auth.getUser();
    const navbarInner = document.querySelector('.navbar-inner');
    const actionsEl = document.querySelector('.navbar-actions');
    const linksEl = document.querySelector('.navbar-links');

    // Add mobile toggle button if navbar-links exists and toggle doesn't exist yet
    if (navbarInner && linksEl && !document.querySelector('.nav-mobile-toggle')) {
      const toggleBtn = document.createElement('button');
      toggleBtn.className = 'nav-mobile-toggle';
      toggleBtn.setAttribute('aria-label', 'Menu Navigasi');
      toggleBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`;
      toggleBtn.onclick = toggleMobileNav;
      navbarInner.appendChild(toggleBtn);

      // Close mobile menu on link click
      linksEl.querySelectorAll('a').forEach(a => {
        a.addEventListener('click', () => {
          linksEl.classList.remove('mobile-open');
        });
      });
    }

    const topAuthBtn = document.getElementById('top-auth-btn');
    if (topAuthBtn) {
      if (user) {
        topAuthBtn.style.background = 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)';
        topAuthBtn.style.borderColor = '#16a34a';
        topAuthBtn.style.color = '#ffffff';
        topAuthBtn.style.boxShadow = '0 2px 10px rgba(22, 163, 74, 0.35)';
        topAuthBtn.title = 'Buka Dashboard';
        topAuthBtn.onclick = () => {
          window.location.href = isAdminUser(user) ? 'admin/index.html' : 'dashboard.html';
        };
        topAuthBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg> Anda Sudah Login`;
      } else {
        topAuthBtn.style.background = '';
        topAuthBtn.style.borderColor = '';
        topAuthBtn.style.color = '';
        topAuthBtn.style.boxShadow = '';
        topAuthBtn.title = '';
        topAuthBtn.onclick = () => openModal('loginModal');
        topAuthBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> Masuk`;
      }
    }

    if (!actionsEl) return;

    if (user) {
      const isAdmin = isAdminUser(user);
      const displayName = String(user.name || user.email || 'Admin').trim();
      const firstName = displayName.split(/\s+/)[0] || 'Admin';
      const profileLabel = isAdmin ? 'Admin' : firstName;
      const profileIcon = isAdmin
        ? '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 4.5 6v5.5c0 4.7 3.2 8.1 7.5 9.5 4.3-1.4 7.5-4.8 7.5-9.5V6L12 3Z"/><path d="m9 12 2 2 4-4"/></svg>'
        : `<span>${displayName.charAt(0).toUpperCase()}</span>`;
      const isAdminPage = window.location.pathname.startsWith('/admin');
      const isDashboardPage = window.location.pathname.endsWith('/dashboard.html') || window.location.pathname === '/dashboard';
      const dashOrHomeBtn = isAdminPage
        ? `<a href="/index.html" class="btn btn-outline btn-sm" style="border-color:#cbd5e1;color:#1e293b;background:#ffffff;display:inline-flex;align-items:center;gap:0.35rem;white-space:nowrap;font-weight:700">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            <span style="display:inline-block">HALAMAN BERANDA</span>
          </a>`
        : (isDashboardPage
          ? `<a href="/index.html" class="btn btn-outline btn-sm" style="border-color:#cbd5e1;color:#1e293b;background:#ffffff;display:inline-flex;align-items:center;gap:0.35rem;white-space:nowrap">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
              <span style="display:inline-block">Kembali ke Beranda</span>
            </a>`
          : `<a href="/dashboard.html" class="btn btn-ghost btn-sm">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
              <span style="display:inline-block">Dashboard</span>
            </a>`);
      actionsEl.innerHTML = `
        <button type="button" class="btn btn-outline btn-sm btn-pwa-nav" id="btn-pwa-install-nav" onclick="window.PWA && window.PWA.showInstallModal()" style="display:none;align-items:center;gap:0.35rem;border-color:#cbd5e1;color:#475569;background:#ffffff" title="Download & Pasang Aplikasi PWA / APK">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          <span>Pasang App</span>
        </button>
        ${dashOrHomeBtn}
        ${isAdmin && !isAdminPage ? `<a href="/admin/index.html" class="btn btn-outline btn-sm">Admin</a>` : ''}
        <div class="nav-profile${isAdmin ? ' nav-profile-admin' : ''}">
          <button class="nav-profile-trigger" type="button" onclick="APP.toggleProfileMenu(event)" aria-expanded="false" aria-haspopup="true" title="Buka menu profil">
          <span class="nav-profile-avatar">${profileIcon}</span>
          <span class="nav-profile-label">${profileLabel}</span>
          <svg class="nav-profile-chevron" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          <div class="nav-profile-menu" role="menu">
            <div class="nav-profile-name">${isAdmin ? 'Administrator' : displayName}</div>
            <button type="button" class="nav-profile-logout" onclick="window.PWA && window.PWA.showInstallModal()" style="border-bottom:1px solid rgba(255,255,255,0.06);color:#38bdf8">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/></svg>
              Pasang Aplikasi (APK)
            </button>
            <button type="button" class="nav-profile-logout" onclick="APP.logout()">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
              Keluar
            </button>
          </div>
        </div>
      `;
    } else {
      // Only set if not already set with login/register buttons
      if (!actionsEl.querySelector('[onclick*="openModal"]') && !actionsEl.querySelector('.btn-primary')) {
        actionsEl.innerHTML = `
          <button type="button" class="btn btn-outline btn-sm btn-pwa-nav" id="btn-pwa-install-nav" onclick="window.PWA && window.PWA.showInstallModal()" style="display:none;align-items:center;gap:0.35rem;border-color:rgba(99,102,241,0.45);color:#818cf8" title="Download & Pasang Aplikasi PWA / APK">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            <span>Pasang App</span>
          </button>
          <button class="btn btn-ghost btn-sm" onclick="openModal('loginModal')">Masuk</button>
          <button class="btn btn-primary btn-sm" onclick="openModal('registerModal')">Daftar</button>
        `;
      }
    }
  }

  function toggleProfileMenu(event) {
    if (event) event.stopPropagation();
    const profile = document.querySelector('.nav-profile');
    if (!profile) return;
    const isOpen = profile.classList.toggle('is-open');
    const trigger = profile.querySelector('.nav-profile-trigger');
    if (trigger) trigger.setAttribute('aria-expanded', String(isOpen));
  }

  // ==================== MODAL HELPERS ====================
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('active');
  }

  // Close modal on overlay click
  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
      e.target.classList.remove('active');
    }
    if (!e.target.closest('.nav-profile')) {
      document.querySelector('.nav-profile')?.classList.remove('is-open');
    }
  });

  // ==================== FAQ TOGGLE ====================
  function initFaq() {
    document.querySelectorAll('.faq-question').forEach(q => {
      q.addEventListener('click', () => {
        const item = q.closest('.faq-item');
        const isOpen = item.classList.contains('open');
        document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
        if (!isOpen) item.classList.add('open');
      });
    });
  }

  // ==================== REVEAL ON SCROLL ====================
  function initReveal() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('visible'); }
      });
    }, { threshold: 0.1 });
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  }

  // ==================== SCROLL TO TOP ====================
  function initScrollTop() {
    const btn = document.querySelector('.scroll-top');
    if (!btn) return;
    window.addEventListener('scroll', () => {
      btn.classList.toggle('visible', window.scrollY > 400);
    });
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  // ==================== CONFIRM DIALOG ====================
  function confirm(message, onConfirm, onCancel) {
    const overlay = document.createElement('div');
    overlay.className = 'confirm-overlay';
    overlay.innerHTML = `
      <div class="confirm-box">
        <div style="font-size:2.5rem;margin-bottom:1rem">⚠️</div>
        <h3 style="margin-bottom:0.75rem;font-size:1.1rem">${message}</h3>
        <div style="display:flex;gap:0.75rem;justify-content:center;margin-top:1.5rem">
          <button id="confirm-cancel" class="btn btn-outline">Batal</button>
          <button id="confirm-ok" class="btn btn-danger">Hapus</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector('#confirm-ok').onclick = () => { overlay.remove(); onConfirm?.(); };
    overlay.querySelector('#confirm-cancel').onclick = () => { overlay.remove(); onCancel?.(); };
  }

  // ==================== AUTH HANDLERS ====================
  async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email')?.value?.trim();
    const password = document.getElementById('login-password')?.value;
    if (!email || !password) { notify('Isi email dan password!', 'error'); return; }

    const result = await auth.login(email, password);
    if (result.success) {
      notify(`Selamat datang, ${result.user.name}! 👋`, 'success');
      closeModal('loginModal');
      if (typeof lucide !== 'undefined') lucide.createIcons();
      setupNavbar();
      sessionStorage.setItem('just_logged_in', 'true');

      const doRedirect = () => {
        const rawRedirect = new URLSearchParams(window.location.search).get('redirect') || '';
        const safeRedirect = (/^[a-zA-Z0-9_\-./?=&#]+$/.test(rawRedirect) && !rawRedirect.startsWith('//') && !rawRedirect.includes(':'))
          ? rawRedirect
          : '';
        if (safeRedirect) window.location.href = safeRedirect;
        else if (result.user.role === 'admin') window.location.href = 'admin/index.html';
        else window.location.href = 'dashboard.html';
      };

      if (window.PWA && !window.PWA.isStandalone() && !localStorage.getItem('pwa_installed')) {
        setTimeout(() => {
          window.PWA.showInstallModal({ onDismiss: doRedirect });
        }, 300);
        return;
      }

      setTimeout(doRedirect, 800);
    } else {
      notify(result.error, 'error');
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name')?.value?.trim();
    const email = (document.getElementById('reg-email')?.value || '').trim().toLowerCase();
    const password = document.getElementById('reg-password')?.value;
    if (!name || !email || !password) { notify('Isi semua field!', 'error'); return; }
    if (password.length < 6) { notify('Password minimal 6 karakter!', 'error'); return; }

    const result = await auth.register(name, email, password);
    if (result.success) {
      notify(`Akun berhasil dibuat! Selamat datang, ${result.user.name}! 🎉`, 'success');
      closeModal('registerModal');
      setupNavbar();
      if (typeof lucide !== 'undefined') lucide.createIcons();
      sessionStorage.setItem('just_logged_in', 'true');

      const doRedirect = () => {
        window.location.href = 'dashboard.html';
      };

      if (window.PWA && !window.PWA.isStandalone() && !localStorage.getItem('pwa_installed')) {
        setTimeout(() => {
          window.PWA.showInstallModal({ onDismiss: doRedirect });
        }, 300);
        return;
      }

      setTimeout(doRedirect, 800);
    } else {
      notify(result.error, 'error');
    }
  }

  // ==================== UTILITIES ====================
  function formatDate(isoStr) {
    if (!isoStr) return '-';
    const d = new Date(isoStr);
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  function formatDateShort(isoStr) {
    if (!isoStr) return '-';
    const d = new Date(isoStr);
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  function formatCurrency(amount) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
  }

  function debounce(fn, delay) {
    let timer;
    return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); };
  }

  function generateId(prefix = 'id') {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function initFooterYear() {
    const y1 = document.getElementById('footer-year');
    const y2 = document.getElementById('footer-year2');
    const yr = new Date().getFullYear();
    if (y1) y1.textContent = yr > 2025 ? '2025' : yr;
    if (y2) y2.textContent = yr > 2025 ? yr : '';
  }

  // ==================== INIT ====================
  async function init() {
    setupNavbar();
    const user = await auth.restoreSession();
    setupNavbar();
    initFaq();
    initReveal();
    initScrollTop();
    initFooterYear();

    // Inisialisasi cross-device sync jika user sudah login
    if (user) {
      userSync.init();
    }

    if (typeof lucide !== 'undefined') lucide.createIcons();
  }

  // Auto-init when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }


  // ==================== PHOTO STORAGE (INDEXEDDB) ====================
  const photoStorage = {
    _db: null,
    async getDb() {
      if (this._db) return this._db;
      return new Promise((resolve) => {
        if (typeof indexedDB === 'undefined') return resolve(null);
        try {
          const req = indexedDB.open('joki_photo_db', 1);
          req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains('photos')) {
              db.createObjectStore('photos', { keyPath: 'id' });
            }
          };
          req.onsuccess = (e) => {
            this._db = e.target.result;
            resolve(this._db);
          };
          req.onerror = () => resolve(null);
        } catch (err) {
          resolve(null);
        }
      });
    },

    async setPhoto(id, dataUrl) {
      if (!id || !dataUrl) return false;
      const db = await this.getDb();
      if (!db) {
        if (!window._photoMemoryStore) window._photoMemoryStore = {};
        window._photoMemoryStore[id] = dataUrl;
        return true;
      }
      return new Promise((resolve) => {
        try {
          const tx = db.transaction('photos', 'readwrite');
          const store = tx.objectStore('photos');
          store.put({ id, data: dataUrl, updatedAt: Date.now() });
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (e) {
          resolve(false);
        }
      });
    },

    async getPhoto(id) {
      if (!id) return null;
      if (typeof id === 'string' && (id.startsWith('data:') || id.startsWith('http') || id.startsWith('assets/'))) {
        return id;
      }
      const db = await this.getDb();
      if (!db) {
        return (window._photoMemoryStore && window._photoMemoryStore[id]) || null;
      }
      return new Promise((resolve) => {
        try {
          const tx = db.transaction('photos', 'readonly');
          const store = tx.objectStore('photos');
          const req = store.get(id);
          req.onsuccess = () => resolve(req.result ? req.result.data : null);
          req.onerror = () => resolve(null);
        } catch (e) {
          resolve(null);
        }
      });
    },

    async deletePhoto(id) {
      if (window._photoMemoryStore) delete window._photoMemoryStore[id];
      const db = await this.getDb();
      if (!db) return true;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction('photos', 'readwrite');
          tx.objectStore('photos').delete(id);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (e) {
          resolve(false);
        }
      });
    }
  };

  // ==================== IMAGE COMPRESSOR ====================
  async function compressImage(file, maxDimension = 1200, quality = 0.8) {
    if (!file || !file.type.startsWith('image/')) return null;
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve({
            dataUrl: compressedDataUrl,
            width,
            height,
            sizeBytes: Math.round((compressedDataUrl.length * 3) / 4)
          });
        };
        img.onerror = () => resolve(null);
        img.src = e.target.result;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }

  // ==================== ADMIN GATEWAY ====================
  function requireAdmin() {
    const user = auth.getUser();
    if (isAdminUser(user)) {
      return true;
    }

    let gate = document.getElementById('admin-gatekeeper');
    if (!gate) {
      gate = document.createElement('div');
      gate.id = 'admin-gatekeeper';
      gate.style.cssText = 'position:fixed;inset:0;background:rgba(248,250,252,0.92);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);z-index:99999;display:flex;align-items:center;justify-content:center;padding:1.25rem;';
      gate.innerHTML = `
        <div style="background:#ffffff;border:1px solid #cbd5e1;border-radius:20px;padding:2.25rem 1.85rem;max-width:420px;width:100%;box-shadow:0 28px 65px -10px rgba(15,23,42,0.32),0 12px 28px -6px rgba(37,99,235,0.18);text-align:center;color:#334155;font-family:'Plus Jakarta Sans','Inter',system-ui,sans-serif;">
          <div style="width:54px;height:54px;border-radius:14px;background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#ffffff;display:flex;align-items:center;justify-content:center;margin:0 auto 1.15rem;box-shadow:0 8px 20px rgba(37,99,235,0.3);">
            <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
          </div>
          <h2 style="font-size:1.35rem;font-weight:800;color:#0f172a;margin:0 0 0.35rem">Akses Panel Admin</h2>
          <p style="font-size:0.85rem;color:#475569;margin:0 0 1.45rem;line-height:1.5">Halaman ini khusus untuk administrator JokiLaporan.id.</p>
          <form onsubmit="APP.submitAdminGateLogin(event)" style="text-align:left;display:flex;flex-direction:column;gap:0.85rem">
            <div>
              <label style="font-size:0.8rem;font-weight:600;color:#0f172a;display:block;margin-bottom:0.3rem">Email Admin</label>
              <input type="email" id="gate-admin-email" required autocomplete="username" placeholder="admin@jokilaporan.id" style="width:100%;background:#f8fafc;border:1.5px solid #cbd5e1;border-radius:10px;padding:0.65rem 0.85rem;color:#0f172a;font-size:0.88rem;box-sizing:border-box;outline:none">
            </div>
            <div>
              <label style="font-size:0.8rem;font-weight:600;color:#0f172a;display:block;margin-bottom:0.3rem">Password</label>
              <input type="password" id="gate-admin-pass" required autocomplete="current-password" placeholder="Masukkan password admin" style="width:100%;background:#f8fafc;border:1.5px solid #cbd5e1;border-radius:10px;padding:0.65rem 0.85rem;color:#0f172a;font-size:0.88rem;box-sizing:border-box;outline:none">
            </div>
            <button type="submit" style="width:100%;margin-top:0.35rem;padding:0.75rem;background:linear-gradient(135deg,#2563eb,#1d4ed8);border:none;color:#ffffff;border-radius:12px;cursor:pointer;font-weight:700;font-size:0.92rem;box-shadow:0 4px 14px rgba(37,99,235,0.32)">Masuk</button>
          </form>

          <div style="margin-top:1.35rem">
            <a href="/index.html" style="display:inline-flex;align-items:center;gap:0.35rem;font-size:0.84rem;font-weight:600;color:#2563eb;text-decoration:none">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
              Kembali ke Website Utama
            </a>
          </div>
        </div>
      `;
      document.body.appendChild(gate);
    }
    return false;
  }

  function submitAdminGateLogin(e) {
    e.preventDefault();
    const email = document.getElementById('gate-admin-email')?.value?.trim().toLowerCase();
    const pass = document.getElementById('gate-admin-pass')?.value;
    auth.login(email, pass).then(res => {
      const isAllowedAdmin = res.success && (
        ADMIN_EMAILS.has(email) ||
        isAdminUser(res.user)
      );
      if (isAllowedAdmin) {
        const gate = document.getElementById('admin-gatekeeper');
        if (gate) gate.remove();
        window.location.reload();
      } else {
        storage.remove(KEYS.authSession);
        storage.remove(KEYS.currentUser);
        alert(res.error || `Email ${email} belum terdaftar sebagai administrator.`);
      }
    }).catch(error => alert(`Login gagal: ${error.message}`));
  }

  // ==================== PUBLIC API ====================
  return {
    // Auth
    auth,
    login: auth.login,
    register: auth.register,
    logout: auth.logout,
    requestPasswordReset: auth.requestPasswordReset,
    updatePassword: auth.updatePassword,
    toggleProfileMenu,
    getUser: auth.getUser,
    getAccessToken: auth.getAccessToken,
    getToken: auth.getAccessToken,
    logActivity: (eventAction, opts = {}) => {
      try {
        const token = auth.getAccessToken();
        const u = auth.getUser();
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        fetch('/api/auth/security?action=log-activity', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            eventAction: String(eventAction || 'activity').slice(0, 60),
            category: String(opts.category || 'general').slice(0, 30),
            severity: String(opts.severity || 'info').slice(0, 20),
            detail: String(opts.detail || '').slice(0, 400),
            page: location.pathname,
            deviceId: device.getDeviceId ? device.getDeviceId() : '',
            email: u?.email || ''
          })
        }).catch(() => { });
      } catch (_) { }
    },
    authHeaders: () => {
      const token = auth.getAccessToken();
      return token ? { Authorization: `Bearer ${token}` } : {};
    },
    getUserPlan: () => auth.getPlan().id || 'basic',
    async getEntitlement(orderId) {
      const token = auth.getAccessToken();
      if (!token || !orderId) return { entitled: false, error: 'Login dan pesanan diperlukan.' };
      try {
        const response = await fetch(`/api/orders/entitlement?id=${encodeURIComponent(orderId)}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const body = await response.json().catch(() => ({}));
        return response.ok ? body : { entitled: false, error: body.error || 'Status pembayaran belum terverifikasi.' };
      } catch (error) {
        return { entitled: false, error: 'Status pembayaran belum dapat diverifikasi.' };
      }
    },
    async verifyAdmin() {
      const token = auth.getAccessToken();
      if (!token) return false;
      try {
        const response = await fetch('/api/orders/entitlement?adminCheck=1', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const body = await response.json().catch(() => ({}));
        return response.ok && body?.isAdmin === true;
      } catch (error) {
        console.error('Verifikasi akses admin gagal:', error);
        return false;
      }
    },
    isAdmin: () => isAdminUser(auth.getUser()),
    updateUser: auth.updateUser,
    getPlan: auth.getPlan,
    requireAdmin,
    submitAdminGateLogin,
    PLANS,
    KEYS,

    // Device & Security
    device,
    getDeviceId: () => device.getDeviceId(),
    getDeviceInfo: () => device.getDeviceInfo(),
    checkSecurity: (opts) => device.checkSecurity(opts),

    // Orders
    getOrders: orders.getUserOrders,
    getAllOrders: orders.getAll,
    getOrderById: orders.getById,
    createOrder: orders.create,
    updateOrderStatus: orders.updateStatus,
    isOrderPaid: orders.isPaid,

    // Draft
    saveDraft: draft.save,
    loadDraft: draft.load,
    setFormData: draft.saveFormData,
    getFormData: draft.loadFormData,
    clearFormData: draft.clearFormData,

    // Cart
    setPlan: cart.setSelectedPlan,
    getSelectedPlan: cart.getSelectedPlan,

    // Reward
    earnReward: reward.earn,
    consumeReward: reward.consume,
    hasRewardToken: reward.hasToken,

    // UI
    notify,
    init,
    setupNavbar,
    toggleMobileNav,
    openModal,
    closeModal,
    confirm,

    // Utils & Storage
    formatDate,
    formatDateShort,
    formatCurrency,
    debounce,
    generateId,
    escapeHtml,
    storage,
    photoStorage,
    compressImage,

    // Cross-device sync
    userSync
  };
})();

// Global modal helpers (backward compat)
function openModal(id) { APP.openModal(id); }
function closeModal(id) { APP.closeModal(id); }
async function handleLogin(e) {
  e.preventDefault();
  const form = e.target || document.querySelector('#loginModal form');
  const submitBtn = form?.querySelector('button[type="submit"]') || document.querySelector('#loginModal button[type="submit"]');
  const origHTML = submitBtn ? submitBtn.innerHTML : 'Masuk';
  const email = document.getElementById('login-email')?.value?.trim();
  const password = document.getElementById('login-password')?.value;

  if (!email || !password) {
    APP.notify('Isi email dan password!', 'error');
    return;
  }

  // Visual Loading State
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.classList.add('btn-loading');
    submitBtn.innerHTML = '<span class="spinner" style="margin-right:8px;"></span> Sedang Masuk...';
  }

  try {
    const result = await APP.login(email, password);
    if (result.success) {
      if (submitBtn) {
        submitBtn.innerHTML = '<span class="spinner" style="margin-right:8px;"></span> Berhasil! Membuka...';
      }
      APP.notify(`Selamat datang, ${result.user.name}! 👋`, 'success');
      closeModal('loginModal');
      APP.setupNavbar();
      if (typeof lucide !== 'undefined') lucide.createIcons();
      sessionStorage.setItem('just_logged_in', 'true');

      const doRedirect = () => {
        const rawRedirect = new URLSearchParams(window.location.search).get('redirect') || '';
        const safeRedirect = (/^[a-zA-Z0-9_\-./?=&#]+$/.test(rawRedirect) && !rawRedirect.startsWith('//') && !rawRedirect.includes(':'))
          ? rawRedirect
          : '';
        if (safeRedirect) window.location.href = safeRedirect;
        else if (result.user.role === 'admin') window.location.href = 'admin/index.html';
        else window.location.href = 'dashboard.html';
      };

      if (window.PWA && !window.PWA.isStandalone() && !localStorage.getItem('pwa_installed')) {
        setTimeout(() => {
          window.PWA.showInstallModal({ onDismiss: doRedirect });
        }, 300);
        return;
      }

      setTimeout(doRedirect, 600);
    } else {
      APP.notify(result.error || 'Email atau password salah!', 'error');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.classList.remove('btn-loading');
        submitBtn.innerHTML = origHTML;
      }
    }
  } catch (err) {
    APP.notify('Terjadi kendala saat login. Periksa koneksi internet Anda.', 'error');
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.classList.remove('btn-loading');
      submitBtn.innerHTML = origHTML;
    }
  }
}

async function handleForgotPassword(e) {
  e.preventDefault();
  const form = e.target || document.querySelector('#forgotPasswordModal form');
  const submitBtn = form?.querySelector('button[type="submit"]') || document.querySelector('#forgotPasswordModal button[type="submit"]');
  const origHTML = submitBtn ? submitBtn.innerHTML : 'Kirim Tautan Reset';

  const email = document.getElementById('forgot-email')?.value?.trim();
  if (!email) {
    APP.notify('Masukkan email akun kamu!', 'error');
    return;
  }

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.classList.add('btn-loading');
    submitBtn.innerHTML = '<span class="spinner" style="margin-right:8px;"></span> Mengirim Tautan...';
  }

  try {
    const result = await APP.requestPasswordReset(email);
    if (result.success) {
      closeModal('forgotPasswordModal');
      APP.notify('Tautan reset password sudah dikirim. Periksa email kamu.', 'success', 7000);
    } else {
      APP.notify(result.error || 'Reset password gagal.', 'error');
    }
  } catch (err) {
    APP.notify('Terjadi kesalahan. Coba lagi.', 'error');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.classList.remove('btn-loading');
      submitBtn.innerHTML = origHTML;
    }
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const form = e.target || document.querySelector('#registerModal form');
  const submitBtn = form?.querySelector('button[type="submit"]') || document.querySelector('#registerModal button[type="submit"]');
  const origHTML = submitBtn ? submitBtn.innerHTML : 'Daftar Gratis';

  const name = document.getElementById('reg-name')?.value?.trim();
  const email = (document.getElementById('reg-email')?.value || '').trim().toLowerCase();
  const password = document.getElementById('reg-password')?.value;

  if (!name || !email || !password) {
    APP.notify('Isi semua field!', 'error');
    return;
  }
  if (password.length < 6) {
    APP.notify('Password minimal 6 karakter!', 'error');
    return;
  }

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.classList.add('btn-loading');
    submitBtn.innerHTML = '<span class="spinner" style="margin-right:8px;"></span> Mendaftarkan Akun...';
  }

  try {
    const result = await APP.register(name, email, password);
    if (result.success) {
      if (submitBtn) {
        submitBtn.innerHTML = '<span class="spinner" style="margin-right:8px;"></span> Berhasil! Membuka...';
      }
      APP.notify(`Akun berhasil dibuat! Selamat datang! 🎉`, 'success');
      closeModal('registerModal');
      APP.setupNavbar();
      if (typeof lucide !== 'undefined') lucide.createIcons();
      sessionStorage.setItem('just_logged_in', 'true');
      const rawRedirect = new URLSearchParams(window.location.search).get('redirect') || '';
      const safeRedirect = (/^[a-zA-Z0-9_\-./?=&#]+$/.test(rawRedirect) && !rawRedirect.startsWith('//') && !rawRedirect.includes(':'))
        ? rawRedirect
        : '';
      setTimeout(() => window.location.href = safeRedirect || 'dashboard.html', 700);
    } else {
      APP.notify(result.error || 'Pendaftaran gagal!', 'error');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.classList.remove('btn-loading');
        submitBtn.innerHTML = origHTML;
      }
    }
  } catch (err) {
    APP.notify('Terjadi kendala saat pendaftaran. Coba lagi!', 'error');
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.classList.remove('btn-loading');
      submitBtn.innerHTML = origHTML;
    }
  }
}

// ==================== MANDATORY LOGIN GATE ====================
// Halaman pembuatan & edit laporan mewajibkan pengguna login terlebih dahulu.
(function initMandatoryLoginGate() {
  const PROTECTED_PAGES = new Set([
    'generate.html',
    'generate-pkwu.html',
    'mini-generator.html',
    'preview.html',
    'dashboard.html',
    'payment.html',
    'result.html',
    'reward.html',
    'track.html'
  ]);

  function getCurrentPageName() {
    const parts = (window.location.pathname || '').split('/').filter(Boolean);
    return (parts[parts.length - 1] || 'index.html').toLowerCase();
  }

  function buildLoginRedirectUrl() {
    const page = getCurrentPageName() + (window.location.search || '');
    return `index.html?login=1&redirect=${encodeURIComponent(page)}`;
  }

  function renderAuthGate() {
    if (document.getElementById('joki-auth-gate')) return;
    const overlay = document.createElement('div');
    overlay.id = 'joki-auth-gate';
    overlay.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:99990',
      'background:rgba(10,12,20,0.92)', 'backdrop-filter:blur(10px)',
      '-webkit-backdrop-filter:blur(10px)',
      'display:flex', 'align-items:center', 'justify-content:center',
      'padding:1.25rem', 'font-family:Inter,system-ui,sans-serif'
    ].join(';');

    const hasInlineLogin = Boolean(document.getElementById('loginModal'));
    const redirectUrl = buildLoginRedirectUrl();

    overlay.innerHTML = `
      <div style="max-width:430px;width:100%;background:#111522;border:1px solid rgba(99,102,241,0.35);border-radius:18px;padding:1.75rem 1.5rem;text-align:center;color:#f1f5f9;box-shadow:0 25px 60px rgba(0,0,0,0.65);">
        <div style="width:54px;height:54px;margin:0 auto 1rem;border-radius:14px;background:rgba(99,102,241,0.18);border:1px solid rgba(99,102,241,0.4);display:flex;align-items:center;justify-content:center;font-size:1.5rem;">🔒</div>
        <h2 style="margin:0 0 0.5rem;font-size:1.2rem;font-weight:800;color:#fff;">Wajib Login Terlebih Dahulu</h2>
        <p style="margin:0 0 1.35rem;font-size:0.86rem;line-height:1.55;color:#cbd5e1;">
          Untuk membuat, mengedit, atau melihat pratinjau laporan PKL/PKWU, silakan <strong>masuk ke akun Anda</strong> atau daftar akun baru terlebih dahulu agar progres laporan tersimpan aman.
        </p>
        <div style="display:flex;flex-direction:column;gap:0.6rem;">
          <button type="button" id="joki-auth-gate-login-btn" style="width:100%;padding:0.75rem 1rem;border-radius:10px;border:none;background:linear-gradient(135deg,#4f46e5,#2563eb);color:#fff;font-weight:700;font-size:0.9rem;cursor:pointer;">
            Masuk / Daftar Sekarang
          </button>
          <a href="index.html" style="width:100%;box-sizing:border-box;display:inline-block;padding:0.68rem 1rem;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(255,255,255,0.04);color:#cbd5e1;font-weight:600;font-size:0.84rem;text-decoration:none;">
            ← Kembali ke Beranda
          </a>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    const btn = overlay.querySelector('#joki-auth-gate-login-btn');
    if (btn) {
      btn.addEventListener('click', () => {
        if (hasInlineLogin && typeof openModal === 'function') {
          overlay.style.display = 'none';
          openModal('loginModal');
          // Jika modal login ditutup tanpa login, tampilkan kembali layar wajib login (tidak bisa di-bypass)
          const loginModal = document.getElementById('loginModal');
          if (loginModal && !loginModal.dataset.gateBound) {
            loginModal.dataset.gateBound = '1';
            const restoreGateIfUnauthed = () => {
              setTimeout(() => {
                const stillClosed = loginModal.style.display === 'none' || !loginModal.classList.contains('active') && getComputedStyle(loginModal).display === 'none';
                const u = (typeof APP !== 'undefined' && APP.getUser) ? APP.getUser() : null;
                if (!u && stillClosed) {
                  overlay.style.display = 'flex';
                }
              }, 200);
            };
            loginModal.querySelectorAll('.modal-close, [data-dismiss]').forEach(el => {
              el.addEventListener('click', restoreGateIfUnauthed);
            });
          }
        } else {
          window.location.href = redirectUrl;
        }
      });
    }
  }

  function runGate() {
    const page = getCurrentPageName();
    const user = (typeof APP !== 'undefined' && APP.getUser) ? APP.getUser() : null;

    // Jika datang dari redirect dengan ?login=1 di index.html, buka modal login otomatis
    const params = new URLSearchParams(window.location.search);
    if (!user && params.get('login') === '1' && document.getElementById('loginModal') && typeof openModal === 'function') {
      setTimeout(() => openModal('loginModal'), 150);
    }

    if (PROTECTED_PAGES.has(page) && !user) {
      renderAuthGate();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runGate);
  } else {
    runGate();
  }
})();
