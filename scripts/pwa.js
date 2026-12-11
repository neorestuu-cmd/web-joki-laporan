/**
 * JokiLaporan.id - Progressive Web App (PWA) & APK Installation Engine
 * Features:
 * - Smart interactive install notification banner on pages
 * - Seamless PWA/APK native prompt & device-aware installation modal
 * - Persistent floating launcher shortcut
 * - Service worker registration & offline support
 */

(function () {
  'use strict';

  const pwaIconUrl = new URL('../assets/icon-192.png', document.currentScript.src).href;
  let deferredPrompt = null;
  let isInstalled = false;

  // 1. Detect Standalone / Already Installed
  function isStandalone() {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true ||
      document.referrer.includes('android-app://')
    );
  }

  // 2. Register Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          console.log('[PWA] Service Worker active with scope:', reg.scope);
        })
        .catch((err) => {
          console.warn('[PWA] Service Worker registration failed:', err);
        });
    });
  }

  // 3. Capture beforeinstallprompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    console.log('[PWA] captured beforeinstallprompt event');
    updateInstallButtons(true);
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    isInstalled = true;
    localStorage.setItem('pwa_installed', 'true');
    console.log('[PWA] App successfully installed!');
    if (typeof APP !== 'undefined' && APP.notify) {
      APP.notify('Aplikasi JokiLaporan berhasil dipasang di perangkat kamu! 🎉', 'success');
    }
    closeInstallModal();
    hideBanner();
    hideFloatingLauncher();
    updateInstallButtons(false);
  });

  function updateInstallButtons(available) {
    const navBtns = document.querySelectorAll('#btn-pwa-install-nav, .btn-pwa-nav');
    navBtns.forEach((btn) => {
      if (isStandalone()) {
        btn.style.display = 'none';
      } else {
        btn.style.display = 'inline-flex';
      }
    });
  }

  // 4. Inject PWA Custom Styles
  function injectPwaStyles() {
    if (document.getElementById('pwa-custom-styles')) return;
    const style = document.createElement('style');
    style.id = 'pwa-custom-styles';
    style.innerHTML = `
      /* ─── FLOATING INSTALL NOTIFICATION BANNER ─── */
      .pwa-banner-container {
        position: fixed;
        bottom: 1.25rem;
        left: 1rem;
        right: 1rem;
        max-width: 420px;
        margin: 0 auto;
        z-index: 9990;
        pointer-events: none;
        transform: translateY(120%);
        opacity: 0;
        transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.35s ease;
      }
      .pwa-banner-container.active {
        pointer-events: auto;
        transform: translateY(0);
        opacity: 1;
      }
      .pwa-banner-card {
        background: linear-gradient(135deg, rgba(15, 23, 42, 0.96) 0%, rgba(23, 32, 56, 0.96) 100%);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 16px;
        padding: 0.7rem 0.85rem;
        box-shadow: 0 18px 40px -10px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(59, 130, 246, 0.2);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
      }
      .pwa-banner-left {
        display: flex;
        align-items: center;
        gap: 0.7rem;
        flex: 1;
        min-width: 0;
      }
      .pwa-banner-icon-wrap {
        position: relative;
        width: 42px;
        height: 42px;
        flex-shrink: 0;
      }
      .pwa-banner-icon {
        width: 100%;
        height: 100%;
        border-radius: 11px;
        object-fit: cover;
        box-shadow: 0 4px 12px rgba(37, 99, 235, 0.35);
        border: 1px solid rgba(255, 255, 255, 0.18);
      }
      .pwa-banner-info {
        flex: 1;
        min-width: 0;
      }
      .pwa-banner-title {
        font-size: 0.9rem;
        font-weight: 700;
        color: #fff !important;
        margin: 0;
        line-height: 1.25;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .pwa-banner-desc {
        font-size: 0.74rem;
        color: #94a3b8;
        margin: 0.12rem 0 0 0;
        line-height: 1.25;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .pwa-banner-actions {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        flex-shrink: 0;
      }
      .pwa-banner-btn-install {
        background: linear-gradient(135deg, #2563eb 0%, #06b6d4 100%);
        color: #fff;
        border: none;
        border-radius: 10px;
        padding: 0.5rem 0.85rem;
        font-size: 0.8rem;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        white-space: nowrap;
        box-shadow: 0 4px 14px rgba(37, 99, 235, 0.4);
        transition: transform 0.2s, box-shadow 0.2s, filter 0.2s;
      }
      .pwa-banner-btn-install:hover {
        transform: translateY(-1px);
        filter: brightness(1.08);
        box-shadow: 0 6px 18px rgba(37, 99, 235, 0.55);
      }
      .pwa-banner-btn-close {
        background: #ef4444;
        border: 1px solid rgba(255, 255, 255, 0.18);
        color: #ffffff;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        box-shadow: 0 2px 10px rgba(239, 68, 68, 0.4);
        transition: background 0.2s, transform 0.2s, box-shadow 0.2s;
      }
      .pwa-banner-btn-close:hover {
        background: #dc2626;
        transform: scale(1.06);
        box-shadow: 0 4px 14px rgba(220, 38, 38, 0.55);
      }

      /* ─── FLOATING LAUNCHER PILL ─── */
      .pwa-floating-launcher {
        position: fixed;
        bottom: 1.25rem;
        left: 1.25rem;
        z-index: 9980;
        background: rgba(15, 23, 42, 0.9);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border: 1px solid rgba(99, 102, 241, 0.35);
        color: #cbd5e1;
        padding: 0.45rem 0.85rem;
        border-radius: 999px;
        font-size: 0.78rem;
        font-weight: 600;
        display: none;
        align-items: center;
        gap: 0.45rem;
        cursor: pointer;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
        transition: transform 0.2s, border-color 0.2s, background 0.2s;
      }
      .pwa-floating-launcher:hover {
        transform: translateY(-2px);
        border-color: rgba(99, 102, 241, 0.7);
        background: rgba(20, 29, 54, 0.96);
        color: #fff;
      }
      .pwa-floating-launcher img {
        width: 18px;
        height: 18px;
        border-radius: 5px;
      }

      /* ─── FULL PWA MODAL OVERLAY ─── */
      .pwa-modal-overlay {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.65);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        z-index: 10050;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 1.25rem;
        opacity: 0;
        visibility: hidden;
        transition: opacity 0.3s ease, visibility 0.3s ease;
      }
      .pwa-modal-overlay.active {
        opacity: 1;
        visibility: visible;
      }
      .pwa-modal-card {
        background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
        border: 1.5px solid #3b82f6;
        box-shadow: 0 24px 55px -12px rgba(29, 78, 216, 0.55);
        border-radius: 22px;
        max-width: 400px;
        width: 100%;
        padding: 1.85rem 1.6rem;
        position: relative;
        transform: translateY(20px) scale(0.97);
        transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        text-align: center;
        color: #ffffff;
      }
      .pwa-modal-overlay.active .pwa-modal-card {
        transform: translateY(0) scale(1);
      }
      .pwa-icon-glow {
        width: 72px;
        height: 72px;
        margin: 0 auto 1rem;
        border-radius: 20px;
        background: rgba(255, 255, 255, 0.22);
        padding: 3px;
        box-shadow: 0 8px 24px rgba(15, 23, 42, 0.22);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .pwa-icon-glow img {
        width: 100%;
        height: 100%;
        border-radius: 17px;
        object-fit: cover;
      }
      .pwa-btn-install {
        width: 100%;
        padding: 0.85rem 1.25rem;
        background: #ffffff;
        color: #1d4ed8;
        border: none;
        border-radius: 12px;
        font-weight: 800;
        font-size: 0.92rem;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        box-shadow: 0 6px 18px rgba(15, 23, 42, 0.18);
        transition: transform 0.2s, box-shadow 0.2s;
        margin-bottom: 0.65rem;
      }
      .pwa-btn-install:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 22px rgba(15, 23, 42, 0.28);
      }
      .pwa-btn-dismiss {
        background: transparent;
        border: none;
        color: rgba(255, 255, 255, 0.88);
        font-size: 0.82rem;
        font-weight: 600;
        cursor: pointer;
        padding: 0.45rem;
        text-decoration: underline;
        transition: color 0.2s;
      }
      .pwa-btn-dismiss:hover {
        color: #ffffff;
      }
      .pwa-guide-box {
        background: rgba(15, 23, 42, 0.28);
        border: 1px dashed rgba(255, 255, 255, 0.4);
        border-radius: 10px;
        padding: 0.85rem;
        margin-top: 0.85rem;
        font-size: 0.78rem;
        color: #f8fafc;
        text-align: left;
        display: none;
      }
      .pwa-guide-box ol {
        margin: 0.4rem 0 0 1.2rem;
        padding: 0;
      }
      .pwa-guide-box li {
        margin-bottom: 0.35rem;
        line-height: 1.4;
      }

      @media (max-width: 600px) {
        .pwa-banner-container {
          bottom: 4.75rem;
          left: 0.75rem;
          right: 0.75rem;
        }
        .pwa-banner-card {
          padding: 0.65rem 0.75rem;
          gap: 0.6rem;
        }
        .pwa-banner-title,
        .pwa-banner-desc {
          white-space: normal;
          overflow: visible;
          overflow-wrap: anywhere;
          text-overflow: clip;
        }
        .pwa-banner-btn-install {
          padding: 0.45rem 0.75rem;
          font-size: 0.78rem;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // 5. Create Notification Banner DOM
  function createBannerDOM() {
    if (document.getElementById('pwaInstallBanner')) return;
    injectPwaStyles();

    const banner = document.createElement('div');
    banner.id = 'pwaInstallBanner';
    banner.className = 'pwa-banner-container';
    banner.setAttribute('role', 'alert');
    banner.innerHTML = `
      <div class="pwa-banner-card">
        <div class="pwa-banner-left">
          <div class="pwa-banner-icon-wrap">
            <img src="${pwaIconUrl}" alt="Icon JokiLaporan" class="pwa-banner-icon">
          </div>
          <div class="pwa-banner-info">
            <h4 class="pwa-banner-title">Pasang JokiLaporan</h4>
            <p class="pwa-banner-desc">Akses cepat &amp; ringan</p>
          </div>
        </div>
        <div class="pwa-banner-actions">
          <button type="button" class="pwa-banner-btn-install" onclick="window.PWA.handleBannerInstall()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            <span>Pasang</span>
          </button>
          <button type="button" class="pwa-banner-btn-close" onclick="window.PWA.dismissBanner()" title="Tutup Notifikasi" aria-label="Tutup">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(banner);

    // Also create floating launcher pill
    createFloatingLauncherDOM();

    if (typeof lucide !== 'undefined') lucide.createIcons();
  }

  // 6. Floating Launcher Shortcut
  function createFloatingLauncherDOM() {
    if (document.getElementById('pwaFloatingLauncher')) return;
    const btn = document.createElement('div');
    btn.id = 'pwaFloatingLauncher';
    btn.className = 'pwa-floating-launcher';
    btn.innerHTML = `
      <img src="${pwaIconUrl}" alt="App">
      <span>📲 Pasang Aplikasi</span>
    `;
    btn.onclick = () => {
      showInstallModal();
    };
    document.body.appendChild(btn);
  }

  function showFloatingLauncher() {
    if (isStandalone()) return;
    const btn = document.getElementById('pwaFloatingLauncher');
    if (btn) btn.style.display = 'inline-flex';
  }

  function hideFloatingLauncher() {
    const btn = document.getElementById('pwaFloatingLauncher');
    if (btn) btn.style.display = 'none';
  }

  function showBanner() {
    if (isStandalone()) return;
    if (localStorage.getItem('pwa_installed') === 'true') return;

    createBannerDOM();
    const banner = document.getElementById('pwaInstallBanner');
    if (banner) {
      setTimeout(() => {
        banner.classList.add('active');
        if (typeof lucide !== 'undefined') lucide.createIcons();
      }, 50);
    }
  }

  function hideBanner() {
    const banner = document.getElementById('pwaInstallBanner');
    if (banner) {
      banner.classList.remove('active');
    }
  }

  function dismissBanner() {
    hideBanner();
    // Remember dismissal for 12 hours
    localStorage.setItem('pwa_banner_dismissed_at', Date.now().toString());
    showFloatingLauncher();
  }

  function handleBannerInstall() {
    hideBanner();
    if (deferredPrompt) {
      promptInstall();
    } else {
      showInstallModal();
    }
  }

  // 7. Full Detailed Install Modal
  let onDismissCallback = null;

  function createModalDOM() {
    if (document.getElementById('pwaInstallModal')) return;
    injectPwaStyles();

    const overlay = document.createElement('div');
    overlay.id = 'pwaInstallModal';
    overlay.className = 'pwa-modal-overlay';
    overlay.innerHTML = `
      <div class="pwa-modal-card">
        <div class="pwa-icon-glow">
          <img src="${pwaIconUrl}" alt="JokiLaporan App Icon">
        </div>

        <h3 style="font-size:1.18rem;font-weight:800;color:#ffffff;margin:0 0 0.35rem 0">
          Pasang Aplikasi JokiLaporan
        </h3>
        <p style="font-size:0.84rem;color:rgba(255,255,255,0.9);line-height:1.45;margin:0 0 1.25rem 0">
          Akses lebih cepat &amp; ringan langsung dari layar utama.
        </p>

        <button type="button" class="pwa-btn-install" id="btn-trigger-pwa-install" onclick="window.PWA.promptInstall()">
          <i data-lucide="download" style="width:18px;height:18px"></i> Pasang Sekarang
        </button>

        <button type="button" class="pwa-btn-dismiss" onclick="window.PWA.dismissInstallModal()">
          Lanjut ke Web →
        </button>

        <!-- Manual instructions fallback (for iOS Safari or Chrome when prompt not fired) -->
        <div class="pwa-guide-box" id="pwa-manual-guide">
          <strong>📱 Petunjuk Pemasangan Manual:</strong>
          <div id="pwa-manual-steps"></div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }

  function showInstallModal(options = {}) {
    if (isStandalone()) {
      if (options.onDismiss) options.onDismiss();
      return;
    }
    createModalDOM();
    onDismissCallback = options.onDismiss || null;

    const overlay = document.getElementById('pwaInstallModal');
    if (overlay) {
      overlay.classList.add('active');
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }
  }

  function closeInstallModal() {
    const overlay = document.getElementById('pwaInstallModal');
    if (overlay) {
      overlay.classList.remove('active');
    }
  }

  function dismissInstallModal() {
    closeInstallModal();
    localStorage.setItem('pwa_prompt_dismissed_at', Date.now().toString());
    showFloatingLauncher();
    if (typeof onDismissCallback === 'function') {
      const cb = onDismissCallback;
      onDismissCallback = null;
      cb();
    }
  }

  async function promptInstall() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      console.log('[PWA] User choice outcome:', choice.outcome);
      if (choice.outcome === 'accepted') {
        localStorage.setItem('pwa_installed', 'true');
        closeInstallModal();
        hideBanner();
        hideFloatingLauncher();
        if (typeof onDismissCallback === 'function') {
          const cb = onDismissCallback;
          onDismissCallback = null;
          cb();
        }
      }
      deferredPrompt = null;
      return;
    }

    // Fallback: Detect iOS or other browsers
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    const guideBox = document.getElementById('pwa-manual-guide');
    const stepsEl = document.getElementById('pwa-manual-steps');

    if (guideBox && stepsEl) {
      guideBox.style.display = 'block';
      if (isIOS) {
        stepsEl.innerHTML = `
          <ol>
            <li>Tekan tombol <strong>Bagikan / Share</strong> (ikon kotak dengan panah atas di Safari).</li>
            <li>Gulir ke bawah dan pilih <strong>"Tambah ke Layar Utama" (Add to Home Screen)</strong>.</li>
            <li>Tekan <strong>"Tambah"</strong> di kanan atas. Ikon aplikasi akan langsung muncul di home screen!</li>
          </ol>
        `;
      } else {
        stepsEl.innerHTML = `
          <ol>
            <li>Klik menu titik tiga <strong>(⋮)</strong> di sudut kanan atas browser Chrome / Edge.</li>
            <li>Pilih <strong>"Instal aplikasi"</strong> atau <strong>"Tambahkan ke Layar Utama"</strong>.</li>
            <li>Konfirmasi pemasangan. Aplikasi siap digunakan kapan saja dari layar HP!</li>
          </ol>
        `;
      }
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }
  }

  // 8. Automatic Smart Triggers
  function initSmartPrompt() {
    if (isStandalone()) return;
    if (localStorage.getItem('pwa_installed') === 'true') return;

    // Check banner dismissal
    const dismissedAt = localStorage.getItem('pwa_banner_dismissed_at');
    const twelveHours = 12 * 60 * 60 * 1000;
    const isDismissedRecently = dismissedAt && (Date.now() - parseInt(dismissedAt, 10) < twelveHours);

    if (!isDismissedRecently) {
      // Show floating notification banner after 1.5s
      setTimeout(() => {
        showBanner();
      }, 1500);
    } else {
      // Show discreet floating launcher
      setTimeout(() => {
        showFloatingLauncher();
      }, 1000);
    }
  }

  // Auto initialize on DOM ready
  window.addEventListener('DOMContentLoaded', () => {
    initSmartPrompt();
    updateInstallButtons(false);
  });

  // Expose API
  window.PWA = {
    isStandalone,
    showInstallModal,
    closeInstallModal,
    dismissInstallModal,
    promptInstall,
    showBanner,
    hideBanner,
    dismissBanner,
    handleBannerInstall
  };
})();
