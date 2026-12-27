// api/ai/gemini-key-manager.js
// Centralized Gemini API Key Failover Manager (Zero dependencies, backend-only)
// SECURITY: Never logs, exposes, or returns raw API key values.

'use strict';

class GeminiError extends Error {
  constructor(message, { status = 500, code = 'GEMINI_ERROR', shouldFailover = false, isRetryable = false } = {}) {
    super(message);
    this.name = 'GeminiError';
    this.status = status;
    this.code = code;
    this.shouldFailover = shouldFailover;
    this.isRetryable = isRetryable;
  }
}

const DEFAULT_COOLDOWN_RPM_MS = 60 * 1000;       // 1 menit untuk limit per menit / umum
const DEFAULT_COOLDOWN_RPD_MS = 15 * 60 * 1000;  // 15 menit untuk limit harian / quota
const DEFAULT_INVALID_COOLDOWN_MS = 60 * 60 * 1000; // 1 jam untuk 401/403 (bisa reset via resetKeyStatus)
const BACKOFF_BASE_MS = 400;
const MAX_TRANSIENT_RETRIES = 2;
const MAX_TIMEOUT_RETRIES = 1;

// Status per slot (key_1..key_N). TIDAK pernah menyimpan nilai key mentah.
const keyStates = new Map();
// Pencegahan permintaan ganda yang identik sedang berjalan
const inFlightRequests = new Map();

let _activeKeyId = null;

function sanitizeText(text, key = '') {
  let out = String(text || '');
  if (key && key.length > 6) {
    out = out.split(key).join('[REDACTED]');
  }
  return out
    .replace(/key=[A-Za-z0-9._-]+/gi, 'key=[REDACTED]')
    .replace(/\b(AQ\.Ab8[A-Za-z0-9._-]{10,}|AIza[A-Za-z0-9._-]{10,})\b/g, '[REDACTED]')
    .slice(0, 260);
}

function getSlotId(index) {
  return `key_${index + 1}`;
}

function ensureState(slotId) {
  if (!keyStates.has(slotId)) {
    keyStates.set(slotId, {
      id: slotId,
      status: 'active', // active | limited | cooldown | invalid
      lastUsedAt: null,
      lastErrorCode: null,
      lastErrorReason: null,
      cooldownUntil: 0,
      failureCount: 0,
      successCount: 0
    });
  }
  return keyStates.get(slotId);
}

/**
 * Baca daftar API key secara berurutan (prioritas 1 -> 2 -> 3 -> 4, lalu fallback legacy/db).
 */
function buildEnvKeyPool(extraKeys = []) {
  const ordered = [
    process.env.GEMINI_API_KEY_1 || '',
    process.env.GEMINI_API_KEY_2 || '',
    process.env.GEMINI_API_KEY_3 || '',
    process.env.GEMINI_API_KEY_4 || '',
    process.env.GEMINI_API_KEY || '',
    ...(Array.isArray(extraKeys) ? extraKeys : [])
  ];

  const seen = new Set();
  const pool = [];
  for (const raw of ordered) {
    const clean = String(raw || '').trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    pool.push(clean);
  }
  return pool;
}

/**
 * Klasifikasikan error HTTP/timeout dari Gemini API.
 */
