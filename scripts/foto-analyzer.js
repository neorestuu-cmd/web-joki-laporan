/**
 * JokiLaporan.id — AI Foto Analyzer (scripts/foto-analyzer.js)
 * Menganalisis foto dokumentasi PKL menggunakan Gemini Vision API
 * Terintegrasi dengan sistem laporan, jurusan, BAB, dan Live Preview.
 */

const FOTO_ANALYZER = (() => {
  // ======================== STATE ========================
  let _currentAnalysis = null;    // Hasil analisis terakhir
  let _pendingFile = null;        // File foto yang sedang dianalisis
  let _pendingDataUrl = null;     // DataURL foto yang sedang dianalisis
  let _onInsertCallback = null;   // Callback saat user klik "Masukkan ke Laporan"
  let _nomorGambarCounter = {};   // {bab: counter} — pelacak nomor gambar per BAB
  let _panelEl = null;            // Referensi elemen panel UI
  let _isAnalyzing = false;       // Guard anti-spam request berulang
  let _contextOverride = null;    // Konteks tambahan dari halaman pemanggil (mis. generate.html)

  // ======================== HELPER ========================
  function getReportContext() {
    // Ambil data laporan dari localStorage (sama dengan sistem existing)
    try {
      let data = typeof APP !== 'undefined' && APP.storage
        ? APP.storage.get('joki_preview_data')
        : localStorage.getItem('joki_preview_data');
      if (typeof data === 'string') data = JSON.parse(data);
      return data || {};
    } catch (_) { return {}; }
  }

  function getNomorGambar(bab) {
    const key = bab || 'bab3';
    if (!_nomorGambarCounter[key]) _nomorGambarCounter[key] = 0;
    _nomorGambarCounter[key]++;
    return _nomorGambarCounter[key];
  }

  function resetNomorGambar(bab) {
    if (bab) delete _nomorGambarCounter[bab];
    else _nomorGambarCounter = {};
  }

  function getBabLabel(bab) {
    const map = {
      bab1: 'BAB I', bab2: 'BAB II', bab3: 'BAB III',
      bab4: 'BAB IV', bab5: 'BAB V', bab6: 'BAB VI',
      lampiran: 'Lampiran'
    };
    return map[bab] || (bab ? bab.toUpperCase() : 'BAB III');
  }

  function getBabRomawi(bab) {
    const map = {
      bab1: 'I', bab2: 'II', bab3: 'III',
      bab4: 'IV', bab5: 'V', bab6: 'VI',
      lampiran: 'L'
    };
    return map[bab] || 'III';
  }

  // Kompres gambar ke maks 1024px dan kualitas 0.75 sebelum dikirim
  function compressImage(file, maxPx = 1024, quality = 0.75) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let { width, height } = img;
        if (width > maxPx || height > maxPx) {
          if (width > height) { height = Math.round(height * maxPx / width); width = maxPx; }
          else { width = Math.round(width * maxPx / height); height = maxPx; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(blob => {
          if (!blob) return reject(new Error('Gagal mengompres gambar.'));
          const reader = new FileReader();
          reader.onload = e => resolve({ dataUrl: e.target.result, mimeType: 'image/jpeg' });
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        }, 'image/jpeg', quality);
      };
      img.onerror = () => reject(new Error('Gagal memuat gambar.'));
      img.src = url;
    });
  }

  // ======================== CORE: ANALISIS FOTO ========================
  async function analyzeDataUrl(dataUrl, mimeType = 'image/jpeg', options = {}) {
    if (_isAnalyzing) {
      throw new Error('Analisis foto sebelumnya masih berlangsung. Mohon tunggu sebentar.');
    }
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.includes(',')) {
      throw new Error('Data gambar tidak valid.');
    }

    _isAnalyzing = true;
    try {
      const bab = options.bab || 'bab3';
      _pendingDataUrl = dataUrl;

      const base64 = dataUrl.split(',')[1];
      if (!base64) throw new Error('Gagal membaca data gambar.');

      const storedCtx = getReportContext();
      const mergedCtx = Object.assign({}, storedCtx, _contextOverride || {}, options.context || {});
      const nomorGambar = options.nomorGambar || getNomorGambar(bab);

      const requestPayload = {
        imageBase64: base64,
        mimeType: mimeType || 'image/jpeg',
        context: {
          jurusan: mergedCtx.jurusan || options.jurusan || '',
          namaPerusahaan: mergedCtx.namaPerusahaan || options.namaPerusahaan || '',
          bidangUsaha: mergedCtx.bidangUsaha || options.bidangUsaha || '',
          activityName: mergedCtx.activityName || options.activityName || '',
          activityDesc: mergedCtx.activityDesc || options.activityDesc || '',
          bab: getBabLabel(bab),
          nomorGambar
        }
      };

      const res = await fetch('/api/ai/analyze-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestPayload)
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Server error HTTP ${res.status}`);
      }

      const data = await res.json();
      if (!data.success || !data.analysis) {
        throw new Error(data.error || 'Analisis AI tidak menghasilkan respons.');
      }

      _currentAnalysis = {
        ...data.analysis,
        _file: _pendingFile,
        _dataUrl: _pendingDataUrl,
        _bab: bab,
        _nomorGambar: nomorGambar
      };

      return _currentAnalysis;
    } finally {
      _isAnalyzing = false;
    }
  }

  async function analyzePhoto(file, options = {}) {
    if (!file || !file.type.startsWith('image/')) {
      throw new Error('File harus berupa gambar (JPG, PNG, WEBP).');
    }
    if (file.size > 20_000_000) {
      throw new Error('Ukuran foto maksimal 20MB.');
    }

    _pendingFile = file;

    // Kompres gambar sebelum kirim
    let compressed;
    try {
      compressed = await compressImage(file, 1200, 0.78);
    } catch (_) {
      compressed = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = e => resolve({ dataUrl: e.target.result, mimeType: file.type || 'image/jpeg' });
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    return analyzeDataUrl(compressed.dataUrl, compressed.mimeType, options);
  }

  // ======================== UI: PANEL ANALISIS ========================
  function ensurePanel() {
    if (_panelEl && document.body.contains(_panelEl)) return _panelEl;

    // Inject CSS panel jika belum ada
    if (!document.getElementById('foto-analyzer-styles')) {
      const style = document.createElement('style');
      style.id = 'foto-analyzer-styles';
      style.textContent = `
/* ===== FOTO ANALYZER PANEL ===== */
#foto-analyzer-panel {
  position: fixed; inset: 0; z-index: 10000;
  display: flex; align-items: center; justify-content: center;
  background: rgba(0,0,0,0.75); backdrop-filter: blur(4px);
  padding: 1rem; box-sizing: border-box;
}
#foto-analyzer-panel.hidden { display: none !important; }
.fa-modal {
  background: #0f1117; border: 1px solid rgba(255,255,255,0.1);
  border-radius: 16px; width: 100%; max-width: 740px; max-height: 90vh;
  overflow: hidden; display: flex; flex-direction: column;
  box-shadow: 0 25px 60px rgba(0,0,0,0.6); color: #e2e8f0;
  font-family: system-ui, -apple-system, sans-serif;
}
.fa-modal-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 1rem 1.25rem 0.75rem; border-bottom: 1px solid rgba(255,255,255,0.08);
  flex-shrink: 0;
}
.fa-modal-header h3 {
  margin: 0; font-size: 1rem; font-weight: 600; color: #f1f5f9;
  display: flex; align-items: center; gap: 0.5rem;
}
.fa-modal-header h3 span.fa-badge {
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: white; font-size: 0.65rem; font-weight: 700;
  padding: 2px 7px; border-radius: 999px; letter-spacing: 0.5px;
}
.fa-close-btn {
  background: none; border: none; color: #94a3b8; cursor: pointer;
  font-size: 1.25rem; padding: 4px 8px; border-radius: 6px; line-height:1;
}
.fa-close-btn:hover { background: rgba(255,255,255,0.08); color: #f1f5f9; }
.fa-modal-body {
  overflow-y: auto; padding: 1rem 1.25rem; flex: 1; display: flex;
  flex-direction: column; gap: 0.85rem;
}
/* Loading state */
.fa-loading {
  display: flex; flex-direction: column; align-items: center;
  justify-content: center; padding: 2.5rem 1rem; gap: 1rem; color: #94a3b8;
}
.fa-spinner {
  width: 36px; height: 36px; border: 3px solid rgba(99,102,241,0.2);
  border-top-color: #6366f1; border-radius: 50%;
  animation: fa-spin 0.8s linear infinite;
}
@keyframes fa-spin { to { transform: rotate(360deg); } }
/* Upload area */
.fa-upload-zone {
  border: 2px dashed rgba(99,102,241,0.4); border-radius: 10px;
  padding: 1.5rem; text-align: center; color: #94a3b8;
  cursor: pointer; transition: all 0.2s; background: rgba(99,102,241,0.03);
}
.fa-upload-zone:hover, .fa-upload-zone.dragover {
  border-color: #6366f1; background: rgba(99,102,241,0.08); color: #c7d2fe;
}
.fa-upload-icon { font-size: 2rem; margin-bottom: 0.5rem; }
.fa-upload-zone p { margin: 0.25rem 0; font-size: 0.85rem; }
.fa-upload-zone small { font-size: 0.75rem; color: #64748b; }
/* Preview thumbnail */
.fa-preview-row {
  display: flex; gap: 0.75rem; align-items: flex-start;
}
.fa-thumb-wrap {
  flex-shrink: 0; width: 90px; height: 90px; border-radius: 8px;
  overflow: hidden; border: 1px solid rgba(255,255,255,0.1);
  background: #1e1e2e;
}
.fa-thumb-wrap img { width: 100%; height: 100%; object-fit: cover; }
.fa-thumb-info { flex: 1; min-width: 0; }
.fa-thumb-info p { margin: 0 0 0.3rem; font-size: 0.8rem; color: #94a3b8; }
.fa-thumb-info strong { color: #f1f5f9; font-size: 0.85rem; }
/* BAB selector */
.fa-bab-row {
  display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;
}
.fa-bab-row label { font-size: 0.8rem; color: #94a3b8; white-space: nowrap; }
.fa-bab-row select {
  background: #1e1e2e; border: 1px solid rgba(255,255,255,0.12);
  color: #e2e8f0; padding: 0.35rem 0.6rem; border-radius: 6px;
  font-size: 0.82rem; cursor: pointer;
}
/* Sections hasil analisis */
.fa-section { background: #1a1a2e; border-radius: 8px; padding: 0.75rem 0.9rem; }
.fa-section-label {
  font-size: 0.7rem; font-weight: 700; color: #6366f1;
  text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 0.4rem;
}
.fa-section-content {
  font-size: 0.84rem; color: #cbd5e1; line-height: 1.55;
}
.fa-section-content.editable {
  outline: none; border: 1px solid transparent; border-radius: 4px;
  padding: 2px 4px; margin: -2px -4px;
  transition: border-color 0.15s, background 0.15s;
}
.fa-section-content.editable:focus {
  border-color: rgba(99,102,241,0.5); background: rgba(99,102,241,0.06);
}
.fa-tags { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-top: 0.3rem; }
.fa-tag {
  background: rgba(99,102,241,0.15); color: #a5b4fc;
  font-size: 0.72rem; padding: 2px 8px; border-radius: 999px;
  border: 1px solid rgba(99,102,241,0.3);
}
.fa-clarity-badge {
  display: inline-flex; align-items: center; gap: 0.3rem;
  font-size: 0.72rem; padding: 2px 8px; border-radius: 999px;
  font-weight: 600;
}
.fa-clarity-badge.jelas { background: rgba(16,185,129,0.15); color: #34d399; border:1px solid rgba(16,185,129,0.3); }
.fa-clarity-badge.cukup { background: rgba(245,158,11,0.15); color: #fbbf24; border:1px solid rgba(245,158,11,0.3); }
.fa-clarity-badge.kurang { background: rgba(239,68,68,0.15); color: #f87171; border:1px solid rgba(239,68,68,0.3); }
/* Error state */
.fa-error-box {
  background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3);
  border-radius: 8px; padding: 0.75rem 0.9rem; color: #fca5a5; font-size: 0.84rem;
  display: flex; align-items: flex-start; gap: 0.5rem;
}
/* Action buttons */
.fa-actions {
  display: flex; gap: 0.5rem; flex-wrap: wrap; padding-top: 0.25rem;
  border-top: 1px solid rgba(255,255,255,0.06); margin-top: 0.25rem;
}
.fa-btn {
  display: inline-flex; align-items: center; gap: 0.4rem;
  padding: 0.42rem 0.9rem; border-radius: 7px; font-size: 0.8rem;
  font-weight: 600; cursor: pointer; border: none; transition: all 0.15s;
  white-space: nowrap;
}
.fa-btn-primary { background: #4f46e5; color: white; }
.fa-btn-primary:hover { background: #4338ca; }
.fa-btn-success { background: #059669; color: white; }
.fa-btn-success:hover { background: #047857; }
.fa-btn-outline {
  background: transparent; color: #94a3b8;
  border: 1px solid rgba(255,255,255,0.15);
}
.fa-btn-outline:hover { background: rgba(255,255,255,0.06); color: #f1f5f9; }
.fa-btn-ghost {
  background: transparent; color: #64748b; border: none;
}
.fa-btn-ghost:hover { color: #94a3b8; }
.fa-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.fa-btn-sm { padding: 0.3rem 0.65rem; font-size: 0.75rem; }
/* Trigger button (floating / inline) */
.fa-trigger-btn {
  display: inline-flex; align-items: center; gap: 0.4rem;
  padding: 0.4rem 0.85rem; border-radius: 7px; font-size: 0.8rem;
  font-weight: 600; cursor: pointer; border: 1px solid rgba(99,102,241,0.4);
  background: rgba(99,102,241,0.12); color: #a5b4fc;
  transition: all 0.15s; white-space: nowrap;
}
.fa-trigger-btn:hover {
  background: rgba(99,102,241,0.22); border-color: rgba(99,102,241,0.6); color: #c7d2fe;
}
/* Responsif */
@media (max-width: 600px) {
  .fa-modal { max-height: 95vh; border-radius: 12px 12px 0 0; }
  .fa-preview-row { flex-direction: column; }
  .fa-thumb-wrap { width: 100%; height: 140px; }
}
      `;
      document.head.appendChild(style);
    }

    const panel = document.createElement('div');
    panel.id = 'foto-analyzer-panel';
    panel.className = 'hidden';
    panel.innerHTML = `
      <div class="fa-modal" role="dialog" aria-modal="true" aria-label="AI Analisis Foto Laporan">
        <div class="fa-modal-header">
          <h3>
            <span>🤖</span> AI Analisis Foto
            <span class="fa-badge">BETA</span>
          </h3>
          <button class="fa-close-btn" onclick="FOTO_ANALYZER.closePanel()" title="Tutup">✕</button>
        </div>
        <div class="fa-modal-body" id="fa-modal-body">
          <!-- Diisi dinamis -->
        </div>
      </div>
    `;
    document.body.appendChild(panel);

    // Tutup saat klik overlay
    panel.addEventListener('click', (e) => {
      if (e.target === panel) closePanel();
    });

    _panelEl = panel;
    return panel;
  }

  function showUploadUI(options = {}) {
    const panel = ensurePanel();
    const body = panel.querySelector('#fa-modal-body');
    const selectedBab = options.bab || 'bab3';

    body.innerHTML = `
      <div class="fa-bab-row">
        <label for="fa-bab-select">Bagian laporan:</label>
        <select id="fa-bab-select">
          <option value="bab1" ${selectedBab==='bab1'?'selected':''}>BAB I — Pendahuluan</option>
          <option value="bab2" ${selectedBab==='bab2'?'selected':''}>BAB II — Profil Perusahaan</option>
          <option value="bab3" ${selectedBab==='bab3'?'selected':''}>BAB III — Kegiatan PKL</option>
          <option value="bab4" ${selectedBab==='bab4'?'selected':''}>BAB IV — Pembahasan</option>
          <option value="bab5" ${selectedBab==='bab5'?'selected':''}>BAB V — Penutup</option>
          <option value="lampiran" ${selectedBab==='lampiran'?'selected':''}>Lampiran</option>
        </select>
      </div>

      <div class="fa-upload-zone" id="fa-upload-zone" onclick="document.getElementById('fa-file-input').click()">
        <div class="fa-upload-icon">📷</div>
        <p><strong>Klik untuk memilih foto</strong> atau seret file ke sini</p>
        <small>Format: JPG, PNG, WEBP · Maks 20MB · Dikompres otomatis sebelum dikirim ke AI</small>
      </div>
      <input type="file" id="fa-file-input" accept="image/jpeg,image/png,image/webp,image/gif"
        style="display:none" onchange="FOTO_ANALYZER._onFileSelected(this.files[0])">
    `;

    // Drag & drop
    const zone = body.querySelector('#fa-upload-zone');
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('dragover');
      const file = e.dataTransfer?.files?.[0];
      if (file) _onFileSelected(file);
    });

    openPanel();
  }

  function showLoadingUI(fileName) {
    const body = _panelEl?.querySelector('#fa-modal-body');
    if (!body) return;
    body.innerHTML = `
      <div class="fa-loading">
        <div class="fa-spinner"></div>
        <div>
          <strong style="color:#c7d2fe;display:block;text-align:center;margin-bottom:4px">Menganalisis foto dengan AI...</strong>
          <span style="font-size:0.8rem">${escapeHtml(fileName || 'foto')}</span>
        </div>
        <small style="font-size:0.75rem;color:#475569;text-align:center">
          Gemini Vision sedang mengenali aktivitas, perangkat, dan konten foto.<br>Mohon tunggu...
        </small>
      </div>
    `;
  }

  function showResultUI(analysis) {
    const body = _panelEl?.querySelector('#fa-modal-body');
    if (!body) return;

    const clarityClass = {
      'jelas': 'jelas', 'cukup jelas': 'cukup',
      'kurang jelas': 'kurang', 'tidak jelas': 'kurang'
    }[analysis.tingkatKejelasan] || 'cukup';

    const objekTags = Array.isArray(analysis.objekPerangkat)
      ? analysis.objekPerangkat.map(o => `<span class="fa-tag">${escapeHtml(o)}</span>`).join('')
      : `<span class="fa-tag">${escapeHtml(String(analysis.objekPerangkat || '-'))}</span>`;

    body.innerHTML = `
      <!-- Preview foto -->
      <div class="fa-preview-row">
        <div class="fa-thumb-wrap">
          <img src="${_pendingDataUrl}" alt="Foto yang dianalisis" loading="lazy">
        </div>
        <div class="fa-thumb-info">
          <p>File foto</p>
          <strong>${escapeHtml(_pendingFile?.name || 'foto')}</strong>
          <p style="margin-top:0.4rem">Tingkat kejelasan:</p>
          <span class="fa-clarity-badge ${clarityClass}">
            ${clarityClass === 'jelas' ? '✓' : clarityClass === 'cukup' ? '◑' : '⚠'} ${escapeHtml(analysis.tingkatKejelasan || 'cukup jelas')}
          </span>
        </div>
      </div>

      <!-- Deskripsi visual -->
      <div class="fa-section">
        <div class="fa-section-label">📋 Deskripsi Visual</div>
        <div class="fa-section-content">${escapeHtml(analysis.deskripsiVisual || '-')}</div>
      </div>

      <!-- Aktivitas & Objek -->
      <div class="fa-section">
        <div class="fa-section-label">🔍 Aktivitas yang Terlihat</div>
        <div class="fa-section-content">${escapeHtml(analysis.aktivitasYangTerlihat || '-')}</div>
        ${objekTags ? `<div class="fa-tags">${objekTags}</div>` : ''}
      </div>

      <!-- Caption -->
      <div class="fa-section">
        <div class="fa-section-label">🏷 Caption Foto <small style="font-weight:400;color:#64748b">(dapat diedit)</small></div>
        <div class="fa-section-content editable" id="fa-caption-edit"
          contenteditable="true" spellcheck="false"
          aria-label="Edit caption foto"
        >${escapeHtml(analysis.caption || '')}</div>
        <div style="margin-top:0.5rem;display:flex;gap:0.4rem;flex-wrap:wrap">
          <button class="fa-btn fa-btn-outline fa-btn-sm" onclick="FOTO_ANALYZER.insertCaption()">
            ✚ Masukkan Caption
          </button>
        </div>
      </div>

      <!-- Narasi -->
      <div class="fa-section">
        <div class="fa-section-label">📝 Narasi Kegiatan <small style="font-weight:400;color:#64748b">(dapat diedit)</small></div>
        <div class="fa-section-content editable" id="fa-narasi-edit"
          contenteditable="true" spellcheck="false"
          aria-label="Edit narasi kegiatan"
        >${escapeHtml(analysis.narasi || '')}</div>
        <div style="margin-top:0.5rem;display:flex;gap:0.4rem;flex-wrap:wrap">
          <button class="fa-btn fa-btn-outline fa-btn-sm" onclick="FOTO_ANALYZER.insertNarasi()">
            ✚ Masukkan Narasi
          </button>
        </div>
      </div>

      ${analysis.catatan ? `
      <div style="background:rgba(245,158,11,0.08);border:1px solid rgba(245,158,11,0.25);border-radius:8px;padding:0.65rem 0.9rem;font-size:0.8rem;color:#fcd34d">
        ⚠ <strong>Catatan AI:</strong> ${escapeHtml(analysis.catatan)}
      </div>
      ` : ''}

      <!-- Tombol aksi utama -->
      <div class="fa-actions">
        <button class="fa-btn fa-btn-success" onclick="FOTO_ANALYZER.insertAll()">
          ✓ Masukkan Semua ke Laporan
        </button>
        <button class="fa-btn fa-btn-primary" onclick="FOTO_ANALYZER.reanalyze()">
          ↻ Analisis Ulang
        </button>
        <button class="fa-btn fa-btn-outline" onclick="FOTO_ANALYZER.showUploadUI()">
          + Foto Baru
        </button>
        <button class="fa-btn fa-btn-ghost" onclick="FOTO_ANALYZER.closePanel()">
          Tutup
        </button>
      </div>
    `;
  }

  function showErrorUI(errMsg) {
    const body = _panelEl?.querySelector('#fa-modal-body');
    if (!body) return;
    body.innerHTML = `
      <div class="fa-error-box">
        <span style="font-size:1.1rem;flex-shrink:0">⚠</span>
        <div>
          <strong style="display:block;margin-bottom:0.3rem">Analisis gagal</strong>
          ${escapeHtml(errMsg || 'Terjadi kesalahan tidak diketahui.')}
        </div>
      </div>
      <div class="fa-actions">
        <button class="fa-btn fa-btn-primary" onclick="FOTO_ANALYZER.showUploadUI()">Coba Lagi</button>
        <button class="fa-btn fa-btn-ghost" onclick="FOTO_ANALYZER.closePanel()">Tutup</button>
      </div>
    `;
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  // ======================== INTERNAL HANDLERS ========================
  async function _onFileSelected(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showErrorUI('File harus berupa gambar (JPG, PNG, WEBP).');
      return;
    }
    _pendingFile = file;
    const babSelect = document.getElementById('fa-bab-select');
    const bab = babSelect?.value || 'bab3';

    showLoadingUI(file.name);

    try {
      const analysis = await analyzePhoto(file, { bab });
      _currentAnalysis = analysis;
      showResultUI(analysis);
    } catch (err) {
      console.error('[FOTO_ANALYZER]', err);
      showErrorUI(err.message);
    }
  }

  // ======================== INSERT ACTIONS ========================
  function getEditedCaption() {
    const el = document.getElementById('fa-caption-edit');
    return el ? el.textContent.trim() : (_currentAnalysis?.caption || '');
  }

  function getEditedNarasi() {
    const el = document.getElementById('fa-narasi-edit');
    return el ? el.textContent.trim() : (_currentAnalysis?.narasi || '');
  }

  /**
   * Membangun HTML foto+caption untuk dimasukkan ke dokumen.
   * Mematuhi struktur `manual-foto-card` yang sudah dikenal oleh pagination engine.
   */
  function buildFotoHtml(dataUrl, caption) {
    const captionText = caption || getEditedCaption();
    return `<div class="manual-foto-card" style="text-align:center;margin:16px auto;page-break-inside:avoid;break-inside:avoid;width:85%">
  <img src="${dataUrl}" alt="${escapeHtml(captionText)}" style="max-width:100%;height:auto;max-height:200mm;border:1px solid #cbd5e1;border-radius:4px;display:block;margin:0 auto;" loading="lazy">
  <p style="font-size:9pt;font-style:italic;margin:6px 0 0;text-align:center;font-family:'Times New Roman',serif;color:#222">${escapeHtml(captionText)}</p>
</div>`;
  }

  function buildNarasiHtml(narasi) {
    const text = narasi || getEditedNarasi();
    return `<p style="text-align:justify;text-indent:1.25cm;font-family:'Times New Roman',serif;font-size:12pt;line-height:1.6;margin:8px 0">${escapeHtml(text)}</p>`;
  }

  /**
   * Sisipkan ke editor aktif (generate.html) ATAU ke preview.html sheet-body
   */
  function insertToDocument(html, label, detail = {}) {
    // Strategi 1: Gunakan callback kustom jika ada
    if (typeof _onInsertCallback === 'function') {
      try {
        _onInsertCallback(html, label, detail);
        return true;
      } catch (e) {
        console.warn('[FOTO_ANALYZER] Insert callback error:', e.message);
      }
    }

    // Strategi 2: Sisipkan di posisi kursor contenteditable
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      const ancestor = range.commonAncestorContainer;
      const inEditable = ancestor && (
        ancestor.closest
          ? (ancestor.closest('[contenteditable="true"]') ||
             ancestor.closest('.sheet-body') ||
             ancestor.closest('#laporan-editor'))
          : null
      );
      if (inEditable) {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = html;
        const frag = document.createDocumentFragment();
        while (wrapper.firstChild) frag.appendChild(wrapper.firstChild);
        range.collapse(false);
        range.insertNode(frag);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
        if (typeof APP !== 'undefined' && APP.notify) {
          APP.notify(`${label} berhasil disisipkan di posisi kursor.`, 'success');
        }
        return true;
      }
    }

    // Strategi 3: Append ke sheet-body terakhir (preview mode)
    const sheetBodies = document.querySelectorAll('.sheet-body');
    if (sheetBodies.length) {
      const lastBody = sheetBodies[sheetBodies.length - 1];
      const wrapper = document.createElement('div');
      wrapper.innerHTML = html;
      while (wrapper.firstChild) lastBody.appendChild(wrapper.firstChild);
      if (typeof APP !== 'undefined' && APP.notify) {
        APP.notify(`${label} berhasil ditambahkan ke halaman terakhir.`, 'success');
      }
      return true;
    }

    // Strategi 4: Cari editor textarea/contenteditable
    const editor = document.querySelector('#laporan-editor, [data-editor], .ql-editor, [contenteditable="true"]');
    if (editor) {
      if (editor.tagName === 'TEXTAREA') {
        editor.value += '\n' + html;
      } else {
        editor.insertAdjacentHTML('beforeend', html);
      }
      if (typeof APP !== 'undefined' && APP.notify) {
        APP.notify(`${label} berhasil ditambahkan ke editor.`, 'success');
      }
      return true;
    }

    alert(`Tidak dapat menemukan area edit dokumen. Salin teks berikut secara manual:\n\n${html}`);
    return false;
  }

  function insertCaption() {
    const caption = getEditedCaption();
    if (!caption) return;
    // Hanya masukkan teks caption (tanpa foto) sebagai paragraf italic
    const html = `<p style="text-align:center;font-style:italic;font-family:'Times New Roman',serif;font-size:10pt;margin:4px 0">${escapeHtml(caption)}</p>`;
    insertToDocument(html, 'Caption', { type: 'caption', caption, dataUrl: _pendingDataUrl, analysis: _currentAnalysis });
  }

  function insertNarasi() {
    const narasi = getEditedNarasi();
    if (!narasi) return;
    insertToDocument(buildNarasiHtml(narasi), 'Narasi kegiatan', { type: 'narasi', narasi, dataUrl: _pendingDataUrl, analysis: _currentAnalysis });
  }

  function insertAll() {
    if (!_currentAnalysis || !_pendingDataUrl) {
      if (typeof APP !== 'undefined' && APP.notify) {
        APP.notify('Belum ada hasil analisis untuk dimasukkan.', 'warning');
      }
      return;
    }
    const caption = getEditedCaption();
    const narasi = getEditedNarasi();
    const fotoHtml = buildFotoHtml(_pendingDataUrl, caption);
    const narasiHtml = buildNarasiHtml(narasi);
    const ok = insertToDocument(fotoHtml + narasiHtml, 'Foto & narasi', {
      type: 'all',
      caption,
      narasi,
      dataUrl: _pendingDataUrl,
      analysis: _currentAnalysis
    });
    if (ok) closePanel();
  }

  async function reanalyze() {
    if (!_pendingFile && !_pendingDataUrl) {
      showUploadUI();
      return;
    }
    const babSelect = document.getElementById('fa-bab-select');
    const bab = babSelect?.value || _currentAnalysis?._bab || 'bab3';
    // Kurangi counter agar nomor gambar tidak bertambah saat analisis ulang
    if (_currentAnalysis?._bab) {
      const key = _currentAnalysis._bab;
      if (_nomorGambarCounter[key] > 0) _nomorGambarCounter[key]--;
    }
    showLoadingUI(_pendingFile?.name || 'foto-kegiatan.jpg');
    try {
      const analysis = _pendingFile
        ? await analyzePhoto(_pendingFile, { bab })
        : await analyzeDataUrl(_pendingDataUrl, 'image/jpeg', { bab });
      _currentAnalysis = analysis;
      showResultUI(analysis);
    } catch (err) {
      showErrorUI(err.message);
    }
  }

  // ======================== PANEL OPEN/CLOSE ========================
  function openPanel() {
    const panel = ensurePanel();
    panel.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closePanel() {
    if (_panelEl) _panelEl.classList.add('hidden');
    document.body.style.overflow = '';
  }

  // ======================== PUBLIC API ========================

  /**
   * Buka panel analisis foto langsung dengan file yang sudah dipilih.
   * Digunakan dari tombol "Analisis dengan AI" di sebelah foto.
   */
  async function openWithFile(file, options = {}) {
    if (!file) return;
    _pendingFile = file;
    _contextOverride = options.context || null;
    openPanel();
    // Render upload UI dulu agar bab select tersedia
    showUploadUI({ bab: options.bab || 'bab3' });
    // Langsung trigger analisis
    await _onFileSelected(file);
  }

  /**
   * Buka panel analisis foto dari DataURL yang sudah ada (misal dari grid wizard generate.html).
   */
  async function openWithDataUrl(dataUrl, options = {}) {
    if (!dataUrl) return;
    _pendingFile = { name: options.fileName || 'foto-kegiatan.jpg' };
    _pendingDataUrl = dataUrl;
    _contextOverride = options.context || null;
    if (typeof options.onInsert === 'function') {
      _onInsertCallback = options.onInsert;
    }
    openPanel();
    showLoadingUI(options.fileName || 'foto-kegiatan.jpg');
    try {
      const mimeMatch = dataUrl.match(/^data:([^;]+);/);
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
      const analysis = await analyzeDataUrl(dataUrl, mimeType, options);
      _currentAnalysis = analysis;
      showResultUI(analysis);
    } catch (err) {
      console.error('[FOTO_ANALYZER]', err);
      showErrorUI(err.message);
    }
  }

  /**
   * Buka panel upload (user pilih file sendiri).
   */
  function openPanel_upload(options = {}) {
    _contextOverride = options.context || null;
    if (typeof options.onInsert === 'function') {
      _onInsertCallback = options.onInsert;
    }
    showUploadUI(options);
    openPanel();
  }

  /**
   * Set callback kustom saat user klik "Masukkan ke Laporan".
   * callback(html: string, label: string, detail: object)
   */
  function setInsertCallback(fn) {
    _onInsertCallback = typeof fn === 'function' ? fn : null;
  }

  function setContextOverride(ctx) {
    _contextOverride = ctx || null;
  }

  return {
    analyzePhoto,
    analyzeDataUrl,
    openWithFile,
    openWithDataUrl,
    showUploadUI: openPanel_upload,
    closePanel,
    insertCaption,
    insertNarasi,
    insertAll,
    reanalyze,
    setInsertCallback,
    setContextOverride,
    resetNomorGambar,
    _onFileSelected  // expose untuk onchange handler
  };
})();
