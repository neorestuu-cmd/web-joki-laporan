/**
 * JokiLaporan.id — AI Report Workspace Intelligence (scripts/workspace-ai.js)
 * Mencakup:
 * - AI Asisten Terpadu (kontekstual per laporan & BAB aktif)
 * - Pusat Pemeriksaan Terpadu (Pemeriksaan Sebelum Ekspor + AI Pemeriksa Konsistensi)
 * - Mode Pedoman Sekolah (Ekstraksi aturan vs rekomendasi + terapkan format)
 * - Voice to Report (Web Speech API id-ID + fallback teks + konfirmasi)
 * - Import Dokumen Lama (TXT/HTML/DOCX preview + konfirmasi)
 */

const WORKSPACE_AI = (() => {
  let _recognition = null;
  let _isRecording = false;
  let _inFlight = false;

  async function callAI(prompt, jsonMode = true) {
    if (_inFlight) {
      throw new Error('Permintaan AI sebelumnya masih diproses. Mohon tunggu sebentar.');
    }
    _inFlight = true;
    try {
      if (typeof AI_ENGINE !== 'undefined' && typeof AI_ENGINE.callServerOrDirect === 'function') {
        return await AI_ENGINE.callServerOrDirect(prompt, { jsonMode });
      }
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, jsonMode })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || `HTTP ${res.status}`);
      return data.text || '';
    } finally {
      _inFlight = false;
    }
  }

  function parseJsonSafe(raw) {
    const cleaned = String(raw || '').replace(/^```json\s*/i, '').replace(/\s*```$/, '').trim();
    return JSON.parse(cleaned);
  }

  // ==================== 1. AI ASISTEN TERPADU ====================
  async function askAssistant({ question, mode, reportData, currentSection, selectedText, sectionSnippet, guidelines, journal, history, plan }) {
    if (_inFlight) {
      throw new Error('Permintaan AI sebelumnya masih diproses. Mohon tunggu sebentar.');
    }
    _inFlight = true;
    try {
      const d = reportData || {};
      const acts = Array.isArray(d.activities) ? d.activities.map(a => {
        const capCount = (a.photos || []).filter(p => (p.caption || '').trim()).length;
        return `${a.name}${capCount ? ` (${capCount} foto)` : ''}`;
      }).filter(Boolean).slice(0, 10) : [];
      const journalNote = Array.isArray(journal) && journal.length
        ? ` | Jurnal terbaru: ${journal.slice(0, 3).map(j => j.title).join(', ')}`
        : '';

      // Enrich jurusan context from JURUSAN_TEMPLATES if available
      let jurusanCtxExtra = '';
      if (d.jurusan && typeof JURUSAN_TEMPLATES !== 'undefined') {
        const jTmpl = JURUSAN_TEMPLATES.get(d.jurusan);
        if (jTmpl) {
          jurusanCtxExtra = `${jTmpl.nama} — Terminologi: ${jTmpl.terminologi.slice(0, 8).join(', ')}`;
        }
      }

      // Include auth token for persistent quota (if user is logged in)
      let authToken = '';
      try {
        authToken = typeof APP !== 'undefined' && APP.getToken ? APP.getToken() : (localStorage.getItem('joki_session_token') || '');
      } catch (_) {}

      const headers = { 'Content-Type': 'application/json' };
      if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: question,
          actionMode: mode || 'tanya',
          plan: plan || (typeof APP !== 'undefined' && APP.getUserPlan ? APP.getUserPlan() : 'basic'),
          history: Array.isArray(history) ? history.slice(-6) : [],
          context: {
            reportType: (d.reportType === 'pkwu' || d.namaKelompok) ? 'PKWU' : 'PKL',
            namaSiswa: d.namaSiswa || d.namaKelompok || '',
            jurusan: jurusanCtxExtra || d.jurusan || '',
            namaPerusahaan: d.namaPerusahaan || d.namaProduk || '',
            judul: d.judulLaporan || `${d.namaPerusahaan || 'PKL'} - ${d.jurusan || ''}`,
            currentSection: currentSection || 'all',
            activitiesSummary: (acts.join(', ') || 'Belum ada') + journalNote,
            sectionSnippet: sectionSnippet || '',
            selectedText: selectedText || '',
            guidelinesSummary: guidelines?.ringkasan || ''
          }
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      return {
        answer: data.result?.answer || '',
        suggestedText: data.result?.suggestedText || '',
        quota: data.quota || null
      };
    } finally {
      _inFlight = false;
    }
  }

  // ==================== 2. PEMERIKSAAN TERPADU (TEKNIS + AI) ====================
  function runTechnicalPreExportCheck(wrapperEl, maxBodyHeightPx) {
    const issues = [];
    if (!wrapperEl) return issues;

    const sheets = Array.from(wrapperEl.querySelectorAll('.report-sheet'));
    const maxH = maxBodyHeightPx || 900;
    const seenCaptions = new Map();

    sheets.forEach((sheet, idx) => {
      const sheetNum = idx + 1;
      const secKey = sheet.getAttribute('data-section-key') || '';
      const isCover = sheet.classList.contains('cover-sheet');
      const body = sheet.querySelector('.sheet-body');
      if (!body) return;

      const textLen = (body.textContent || '').trim().length;
      const imgs = Array.from(body.querySelectorAll('img'));

      // 1. Halaman kosong
      if (!isCover && textLen < 8 && imgs.length === 0) {
        issues.push({
          source: 'teknis',
          priority: 'tinggi',
          sectionKey: secKey,
          sheetNum,
          title: `Halaman ${sheetNum} tampak kosong`,
          detail: 'Halaman ini tidak memiliki teks maupun gambar yang cukup.',
          fixType: 'repaginate'
        });
      }

      // 2. Konten keluar batas kertas A4
      if (!isCover && body.scrollHeight > maxH + 28) {
        issues.push({
          source: 'teknis',
          priority: 'tinggi',
          sectionKey: secKey,
          sheetNum,
          title: `Konten melebihi batas A4 di Halaman ${sheetNum}`,
          detail: `Tinggi konten (${body.scrollHeight}px) melebihi batas area cetak (${maxH}px).`,
          fixType: 'repaginate'
        });
      }

      // 3. Foto terlalu besar / berpotensi terpotong
      imgs.forEach((img) => {
        if (img.offsetHeight > maxH - 60) {
          issues.push({
            source: 'teknis',
            priority: 'sedang',
            sectionKey: secKey,
            sheetNum,
            title: `Foto terlalu tinggi di Halaman ${sheetNum}`,
            detail: 'Tinggi foto mendekati atau melebihi kapasitas satu halaman A4.',
            fixType: null
          });
        }
      });

      // 4. Duplikasi nomor caption Gambar X.Y
      const bodyText = body.textContent || '';
      const capMatches = bodyText.match(/Gambar\s+\d+\.\d+/gi) || [];
      capMatches.forEach(m => {
        const key = m.toLowerCase();
        if (seenCaptions.has(key)) {
          issues.push({
            source: 'teknis',
            priority: 'sedang',
            sectionKey: secKey,
            sheetNum,
            title: `Nomor caption duplikat: ${m}`,
            detail: `Ditemukan di Halaman ${seenCaptions.get(key)} dan Halaman ${sheetNum}.`,
            fixType: null
          });
        } else {
          seenCaptions.set(key, sheetNum);
        }
      });
    });

    return issues;
  }

  async function runConsistencyCheckAI(reportData, wrapperEl, guidelines) {
    const d = reportData || {};
    const acts = (d.activities || []).map(a => `- ${a.name || 'Tanpa judul'}: ${(a.description || '').slice(0, 140)}`).join('\n');
    const previewSnippet = wrapperEl
      ? Array.from(wrapperEl.querySelectorAll('.sheet-body')).slice(0, 8).map(b => b.textContent.trim().slice(0, 350)).join('\n---\n')
      : '';

    const prompt = `Kamu adalah pemeriksa kualitas dan konsistensi laporan PKL/akademik.
Periksa HANYA berdasarkan data nyata berikut (jangan mengarang masalah jika tidak ada):

Identitas:
- Nama: ${d.namaSiswa || d.namaKelompok || '(kosong)'}
- Jurusan: ${d.jurusan || '(kosong)'}
- Tempat PKL: ${d.namaPerusahaan || d.namaProduk || '(kosong)'}
- Periode: ${d.tanggalMulai || '?'} s/d ${d.tanggalSelesai || '?'}
- Pembimbing: ${d.namaPembimbing || '(kosong)'}
${guidelines?.ringkasan ? `- Pedoman sekolah: ${guidelines.ringkasan}` : ''}

Kegiatan:
${acts || '(belum ada kegiatan)'}

Cuplikan isi dokumen:
${previewSnippet.slice(0, 2200)}

Tugas:
1. Periksa konsistensi judul, nama instansi, jurusan, tanggal, istilah teknis, pengulangan, dan kelengkapan bukti/dokumentasi.
2. Kembalikan daftar temuan nyata beserta prioritas ("tinggi"|"sedang"|"saran") dan rekomendasi.

Balas HANYA JSON valid:
{
  "ringkasan": "ringkasan singkat hasil pemeriksaan",
  "issues": [
    {
      "priority": "tinggi|sedang|saran",
      "sectionKey": "cover|pengesahan|bab1|bab2|bab3|bab4|bab5|lampiran",
      "title": "judul masalah singkat",
      "detail": "penjelasan & rekomendasi perbaikan"
    }
  ]
}`;

    const raw = await callAI(prompt, true);
    const parsed = parseJsonSafe(raw);
    return {
      ringkasan: parsed.ringkasan || 'Pemeriksaan selesai.',
      issues: Array.isArray(parsed.issues) ? parsed.issues.map(it => ({ ...it, source: 'ai' })) : []
    };
  }

  // ==================== 3. MODE PEDOMAN SEKOLAH ====================
  async function analyzeGuidelinesText(rawText) {
    const cleanText = String(rawText || '').trim().slice(0, 8000);
    if (cleanText.length < 20) {
      throw new Error('Teks pedoman terlalu pendek. Tempel atau unggah isi pedoman sekolah.');
    }

    const prompt = `Kamu adalah analis pedoman penulisan laporan PKL sekolah.
Ekstrak aturan format & struktur dari teks pedoman berikut.
PENTING: Bedakan secara tegas antara aturan yang BENAR-BENAR TERTULIS dalam teks ("aturanDitemukan") dan saran tambahan ("rekomendasiAI"). Jangan mengarang aturan seolah-olah tertulis di pedoman.

Teks pedoman:
"""${cleanText}"""

Balas HANYA JSON valid:
{
  "ringkasan": "ringkasan singkat pedoman",
  "format": {
    "font": "Times New Roman|Arial|Calibri|",
    "fontSizePt": 12,
    "lineHeight": 1.5,
    "marginTopCm": 3,
    "marginRightCm": 3,
    "marginBottomCm": 3,
    "marginLeftCm": 4
  },
  "aturanDitemukan": ["daftar aturan yang benar-benar tertulis di pedoman"],
  "rekomendasiAI": ["rekomendasi tambahan jika ada yang belum diatur pedoman"],
  "strukturBab": ["BAB I ...", "BAB II ..."]
}`;

    const raw = await callAI(prompt, true);
    return parseJsonSafe(raw);
  }

  function applyGuidelinesFormatting(guidelines) {
    const fmt = guidelines?.format;
    if (!fmt) return;
    let styleEl = document.getElementById('ws-guideline-style');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'ws-guideline-style';
      document.head.appendChild(styleEl);
    }
    const font = fmt.font || 'Times New Roman';
    const sizePt = Number(fmt.fontSizePt) || 12;
    const lh = Number(fmt.lineHeight) || 1.6;
    const mTop = Number(fmt.marginTopCm) || 2.0;
    const mRight = Number(fmt.marginRightCm) || 2.0;
    const mBottom = Number(fmt.marginBottomCm) || 2.0;
    const mLeft = Number(fmt.marginLeftCm) || 3.0;

    styleEl.textContent = `
      .report-sheet:not(.cover-sheet) {
        padding: ${mTop}cm ${mRight}cm ${mBottom}cm ${mLeft}cm !important;
      }
      .report-sheet:not(.cover-sheet) .sheet-body {
        font-family: '${font}', serif !important;
        font-size: ${sizePt}pt !important;
        line-height: ${lh} !important;
      }
    `;
  }

  // ==================== 4. VOICE TO REPORT ====================
  function isSpeechSupported() {
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  function startVoiceCapture({ onTranscript, onError, onEnd }) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      if (onError) onError('Perangkat/browser ini tidak mendukung Speech Recognition langsung. Silakan ketik atau tempel catatan suara di kolom teks.');
      return false;
    }
    if (_isRecording && _recognition) {
      _recognition.stop();
      return false;
    }

    _recognition = new SpeechRec();
    _recognition.lang = 'id-ID';
    _recognition.continuous = true;
    _recognition.interimResults = true;

    let finalText = '';
    _recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) finalText += res[0].transcript + ' ';
        else interim += res[0].transcript;
      }
      if (onTranscript) onTranscript((finalText + interim).trim());
    };
    _recognition.onerror = (e) => {
      _isRecording = false;
      if (onError) onError('Gagal merekam suara: ' + (e.error || 'unknown'));
    };
    _recognition.onend = () => {
      _isRecording = false;
      if (onEnd) onEnd(finalText.trim());
    };

    _isRecording = true;
    _recognition.start();
    return true;
  }

  function stopVoiceCapture() {
    if (_recognition && _isRecording) {
      _recognition.stop();
    }
    _isRecording = false;
  }

  async function processVoiceTranscript(transcript, targetType, reportData) {
    const clean = String(transcript || '').trim();
    if (clean.length < 10) throw new Error('Transkrip terlalu pendek.');
    const d = reportData || {};

    const prompt = `Ubah catatan lisan siswa PKL berikut menjadi ${targetType === 'jurnal' ? 'entri jurnal harian' : 'narasi formal laporan PKL (BAB III/IV)'}.
ATURAN KETAT: Jangan mengarang kegiatan, perangkat, atau hasil yang tidak disebut dalam catatan.

Konteks: Jurusan ${d.jurusan || '-'}, Tempat PKL ${d.namaPerusahaan || '-'}.
Catatan lisan siswa:
"""${clean}"""

Balas HANYA JSON valid:
{
  "judul": "judul singkat kegiatan",
  "narasi": "narasi formal bahasa Indonesia yang rapi (2-4 kalimat)",
  "alat": "perangkat/alat yang disebut (atau kosong)"
}`;

    const raw = await callAI(prompt, true);
    return parseJsonSafe(raw);
  }

  // ==================== 5. IMPORT DOKUMEN LAMA ====================
  async function parseImportedFile(file) {
    if (!file) throw new Error('Pilih file terlebih dahulu.');
    const name = file.name.toLowerCase();
    if (file.size > 10_000_000) throw new Error('Ukuran file maksimal 10MB.');

    if (name.endsWith('.txt') || name.endsWith('.md')) {
      const text = await file.text();
      return parsePlainTextToSections(text, file.name, []);
    }

    if (name.endsWith('.html') || name.endsWith('.htm')) {
      const html = await file.text();
      const div = document.createElement('div');
      div.innerHTML = html;
      return parsePlainTextToSections(div.textContent || '', file.name, ['Pemformatan kompleks HTML disederhanakan menjadi teks terstruktur.']);
    }

    if (name.endsWith('.docx')) {
      // Baca XML teks dari DOCX jika browser mendukung DecompressionStream atau ekstrak teks terbaca
      const buf = await file.arrayBuffer();
      const textGuess = extractReadableDocxFallback(new Uint8Array(buf));
      return parsePlainTextToSections(
        textGuess,
        file.name,
        ['File DOCX diproses sebagai pratinjau teks; gambar/tabel kompleks tidak ikut terimpor otomatis.']
      );
    }

    throw new Error('Format belum didukung. Gunakan file .txt, .md, .html, atau .docx.');
  }

  function extractReadableDocxFallback(bytes) {
    // Ekstrak teks UTF-8 yang berada di dalam tag <w:t> jika tidak terkompresi, atau string XML terbaca
    const dec = new TextDecoder('utf-8', { fatal: false });
    const raw = dec.decode(bytes);
    const matches = raw.match(/<w:t[^>]*>([^<]+)<\/w:t>/g);
    if (matches && matches.length > 0) {
      return matches.map(m => m.replace(/<[^>]+>/g, '')).join(' ');
    }
    return raw.replace(/[^\x20-\x7E\n\r\t\u00C0-\u024F]/g, ' ').replace(/\s{3,}/g, '\n');
  }

  function parsePlainTextToSections(text, fileName, warnings) {
    const lines = String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const sections = [];
    let current = { heading: 'Isi Dokumen Impor', paragraphs: [] };

    lines.forEach(line => {
      if (/^(BAB\s+[IVXLCDM]+|[A-Z]\.\s+|KATA PENGANTAR|DAFTAR ISI|LAMPIRAN)/i.test(line) && line.length < 90) {
        if (current.paragraphs.length > 0) sections.push(current);
        current = { heading: line, paragraphs: [] };
      } else {
        current.paragraphs.push(line);
      }
    });
    if (current.paragraphs.length > 0) sections.push(current);

    return {
      fileName,
      warnings: warnings || [],
      sections
    };
  }

  return {
    askAssistant,
    runTechnicalPreExportCheck,
    runConsistencyCheckAI,
    analyzeGuidelinesText,
    applyGuidelinesFormatting,
    isSpeechSupported,
    startVoiceCapture,
    stopVoiceCapture,
    processVoiceTranscript,
    parseImportedFile
  };
})();
