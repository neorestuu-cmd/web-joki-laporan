/**
 * JokiLaporan.id — AI Report Workspace Core (scripts/workspace-core.js)
 * Mencakup:
 * - Multi-Laporan Workspace terisolasi (joki_workspaces)
 * - Autosave & Status Penyimpanan (Menyimpan / Tersimpan / Belum tersimpan / Gagal)
 * - Riwayat Perubahan & Pemulihan Versi (Checkpoint + Preview + Konfirmasi)
 * - Smart Checklist Laporan (dinamis sesuai jenis, struktur, jurusan, dan isi nyata)
 * - Jurnal PKL terintegrasi (catatan harian -> bahan BAB III/IV)
 */

const WORKSPACE_CORE = (() => {
  const WORKSPACES_KEY = 'joki_workspaces_v1';
  const ACTIVE_ID_KEY = 'joki_active_workspace_id';
  const MAX_VERSIONS = 25;

  let _activeId = null;
  let _saveStatus = 'saved'; // 'saving' | 'saved' | 'unsaved' | 'error'
  let _autosaveTimer = null;
  let _lastCheckpointHash = '';
  let _onStatusChange = null;

  // ==================== STORAGE HELPERS ====================
  function readAllWorkspaces() {
    try {
      let raw = typeof APP !== 'undefined' && APP.storage
        ? APP.storage.get(WORKSPACES_KEY)
        : localStorage.getItem(WORKSPACES_KEY);
      if (typeof raw === 'string') raw = JSON.parse(raw);
      return Array.isArray(raw) ? raw : [];
    } catch (_) {
      return [];
    }
  }

  function stripHeavyPhotosForStorage(list) {
    if (!Array.isArray(list)) return list;
    return list.map(ws => {
      if (!ws || !ws.data) return ws;
      const d = { ...ws.data };
      if (typeof d.coverPhoto === 'string' && d.coverPhoto.startsWith('data:')) {
        d.coverPhotoId = d.coverPhotoId || 'cover_photo_latest';
        d.coverPhoto = null;
      }
      if (Array.isArray(d.activities)) {
        d.activities = d.activities.map(a => ({
          ...a,
          photos: (a.photos || []).map(p => ({
            id: p.id,
            caption: p.caption || '',
            fileName: p.fileName || '',
            name: p.name || '',
            src: (p.src && !String(p.src).startsWith('data:')) ? p.src : undefined
          }))
        }));
      }
      return { ...ws, data: d };
    });
  }

  function writeAllWorkspaces(list) {
    try {
      if (typeof APP !== 'undefined' && APP.storage) {
        const ok = APP.storage.set(WORKSPACES_KEY, list);
        if (ok) return true;
        const light = stripHeavyPhotosForStorage(list);
        const ok2 = APP.storage.set(WORKSPACES_KEY, light);
        if (!ok2) setSaveStatus('error');
        return ok2;
      } else {
        localStorage.setItem(WORKSPACES_KEY, JSON.stringify(list));
      }
      return true;
    } catch (err) {
      try {
        localStorage.setItem(WORKSPACES_KEY, JSON.stringify(stripHeavyPhotosForStorage(list)));
        return true;
      } catch (_) {}
      console.error('[WORKSPACE_CORE] Gagal menyimpan workspaces:', err);
      setSaveStatus('error');
      return false;
    }
  }

  function simpleHash(obj) {
    const str = typeof obj === 'string' ? obj : JSON.stringify(obj || {});
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) - h) + str.charCodeAt(i);
      h |= 0;
    }
    return String(h) + '_' + str.length;
  }

  function setSaveStatus(status) {
    _saveStatus = status;
    const el = document.getElementById('ws-save-status');
    if (el) {
      const map = {
        saving: { text: 'Menyimpan...', color: '#fbbf24', bg: 'rgba(245,158,11,0.15)' },
        saved: { text: 'Tersimpan', color: '#34d399', bg: 'rgba(16,185,129,0.15)' },
        unsaved: { text: 'Belum tersimpan', color: '#94a3b8', bg: 'rgba(148,163,184,0.15)' },
        error: { text: 'Gagal menyimpan (tersimpan lokal)', color: '#f87171', bg: 'rgba(239,68,68,0.15)' }
      };
      const cfg = map[status] || map.saved;
      el.textContent = cfg.text;
      el.style.color = cfg.color;
      el.style.background = cfg.bg;
    }
    if (typeof _onStatusChange === 'function') _onStatusChange(status);
  }

  // ==================== MULTI-LAPORAN WORKSPACE ====================
  function ensureActiveWorkspace(reportData) {
    const list = readAllWorkspaces();
    let storedId = null;
    try { storedId = localStorage.getItem(ACTIVE_ID_KEY); } catch (_) {}

    let ws = storedId ? list.find(w => w.id === storedId) : null;
    if (!ws && list.length > 0 && !reportData) {
      ws = list[0];
    }

    if (!ws) {
      const title = buildWorkspaceTitle(reportData);
      ws = {
        id: 'ws_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        title,
        reportType: (reportData?.reportType === 'pkwu' || reportData?.namaKelompok) ? 'pkwu' : 'pkl',
        data: reportData || {},
        versions: [],
        journal: Array.isArray(reportData?.journal) ? reportData.journal : [],
        guidelines: reportData?.guidelines || null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      list.unshift(ws);
      writeAllWorkspaces(list);
    } else if (reportData && Object.keys(reportData).length > 0) {
      ws.data = reportData;
      ws.title = ws.title || buildWorkspaceTitle(reportData);
      ws.updatedAt = new Date().toISOString();
      writeAllWorkspaces(list);
    }

    _activeId = ws.id;
    try { localStorage.setItem(ACTIVE_ID_KEY, ws.id); } catch (_) {}
    _lastCheckpointHash = simpleHash(ws.data);
    return ws;
  }

  function buildWorkspaceTitle(data) {
    if (!data) return 'Laporan Baru';
    if (data.reportType === 'pkwu' || data.namaKelompok) {
      return `PKWU - ${data.namaProduk || data.namaKelompok || 'Wirausaha'}`;
    }
    const nama = data.namaSiswa || 'Siswa';
    const tempat = data.namaPerusahaan || 'PKL';
    return `Laporan PKL - ${nama} (${tempat})`;
  }

  function getActiveWorkspace() {
    const list = readAllWorkspaces();
    return list.find(w => w.id === _activeId) || list[0] || null;
  }

  function listWorkspaces() {
    return readAllWorkspaces().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }

  function createWorkspace(title, initialData = {}) {
    const list = readAllWorkspaces();
    const ws = {
      id: 'ws_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      title: (title || '').trim() || buildWorkspaceTitle(initialData),
      reportType: initialData.reportType || 'pkl',
      data: initialData,
      versions: [],
      journal: [],
      guidelines: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    list.unshift(ws);
    writeAllWorkspaces(list);
    _activeId = ws.id;
    try { localStorage.setItem(ACTIVE_ID_KEY, ws.id); } catch (_) {}
    return ws;
  }

  function switchWorkspace(id) {
    const list = readAllWorkspaces();
    const ws = list.find(w => w.id === id);
    if (!ws) return null;
    _activeId = ws.id;
    try { localStorage.setItem(ACTIVE_ID_KEY, ws.id); } catch (_) {}
    if (ws.data && typeof APP !== 'undefined' && APP.storage) {
      APP.storage.set('joki_preview_data', ws.data);
    }
    return ws;
  }

  function renameWorkspace(id, newTitle) {
    const clean = (newTitle || '').trim();
    if (!clean) return false;
    const list = readAllWorkspaces();
    const ws = list.find(w => w.id === id);
    if (!ws) return false;
    ws.title = clean;
    ws.updatedAt = new Date().toISOString();
    return writeAllWorkspaces(list);
  }

  function deleteWorkspace(id) {
    const list = readAllWorkspaces();
    const next = list.filter(w => w.id !== id);
    writeAllWorkspaces(next);
    if (_activeId === id) {
      _activeId = next[0]?.id || null;
      try {
        if (_activeId) localStorage.setItem(ACTIVE_ID_KEY, _activeId);
        else localStorage.removeItem(ACTIVE_ID_KEY);
      } catch (_) {}
    }
    return next;
  }

  // ==================== AUTOSAVE & RIWAYAT VERSI ====================
  function saveCurrentData(data, options = {}) {
    if (!data) return false;
    setSaveStatus('saving');
    try {
      if (typeof APP !== 'undefined' && APP.storage) {
        APP.storage.set('joki_preview_data', data);
      }
      const list = readAllWorkspaces();
      const idx = list.findIndex(w => w.id === _activeId);
      if (idx >= 0) {
        list[idx].data = JSON.parse(JSON.stringify(data));
        list[idx].updatedAt = new Date().toISOString();

        // Simpan checkpoint versi hanya jika ada perubahan signifikan atau diminta
        const nextHash = simpleHash(data);
        if (options.forceCheckpoint || nextHash !== _lastCheckpointHash) {
          if (options.createCheckpoint) {
            pushVersionCheckpoint(list[idx], options.reason || 'Perubahan otomatis', data);
            _lastCheckpointHash = nextHash;
          }
        }
        writeAllWorkspaces(list);
      }
      setSaveStatus('saved');
      return true;
    } catch (err) {
      console.error('[WORKSPACE_CORE] saveCurrentData error:', err);
      setSaveStatus('error');
      return false;
    }
  }

  function scheduleAutosave(getDataFn, delayMs = 1500) {
    setSaveStatus('unsaved');
    if (_autosaveTimer) clearTimeout(_autosaveTimer);
    _autosaveTimer = setTimeout(() => {
      const data = typeof getDataFn === 'function' ? getDataFn() : null;
      if (data) saveCurrentData(data, { createCheckpoint: false });
    }, delayMs);
  }

  function pushVersionCheckpoint(ws, reason, dataSnapshot) {
    if (!ws) return;
    if (!Array.isArray(ws.versions)) ws.versions = [];
    const snapStr = JSON.stringify(dataSnapshot || ws.data || {});
    const hash = simpleHash(snapStr);
    // Hindari menyimpan versi identik berturut-turut
    if (ws.versions.length > 0 && ws.versions[0].hash === hash) return;

    ws.versions.unshift({
      id: 'ver_' + Date.now(),
      timestamp: new Date().toISOString(),
      reason: reason || 'Checkpoint',
      source: /ai/i.test(reason || '') ? 'ai' : 'user',
      hash,
      summary: buildVersionSummary(dataSnapshot || ws.data),
      snapshot: JSON.parse(snapStr)
    });
    if (ws.versions.length > MAX_VERSIONS) {
      ws.versions = ws.versions.slice(0, MAX_VERSIONS);
    }
  }

  function createManualCheckpoint(data, reason = 'Simpan versi manual') {
    const list = readAllWorkspaces();
    const ws = list.find(w => w.id === _activeId);
    if (!ws) return null;
    pushVersionCheckpoint(ws, reason, data || ws.data);
    _lastCheckpointHash = simpleHash(data || ws.data);
    writeAllWorkspaces(list);
    return ws.versions[0];
  }

  function buildVersionSummary(data) {
    if (!data) return 'Kosong';
    const actCount = Array.isArray(data.activities) ? data.activities.length : 0;
    const editCount = data.manualEdits ? Object.keys(data.manualEdits).length : 0;
    return `${actCount} kegiatan, ${editCount} bagian diedit manual`;
  }

  function listVersions() {
    const ws = getActiveWorkspace();
    return ws?.versions || [];
  }

  function restoreVersion(versionId) {
    const list = readAllWorkspaces();
    const ws = list.find(w => w.id === _activeId);
    if (!ws || !Array.isArray(ws.versions)) return null;
    const ver = ws.versions.find(v => v.id === versionId);
    if (!ver || !ver.snapshot) return null;

    // Backup kondisi saat ini sebelum restore agar tidak kehilangan data
    pushVersionCheckpoint(ws, 'Backup otomatis sebelum pemulihan versi', ws.data);
    ws.data = JSON.parse(JSON.stringify(ver.snapshot));
    ws.updatedAt = new Date().toISOString();
    writeAllWorkspaces(list);

    if (typeof APP !== 'undefined' && APP.storage) {
      APP.storage.set('joki_preview_data', ws.data);
    }
    _lastCheckpointHash = simpleHash(ws.data);
    return ws.data;
  }

  // ==================== SMART CHECKLIST LAPORAN ====================
  /**
   * Mengevaluasi kondisi nyata dokumen -> menghasilkan daftar checklist dinamis
   * Status: 'belum' | 'proses' | 'selesai' | 'periksa'
   */
  function evaluateSmartChecklist(data, domRoot) {
    const d = data || {};
    const isPkwu = d.reportType === 'pkwu' || Boolean(d.namaKelompok);
    const items = [];

    const hasIdentity = Boolean((d.namaSiswa || d.namaKelompok) && d.jurusan && (d.namaPerusahaan || d.namaProduk));
    const hasFullIdentity = hasIdentity && Boolean(d.nis && d.kelas && d.sekolah);

    items.push({
      id: 'chk_judul',
      sectionKey: 'cover',
      label: 'Judul & Halaman Sampul',
      status: hasIdentity ? 'selesai' : 'belum',
      detail: hasIdentity ? 'Identitas utama tersedia' : 'Lengkapi nama, jurusan, atau tempat PKL'
    });

    items.push({
      id: 'chk_data',
      sectionKey: 'pengesahan',
      label: 'Kelengkapan Data Identitas',
      status: hasFullIdentity ? 'selesai' : (hasIdentity ? 'proses' : 'belum'),
      detail: hasFullIdentity ? 'NIS, kelas, sekolah lengkap' : 'Beberapa data identitas (NIS/Kelas/Pembimbing) belum diisi'
    });

    items.push({
      id: 'chk_pengantar',
      sectionKey: 'katapengantar',
      label: 'Kata Pengantar & Daftar Isi',
      status: hasIdentity ? 'selesai' : 'belum',
      detail: 'Tersusun otomatis sesuai identitas'
    });

    if (!isPkwu) {
      items.push({
        id: 'chk_bab1',
        sectionKey: 'bab1',
        label: 'BAB I: Pendahuluan',
        status: (d.jurusan && d.namaPerusahaan) ? 'selesai' : 'proses',
        detail: d.tanggalMulai && d.tanggalSelesai ? 'Periode & tujuan lengkap' : 'Periode PKL belum dilengkapi'
      });

      const hasCompanyInfo = Boolean(d.namaPerusahaan && d.alamatPerusahaan && d.bidangUsaha);
      items.push({
        id: 'chk_bab2',
        sectionKey: 'bab2',
        label: 'BAB II: Profil Perusahaan',
        status: hasCompanyInfo ? 'selesai' : (d.namaPerusahaan ? 'proses' : 'belum'),
        detail: hasCompanyInfo ? 'Nama, alamat, bidang usaha terisi' : 'Alamat atau bidang usaha perusahaan belum diisi'
      });

      const acts = Array.isArray(d.activities) ? d.activities : [];
      const hasDetailedActs = acts.some(a => (a.description || '').trim().length > 40);
      items.push({
        id: 'chk_bab3',
        sectionKey: 'bab3',
        label: 'BAB III: Kegiatan PKL',
        status: (acts.length >= 2 && hasDetailedActs) ? 'selesai' : (acts.length >= 1 ? 'proses' : 'belum'),
        detail: acts.length ? `${acts.length} kegiatan tercatat` : 'Belum ada kegiatan PKL'
      });

      items.push({
        id: 'chk_bab4',
        sectionKey: 'bab4',
        label: 'BAB IV: Pembahasan',
        status: hasDetailedActs ? 'selesai' : (acts.length > 0 ? 'periksa' : 'belum'),
        detail: hasDetailedActs ? 'Pembahasan relevan dengan kegiatan' : 'Tambahkan uraian kegiatan agar pembahasan kuat'
      });

      items.push({
        id: 'chk_bab5',
        sectionKey: 'bab5',
        label: 'BAB V: Penutup (Kesimpulan & Saran)',
        status: acts.length > 0 ? 'selesai' : 'proses',
        detail: 'Menyesuaikan hasil kegiatan PKL'
      });

      const totalPhotos = acts.reduce((s, a) => s + ((a.photos || []).length), 0)
        + (domRoot ? domRoot.querySelectorAll('.manual-foto-card img').length : 0);
      const missingCaptions = acts.reduce((s, a) => s + (a.photos || []).filter(p => !(p.caption || '').trim()).length, 0);

      items.push({
        id: 'chk_foto',
        sectionKey: 'lampiran',
        label: 'Dokumentasi Foto & Caption',
        status: totalPhotos === 0 ? 'belum' : (missingCaptions > 0 ? 'periksa' : 'selesai'),
        detail: totalPhotos === 0
          ? 'Belum ada foto dokumentasi'
          : (missingCaptions > 0 ? `${totalPhotos} foto (${missingCaptions} belum ada caption)` : `${totalPhotos} foto dengan caption lengkap`)
      });
    } else {
      ['bab1', 'bab2', 'bab3', 'bab4', 'bab5', 'bab6'].forEach((b, idx) => {
        items.push({
          id: 'chk_' + b,
          sectionKey: b,
          label: `BAB ${['I','II','III','IV','V','VI'][idx]}`,
          status: hasIdentity ? 'selesai' : 'proses',
          detail: 'Struktur naskah PKWU tersedia'
        });
      });
    }

    return items;
  }

  // ==================== JURNAL PKL ====================
  function listJournal() {
    const ws = getActiveWorkspace();
    return ws?.journal || [];
  }

  function addJournalEntry(entry) {
    const list = readAllWorkspaces();
    const ws = list.find(w => w.id === _activeId);
    if (!ws) return null;
    if (!Array.isArray(ws.journal)) ws.journal = [];
    const item = {
      id: 'jrn_' + Date.now(),
      date: entry.date || new Date().toISOString().slice(0, 10),
      title: (entry.title || '').trim() || 'Catatan Kegiatan',
      notes: (entry.notes || '').trim(),
      tools: (entry.tools || '').trim(),
      createdAt: new Date().toISOString()
    };
    ws.journal.unshift(item);
    ws.updatedAt = new Date().toISOString();
    writeAllWorkspaces(list);
    return item;
  }

  function deleteJournalEntry(entryId) {
    const list = readAllWorkspaces();
    const ws = list.find(w => w.id === _activeId);
    if (!ws || !Array.isArray(ws.journal)) return [];
    ws.journal = ws.journal.filter(j => j.id !== entryId);
    writeAllWorkspaces(list);
    return ws.journal;
  }

  // ==================== PEDOMAN SEKOLAH ====================
  function saveGuidelines(guidelinesObj) {
    const list = readAllWorkspaces();
    const ws = list.find(w => w.id === _activeId);
    if (!ws) return false;
    ws.guidelines = guidelinesObj;
    if (ws.data) ws.data.guidelines = guidelinesObj;
    ws.updatedAt = new Date().toISOString();
    writeAllWorkspaces(list);
    if (ws.data && typeof APP !== 'undefined' && APP.storage) {
      APP.storage.set('joki_preview_data', ws.data);
    }
    return true;
  }

  function getGuidelines() {
    const ws = getActiveWorkspace();
    return ws?.guidelines || ws?.data?.guidelines || null;
  }

  // ==================== RIWAYAT PERCAKAPAN AI PER WORKSPACE ====================
  function getAssistantChats() {
    const ws = getActiveWorkspace();
    return Array.isArray(ws?.assistantChats) ? ws.assistantChats : [];
  }

  function appendAssistantMessage(role, text, suggestedText = '') {
    const list = readAllWorkspaces();
    const ws = list.find(w => w.id === _activeId);
    if (!ws) return [];
    if (!Array.isArray(ws.assistantChats)) ws.assistantChats = [];
    ws.assistantChats.push({
      id: 'msg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      role,
      text: String(text || ''),
      suggestedText: String(suggestedText || ''),
      timestamp: new Date().toISOString()
    });
    if (ws.assistantChats.length > 40) {
      ws.assistantChats = ws.assistantChats.slice(-40);
    }
    ws.updatedAt = new Date().toISOString();
    writeAllWorkspaces(list);
    return ws.assistantChats;
  }

  function clearAssistantChats() {
    const list = readAllWorkspaces();
    const ws = list.find(w => w.id === _activeId);
    if (!ws) return;
    ws.assistantChats = [];
    ws.updatedAt = new Date().toISOString();
    writeAllWorkspaces(list);
  }

  return {
    ensureActiveWorkspace,
    getActiveWorkspace,
    listWorkspaces,
    createWorkspace,
    switchWorkspace,
    renameWorkspace,
    deleteWorkspace,
    saveCurrentData,
    scheduleAutosave,
    createManualCheckpoint,
    listVersions,
    restoreVersion,
    evaluateSmartChecklist,
    listJournal,
    addJournalEntry,
    deleteJournalEntry,
    saveGuidelines,
    getGuidelines,
    getAssistantChats,
    appendAssistantMessage,
    clearAssistantChats,
    setSaveStatus,
    getSaveStatus: () => _saveStatus,
    onStatusChange: (fn) => { _onStatusChange = fn; }
  };
})();
