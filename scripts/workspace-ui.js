/**
 * JokiLaporan.id — AI Report Workspace UI Controller (scripts/workspace-ui.js)
 * Menghubungkan WORKSPACE_CORE & WORKSPACE_AI dengan UI preview.html secara non-intrusif & mobile-friendly.
 */

const WORKSPACE_UI = (() => {
  const ONBOARDING_KEY = 'joki_ws_onboarding_done';
  let _activeTab = 'checklist';
  let _drawerOpen = false;

  function esc(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function injectStyles() {
    if (document.getElementById('ws-ui-styles')) return;
    const style = document.createElement('style');
    style.id = 'ws-ui-styles';
    style.textContent = `
#ws-drawer {
  position: fixed; top: 0; right: 0; bottom: 0; width: 380px; max-width: 96vw;
  background: #0f1117; color: #e2e8f0; border-left: 1px solid rgba(255,255,255,0.12);
  z-index: 9500; display: flex; flex-direction: column; box-shadow: -12px 0 40px rgba(0,0,0,0.5);
  transform: translateX(105%); transition: transform 0.22s ease;
  font-family: system-ui, -apple-system, sans-serif;
}
#ws-drawer.open { transform: translateX(0); }
#ws-assistant-panel {
  position: fixed; top: 0; right: 0; bottom: 0; width: 410px; max-width: 100vw;
  background: #0f1117; color: #e2e8f0; border-left: 1px solid rgba(99,102,241,0.25);
  z-index: 9600; display: flex; flex-direction: column; box-shadow: -12px 0 44px rgba(0,0,0,0.55);
  transform: translateX(105%); transition: transform 0.22s ease;
  font-family: system-ui, -apple-system, sans-serif;
}
#ws-assistant-panel.open { transform: translateX(0); }
.ws-chat-feed {
  flex: 1; overflow-y: auto; padding: 0.85rem 1rem; display: flex; flex-direction: column; gap: 0.7rem;
}
.ws-chat-msg {
  border-radius: 10px; padding: 0.65rem 0.8rem; font-size: 0.81rem; line-height: 1.5;
}
.ws-chat-msg.user {
  background: rgba(99,102,241,0.18); border: 1px solid rgba(99,102,241,0.35); align-self: flex-end; max-width: 90%;
}
.ws-chat-msg.assistant {
  background: #171923; border: 1px solid rgba(255,255,255,0.08); align-self: stretch;
}
#ws-selection-menu {
  position: fixed; z-index: 9700; display: none; flex-wrap: wrap; gap: 4px;
  background: #11131b; border: 1px solid rgba(99,102,241,0.45); border-radius: 10px;
  padding: 5px 6px; box-shadow: 0 10px 28px rgba(0,0,0,0.45); max-width: 92vw;
}
#ws-selection-menu button {
  background: rgba(255,255,255,0.07); border: none; color: #e2e8f0; font-size: 0.72rem;
  font-weight: 600; padding: 4px 8px; border-radius: 6px; cursor: pointer; white-space: nowrap;
}
#ws-selection-menu button:hover { background: #4f46e5; color: #fff; }
.ws-drawer-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 0.75rem 1rem; border-bottom: 1px solid rgba(255,255,255,0.08);
}
.ws-tabs {
  display: flex; gap: 4px; padding: 0.5rem 0.75rem; overflow-x: auto;
  border-bottom: 1px solid rgba(255,255,255,0.08); flex-shrink: 0;
}
.ws-tab {
  background: transparent; border: 1px solid transparent; color: #94a3b8;
  font-size: 0.74rem; font-weight: 600; padding: 5px 9px; border-radius: 7px;
  cursor: pointer; white-space: nowrap;
}
.ws-tab.active {
  background: rgba(99,102,241,0.18); border-color: rgba(99,102,241,0.4); color: #c7d2fe;
}
.ws-drawer-body {
  flex: 1; overflow-y: auto; padding: 0.85rem 1rem; display: flex; flex-direction: column; gap: 0.75rem;
}
.ws-card {
  background: #171923; border: 1px solid rgba(255,255,255,0.08);
  border-radius: 10px; padding: 0.75rem;
}
.ws-badge {
  display: inline-block; font-size: 0.68rem; font-weight: 700; padding: 2px 7px; border-radius: 999px;
}
.ws-badge.selesai { background: rgba(16,185,129,0.16); color: #34d399; }
.ws-badge.proses { background: rgba(59,130,246,0.16); color: #60a5fa; }
.ws-badge.periksa { background: rgba(245,158,11,0.16); color: #fbbf24; }
.ws-badge.belum { background: rgba(148,163,184,0.16); color: #94a3b8; }
.ws-btn {
  display: inline-flex; align-items: center; gap: 5px; padding: 6px 11px;
  border-radius: 7px; font-size: 0.78rem; font-weight: 600; cursor: pointer;
  border: 1px solid rgba(255,255,255,0.14); background: #1e2230; color: #e2e8f0;
}
.ws-btn:hover { background: #282d40; }
.ws-btn-primary { background: #4f46e5; border-color: #4f46e5; color: #fff; }
.ws-btn-primary:hover { background: #4338ca; }
.ws-btn-success { background: #059669; border-color: #059669; color: #fff; }
.ws-input, .ws-textarea {
  width: 100%; box-sizing: border-box; background: #11131b; color: #f1f5f9;
  border: 1px solid rgba(255,255,255,0.14); border-radius: 8px; padding: 0.5rem 0.65rem;
  font-size: 0.8rem; font-family: inherit;
}
.ws-modal-backdrop {
  position: fixed; inset: 0; z-index: 10002; background: rgba(0,0,0,0.75);
  backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 1rem;
}
.ws-modal {
  background: #0f1117; border: 1px solid rgba(255,255,255,0.12); border-radius: 16px;
  width: 100%; max-width: 640px; max-height: 88vh; display: flex; flex-direction: column;
  overflow: hidden; color: #e2e8f0; box-shadow: 0 25px 60px rgba(0,0,0,0.6);
  font-family: system-ui, -apple-system, sans-serif;
}
@media print {
  #ws-drawer, #ws-assistant-panel, #ws-selection-menu, .ws-modal-backdrop { display: none !important; }
}
    `;
    document.head.appendChild(style);
  }

  function ensureDrawer() {
    injectStyles();
    let drawer = document.getElementById('ws-drawer');
    if (!drawer) {
      drawer = document.createElement('aside');
      drawer.id = 'ws-drawer';
      drawer.setAttribute('aria-label', 'Workspace Laporan');
      document.body.appendChild(drawer);
    }
    return drawer;
  }

  function toggleDrawer(tabName) {
    const drawer = ensureDrawer();
    if (tabName) {
      _activeTab = tabName;
      _drawerOpen = true;
    } else {
      _drawerOpen = !_drawerOpen;
    }
    drawer.classList.toggle('open', _drawerOpen);
    if (_drawerOpen) renderDrawer();
  }

  function switchTab(tabName) {
    _activeTab = tabName;
    renderDrawer();
  }

  function renderDrawer() {
    const drawer = ensureDrawer();
    const tabs = [
      { id: 'checklist', label: '✓ Checklist' },
      { id: 'jurnal', label: '🎙 Jurnal & Suara' },
      { id: 'riwayat', label: '🕘 Riwayat' },
      { id: 'pedoman', label: '📘 Pedoman' },
      { id: 'laporan', label: '📁 Laporan' }
    ];

    drawer.innerHTML = `
      <div class="ws-drawer-head">
        <strong style="font-size:0.92rem">⚡ Workspace Laporan</strong>
        <div style="display:flex;align-items:center;gap:6px">
          <button type="button" class="ws-btn" style="padding:3px 8px;font-size:0.72rem" onclick="WORKSPACE_UI.openFeedbackModal()">Feedback</button>
          <button type="button" class="ws-btn" style="padding:3px 8px;font-size:0.72rem" onclick="WORKSPACE_UI.showOnboarding(true)">?</button>
          <button type="button" onclick="WORKSPACE_UI.toggleDrawer()" style="background:none;border:none;color:#94a3b8;font-size:1.15rem;cursor:pointer;padding:2px 6px">✕</button>
        </div>
      </div>
      <div class="ws-tabs">
        ${tabs.map(t => `<button type="button" class="ws-tab ${_activeTab === t.id ? 'active' : ''}" onclick="WORKSPACE_UI.switchTab('${t.id}')">${t.label}</button>`).join('')}
      </div>
      <div class="ws-drawer-body" id="ws-drawer-body"></div>
    `;

    const body = drawer.querySelector('#ws-drawer-body');
    if (_activeTab === 'checklist') renderChecklistTab(body);
    else if (_activeTab === 'jurnal') renderJournalTab(body);
    else if (_activeTab === 'riwayat') renderHistoryTab(body);
    else if (_activeTab === 'pedoman') renderGuidelinesTab(body);
    else if (_activeTab === 'laporan') renderWorkspacesTab(body);
  }

  // ==================== TAB 1: SMART CHECKLIST ====================
  function renderChecklistTab(body) {
    const wrapper = document.getElementById('report-page-wrapper');
    const items = WORKSPACE_CORE.evaluateSmartChecklist(typeof reportData !== 'undefined' ? reportData : {}, wrapper);
    const doneCount = items.filter(i => i.status === 'selesai').length;
    const statusLabel = { selesai: 'Sudah diisi', proses: 'Sedang dikerjakan', periksa: 'Perlu diperiksa', belum: 'Belum dikerjakan' };

    body.innerHTML = `
      <div class="ws-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <strong style="font-size:0.84rem">Progres Laporan</strong>
          <span style="font-size:0.78rem;color:#93c5fd;font-weight:700">${doneCount} / ${items.length}</span>
        </div>
        <div style="height:6px;background:rgba(255,255,255,0.08);border-radius:999px;overflow:hidden">
          <div style="height:100%;width:${Math.round((doneCount / Math.max(1, items.length)) * 100)}%;background:linear-gradient(90deg,#4f46e5,#10b981)"></div>
        </div>
      </div>
      ${items.map(it => `
        <div class="ws-card" style="cursor:pointer" onclick="WORKSPACE_UI.jumpToSection('${it.sectionKey}')">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px">
            <strong style="font-size:0.82rem">${esc(it.label)}</strong>
            <span class="ws-badge ${it.status}">${statusLabel[it.status] || it.status}</span>
          </div>
          <div style="font-size:0.74rem;color:#94a3b8">${esc(it.detail)}</div>
        </div>
      `).join('')}
      <button type="button" class="ws-btn ws-btn-primary" onclick="WORKSPACE_UI.openInspectionModal()">
        🔍 Buka Pusat Pemeriksaan Terpadu
      </button>
    `;
  }

  function jumpToSection(sectionKey) {
    if (!sectionKey) return;
    if (typeof showSection === 'function') {
      const navItem = Array.from(document.querySelectorAll('.nav-item')).find(el => (el.getAttribute('onclick') || '').includes(`'${sectionKey}'`));
      showSection(sectionKey, navItem || null);
    }
    if (window.innerWidth < 768) toggleDrawer();
  }

  // ==================== TAB 2: JURNAL & VOICE TO REPORT ====================
  function renderJournalTab(body) {
    const entries = WORKSPACE_CORE.listJournal();
    const speechOk = WORKSPACE_AI.isSpeechSupported();

    body.innerHTML = `
      <div class="ws-card">
        <strong style="font-size:0.84rem;display:block;margin-bottom:6px">🎙 Catat Kegiatan / Voice to Report</strong>
        <p style="font-size:0.74rem;color:#94a3b8;margin:0 0 8px">
          ${speechOk ? 'Tekan rekam lalu ceritakan kegiatanmu, atau ketik langsung di bawah.' : 'Perangkat ini memakai input teks catatan kegiatan (Speech API tidak tersedia).'}
        </p>
        <textarea id="ws-voice-text" class="ws-textarea" rows="3" placeholder="Contoh: Hari ini saya mengecek jaringan WiFi kantor dan mengganti kabel LAN yang putus."></textarea>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
          ${speechOk ? `<button type="button" id="ws-voice-btn" class="ws-btn" onclick="WORKSPACE_UI.toggleVoiceRecord()">🎙 Rekam Suara</button>` : ''}
          <button type="button" class="ws-btn ws-btn-primary" onclick="WORKSPACE_UI.convertVoiceWithAI('narasi')">✨ Olah Jadi Bahan BAB III</button>
          <button type="button" class="ws-btn" onclick="WORKSPACE_UI.saveAsJournal()">💾 Simpan Jurnal</button>
        </div>
        <div id="ws-voice-ai-preview" style="display:none;margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.08)"></div>
      </div>

      <div style="font-size:0.78rem;font-weight:700;color:#94a3b8;margin-top:4px">Catatan Jurnal Tersimpan (${entries.length})</div>
      ${entries.length === 0 ? '<div class="ws-card" style="font-size:0.78rem;color:#64748b">Belum ada catatan jurnal.</div>' : entries.map(e => `
        <div class="ws-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
            <strong style="font-size:0.8rem">${esc(e.title)}</strong>
            <span style="font-size:0.7rem;color:#64748b">${esc(e.date)}</span>
          </div>
          <p style="font-size:0.76rem;color:#cbd5e1;margin:0 0 6px">${esc(e.notes)}</p>
          <button type="button" class="ws-btn" style="font-size:0.7rem;padding:3px 7px;color:#f87171" onclick="WORKSPACE_UI.removeJournal('${e.id}')">Hapus</button>
        </div>
      `).join('')}
    `;
  }

  let _recordingActive = false;
  function toggleVoiceRecord() {
    const btn = document.getElementById('ws-voice-btn');
    const txt = document.getElementById('ws-voice-text');
    if (_recordingActive) {
      WORKSPACE_AI.stopVoiceCapture();
      _recordingActive = false;
      if (btn) btn.textContent = '🎙 Rekam Suara';
      return;
    }
    const started = WORKSPACE_AI.startVoiceCapture({
      onTranscript: (t) => { if (txt) txt.value = t; },
      onError: (msg) => {
        _recordingActive = false;
        if (btn) btn.textContent = '🎙 Rekam Suara';
        if (typeof APP !== 'undefined') APP.notify(msg, 'warning');
      },
      onEnd: () => {
        _recordingActive = false;
        if (btn) btn.textContent = '🎙 Rekam Suara';
      }
    });
    if (started) {
      _recordingActive = true;
      if (btn) btn.textContent = '⏹ Berhenti Merekam';
    }
  }

  function saveAsJournal() {
    const notes = (document.getElementById('ws-voice-text')?.value || '').trim();
    if (!notes) return APP.notify('Isi catatan kegiatan terlebih dahulu.', 'warning');
    WORKSPACE_CORE.addJournalEntry({ title: notes.slice(0, 42), notes });
    APP.notify('Catatan disimpan ke Jurnal PKL!', 'success');
    renderDrawer();
  }

  function removeJournal(id) {
    WORKSPACE_CORE.deleteJournalEntry(id);
    renderDrawer();
  }

  async function convertVoiceWithAI(targetType) {
    const transcript = (document.getElementById('ws-voice-text')?.value || '').trim();
    const prevEl = document.getElementById('ws-voice-ai-preview');
    if (transcript.length < 10) return APP.notify('Catat atau rekam minimal 1 kalimat kegiatan.', 'warning');
    if (prevEl) {
      prevEl.style.display = 'block';
      prevEl.innerHTML = '<span style="font-size:0.78rem;color:#a5b4fc">⏳ Merapikan catatan dengan AI...</span>';
    }
    try {
      const res = await WORKSPACE_AI.processVoiceTranscript(transcript, targetType, typeof reportData !== 'undefined' ? reportData : {});
      if (prevEl) {
        prevEl.innerHTML = `
          <div style="font-size:0.75rem;color:#34d399;font-weight:600;margin-bottom:4px">Pratinjau Hasil AI (Edit jika perlu):</div>
          <input id="ws-voice-res-title" class="ws-input" value="${esc(res.judul || 'Kegiatan PKL')}" style="margin-bottom:6px">
          <textarea id="ws-voice-res-narasi" class="ws-textarea" rows="3">${esc(res.narasi || '')}</textarea>
          <div style="display:flex;gap:6px;margin-top:6px">
            <button type="button" class="ws-btn ws-btn-success" onclick="WORKSPACE_UI.applyVoiceResultToReport()">✓ Masukkan ke Kegiatan BAB III</button>
          </div>
        `;
      }
    } catch (err) {
      if (prevEl) prevEl.innerHTML = `<span style="color:#f87171;font-size:0.76rem">⚠ ${esc(err.message)}</span>`;
    }
  }

  function applyVoiceResultToReport() {
    if (typeof reportData === 'undefined' || !reportData) return;
    const title = (document.getElementById('ws-voice-res-title')?.value || '').trim() || 'Kegiatan PKL';
    const narasi = (document.getElementById('ws-voice-res-narasi')?.value || '').trim();
    if (!narasi) return;

    WORKSPACE_CORE.createManualCheckpoint(reportData, 'Sebelum tambah kegiatan dari catatan suara AI');
    if (!Array.isArray(reportData.activities)) reportData.activities = [];
    reportData.activities.push({
      id: 'act_' + Date.now(),
      tanggal: new Date().toISOString().slice(0, 10),
      jenis: title,
      name: title,
      description: narasi,
      photos: []
    });
    WORKSPACE_CORE.saveCurrentData(reportData, { createCheckpoint: true, reason: 'Tambah kegiatan via Voice-to-Report AI' });
    if (typeof GENERATOR !== 'undefined' && typeof renderSection === 'function') {
      generatedReport = GENERATOR.generate(reportData);
      renderSection(currentSection);
    }
    APP.notify('✅ Kegiatan ditambahkan ke BAB III & Live Preview diperbarui!', 'success');
  }

  // ==================== TAB 3: RIWAYAT VERSI & PEMULIHAN ====================
  function renderHistoryTab(body) {
    const versions = WORKSPACE_CORE.listVersions();
    body.innerHTML = `
      <div class="ws-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <div>
            <strong style="font-size:0.84rem">Checkpoint Versi</strong>
            <div style="font-size:0.72rem;color:#94a3b8">Simpan titik pemulihan aman sebelum edit besar.</div>
          </div>
          <button type="button" class="ws-btn ws-btn-primary" onclick="WORKSPACE_UI.saveCheckpointNow()">+ Simpan Versi</button>
        </div>
      </div>
      ${versions.length === 0 ? '<div class="ws-card" style="font-size:0.78rem;color:#64748b">Belum ada riwayat versi tersimpan.</div>' : versions.map(v => `
        <div class="ws-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
            <span class="ws-badge ${v.source === 'ai' ? 'proses' : 'selesai'}">${v.source === 'ai' ? 'AI' : 'Manual'}</span>
            <span style="font-size:0.7rem;color:#94a3b8">${new Date(v.timestamp).toLocaleString('id-ID')}</span>
          </div>
          <div style="font-size:0.8rem;font-weight:600;margin-bottom:3px">${esc(v.reason)}</div>
          <div style="font-size:0.73rem;color:#94a3b8;margin-bottom:8px">${esc(v.summary)}</div>
          <button type="button" class="ws-btn" onclick="WORKSPACE_UI.previewAndRestoreVersion('${v.id}')">👁 Pratinjau &amp; Pulihkan</button>
        </div>
      `).join('')}
    `;
  }

  function saveCheckpointNow() {
    if (typeof reportData === 'undefined') return;
    WORKSPACE_CORE.createManualCheckpoint(reportData, 'Simpan versi manual');
    APP.notify('Checkpoint versi berhasil disimpan!', 'success');
    renderDrawer();
  }

  function previewAndRestoreVersion(versionId) {
    const ver = WORKSPACE_CORE.listVersions().find(v => v.id === versionId);
    if (!ver) return;
    const snap = ver.snapshot || {};
    const modal = createModal('Pratinjau Versi Sebelum Pemulihan', `
      <p style="font-size:0.82rem;color:#94a3b8;margin-top:0">Waktu: <strong>${new Date(ver.timestamp).toLocaleString('id-ID')}</strong> &bull; ${esc(ver.reason)}</p>
      <div class="ws-card" style="font-size:0.8rem">
        <div><strong>Nama:</strong> ${esc(snap.namaSiswa || snap.namaKelompok || '-')}</div>
        <div><strong>Tempat PKL:</strong> ${esc(snap.namaPerusahaan || snap.namaProduk || '-')}</div>
        <div><strong>Jumlah Kegiatan:</strong> ${(snap.activities || []).length}</div>
        <div style="margin-top:6px"><strong>Daftar Kegiatan:</strong> ${(snap.activities || []).map(a => esc(a.name)).join(', ') || '-'}</div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px">
        <button type="button" class="ws-btn" onclick="this.closest('.ws-modal-backdrop').remove()">Batal</button>
        <button type="button" class="ws-btn ws-btn-primary" onclick="WORKSPACE_UI.confirmRestoreVersion('${ver.id}')">✓ Konfirmasi Pulihkan Versi Ini</button>
      </div>
    `);
    document.body.appendChild(modal);
  }

  function confirmRestoreVersion(versionId) {
    const restored = WORKSPACE_CORE.restoreVersion(versionId);
    if (!restored) return APP.notify('Gagal memulihkan versi.', 'error');
    if (typeof reportData !== 'undefined') {
      reportData = restored;
      const isPkwu = (reportData.reportType === 'pkwu' || Boolean(reportData.namaKelompok));
      generatedReport = (isPkwu && typeof PKWU_GENERATOR !== 'undefined') ? PKWU_GENERATOR.generate(reportData) : GENERATOR.generate(reportData);
      if (typeof renderSection === 'function') renderSection(currentSection);
      if (typeof updateMissingDataIndicator === 'function') updateMissingDataIndicator();
    }
    document.querySelectorAll('.ws-modal-backdrop').forEach(m => m.remove());
    APP.notify('✅ Versi laporan berhasil dipulihkan!', 'success');
    renderDrawer();
  }

  // ==================== TAB 4: MODE PEDOMAN SEKOLAH ====================
  function renderGuidelinesTab(body) {
    const current = WORKSPACE_CORE.getGuidelines();
    body.innerHTML = `
      <div class="ws-card">
        <strong style="font-size:0.84rem;display:block;margin-bottom:6px">📘 Mode Pedoman Sekolah</strong>
        <p style="font-size:0.74rem;color:#94a3b8;margin:0 0 8px">
          Tempel ketentuan penulisan dari sekolah (margin, font, spasi, urutan BAB) atau unggah file teks pedoman.
        </p>
        <input type="file" id="ws-guide-file" accept=".txt,.md" style="display:none" onchange="WORKSPACE_UI.loadGuidelineFile(this.files[0])">
        <button type="button" class="ws-btn" style="margin-bottom:8px" onclick="document.getElementById('ws-guide-file').click()">📄 Unggah File Pedoman (.txt/.md)</button>
        <textarea id="ws-guide-text" class="ws-textarea" rows="4" placeholder="Contoh: Kertas A4, Margin kiri 4 cm, atas 3 cm, kanan 3 cm, bawah 3 cm. Font Times New Roman 12pt, spasi 1.5."></textarea>
        <button type="button" class="ws-btn ws-btn-primary" style="margin-top:8px;width:100%;justify-content:center" onclick="WORKSPACE_UI.analyzeGuidelines()">✨ Analisis Pedoman dengan AI</button>
      </div>
      <div id="ws-guide-result">
        ${current ? renderGuidelineCard(current) : ''}
      </div>
    `;
  }

  function renderGuidelineCard(g) {
    const rules = (g.aturanDitemukan || []).map(r => `<li>${esc(r)}</li>`).join('');
    const recs = (g.rekomendasiAI || []).map(r => `<li>${esc(r)}</li>`).join('');
    return `
      <div class="ws-card">
        <strong style="font-size:0.82rem;color:#34d399">Pedoman Tersimpan</strong>
        <p style="font-size:0.76rem;margin:4px 0">${esc(g.ringkasan || '')}</p>
        ${rules ? `<div style="font-size:0.72rem;font-weight:700;color:#93c5fd;margin-top:6px">Aturan Ditemukan di Pedoman:</div><ul style="margin:4px 0 6px 16px;font-size:0.74rem">${rules}</ul>` : ''}
        ${recs ? `<div style="font-size:0.72rem;font-weight:700;color:#fbbf24;margin-top:6px">Rekomendasi AI:</div><ul style="margin:4px 0 6px 16px;font-size:0.74rem">${recs}</ul>` : ''}
        <button type="button" class="ws-btn ws-btn-success" onclick="WORKSPACE_UI.applySavedGuideline()">✓ Terapkan Format ke Dokumen</button>
      </div>
    `;
  }

  async function loadGuidelineFile(file) {
    if (!file) return;
    const text = await file.text();
    const ta = document.getElementById('ws-guide-text');
    if (ta) ta.value = text.slice(0, 8000);
  }

  async function analyzeGuidelines() {
    const raw = (document.getElementById('ws-guide-text')?.value || '').trim();
    const box = document.getElementById('ws-guide-result');
    if (box) box.innerHTML = '<div class="ws-card" style="font-size:0.78rem;color:#a5b4fc">⏳ Menganalisis pedoman sekolah...</div>';
    try {
      const parsed = await WORKSPACE_AI.analyzeGuidelinesText(raw);
      WORKSPACE_CORE.saveGuidelines(parsed);
      if (box) box.innerHTML = renderGuidelineCard(parsed);
      APP.notify('Pedoman dianalisis! Klik "Terapkan Format" untuk menggunakannya.', 'success');
    } catch (err) {
      if (box) box.innerHTML = `<div class="ws-card" style="color:#f87171;font-size:0.76rem">⚠ ${esc(err.message)}</div>`;
    }
  }

  function applySavedGuideline() {
    const g = WORKSPACE_CORE.getGuidelines();
    if (!g) return;
    WORKSPACE_AI.applyGuidelinesFormatting(g);
    if (typeof renderSection === 'function') renderSection(currentSection);
    APP.notify('✅ Format pedoman sekolah diterapkan ke Live Preview!', 'success');
  }

  // ==================== TAB 5: MULTI-LAPORAN & IMPORT ====================
  function renderWorkspacesTab(body) {
    const list = WORKSPACE_CORE.listWorkspaces();
    const active = WORKSPACE_CORE.getActiveWorkspace();

    body.innerHTML = `
      <div class="ws-card" style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="ws-btn ws-btn-primary" onclick="WORKSPACE_UI.newWorkspacePrompt()">+ Laporan Baru</button>
        <input type="file" id="ws-import-file" accept=".txt,.md,.html,.docx" style="display:none" onchange="WORKSPACE_UI.previewImportFile(this.files[0]); this.value='';">
        <button type="button" class="ws-btn" onclick="document.getElementById('ws-import-file').click()">📥 Impor Dokumen Lama</button>
      </div>
      ${list.map(w => `
        <div class="ws-card" style="${active && active.id === w.id ? 'border-color:#6366f1;' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
            <strong style="font-size:0.82rem">${esc(w.title)}</strong>
            ${active && active.id === w.id ? '<span class="ws-badge selesai">Aktif</span>' : ''}
          </div>
          <div style="font-size:0.71rem;color:#94a3b8;margin:4px 0 8px">Diperbarui: ${new Date(w.updatedAt).toLocaleString('id-ID')}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${active && active.id === w.id ? '' : `<button type="button" class="ws-btn ws-btn-primary" onclick="WORKSPACE_UI.openWorkspace('${w.id}')">Buka</button>`}
            <button type="button" class="ws-btn" onclick="WORKSPACE_UI.renameWorkspacePrompt('${w.id}', '${esc(w.title)}')">Ganti Nama</button>
            ${list.length > 1 ? `<button type="button" class="ws-btn" style="color:#f87171" onclick="WORKSPACE_UI.deleteWorkspaceConfirm('${w.id}')">Hapus</button>` : ''}
          </div>
        </div>
      `).join('')}
    `;
  }

  function newWorkspacePrompt() {
    const title = prompt('Nama laporan baru:', 'Laporan PKL Baru');
    if (!title) return;
    const ws = WORKSPACE_CORE.createWorkspace(title, { namaSiswa: 'Siswa', jurusan: 'Umum', namaPerusahaan: 'Instansi', activities: [] });
    openWorkspace(ws.id);
  }

  function openWorkspace(id) {
    const ws = WORKSPACE_CORE.switchWorkspace(id);
    if (!ws) return;
    location.reload();
  }

  function renameWorkspacePrompt(id, oldTitle) {
    const next = prompt('Ganti nama laporan:', oldTitle);
    if (next && WORKSPACE_CORE.renameWorkspace(id, next)) renderDrawer();
  }

  function deleteWorkspaceConfirm(id) {
    if (!confirm('Hapus workspace laporan ini secara permanen?')) return;
    WORKSPACE_CORE.deleteWorkspace(id);
    renderDrawer();
  }

  async function previewImportFile(file) {
    if (!file) return;
    try {
      const parsed = await WORKSPACE_AI.parseImportedFile(file);
      const warns = parsed.warnings.length ? `<div style="color:#fbbf24;font-size:0.78rem;margin-bottom:8px">⚠ ${parsed.warnings.map(esc).join('<br>')}</div>` : '';
      const preview = parsed.sections.slice(0, 6).map(s => `<div class="ws-card"><strong>${esc(s.heading)}</strong><p style="font-size:0.75rem;color:#cbd5e1;margin:4px 0 0">${esc(s.paragraphs.slice(0, 2).join(' ').slice(0, 220))}...</p></div>`).join('');
      const modal = createModal(`Pratinjau Impor: ${esc(parsed.fileName)}`, `
        ${warns}
        <div style="font-size:0.8rem;margin-bottom:8px">Ditemukan <strong>${parsed.sections.length} bagian</strong>. Konfirmasi sebelum memasukkan ke laporan aktif:</div>
        ${preview || '<p style="font-size:0.8rem;color:#94a3b8">Tidak ada teks terstruktur yang terbaca.</p>'}
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px">
          <button type="button" class="ws-btn" onclick="this.closest('.ws-modal-backdrop').remove()">Batal</button>
          <button type="button" class="ws-btn ws-btn-primary" id="ws-confirm-import-btn">✓ Masukkan ke Kegiatan/Laporan</button>
        </div>
      `);
      document.body.appendChild(modal);
      modal.querySelector('#ws-confirm-import-btn').onclick = () => {
        if (typeof reportData !== 'undefined' && reportData) {
          WORKSPACE_CORE.createManualCheckpoint(reportData, 'Backup sebelum impor dokumen');
          if (!Array.isArray(reportData.activities)) reportData.activities = [];
          parsed.sections.forEach(s => {
            reportData.activities.push({
              id: 'imp_' + Date.now() + Math.random().toString(36).slice(2, 5),
              name: s.heading.slice(0, 80),
              description: s.paragraphs.join('\n\n'),
              photos: []
            });
          });
          WORKSPACE_CORE.saveCurrentData(reportData, { createCheckpoint: true, reason: `Impor ${parsed.fileName}` });
          if (typeof GENERATOR !== 'undefined' && typeof renderSection === 'function') {
            generatedReport = GENERATOR.generate(reportData);
            renderSection(currentSection);
          }
          APP.notify(`✅ ${parsed.sections.length} bagian berhasil diimpor!`, 'success');
        }
        modal.remove();
      };
    } catch (err) {
      APP.notify('Gagal mengimpor file: ' + err.message, 'error');
    }
  }

  // ==================== PUSAT PEMERIKSAAN TERPADU MODAL ====================
  async function openInspectionModal() {
    injectStyles();
    const wrapper = document.getElementById('report-page-wrapper');
    const maxH = typeof getMaxSheetBodyHeightPx === 'function' ? getMaxSheetBodyHeightPx() : 900;
    const techIssues = WORKSPACE_AI.runTechnicalPreExportCheck(wrapper, maxH);

    const modal = createModal('🔍 Pusat Pemeriksaan Laporan & Pra-Ekspor', `
      <div id="ws-inspect-body">
        <div style="font-size:0.8rem;color:#94a3b8;margin-bottom:10px">
          Pemeriksaan teknis (layout A4, foto, caption) selesai. Menjalankan AI Pemeriksa Konsistensi...
        </div>
        ${renderIssueList(techIssues)}
      </div>
    `);
    document.body.appendChild(modal);

    try {
      const aiRes = await WORKSPACE_AI.runConsistencyCheckAI(
        typeof reportData !== 'undefined' ? reportData : {},
        wrapper,
        WORKSPACE_CORE.getGuidelines()
      );
      const allIssues = [...techIssues, ...(aiRes.issues || [])];
      const bodyEl = modal.querySelector('#ws-inspect-body');
      if (bodyEl) {
        bodyEl.innerHTML = `
          <div class="ws-card" style="margin-bottom:10px;border-color:rgba(99,102,241,0.35)">
            <strong style="font-size:0.84rem">Ringkasan Pemeriksaan:</strong>
            <p style="font-size:0.8rem;color:#cbd5e1;margin:4px 0 0">${esc(aiRes.ringkasan)}</p>
          </div>
          ${allIssues.length === 0
            ? '<div class="ws-card" style="color:#34d399;font-size:0.84rem">✅ Tidak ditemukan masalah teknis maupun inkonsistensi dari pemeriksaan yang tersedia.</div>'
            : renderIssueList(allIssues)}
        `;
      }
    } catch (err) {
      const bodyEl = modal.querySelector('#ws-inspect-body');
      if (bodyEl) {
        bodyEl.insertAdjacentHTML('beforeend', `<div class="ws-card" style="color:#fbbf24;font-size:0.78rem">⚠ Pemeriksaan AI gagal: ${esc(err.message)}. Pemeriksaan teknis tetap valid.</div>`);
      }
    }
  }

  function renderIssueList(issues) {
    if (!issues || !issues.length) return '';
    return issues.map(it => `
      <div class="ws-card" style="margin-bottom:8px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px">
          <strong style="font-size:0.82rem">${esc(it.title)}</strong>
          <span class="ws-badge ${it.priority === 'tinggi' ? 'periksa' : 'proses'}">${esc(it.priority || 'saran')}</span>
        </div>
        <p style="font-size:0.76rem;color:#cbd5e1;margin:0 0 8px">${esc(it.detail)}</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${it.sectionKey ? `<button type="button" class="ws-btn" onclick="WORKSPACE_UI.jumpToSection('${esc(it.sectionKey)}');this.closest('.ws-modal-backdrop').remove()">Buka Bagian</button>` : ''}
          ${it.fixType === 'repaginate' && it.sectionKey ? `<button type="button" class="ws-btn ws-btn-primary" onclick="if(typeof repaginateSectionInLiveDom==='function'){repaginateSectionInLiveDom('${esc(it.sectionKey)}');APP.notify('Halaman dirapikan ulang!','success');}">Perbaiki Halaman</button>` : ''}
        </div>
      </div>
    `).join('');
  }

  // ==================== AI ASISTEN TERPADU (SIDE PANEL + RIWAYAT + TEKS TERPILIH) ====================
  let _assistantOpen = false;
  let _selectedRange = null;
  let _selectedText = '';
  let _lastPrompt = '';
  let _lastMode = 'tanya';
  let _quotaInfo = null;

  function ensureAssistantPanel() {
    injectStyles();
    let panel = document.getElementById('ws-assistant-panel');
    if (!panel) {
      panel = document.createElement('aside');
      panel.id = 'ws-assistant-panel';
      panel.setAttribute('aria-label', 'AI Asisten Laporan');
      document.body.appendChild(panel);
    }
    return panel;
  }

  function openAssistantPanel(prefillPrompt = '', mode = 'tanya') {
    const panel = ensureAssistantPanel();
    _assistantOpen = true;
    panel.classList.add('open');
    if (_drawerOpen) {
      _drawerOpen = false;
      document.getElementById('ws-drawer')?.classList.remove('open');
    }
    renderAssistantPanel(prefillPrompt, mode);
  }

  function closeAssistantPanel() {
    _assistantOpen = false;
    document.getElementById('ws-assistant-panel')?.classList.remove('open');
  }

  function getActiveSectionSnippet() {
    const sec = typeof currentSection !== 'undefined' ? currentSection : 'all';
    const sel = sec !== 'all' ? `.sheet-body[data-section-key="${sec}"]` : '.report-sheet:not(.cover-sheet) .sheet-body';
    return Array.from(document.querySelectorAll(sel)).slice(0, 2).map(b => b.textContent.trim().slice(0, 420)).join('\n');
  }

  function renderAssistantPanel(prefillPrompt = '', mode = 'tanya') {
    const panel = ensureAssistantPanel();
    const chats = WORKSPACE_CORE.getAssistantChats();
    const sec = typeof currentSection !== 'undefined' ? currentSection : 'all';
    const quotaText = _quotaInfo ? `Kuota: ${_quotaInfo.remaining}/${_quotaInfo.limit}` : 'Kontekstual';

    const quickModes = [
      { mode: 'tanya', label: 'Tanya AI', prompt: '' },
      { mode: 'menulis', label: 'Bantu Menulis', prompt: `Bantu tulis paragraf untuk bagian ${sec} berdasarkan data PKL saya.` },
      { mode: 'kembangkan', label: 'Kembangkan', prompt: 'Kembangkan teks berikut menjadi paragraf yang lebih lengkap tanpa mengarang fakta.' },
      { mode: 'ringkas', label: 'Ringkas', prompt: 'Ringkas tulisan ini tanpa menghilangkan informasi utama.' },
      { mode: 'perbaiki', label: 'Perbaiki Bahasa', prompt: 'Perbaiki ejaan, tata bahasa, dan keefektifan kalimat teks ini.' },
      { mode: 'jelaskan', label: 'Jelaskan Materi', prompt: 'Jelaskan teori dan cara kerja perangkat/kegiatan ini sesuai jurusan saya.' },
      { mode: 'isi_bab', label: 'Bantu Isi BAB', prompt: `Berikan draf isi untuk ${sec} berdasarkan fakta laporan saya.` },
      { mode: 'periksa', label: 'Periksa Kekurangan', prompt: 'Identifikasi kekurangan, bagian yang terlalu singkat, atau inkonsistensi di laporan saya.' },
      { mode: 'kesimpulan', label: 'Buat Kesimpulan', prompt: 'Susun poin kesimpulan berdasarkan kegiatan PKL yang sudah tercatat.' },
      { mode: 'saran', label: 'Buat Saran', prompt: 'Susun saran yang relevan dengan kegiatan dan pengalaman PKL saya.' }
    ];

    panel.innerHTML = `
      <div class="ws-drawer-head">
        <div>
          <strong style="font-size:0.92rem">✨ AI Asisten Laporan</strong>
          <div style="font-size:0.7rem;color:#94a3b8">Aktif: ${esc(sec)} &bull; ${esc(quotaText)}</div>
        </div>
        <div style="display:flex;align-items:center;gap:6px">
          <button type="button" class="ws-btn" style="padding:3px 8px;font-size:0.72rem" onclick="WORKSPACE_UI.clearAssistantChat()">Chat Baru</button>
          <button type="button" onclick="WORKSPACE_UI.closeAssistantPanel()" style="background:none;border:none;color:#94a3b8;font-size:1.15rem;cursor:pointer;padding:2px 6px">✕</button>
        </div>
      </div>

      ${_selectedText ? `
        <div style="padding:0.5rem 1rem;background:rgba(99,102,241,0.12);border-bottom:1px solid rgba(99,102,241,0.25);font-size:0.74rem;display:flex;justify-content:space-between;align-items:center;gap:6px">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">📌 Teks dipilih: "${esc(_selectedText.slice(0, 70))}${_selectedText.length > 70 ? '...' : ''}"</span>
          <button type="button" onclick="WORKSPACE_UI.clearSelectedTextContext()" style="background:none;border:none;color:#a5b4fc;cursor:pointer;font-size:0.72rem">Hapus</button>
        </div>
      ` : ''}

      <div style="padding:0.5rem 0.75rem;display:flex;gap:5px;flex-wrap:wrap;border-bottom:1px solid rgba(255,255,255,0.08)">
        ${quickModes.map(q => `<button type="button" class="ws-tab" style="background:rgba(255,255,255,0.05);border-color:rgba(255,255,255,0.09)" onclick="WORKSPACE_UI.pickAssistantPreset('${q.mode}', '${esc(q.prompt)}')">${q.label}</button>`).join('')}
      </div>

      <div class="ws-chat-feed" id="ws-chat-feed">
        ${chats.length === 0 ? `
          <div class="ws-card" style="font-size:0.78rem;color:#94a3b8">
            Halo! Saya AI Asisten kontekstual. Saya sudah membaca identitas, jurusan, kegiatan PKL, dan BAB yang sedang kamu buka. Pilih aksi cepat di atas atau tulis pertanyaanmu di bawah.
          </div>
        ` : chats.map((m, idx) => renderChatMessageHtml(m, idx === chats.length - 1)).join('')}
      </div>

      <div style="padding:0.75rem 1rem;border-top:1px solid rgba(255,255,255,0.08);background:#12141d">
        <textarea id="ws-ai-q" class="ws-textarea" rows="2" placeholder="Tanya atau minta bantuan AI untuk bagian ini...">${esc(prefillPrompt)}</textarea>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;gap:6px">
          <span id="ws-ai-loading" style="font-size:0.74rem;color:#a5b4fc"></span>
          <button type="button" id="ws-ai-send-btn" class="ws-btn ws-btn-primary" onclick="WORKSPACE_UI.submitAssistant('${esc(mode)}')">Kirim</button>
        </div>
      </div>
    `;

    const feed = panel.querySelector('#ws-chat-feed');
    if (feed) feed.scrollTop = feed.scrollHeight;
  }

  function renderChatMessageHtml(m, isLatest) {
    if (m.role === 'user') {
      return `<div class="ws-chat-msg user">${esc(m.text)}</div>`;
    }
    const sug = (m.suggestedText || '').trim();
    return `
      <div class="ws-chat-msg assistant">
        <div style="white-space:pre-wrap">${esc(m.text)}</div>
        ${sug ? `
          <div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.08)">
            <div style="font-size:0.7rem;color:#93c5fd;font-weight:700;margin-bottom:4px">Draf Siap Pakai (Edit jika perlu):</div>
            <textarea class="ws-textarea ws-suggested-box" rows="4">${esc(sug)}</textarea>
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">
              <button type="button" class="ws-btn ws-btn-success" style="font-size:0.72rem;padding:4px 8px" onclick="WORKSPACE_UI.insertAssistantText(this)">✓ Sisipkan ke BAB Aktif</button>
              ${_selectedRange ? `<button type="button" class="ws-btn ws-btn-primary" style="font-size:0.72rem;padding:4px 8px" onclick="WORKSPACE_UI.replaceSelectedWithSuggested(this)">↻ Ganti Teks Terpilih</button>` : ''}
              <button type="button" class="ws-btn" style="font-size:0.72rem;padding:4px 8px" onclick="WORKSPACE_UI.copySuggested(this)">Salin</button>
              ${isLatest ? `<button type="button" class="ws-btn" style="font-size:0.72rem;padding:4px 8px" onclick="WORKSPACE_UI.regenerateLastAssistant()">Regenerasi</button>` : ''}
              ${isLatest ? `<button type="button" class="ws-btn" style="font-size:0.72rem;padding:4px 8px" onclick="WORKSPACE_UI.pickAssistantPreset('perbaiki','Perbaiki lagi agar lebih ringkas, natural, dan formal.')">Perbaiki Lagi</button>` : ''}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  function pickAssistantPreset(mode, promptText) {
    _lastMode = mode || 'tanya';
    const qEl = document.getElementById('ws-ai-q');
    if (qEl) {
      qEl.value = promptText || '';
      qEl.focus();
    }
  }

  function clearSelectedTextContext() {
    _selectedText = '';
    _selectedRange = null;
    renderAssistantPanel(document.getElementById('ws-ai-q')?.value || '', _lastMode);
  }

  function clearAssistantChat() {
    WORKSPACE_CORE.clearAssistantChats();
    renderAssistantPanel('', 'tanya');
  }

  async function submitAssistant(modeOverride) {
    const qEl = document.getElementById('ws-ai-q');
    const loadEl = document.getElementById('ws-ai-loading');
    const sendBtn = document.getElementById('ws-ai-send-btn');
    const question = (qEl?.value || '').trim();
    if (!question) return APP.notify('Tulis pertanyaan atau instruksi terlebih dahulu.', 'warning');

    const mode = modeOverride || _lastMode || 'tanya';
    _lastPrompt = question;
    _lastMode = mode;

    WORKSPACE_CORE.appendAssistantMessage('user', question);
    renderAssistantPanel('', mode);

    const newLoad = document.getElementById('ws-ai-loading');
    const newBtn = document.getElementById('ws-ai-send-btn');
    if (newLoad) newLoad.textContent = '⏳ Memproses dengan konteks laporan...';
    if (newBtn) newBtn.disabled = true;

    try {
      const res = await WORKSPACE_AI.askAssistant({
        question,
        mode,
        reportData: typeof reportData !== 'undefined' ? reportData : {},
        currentSection: typeof currentSection !== 'undefined' ? currentSection : 'all',
        selectedText: _selectedText,
        sectionSnippet: getActiveSectionSnippet(),
        guidelines: WORKSPACE_CORE.getGuidelines(),
        journal: WORKSPACE_CORE.listJournal(),
        history: WORKSPACE_CORE.getAssistantChats().slice(-6)
      });
      if (res.quota) _quotaInfo = res.quota;
      WORKSPACE_CORE.appendAssistantMessage('assistant', res.answer || 'Selesai.', res.suggestedText || '');
      renderAssistantPanel('', mode);
    } catch (err) {
      WORKSPACE_CORE.appendAssistantMessage('assistant', '⚠ Gagal menghubungi AI: ' + err.message, '');
      renderAssistantPanel('', mode);
    } finally {
      const btnAfter = document.getElementById('ws-ai-send-btn');
      if (btnAfter) btnAfter.disabled = false;
    }
  }

  function regenerateLastAssistant() {
    if (!_lastPrompt) return;
    const qEl = document.getElementById('ws-ai-q');
    if (qEl) qEl.value = _lastPrompt;
    submitAssistant(_lastMode);
  }

  function insertAssistantText(btn) {
    const box = btn?.closest('.ws-chat-msg')?.querySelector('.ws-suggested-box');
    const txt = (box?.value || '').trim();
    if (!txt) return;

    const sec = typeof currentSection !== 'undefined' ? currentSection : 'all';
    const selector = (sec && sec !== 'all' && sec !== 'cover')
      ? `.sheet-body[data-section-key="${sec}"]`
      : '.report-sheet:not(.cover-sheet) .sheet-body';
    const bodies = document.querySelectorAll(selector);
    if (!bodies.length) return APP.notify('Tidak ada halaman aktif.', 'error');

    if (typeof reportData !== 'undefined') {
      WORKSPACE_CORE.createManualCheckpoint(reportData, 'Backup sebelum sisipkan hasil AI Asisten');
    }
    const target = bodies[bodies.length - 1];
    const p = document.createElement('p');
    p.style.cssText = "text-align:justify;text-indent:1.25cm;font-family:'Times New Roman',serif;font-size:12pt;line-height:1.6;";
    p.textContent = txt;
    target.appendChild(p);

    const secKey = target.getAttribute('data-section-key');
    if (secKey && typeof repaginateSectionInLiveDom === 'function') repaginateSectionInLiveDom(secKey);
    if (typeof saveManualEditsFromDom === 'function') saveManualEditsFromDom();
    APP.notify('✅ Teks disisipkan ke bagian aktif & halaman disesuaikan!', 'success');
  }

  function replaceSelectedWithSuggested(btn) {
    if (!_selectedRange) return APP.notify('Pilih teks di editor terlebih dahulu.', 'warning');
    const box = btn?.closest('.ws-chat-msg')?.querySelector('.ws-suggested-box');
    const txt = (box?.value || '').trim();
    if (!txt) return;

    if (typeof reportData !== 'undefined') {
      WORKSPACE_CORE.createManualCheckpoint(reportData, 'Backup sebelum ganti teks terpilih dengan AI');
    }
    const anchor = _selectedRange.commonAncestorContainer;
    const bodyEl = anchor?.closest ? anchor.closest('.sheet-body') : anchor?.parentElement?.closest?.('.sheet-body');
    _selectedRange.deleteContents();
    _selectedRange.insertNode(document.createTextNode(txt));
    _selectedRange = null;
    _selectedText = '';

    const secKey = bodyEl?.getAttribute('data-section-key');
    if (secKey && typeof repaginateSectionInLiveDom === 'function') repaginateSectionInLiveDom(secKey);
    if (typeof saveManualEditsFromDom === 'function') saveManualEditsFromDom();
    renderAssistantPanel('', _lastMode);
    APP.notify('✅ Teks terpilih berhasil diganti & halaman disesuaikan!', 'success');
  }

  function copySuggested(btn) {
    const box = btn?.closest('.ws-chat-msg')?.querySelector('.ws-suggested-box');
    if (!box) return;
    navigator.clipboard?.writeText(box.value).then(() => APP.notify('Teks disalin ke clipboard!', 'success'));
  }

  // ==================== FLOATING SELECTION MENU ====================
  function initSelectionMenu() {
    injectStyles();
    let menu = document.getElementById('ws-selection-menu');
    if (!menu) {
      menu = document.createElement('div');
      menu.id = 'ws-selection-menu';
      const actions = [
        ['perbaiki', 'Perbaiki'],
        ['kembangkan', 'Kembangkan'],
        ['ringkas', 'Ringkas'],
        ['formal', 'Lebih Formal'],
        ['natural', 'Lebih Natural'],
        ['jelaskan', 'Jelaskan'],
        ['tanya', 'Tanya AI']
      ];
      menu.innerHTML = actions.map(([m, lbl]) => `<button type="button" data-mode="${m}">${lbl}</button>`).join('');
      document.body.appendChild(menu);

      menu.addEventListener('mousedown', (e) => e.preventDefault());
      menu.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-mode]');
        if (!btn) return;
        const m = btn.getAttribute('data-mode');
        const promptMap = {
          perbaiki: 'Perbaiki ejaan, tata bahasa, dan susunan kalimat teks terpilih ini.',
          kembangkan: 'Kembangkan teks terpilih ini menjadi lebih jelas dan lengkap tanpa mengarang fakta.',
          ringkas: 'Ringkas teks terpilih ini tanpa menghilangkan inti informasinya.',
          formal: 'Ubah gaya bahasa teks terpilih ini menjadi lebih formal dan akademis.',
          natural: 'Ubah teks terpilih ini agar terdengar lebih natural dan tidak kaku.',
          jelaskan: 'Jelaskan konsep/perangkat pada teks terpilih ini secara teknis sesuai jurusan saya.',
          tanya: 'Jelaskan maksud atau saran perbaikan untuk teks terpilih ini.'
        };
        menu.style.display = 'none';
        openAssistantPanel(promptMap[m] || '', m);
      });
    }

    const handleSel = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) {
        menu.style.display = 'none';
        return;
      }
      const text = sel.toString().trim();
      if (text.length < 8) {
        menu.style.display = 'none';
        return;
      }
      const range = sel.getRangeAt(0);
      const anc = range.commonAncestorContainer;
      const inSheet = anc && (anc.closest ? anc.closest('.sheet-body') : anc.parentElement?.closest?.('.sheet-body'));
      if (!inSheet) {
        menu.style.display = 'none';
        return;
      }
      _selectedText = text;
      _selectedRange = range.cloneRange();
      const rect = range.getBoundingClientRect();
      menu.style.display = 'flex';
      menu.style.top = Math.max(8, rect.top - 42) + 'px';
      menu.style.left = Math.min(window.innerWidth - 280, Math.max(8, rect.left)) + 'px';
    };

    document.addEventListener('mouseup', () => setTimeout(handleSel, 20));
    document.addEventListener('touchend', () => setTimeout(handleSel, 60));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSelectionMenu);
  } else {
    initSelectionMenu();
  }

  // ==================== ONBOARDING & FEEDBACK ====================
  function showOnboarding(force = false) {
    try {
      if (!force && localStorage.getItem(ONBOARDING_KEY)) return;
    } catch (_) {}
    injectStyles();
    const modal = createModal('👋 Selamat Datang di AI Report Workspace', `
      <ol style="margin:0 0 12px 18px;font-size:0.83rem;line-height:1.65;color:#cbd5e1">
        <li><strong>Navigasi &amp; Checklist:</strong> Buka panel <em>Workspace</em> untuk melihat progres tiap BAB &amp; melompat langsung.</li>
        <li><strong>Edit &amp; Foto AI:</strong> Klik <em>Edit Teks Manual</em> untuk mengedit langsung, menyisipkan foto, atau memakai <em>Analisis Foto AI</em>.</li>
        <li><strong>Suara &amp; Jurnal:</strong> Catat kegiatan lewat suara/teks dan ubah menjadi bahan BAB III.</li>
        <li><strong>Periksa &amp; Ekspor:</strong> Jalankan <em>Periksa</em> sebelum mengunduh PDF atau DOCX.</li>
      </ol>
      <div style="display:flex;justify-content:flex-end;gap:8px">
        <button type="button" class="ws-btn ws-btn-primary" onclick="try{localStorage.setItem('${ONBOARDING_KEY}','1')}catch(_){};this.closest('.ws-modal-backdrop').remove()">Mengerti, Mulai!</button>
      </div>
    `);
    document.body.appendChild(modal);
  }

  function openFeedbackModal() {
    injectStyles();
    const modal = createModal('💬 Kirim Masukan / Laporkan Kendala', `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
        <div>
          <label style="font-size:0.78rem;color:#94a3b8;display:block;margin-bottom:4px">Tipe Feedback</label>
          <select id="ws-fb-type" class="ws-input">
            <option value="saran">💡 Saran Fitur</option>
            <option value="bug">🐛 Bug / Error</option>
            <option value="pujian">👍 Pujian</option>
            <option value="lainnya">📝 Lainnya</option>
          </select>
        </div>
        <div>
          <label style="font-size:0.78rem;color:#94a3b8;display:block;margin-bottom:4px">Rating (opsional)</label>
          <select id="ws-fb-rating" class="ws-input">
            <option value="">Pilih Rating</option>
            <option value="5">⭐⭐⭐⭐⭐ Sangat Puas</option>
            <option value="4">⭐⭐⭐⭐ Puas</option>
            <option value="3">⭐⭐⭐ Cukup</option>
            <option value="2">⭐⭐ Kurang</option>
            <option value="1">⭐ Sangat Kurang</option>
          </select>
        </div>
      </div>
      <div style="margin-bottom:10px">
        <label style="font-size:0.78rem;color:#94a3b8;display:block;margin-bottom:4px">Pesan *</label>
        <textarea id="ws-fb-msg" class="ws-textarea" rows="4" placeholder="Jelaskan kendala atau saran kamu secara detail..."></textarea>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px">
        <button type="button" class="ws-btn" onclick="this.closest('.ws-modal-backdrop').remove()">Batal</button>
        <button type="button" class="ws-btn ws-btn-primary" onclick="WORKSPACE_UI.submitFeedback(this)">📤 Kirim Feedback</button>
      </div>
    `);
    document.body.appendChild(modal);
  }

  async function submitFeedback(btn) {
    const type = document.getElementById('ws-fb-type')?.value || 'saran';
    const rating = document.getElementById('ws-fb-rating')?.value || '';
    const message = (document.getElementById('ws-fb-msg')?.value || '').trim();
    if (message.length < 5) return (typeof APP !== 'undefined' ? APP.notify : alert)('Tulis pesan minimal 5 karakter.', 'warning');
    if (btn) btn.disabled = true;

    // Collect jurusan from active reportData if available
    let jurusan = '';
    try { jurusan = (typeof reportData !== 'undefined' && reportData?.jurusan) ? reportData.jurusan : ''; } catch (_) {}

    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          rating: rating ? Number(rating) : null,
          message,
          page: location.pathname,
          jurusan,
          userAgent: navigator.userAgent.slice(0, 200)
        })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      btn?.closest('.ws-modal-backdrop')?.remove();
      if (typeof APP !== 'undefined' && APP.notify) APP.notify('✅ Terima kasih! Feedback kamu berhasil dikirim.', 'success');
    } catch (err) {
      if (typeof APP !== 'undefined' && APP.notify) APP.notify('Gagal mengirim feedback: ' + err.message, 'error');
      else alert('Gagal mengirim feedback: ' + err.message);
      if (btn) btn.disabled = false;
    }
  }

  function createModal(title, innerHtml) {
    const backdrop = document.createElement('div');
    backdrop.className = 'ws-modal-backdrop';
    backdrop.innerHTML = `
      <div class="ws-modal" role="dialog" aria-modal="true">
        <div style="display:flex;justify-content:space-between;align-items:center;padding:0.9rem 1.15rem;border-bottom:1px solid rgba(255,255,255,0.08)">
          <strong style="font-size:0.95rem">${title}</strong>
          <button type="button" onclick="this.closest('.ws-modal-backdrop').remove()" style="background:none;border:none;color:#94a3b8;font-size:1.15rem;cursor:pointer">✕</button>
        </div>
        <div style="padding:1rem 1.15rem;overflow-y:auto">${innerHtml}</div>
      </div>
    `;
    backdrop.addEventListener('click', e => { if (e.target === backdrop) backdrop.remove(); });
    return backdrop;
  }

  return {
    toggleDrawer,
    switchTab,
    jumpToSection,
    toggleVoiceRecord,
    saveAsJournal,
    removeJournal,
    convertVoiceWithAI,
    applyVoiceResultToReport,
    saveCheckpointNow,
    previewAndRestoreVersion,
    confirmRestoreVersion,
    loadGuidelineFile,
    analyzeGuidelines,
    applySavedGuideline,
    newWorkspacePrompt,
    openWorkspace,
    renameWorkspacePrompt,
    deleteWorkspaceConfirm,
    previewImportFile,
    openInspectionModal,
    openAssistantPanel,
    openAssistantModal: openAssistantPanel,
    closeAssistantPanel,
    pickAssistantPreset,
    clearSelectedTextContext,
    clearAssistantChat,
    submitAssistant,
    regenerateLastAssistant,
    insertAssistantText,
    replaceSelectedWithSuggested,
    copySuggested,
    showOnboarding,
    openFeedbackModal,
    submitFeedback
  };
})();