function classifyError(status, errMsg = '', isTimeout = false) {
  const msg = String(errMsg || '').toLowerCase();

  if (isTimeout || msg.includes('abort') || msg.includes('timeout') || msg.includes('etimedout')) {
    return {
      code: 'TIMEOUT',
      status: 504,
      action: 'retry_then_failover',
      cooldownMs: 15 * 1000,
      keyStatus: 'cooldown',
      reason: 'Permintaan ke AI melewati batas waktu (timeout).'
    };
  }

  if (status === 400) {
    return {
      code: 'BAD_REQUEST',
      status: 400,
      action: 'stop', // JANGAN berpindah key pada kesalahan permintaan (HTTP 400)
      cooldownMs: 0,
      keyStatus: 'active',
      reason: 'Format permintaan tidak valid (HTTP 400).'
    };
  }

  if (status === 401 || status === 403 || msg.includes('api_key_invalid') || msg.includes('api key not valid') || msg.includes('permission_denied')) {
    return {
      code: status === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN',
      status: status || 403,
      action: 'mark_invalid_failover',
      cooldownMs: DEFAULT_INVALID_COOLDOWN_MS,
      keyStatus: 'invalid',
      reason: 'Autentikasi atau izin API Key bermasalah.'
    };
  }

  if (status === 429 || msg.includes('resource_exhausted') || msg.includes('quota') || msg.includes('rate limit') || msg.includes('too many requests')) {
    const isDaily = msg.includes('per day') || msg.includes('daily') || msg.includes('rpd') || msg.includes('billing');
    return {
      code: isDaily ? 'QUOTA_DAILY_EXCEEDED' : 'RATE_LIMITED',
      status: 429,
      action: 'cooldown_failover',
      cooldownMs: isDaily ? DEFAULT_COOLDOWN_RPD_MS : DEFAULT_COOLDOWN_RPM_MS,
      keyStatus: 'limited',
      reason: isDaily ? 'Kuota harian API Key habis.' : 'API Key terkena batas permintaan (429).'
    };
  }

  if (status === 500 || status === 503 || status === 502) {
    return {
      code: `HTTP_${status}`,
      status,
      action: 'backoff_retry_then_failover',
      cooldownMs: 20 * 1000,
      keyStatus: 'cooldown',
      reason: `Layanan AI sedang sibuk sementara (HTTP ${status}).`
    };
  }

  return {
    code: status ? `HTTP_${status}` : 'UNKNOWN_ERROR',
    status: status || 500,
    action: 'failover',
    cooldownMs: 10 * 1000,
    keyStatus: 'cooldown',
    reason: 'Terjadi kegagalan sementara pada layanan AI.'
  };
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function isKeyAvailable(state, now = Date.now()) {
  if (state.status === 'invalid') {
    return state.cooldownUntil > 0 && now >= state.cooldownUntil;
  }
  if (state.cooldownUntil && now < state.cooldownUntil) {
    return false;
  }
  // Cooldown selesai -> aktifkan kembali
  if (state.status === 'cooldown' || state.status === 'limited') {
    state.status = 'active';
    state.cooldownUntil = 0;
  }
  return true;
}

/**
 * Eksekusi fungsi panggilan Gemini dengan failover otomatis 1 -> 2 -> 3 -> 4.
 *
 * executor(apiKey, slotMeta) harus mengembalikan hasil jika sukses,
 * atau melempar Error dengan opsional err.status / err.isTimeout.
 */
async function executeWithFailover(executor, options = {}) {
  const {
    extraKeys = [],
    requestId = '',
    onLog = (lvl, msg) => console[lvl === 'error' ? 'error' : lvl === 'warn' ? 'warn' : 'log'](msg)
  } = options;

  const run = async () => {
    const pool = buildEnvKeyPool(extraKeys);
    if (pool.length === 0) {
      throw new GeminiError(
        'Layanan AI belum dikonfigurasi. Tambahkan GEMINI_API_KEY_1 hingga GEMINI_API_KEY_4 di environment variables.',
        { status: 503, code: 'NO_KEYS_CONFIGURED', shouldFailover: false }
      );
    }

    const now = Date.now();
    let triedAny = false;
    let lastClassified = null;
    let lastRawError = null;

    // Urutan prioritas ketat: Key 1 -> Key 2 -> Key 3 -> Key 4
    for (let i = 0; i < pool.length; i++) {
      const apiKey = pool[i];
      const slotId = getSlotId(i);
      const state = ensureState(slotId);

      if (!isKeyAvailable(state, now)) {
        onLog('info', `[GeminiFailover] Melewati ${slotId} (status: ${state.status}).`);
        continue;
      }

      triedAny = true;
      let transientRetries = 0;
      let timeoutRetries = 0;

      while (true) {
        state.lastUsedAt = new Date().toISOString();
        try {
          const result = await executor(apiKey, { slotId, index: i });
          state.status = 'active';
          state.cooldownUntil = 0;
          state.lastErrorCode = null;
          state.lastErrorReason = null;
          state.successCount += 1;
          _activeKeyId = slotId;
          onLog('info', `[GeminiFailover] Sukses menggunakan ${slotId}.`);
          return result;
        } catch (err) {
          lastRawError = err;
          const httpStatus = Number(err?.status || err?.statusCode || 0) || (
            /\b400\b/.test(err?.message || '') ? 400 :
            /\b401\b/.test(err?.message || '') ? 401 :
            /\b403\b/.test(err?.message || '') ? 403 :
            /\b429\b/.test(err?.message || '') ? 429 :
            /\b503\b/.test(err?.message || '') ? 503 :
            /\b500\b/.test(err?.message || '') ? 500 : 0
          );
          const isTimeout = Boolean(err?.isTimeout || err?.name === 'AbortError');
          const safeMsg = sanitizeText(err?.message || 'Error', apiKey);
          const info = classifyError(httpStatus, safeMsg, isTimeout);
          lastClassified = info;

          // HTTP 400: JANGAN ganti key!
          if (info.action === 'stop') {
            onLog('warn', `[GeminiFailover] ${slotId} HTTP 400 (tidak failover): ${safeMsg}`);
            throw new GeminiError(
              `Permintaan AI ditolak karena format tidak valid: ${safeMsg}`,
              { status: 400, code: 'BAD_REQUEST', shouldFailover: false }
            );
          }

          // HTTP 500/503: retry terkontrol dengan exponential backoff
          if (info.action === 'backoff_retry_then_failover' && transientRetries < MAX_TRANSIENT_RETRIES) {
            const delayMs = BACKOFF_BASE_MS * Math.pow(2, transientRetries);
            transientRetries += 1;
            onLog('warn', `[GeminiFailover] ${slotId} ${info.code}, retry #${transientRetries} dalam ${delayMs}ms...`);
            await sleep(delayMs);
            continue;
          }

          // Timeout: retry terbatas lalu pindah key
          if (info.action === 'retry_then_failover' && timeoutRetries < MAX_TIMEOUT_RETRIES) {
            timeoutRetries += 1;
            onLog('warn', `[GeminiFailover] ${slotId} TIMEOUT, retry #${timeoutRetries}...`);
            await sleep(300);
            continue;
          }

          // Catat status kegagalan dan lanjut ke key berikutnya
          state.failureCount += 1;
          state.status = info.keyStatus;
          state.cooldownUntil = Date.now() + info.cooldownMs;
          state.lastErrorCode = info.code;
          state.lastErrorReason = info.reason;
          if (_activeKeyId === slotId) _activeKeyId = null;

          onLog('warn', `[GeminiFailover] ${slotId} -> ${state.status} (${info.code}). Beralih ke key berikutnya...`);
          break;
        }
      }
    }

    if (!triedAny || lastClassified?.status === 429) {
      throw new GeminiError(
        'Kuota layanan AI sedang tidak tersedia. Semua API key sedang terkena batas limit atau cooldown. Silakan coba beberapa saat lagi.',
        { status: 429, code: 'ALL_KEYS_EXHAUSTED', shouldFailover: false }
      );
    }

    const finalMsg = lastClassified?.reason || sanitizeText(lastRawError?.message || 'Semua API Key gagal merespons.');
    throw new GeminiError(
      `Layanan AI sementara tidak tersedia: ${finalMsg}`,
      { status: lastClassified?.status || 503, code: lastClassified?.code || 'ALL_KEYS_FAILED', shouldFailover: false }
    );
  };

  // Pencegahan permintaan ganda jika requestId sama masih in-flight
  if (requestId) {
    if (inFlightRequests.has(requestId)) {
      return inFlightRequests.get(requestId);
    }
    const promise = run().finally(() => inFlightRequests.delete(requestId));
    inFlightRequests.set(requestId, promise);
    return promise;
  }

  return run();
}

/**
 * Status pool aman untuk dashboard/monitoring (TIDAK pernah memuat nilai API key).
 */
function getPoolStatus(extraKeys = []) {
  const pool = buildEnvKeyPool(extraKeys);
  const now = Date.now();
  const keys = pool.map((_, idx) => {
    const slotId = getSlotId(idx);
    const st = ensureState(slotId);
    isKeyAvailable(st, now);
    return {
      id: st.id,
      status: st.status,
      lastUsedAt: st.lastUsedAt,
      cooldownUntil: st.cooldownUntil > now ? new Date(st.cooldownUntil).toISOString() : null,
      failureCount: st.failureCount,
      successCount: st.successCount,
      lastErrorCode: st.lastErrorCode,
      lastErrorReason: st.lastErrorReason
    };
  });

  const availableCount = keys.filter(k => k.status === 'active').length;
  return {
    serviceAvailable: availableCount > 0,
    totalKeys: keys.length,
    availableKeys: availableCount,
    activeKeyId: _activeKeyId,
    keys
  };
}

function resetKeyStates() {
  keyStates.clear();
  _activeKeyId = null;
}

module.exports = {
  GeminiError,
  buildEnvKeyPool,
  classifyError,
  executeWithFailover,
  getPoolStatus,
  resetKeyStates,
  sanitizeText
};
