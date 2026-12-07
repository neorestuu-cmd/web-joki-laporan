/**
 * JokiLaporan.id — Payment Module (payment.js)
 * Flow: Pilih Metode → Lihat Rekening → Transfer → Konfirmasi WA
 */

const PAYMENT = (() => {
  // ─── Config ─────────────────────────────────────────────────────────────
  const WA_NUMBER = '6287758175436'; // Nomor WhatsApp bisnis aktif

  const PAYMENT_INFO = {
    dana: {
      label: 'DANA',
      accountId: 'dana-number',
      boxId: 'account-box-dana',
      amountRowId: 'dana-amount-row',
    },
    seabank: {
      label: 'SeaBank',
      accountId: 'seabank-number',
      boxId: 'account-box-seabank',
      amountRowId: 'seabank-amount-row',
    },
    qris: {
      label: 'QRIS',
      boxId: 'account-box-qris',
      amountRowId: 'qris-amount-row',
    },
  };

  const PLAN_DATA = (typeof PACKAGES !== 'undefined') ? {
    free:    PACKAGES.basic,
    basic:   PACKAGES.basic,
    pro:     PACKAGES.pro,
    premium: PACKAGES.premium,
  } : {
    free:    { name: 'Basic', price: 0, priceStr: 'Gratis', features: ['1x Laporan PKL', 'Download PDF', 'Sponsor reward 15-30 detik'] },
    basic:   { name: 'Basic', price: 0, priceStr: 'Gratis', features: ['1x Laporan PKL', 'Download PDF', 'Sponsor reward 15-30 detik'] },
    pro:     { name: 'Pro', price: 30000, priceStr: 'Rp 30.000', features: ['1x Laporan PKL', 'PDF & DOCX', 'Tanpa Watermark', '5x Revisi'] },
    premium: { name: 'Premium (AI-Assisted)', price: 50000, priceStr: 'Rp 50.000', features: ['3x Laporan', 'PDF & DOCX', 'Asistensi AI Bab I, IV, V', 'Tanpa Watermark', '10x Revisi'] },
  };

  let selectedMethod = null;
  let currentPlan = null;
  let currentOrder = null;

  // FIX #4 & #6: Simpan referensi agar bisa di-remove/clear dengan benar
  let _storageListener = null;
  let _countdownInterval = null;

  // ─── Helpers ─────────────────────────────────────────────────────────────
  function makeSvgCheck() {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="check-icon"><polyline points="20 6 9 17 4 12"/></svg>`;
  }

  function buildWaMessage(method, plan, orderId) {
    const methodLabel = method === 'dana' ? 'DANA' : method === 'seabank' ? 'SeaBank' : 'QRIS';
    const formData = (typeof APP !== 'undefined' && APP.getFormData) ? APP.getFormData() : null;
    const isPkwu = formData && (formData.reportType === 'pkwu' || Boolean(formData.namaKelompok));
    const reportTypeStr = isPkwu
      ? `Laporan PKWU (${formData.namaProduk || formData.namaKelompok || 'Wirausaha'})`
      : `Laporan PKL (${formData?.jurusan || 'SMK'})`;

    const msg =
      `Halo JokiLaporan, saya sudah transfer!%0A%0A` +
      `📋 *Detail Pesanan:*%0A` +
      `• ID Pesanan: *${orderId}*%0A` +
      `• Jenis: *${encodeURIComponent(reportTypeStr)}*%0A` +
      `• Paket: *${encodeURIComponent(plan.name)}*%0A` +
      `• Total: *${encodeURIComponent(plan.priceStr)}*%0A` +
      `• Metode: *${methodLabel}*%0A%0A` +
      `Mohon segera diproses. Saya lampirkan bukti transfer. Terima kasih! 🙏`;
    return `https://wa.me/${WA_NUMBER}?text=${msg}`;
  }

  function showAmountRow(rowId, priceStr) {
    const el = document.getElementById(rowId);
    if (!el) return;
    el.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:center;gap:0.5rem;background:rgba(99,102,241,0.08);border:1px solid rgba(99,102,241,0.2);border-radius:var(--radius-md);padding:0.6rem 1rem">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
        <span style="font-size:0.82rem;color:var(--text-secondary)">Nominal transfer:</span>
        <span style="font-weight:800;font-size:1rem;background:var(--grad-primary);-webkit-background-clip:text;-webkit-text-fill-color:transparent">${priceStr}</span>
      </div>`;
  }

  // ─── Init ────────────────────────────────────────────────────────────────
  function init() {
    const planData = APP.getSelectedPlan();
    if (!planData) {
      window.location.href = 'generate.html';
      return;
    }

    currentPlan = planData;
    const plan = PLAN_DATA[planData.id] || PLAN_DATA.pro;

    // Populate summary
    const nameEl = document.getElementById('summary-plan-name');
    if (nameEl) nameEl.textContent = plan.name;

    const repTypeEl = document.getElementById('summary-report-type');
    const existingForm = (typeof APP !== 'undefined' && APP.getFormData) ? APP.getFormData() : null;
    const isPkwu = existingForm && (existingForm.reportType === 'pkwu' || Boolean(existingForm.namaKelompok));
    if (repTypeEl) {
      if (isPkwu) {
        repTypeEl.textContent = `Laporan PKWU — ${existingForm.namaProduk || existingForm.namaKelompok || 'Wirausaha'}`;
      } else {
        repTypeEl.textContent = `Laporan PKL${existingForm?.jurusan ? ' (' + existingForm.jurusan + ')' : ''}`;
      }
    }

    const iconEl = document.getElementById('summary-plan-icon');
    if (iconEl) {
      const icon = planData.id === 'premium' ? 'crown' : planData.id === 'pro' ? 'star' : 'file';
      iconEl.innerHTML = `<i data-lucide="${icon}"></i>`;
    }

    const badgeEl = document.getElementById('summary-plan-badge-el');
    if (badgeEl && typeof PACKAGES !== 'undefined') {
      const pkg = PLAN_DATA[planData.id];
      if (pkg && pkg.badge) {
        badgeEl.innerHTML = `<span class="badge ${pkg.badgeClass || 'badge-primary'}">${pkg.badge}</span>`;
      }
    }

    const priceEl = document.getElementById('summary-price');
    if (priceEl) priceEl.textContent = plan.priceStr;

    const totalEl = document.getElementById('summary-total');
    if (totalEl) totalEl.textContent = plan.priceStr;

    const featEl = document.getElementById('summary-features');
    if (featEl) {
      const features = plan.features || [];
      featEl.innerHTML = features.map(f =>
        `<li>${makeSvgCheck()} <span>${f}</span></li>`
      ).join('');
    }

    // Free plan — hide method selection, show free CTA
    if (planData.id === 'free' || planData.id === 'basic') {
      const methodGrid = document.querySelector('.pay-method-grid');
      if (methodGrid) methodGrid.style.display = 'none';
      const freeCtaEl = document.getElementById('cta-free');
      if (freeCtaEl) freeCtaEl.style.display = 'block';
      const heading = document.querySelector('#screen-method h2');
      if (heading) heading.innerHTML = `<i data-lucide="play-circle"></i> Paket Gratis — Lanjut ke Reward`;
    }

    // Render detailed report context
    const previewData = (typeof APP !== 'undefined' && APP.storage) ? APP.storage.get('joki_preview_data') : null;
    const wizardData = (typeof APP !== 'undefined' && APP.storage) ? APP.storage.get('joki_wizard_autosave') : null;
    const pkwuData = (typeof APP !== 'undefined' && APP.storage) ? APP.storage.get('joki_pkwu_autosave') : null;
    const reportSrc = existingForm || previewData || wizardData || pkwuData;

    const detailsBox = document.getElementById('summary-report-details');
    if (detailsBox && reportSrc) {
      const isPkwu = reportSrc.reportType === 'pkwu' || Boolean(reportSrc.namaKelompok);
      const student = reportSrc.namaSiswa || reportSrc.ketuaKelompok || reportSrc.namaKelompok || '';
      const school = reportSrc.sekolah || reportSrc.namaSekolah || '';
      const target = isPkwu
        ? (reportSrc.namaProduk ? `Produk: ${reportSrc.namaProduk}` : '')
        : (reportSrc.namaPerusahaan ? `DU/DI: ${reportSrc.namaPerusahaan}` : '');

      if (student || school || target) {
        detailsBox.style.display = 'block';
        const stEl = document.getElementById('summary-detail-student');
        if (stEl) stEl.textContent = `${isPkwu ? 'Kelompok/Ketua' : 'Siswa'}: ${student || '-'}`;
        const scEl = document.getElementById('summary-detail-school');
        if (scEl) scEl.textContent = `Sekolah: ${school || '-'}`;
        const tgEl = document.getElementById('summary-detail-target');
        if (tgEl) tgEl.textContent = target || 'Format Standar SMK';
      }
    }

    startPaymentCountdown();

    const waInput = document.getElementById('client-wa-input');
    if (waInput) {
      const existingUser = (typeof APP !== 'undefined' && APP.getUser) ? APP.getUser() : null;
      const existingForm = (typeof APP !== 'undefined' && APP.getFormData) ? APP.getFormData() : null;
      const prefillWa = existingUser?.phone || existingForm?.nomorWa || existingForm?.wa || '';
      if (prefillWa && !waInput.value) waInput.value = prefillWa;
      waInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/[^\d+ -]/g, '');
      });
    }

    if (typeof lucide !== 'undefined') lucide.createIcons();
  }

  function startPaymentCountdown() {
    const countdownEl = document.getElementById('payment-countdown');
    if (!countdownEl) return;

    let expiresAt = sessionStorage.getItem('joki_pay_timer_expires');
    const now = Date.now();
    if (!expiresAt || Number(expiresAt) <= now) {
      expiresAt = now + 15 * 60 * 1000;
      sessionStorage.setItem('joki_pay_timer_expires', expiresAt);
    } else {
      expiresAt = Number(expiresAt);
    }

    function updateTimer() {
      const remainingSec = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
      const m = Math.floor(remainingSec / 60);
      const s = remainingSec % 60;
      countdownEl.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      // Berhenti saat habis
      if (remainingSec <= 0 && _countdownInterval) {
        clearInterval(_countdownInterval);
        _countdownInterval = null;
      }
    }

    // FIX #6: Simpan interval ID agar bisa di-clear, hentikan interval lama dulu
    if (_countdownInterval) clearInterval(_countdownInterval);
    updateTimer();
    _countdownInterval = setInterval(updateTimer, 1000);
  }

  // ─── Select Method ────────────────────────────────────────────────────────
  function selectMethod(el, method) {
    selectedMethod = method;

    // Update radio visuals
    document.querySelectorAll('.payment-method').forEach(m => m.classList.remove('selected'));
    el.classList.add('selected');

    const infoEl = document.getElementById('payment-detail-info');
    if (infoEl) infoEl.style.display = 'block';

    // Hide all boxes then show selected
    Object.values(PAYMENT_INFO).forEach(p => {
      const box = document.getElementById(p.boxId);
      if (box) box.style.display = 'none';
    });

    const info = PAYMENT_INFO[method];
    if (!info) return;

    const box = document.getElementById(info.boxId);
    if (box) {
      box.style.display = 'block';
      box.style.animation = 'fadeInUp 0.3s ease';
    }

    // Show amount
    const plan = PLAN_DATA[currentPlan?.id] || PLAN_DATA.pro;
    showAmountRow(info.amountRowId, plan.priceStr);

    // Show CTA
    const ctaEl = document.getElementById('cta-buttons');
    if (ctaEl) ctaEl.style.display = 'block';

    // Update step 3
    const step3 = document.getElementById('step-3');
    if (step3) {
      step3.classList.add('active');
    }

    if (typeof lucide !== 'undefined') lucide.createIcons();
  }

  // ─── Copy number helper ────────────────────────────────────────────────────
  function copyNumber(elementId, btnEl) {
    const el = document.getElementById(elementId);
    if (!el) return;
    const text = el.textContent.replace(/\s/g, '');
    navigator.clipboard.writeText(text).then(() => {
      btnEl.classList.add('copied');
      btnEl.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg> Tersalin!`;
      setTimeout(() => {
        btnEl.classList.remove('copied');
        btnEl.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg> Salin`;
      }, 2500);
    }).catch(() => {
      // Fallback for older browsers
      APP.notify('Salin manual: ' + text, 'info');
    });
  }

  // ─── Confirm Transfer ─────────────────────────────────────────────────────
  function confirmTransfer() {
    if (!selectedMethod) {
      APP.notify('Pilih metode pembayaran terlebih dahulu!', 'warning');
      return;
    }

    const planData = APP.getSelectedPlan();
    if (!planData) {
      APP.notify('Data paket tidak ditemukan. Silakan mulai ulang.', 'error');
      return;
    }

    // FIX #1: Bungkus createOrder dengan try/catch agar crash tidak silent
    const formData = APP.getFormData();
    let order;
    try {
      order = APP.createOrder(planData.id, formData);
      if (!order || !order.id) throw new Error('Order ID tidak terbentuk.');
    } catch (e) {
      console.error('[Payment] Gagal membuat pesanan:', e);
      APP.notify('Gagal membuat pesanan. Coba refresh halaman dan ulangi.', 'error');
      return;
    }
    currentOrder = order;

    // FIX #2: Validasi nomor WA dengan regex format Indonesia yang benar
    const clientWaInput = document.getElementById('client-wa-input');
    let rawWa = clientWaInput?.value?.trim() || '';
    let clientWa = rawWa.replace(/\D/g, '');
    if (clientWa.startsWith('0')) {
      clientWa = '62' + clientWa.slice(1);
    } else if (clientWa.length > 0 && !clientWa.startsWith('62')) {
      clientWa = '62' + clientWa;
    }
    const isValidWa = /^62[0-9]{8,13}$/.test(clientWa);
    if (!isValidWa) {
      APP.notify('Nomor WhatsApp tidak valid. Masukkan nomor aktif (contoh: 081234567890)', 'warning');
      clientWaInput?.focus();
      return;
    }

    // Update user plan info
    const user = APP.getUser();
    if (user) {
      const revisions = planData.id === 'pro' ? 5 : planData.id === 'premium' ? 10 : 0;
      APP.updateUser({ plan: planData.id, revisions, pendingOrderId: order.id });
    }

    const plan = PLAN_DATA[planData.id] || PLAN_DATA.pro;

    // Track in joki_payment_orders for Admin Payment Confirmation panel
    const PAY_KEY = 'joki_payment_orders';
    const payOrders = APP.storage.get(PAY_KEY) || [];
    const isPkwuOrder = formData && (formData.reportType === 'pkwu' || Boolean(formData.namaKelompok));
    const clientName = user?.name || (isPkwuOrder ? (formData?.ketuaKelompok || formData?.namaKelompok || 'Kelompok PKWU') : (formData?.namaSiswa || 'Klien Siswa'));
    const existingIdx = payOrders.findIndex(o => o.id === order.id);
    const orderData = {
      id: order.id,
      userId: user?.id || '',
      clientName: clientName,
      clientWa: clientWa,
      plan: planData.id,
      method: selectedMethod,
      amount: plan.price || 0,
      status: 'pending',
      note: '',
      createdAt: order.createdAt || new Date().toISOString(),
      confirmedAt: null,
      formData: formData || {}
    };

    if (existingIdx !== -1) {
      payOrders[existingIdx] = orderData;
    } else {
      payOrders.push(orderData);
    }
    APP.storage.set(PAY_KEY, payOrders);

    // Show waiting screen
    document.getElementById('screen-method').style.display = 'none';
    const waitScreen = document.getElementById('screen-waiting');
    waitScreen.classList.add('active');

    // Set order ID
    const orderIdEl = document.getElementById('waiting-order-id');
    if (orderIdEl) orderIdEl.textContent = order.id;

    // Set WA link
    const waLink = document.getElementById('wa-confirm-link');
    if (waLink) waLink.href = buildWaMessage(selectedMethod, plan, order.id);

    // Update steps
    updateSteps(4);

    // Request browser notification permission for status alerts
    requestNotificationPermission();

    // Start auto polling for verification
    clearInterval(statusPollInterval);
    statusPollInterval = setInterval(() => checkOrderStatus(false), 4000);

    // FIX #4: Hapus listener lama dulu agar tidak duplikat, lalu daftarkan yang baru
    if (_storageListener) window.removeEventListener('storage', _storageListener);
    _storageListener = (e) => {
      if (e.key === 'joki_payment_orders') checkOrderStatus(true);
    };
    window.addEventListener('storage', _storageListener);

    // FIX #5: Pause/resume polling saat tab aktif/tidak aktif (hemat bandwidth)
    document.removeEventListener('visibilitychange', _handleVisibilityChange);
    document.addEventListener('visibilitychange', _handleVisibilityChange);

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (typeof lucide !== 'undefined') lucide.createIcons();
  }

  // FIX #5: Handler untuk pause polling saat user beralih tab
  function _handleVisibilityChange() {
    if (document.hidden) {
      clearInterval(statusPollInterval);
      statusPollInterval = null;
    } else if (currentOrder) {
      checkOrderStatus(false);
      statusPollInterval = setInterval(() => checkOrderStatus(false), 4000);
    }
  }

  // ─── Sound & Browser Notification ─────────────────────────────────────────
  function playSuccessChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const o1 = ctx.createOscillator();
      const g1 = ctx.createGain();
      o1.type = 'sine';
      o1.frequency.setValueAtTime(659.25, now);
      g1.gain.setValueAtTime(0.18, now);
      g1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      o1.connect(g1);
      g1.connect(ctx.destination);
      o1.start(now);
      o1.stop(now + 0.35);

      const o2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(987.77, now + 0.18);
      g2.gain.setValueAtTime(0.22, now + 0.18);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      o2.connect(g2);
      g2.connect(ctx.destination);
      o2.start(now + 0.18);
      o2.stop(now + 0.65);
    } catch(e) {}
  }

  function triggerDesktopNotification(title, body) {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      try { new Notification(title, { body, icon: 'assets/LOGO-SMKN-1-PRACI-822x1024.png' }); } catch(e) {}
    }
  }

  function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  }

  // ─── Live Status Check ───────────────────────────────────────────────────
  let statusPollInterval = null;

  // FIX #3: Tambahkan AbortController dengan timeout 8 detik agar fetch tidak hang
  async function syncRemoteOrderData() {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    try {
      let session = null;
      try { session = JSON.parse(localStorage.getItem('joki_supabase_session') || 'null'); } catch (_) {}
      const res = await fetch('/api/storage', {
        headers: session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {},
        signal: controller.signal
      });
      if (res.ok) {
        const payload = await res.json();
        if (Array.isArray(payload.data)) {
          const item = payload.data.find(d => d.key === 'joki_payment_orders');
          if (item && item.value) {
            localStorage.setItem('joki_payment_orders', JSON.stringify(item.value));
          }
        }
      }
    } catch (e) {
      if (e.name === 'AbortError') {
        console.warn('[Payment] syncRemoteOrderData timeout — melanjutkan dengan data lokal.');
      }
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async function checkOrderStatus(showToast = false) {
    await syncRemoteOrderData();
    const orderId = currentOrder?.id || document.getElementById('waiting-order-id')?.textContent?.trim();
    if (!orderId || orderId === '-') return;

    const icon = document.getElementById('btn-check-status-icon');
    if (icon) icon.classList.add('spin');

    const PAY_KEY = 'joki_payment_orders';
    const payOrders = APP.storage.get(PAY_KEY) || [];
    const order = payOrders.find(o => o.id === orderId);

    const badgeEl = document.getElementById('tracker-status-badge');
    const msgEl = document.getElementById('tracker-message-area');
    const dotEl = document.getElementById('tracker-dot');
    const actionBtn = document.getElementById('tracker-action-btn');
    const iconPulse = document.querySelector('.waiting-icon-pulse');

    if (!order) {
      if (icon) setTimeout(() => icon.classList.remove('spin'), 400);
      return;
    }

      if (order.status === 'paid') {
        playSuccessChime();
        triggerDesktopNotification('🎉 Pembayaran Dikonfirmasi!', 'Pesanan ' + orderId + ' telah disetujui admin. Laporan Anda siap diunduh!');
        if (badgeEl) {
          badgeEl.className = 'badge badge-success';
          badgeEl.textContent = '✅ Dikonfirmasi!';
        }
        if (dotEl) {
          dotEl.style.background = '#22c55e';
          dotEl.style.boxShadow = '0 0 10px #22c55e';
        }
        if (msgEl) {
          msgEl.innerHTML = '<strong style="color:#86efac">Hore, pembayaranmu sudah dikonfirmasi admin! 🎉</strong><br>Paket kamu sudah aktif. Kamu sekarang bisa langsung mengunduh dan mencetak naskah laporan lengkap tanpa watermark.';
        }
        if (actionBtn) {
          actionBtn.href = `result.html?id=${orderId}`;
          actionBtn.style.display = 'inline-flex';
        }
        if (iconPulse) {
          iconPulse.textContent = '🎉';
        }
        updateSteps(5);

        if (statusPollInterval) {
          clearInterval(statusPollInterval);
          statusPollInterval = null;
        }
        // FIX #6: Hentikan countdown timer saat sudah paid
        if (_countdownInterval) {
          clearInterval(_countdownInterval);
          _countdownInterval = null;
        }
        // Bersihkan listener yang tidak lagi diperlukan
        if (_storageListener) {
          window.removeEventListener('storage', _storageListener);
          _storageListener = null;
        }
        document.removeEventListener('visibilitychange', _handleVisibilityChange);

        if (showToast) {
          APP.notify('Pembayaran terkonfirmasi! Mengalihkan...', 'success');
        }
      } else if (order.status === 'rejected') {
      if (badgeEl) {
        badgeEl.className = 'badge badge-danger';
        badgeEl.textContent = '❌ Ditolak';
      }
      if (dotEl) {
        dotEl.style.background = '#ef4444';
        dotEl.style.boxShadow = '0 0 10px #ef4444';
      }
      if (msgEl) {
        msgEl.innerHTML = `<strong style="color:#fca5a5">Pembayaran belum dapat disetujui.</strong><br>Catatan admin: ${order.note || 'Bukti transfer tidak sesuai atau dana belum masuk'}. Silakan hubungi admin via WhatsApp untuk bantuan.`;
      }
      if (showToast) {
        APP.notify('Pesanan ditolak oleh admin. Silakan cek catatan.', 'warning');
      }
    } else {
      // Pending
      if (badgeEl) {
        badgeEl.className = 'badge badge-warning';
        badgeEl.textContent = '⏳ Menunggu Verifikasi';
      }
      if (showToast) {
        APP.notify('Pesanan masih dalam antrean verifikasi admin.', 'info');
      }
    }

    if (icon) {
      setTimeout(() => icon.classList.remove('spin'), 400);
    }
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }

  // ─── Free plan proceed ────────────────────────────────────────────────────
  function proceedFree() {
    const planData = APP.getSelectedPlan();
    if (!planData) { window.location.href = 'generate.html'; return; }
    const formData = APP.getFormData();
    const order = APP.createOrder('free', formData);
    window.location.href = `reward.html?orderId=${order.id}&feature=pdf`;
  }

  // ─── Update step indicators ───────────────────────────────────────────────
  function updateSteps(activeStep) {
    for (let i = 1; i <= 5; i++) {
      const el = document.getElementById(`step-${i}`);
      if (!el) continue;
      el.classList.remove('active', 'done');
      if (i < activeStep) {
        el.classList.add('done');
        el.querySelector('.pay-step-num').innerHTML =
          `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`;
      } else if (i === activeStep) {
        el.classList.add('active');
      }
    }
  }

  return { init, selectMethod, copyNumber, confirmTransfer, proceedFree, checkOrderStatus };
})();

// Auto-init
document.addEventListener('DOMContentLoaded', () => {
  if (typeof APP !== 'undefined' && APP.setupNavbar) APP.setupNavbar();
  PAYMENT.init();
});
