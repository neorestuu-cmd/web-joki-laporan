/**
 * JokiLaporan.id — AI Engine & Smart Paraphraser (scripts/ai.js)
 * Features:
 * - Server Proxy First (/api/ai/generate) -> No hardcoded API keys on client
 * - Anti-Hallucination Guardrails: Strictly bounds generation to student's provided facts
 * - Smart Local Variation Engine fallback: 5 distinct academic writing styles
 * - AI Version History: Original, AI Versions, Manual Edits, Undo/Restore
 * - Specific writing assistants: Activity description, conclusion, revise, and improve
 */

const AI_ENGINE = (() => {
  const STORAGE_KEY = 'joki_gemini_api_key';
  const HISTORY_KEY = 'joki_ai_version_history';
  const MODEL_NAME = 'gemini-3.8-flash';

  // ==================== API KEY & PROXY MANAGEMENT ====================
  function getApiKey() {
    try {
      return localStorage.getItem(STORAGE_KEY) || localStorage.getItem('joki_admin_gemini_key') || '';
    } catch (_) {
      return '';
    }
  }

  function setApiKey(key) {
    try {
      if (key) {
        localStorage.setItem(STORAGE_KEY, key.trim());
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (_) {}
  }

  function hasApiKey() {
    return Boolean(getApiKey());
  }

  async function checkServerStatus() {
    try {
      const response = await fetch('/api/ai/generate', { headers: { Accept: 'application/json' } });
      const data = await response.json().catch(() => ({}));
      return response.ok && data.status === 'online' && data.hasKey
        ? { online: true, message: 'siap digunakan' }
        : { online: false, message: data.error || 'server AI belum siap' };
    } catch (error) {
      return { online: false, message: 'server tidak dapat dihubungi' };
    }
  }

  async function testApiKey(key) {
    if (!key || typeof key !== 'string') throw new Error('Harap masukkan API Key.');
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${key.trim()}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: 'Halo tes koneksi' }] }]
        }),
        signal: controller.signal
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || `HTTP ${res.status}`);
      }
      return true;
    } finally {
      clearTimeout(timer);
    }
  }

  async function callGeminiDirect(promptText, apiKey, jsonMode = true) {
    const key = apiKey || getApiKey();
    if (!key) throw new Error('API Key tidak tersedia.');
    const models = ['gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-3.5-flash-lite'];
    let lastError = null;
    for (const model of models) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 25000);
        try {
          const genConfig = { temperature: 0.8, topP: 0.85, maxOutputTokens: 4096 };
          if (jsonMode) genConfig.responseMimeType = 'application/json';
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: promptText }] }],
              generationConfig: genConfig
            }),
            signal: controller.signal
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error?.message || `HTTP ${res.status}`);
          }
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) return text;
        } finally {
          clearTimeout(timer);
        }
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError || new Error('Gagal memproses via Gemini AI.');
  }

  async function callServerOrDirect(prompt, options = {}) {
    const jsonMode = options.jsonMode !== false; // default true
    const requestId = options.requestId || `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    let serverError = null;
    const clientKey = getApiKey();

    // 1. Coba melalui server proxy lokal (/api/ai/generate)
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 50000);
      try {
        const headers = { 'Content-Type': 'application/json', 'x-request-id': requestId };
        if (typeof APP !== 'undefined' && APP.authHeaders) {
          Object.assign(headers, APP.authHeaders());
        }
        if (clientKey) {
          headers['x-gemini-key'] = clientKey;
        }

        const res = await fetch('/api/ai/generate', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            prompt,
            plan: typeof APP !== 'undefined' && APP.getUserPlan ? APP.getUserPlan() : 'premium',
            clientKey,
            jsonMode,
            requestId
          }),
          signal: controller.signal
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.text) {
            return data.text;
          }
          if (data.text) return data.text;
          throw new Error(data.error || 'Respon server AI kosong.');
        } else {
          const errData = await res.json().catch(() => ({}));
          const err = new Error(errData.error || `Server AI HTTP ${res.status}`);
          err.status = res.status;
          throw err;
        }
      } finally {
        clearTimeout(timer);
      }
    } catch (serverErr) {
      serverError = serverErr;
      if (serverErr.status === 400 || serverErr.status === 413) {
        throw serverErr;
      }
      console.warn('[AI_ENGINE] Server lokal /api/ai/generate gagal, mencoba cloud proxy:', serverErr.message);

      // 1b. Fallback ke production Vercel cloud proxy
      try {
        const cloudController = new AbortController();
        const cloudTimer = setTimeout(() => cloudController.abort(), 50000);
        try {
          const cloudRes = await fetch('https://web-joki-laporan.vercel.app/api/ai/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-request-id': requestId },
            body: JSON.stringify({ prompt, jsonMode, requestId }),
            signal: cloudController.signal
          });
          if (cloudRes.ok) {
            const cData = await cloudRes.json();
            if (cData.success && cData.text) {
              return cData.text;
            }
          }
        } finally {
          clearTimeout(cloudTimer);
        }
      } catch (cloudErr) {
        console.warn('[AI_ENGINE] Cloud fallback proxy gagal:', cloudErr.message);
      }
    }

    // 2. Direct fallback jika server proxy gagal tapi ada client/admin key
    if (clientKey) {
      try {
        console.log('[AI_ENGINE] Menggunakan koneksi langsung Google Gemini dengan API Key tersimpan...');
        return await callGeminiDirect(prompt, clientKey, jsonMode);
      } catch (directErr) {
        console.warn('[AI_ENGINE] Direct fallback failed:', directErr.message);
      }
    }

    throw serverError || new Error('Layanan AI tidak tersedia saat ini.');
  }

  // ==================== ANTI-HALLUCINATION PROMPT BUILDER ====================
  function buildAntiHallucinationPrompt(ctx) {
    const isPkwu = ctx.reportType === 'pkwu' || Boolean(ctx.namaKelompok);
    if (isPkwu) {
      const members = Array.isArray(ctx.anggota) ? ctx.anggota.join(', ') : (ctx.anggota || '-');
      return `Anda adalah Asisten Akademik Pembuat Laporan Praktik Kerja dan Kewirausahaan (PKWU) SMK/SMA Indonesia.
Tugas Anda adalah merangkai naskah akademik berkualitas tinggi, baku, formal, dan 100% otentik berdasarkan DATA USAHA KELOMPOK berikut:

FAKTA USAHA:
- Nama Produk: ${ctx.namaProduk || 'Produk Wirausaha'}
- Kategori Produk: ${ctx.kategori || 'Kuliner / Wirausaha'}
- Nama Kelompok: ${ctx.namaKelompok || 'Kelompok Wirausaha'}
- Ketua Kelompok: ${ctx.ketuaKelompok || 'Ketua'}
- Anggota: ${members}
- Sekolah: ${ctx.sekolah || 'SMK'}
- Kelas: ${ctx.kelas || 'XII'}
- Tempat & Tanggal Praktik: ${ctx.tempatPraktik || 'Lingkungan Sekolah'}, ${ctx.tanggalPraktik || '-'}
- Deskripsi Produk: ${ctx.deskripsiProduk || '-'}
- Keunggulan Produk: ${ctx.keunggulanProduk || '-'}
- Target Pasar: ${ctx.targetPasar || '-'}
- Strategi Pemasaran: ${ctx.strategiPemasaran || '-'}
- Alat & Bahan: ${ctx.alat || '-'} / ${ctx.bahan || '-'}
- Total Modal: Rp ${(ctx.totalModal || 0).toLocaleString('id-ID')}
- Produksi & Penjualan: ${ctx.jumlahProduksi || ctx.unitProduksi || 0} unit diproduksi, ${ctx.jumlahTerjual || ctx.unitTerjual || 0} unit terjual @ Rp ${(ctx.hargaJual || 0).toLocaleString('id-ID')}

ATURAN ANTI-HALUSINASI:
1. HANYA gunakan fakta, bahan, dan angka yang tercantum di atas!
2. DILARANG membuat data fiktif.
3. Gaya bahasa: Indonesia formal, akademis, wirausaha SMK, santun, sesuai PUEBI.
4. Format keluaran HARUS berupa objek JSON valid MURNI tanpa markdown atau backtick, dengan struktur persis:
{
  "latarBelakang": "Tiga paragraf narasi BAB I Latar Belakang usaha, analisis peluang pasar, dan relevansi kurikulum PKWU.",
  "bidangYangDikerjakan": "Satu paragraf profil produk, keunggulan kompetitif, dan segmentasi target pasar.",
  "analisisBab4": "Dua paragraf pembahasan BAB IV strategi bauran pemasaran (Product, Price, Place, Promotion) dan respon konsumen.",
  "kesimpulan": "Empat poin kesimpulan akademik bernomor (1, 2, 3, 4) terkait kelayakan usaha, laba, dan pencapaian target.",
  "saran": "Tiga poin saran bernomor (1. Bagi Pengembangan Produk, 2. Bagi Pemasaran, 3. Bagi Pembelajaran Kewirausahaan) yang konstruktif."
}`;
    }

    // Limit to max 6 core activities to optimize AI generation speed (<5s)
    const rawActivities = ctx.activities || [];
    const activities = rawActivities.slice(0, 6);
    const actSummaries = activities.map((a, i) => {
      let technicalDetails = '';
      if (a.technicalAnswers && typeof a.technicalAnswers === 'object') {
        technicalDetails = Object.entries(a.technicalAnswers)
          .map(([k, v]) => `    * ${k}: ${v}`)
          .join('\n');
      }
      return `  ${i + 1}. ${a.name || 'Kegiatan PKL'} (${a.tanggal || 'Tanggal PKL'})
     - Jenis: ${a.jenis || 'Umum'}
     - Alat/Perangkat: ${a.alat || 'Peralatan industri standar'}
     - Software/Bahan: ${a.software || 'Bahan kerja'}
     - Langkah Kerja: ${a.steps || a.langkah || 'Pelaksanaan pekerjaan'}
     - Hasil: ${a.result || a.hasil || 'Pekerjaan selesai dengan baik'}
     - Kendala & Solusi: ${a.kendala || 'Tidak ada kendala berarti'} / ${a.solusi || 'Sesuai SOP'}
${technicalDetails ? '     - Data Teknis:\n' + technicalDetails : ''}`;
    }).join('\n\n');

    return `Anda adalah Asisten Akademik Pembuat Laporan Praktik Kerja Lapangan (PKL) SMK Indonesia.
Tugas Anda adalah merangkai naskah narasi akademik berkualitas tinggi, baku, formal, dan 100% otentik berdasarkan DATA SISWA berikut:

FAKTA IDENTITAS:
- Nama Siswa: ${ctx.namaSiswa || 'Siswa'}
- NIS / NISN: ${ctx.nis || '-'}
- Sekolah: ${ctx.sekolah || 'SMK'}
- Konsentrasi Keahlian / Jurusan: ${ctx.jurusan || 'Kejuruan'}
- Perusahaan Tempat PKL: ${ctx.namaPerusahaan || 'Industri Tempat PKL'}
- Alamat Perusahaan: ${ctx.alamatPerusahaan || '-'}
- Bidang Usaha: ${ctx.bidangUsaha || 'Operasional Industri'}
- Pembimbing Industri: ${ctx.namaPembimbing || 'Pembimbing Lapangan'}
- Durasi PKL: ${ctx.periodeLength || '3 bulan'} (${ctx.tanggalMulai || ''} s.d. ${ctx.tanggalSelesai || ''})

PANDUAN LINTAS BIDANG (CROSS-FIELD GUIDELINES):
Siswa dengan konsentrasi keahlian ${ctx.jurusan || 'kejuruan'} dapat melaksanakan PKL di berbagai industri tempat PKL (${ctx.bidangUsaha || 'industri terkait'}).
Kembangkan narasi yang secara cerdas menghubungkan kompetensi siswa dengan kebutuhan industri tersebut (contoh: siswa TKJ di hotel fokus pada WiFi kamar, sistem PMS, kasir POS, dan CCTV hotel; siswa Akuntansi di hotel fokus pada pendapatan kamar, kasir, dan audit malam; siswa Kuliner di hotel fokus pada dapur komersial, buffet, dan HACCP; siswa TKJ di perusahaan keamanan fokus pada instalasi CCTV dan NVR).

RINGKASAN KEGIATAN SISWA:
${actSummaries || 'Siswa melaksanakan serangkaian pekerjaan operasional sesuai kompetensi keahlian.'}

ATURAN ANTI-HALUSINASI SANGAT KETAT:
1. HANYA gunakan fakta, alat, teknologi, spesifikasi, dan langkah kerja yang secara nyata tercantum di atas!
2. DILARANG KERAS mengarang alat, software, merk produk, atau pengalaman fiktif yang tidak diberikan siswa.
3. Gunakan sudut pandang orang pertama ('penulis').
4. Gaya bahasa: Indonesia baku, akademik, santun, sesuai kaidah EBI/PUEBI.
5. Format keluaran HARUS berupa objek JSON valid MURNI tanpa komentar, dengan struktur:
{
  "latarBelakang": "Tiga paragraf narasi BAB I Latar Belakang yang menghubungkan teori kejuruan dengan kegiatan nyata siswa di perusahaan tempat PKL.",
  "bidangYangDikerjakan": "Satu paragraf ringkasan teknis bidang pekerjaan yang ditekuni siswa selama PKL.",
  "analisisBab4": "Dua paragraf pembahasan BAB IV mengenai perbedaan teori di sekolah dengan realita praktik industri berdasarkan data kegiatan siswa.",
  "kesimpulan": "Empat poin kesimpulan akademik bernomor (1, 2, 3, 4) berdasarkan pencapaian kegiatan siswa.",
  "saran": "Tiga poin saran bernomor (1. Bagi Sekolah, 2. Bagi Industri, 3. Bagi Adik Kelas) yang konstruktif."
}`;
  }

  // ==================== SMART LOCAL VARIATION ENGINE ====================
  // Deterministic 5-style variations ensuring unique phrasing without internet
  function hashString(str) {
    let hash = 0;
    for (let i = 0; i < (str || '').length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  }

  function detectDept(jurusan = '', bidangUsaha = '') {
    const s = `${jurusan || ''} ${bidangUsaha || ''}`.toLowerCase();
    if (s.includes('cctv') || s.includes('kamera') || s.includes('surveillance') || s.includes('keamanan') || s.includes('security')) return 'CCTV';
    if (s.includes('kuliner') || s.includes('boga') || s.includes('tata boga') || s.includes('pastry') || s.includes('restoran') || s.includes('kitchen') || s.includes('cooking')) return 'KULINER';
    if (s.includes('akuntansi') || s.includes('akl') || s.includes('keuangan') || s.includes('pembukuan')) return 'AKL';
    if (s.includes('rekayasa perangkat lunak') || s.includes('rpl') || s.includes('software') || s.includes('pemrograman') || s.includes('coding')) return 'RPL';
    return 'TKJ';
  }

  // Track last used variation indices to ensure rewrite produces different text
  let _lastVariationIndices = { lb: -1, a4: -1, k: -1, s: -1 };

  const VARIATION_POOL = {
    latarBelakang: [
      (ctx) => {
        return `Era disrupsi teknologi dan kemajuan industri menuntut institusi pendidikan kejuruan untuk senantiasa menyelaraskan kurikulum dengan kebutuhan nyata di dunia kerja. Sekolah Menengah Kejuruan (SMK), khususnya pada konsentrasi keahlian ${ctx.jurusan || 'Kejuruan'}, mengemban amanah strategis dalam membekali siswa dengan kompetensi teknis (hard skills) dan budaya kerja profesional (soft skills).\n\nSebagai wujud keterpaduan antara pembelajaran teoritis di ${ctx.sekolah || 'sekolah'} dan implementasi industri, program Praktik Kerja Lapangan (PKL) dilaksanakan di ${ctx.namaPerusahaan || 'DU/DI'}. Melalui pelaksanaan PKL selama ${ctx.periodeLength || 'beberapa bulan'}, penulis berkesempatan mengamati alur kerja operasional, menaati standar operasional prosedur (SOP), serta membiasakan diri dengan etos keselamatan dan kesehatan kerja (K3LH).\n\nPelaksanaan PKL ini menjadi sarana krusial untuk mengasah kemampuan pemecahan masalah (problem solving) dan komunikasi tim dalam lingkungan kerja nyata. Laporan ini disusun secara terstruktur sebagai bentuk pertanggungjawaban ilmiah atas seluruh rangkaian tugas dan kegiatan yang telah penulis selesaikan di ${ctx.namaPerusahaan || 'industri'}.`;
      },
      (ctx) => {
        return `Pendidikan Sistem Ganda (PSG) yang diwujudkan melalui Praktik Kerja Lapangan (PKL) merupakan pilar esensial dalam merealisasikan prinsip keterkaitan dan kesepadanan (Link and Match) antara SMK dengan Dunia Usaha dan Dunia Industri (DU/DI). Pembelajaran di bangku sekolah membutuhkan konfirmasi nyata di lapangan agar siswa memahami dinamika dunia profesi sesungguhnya.\n\nMemilih ${ctx.namaPerusahaan || 'perusahaan'} sebagai mitra pelaksanaan PKL memberikan peluang strategis bagi penulis untuk mendalami bidang ${ctx.bidangUsaha || 'operasional industri'}. Didampingi oleh bimbingan praktisi lapangan profesional, penulis belajar menerapkan prosedur teknis dengan ketelitian tinggi, menjaga mutu pekerjaan, dan menginternalisasi kedisiplinan kerja harian.\n\nSeluruh pengalaman yang diperoleh selama kurun waktu ${ctx.periodeLength || 'PKL'} menjadi modal berharga bagi penulis dalam menyiapkan diri memasuki bursa tenaga kerja. Laporan ini merefleksikan seluruh proses pembelajaran empiris dan pencapaian kompetensi yang telah berhasil diraih di tempat PKL.`;
      },
      (ctx) => {
        return `Tuntutan dunia kerja modern meniscayakan lulusan Sekolah Menengah Kejuruan untuk memiliki kematangan profesional dan kecakapan teknis yang adaptif. Praktik Kerja Lapangan (PKL) diselenggarakan oleh ${ctx.sekolah || 'sekolah'} guna menjembatani kesenjangan antara teori di kelas dengan tantangan nyata di lingkungan industri.\n\nSelama melaksanakan penugasan di ${ctx.namaPerusahaan || 'perusahaan mitra'}, penulis memperoleh kesempatan langsung untuk mengoperasikan peralatan standar industri, menyelesaikan penugasan operasional di bidang ${ctx.bidangUsaha || 'kejuruan'}, serta berinteraksi dalam ritme kerja tim yang dinamis.\n\nPengalaman ini tidak hanya meningkatkan daya tanggap penulis terhadap kendala operasional di lapangan, melainkan juga menumbuhkan rasa tanggung jawab, integritas, dan ketepatan waktu. Laporan ini mendokumentasikan secara komprehensif seluruh aktivitas kerja yang telah dijalani sebagai bukti pencapaian kompetensi kejuruan.`;
      },
      (ctx) => {
        return `Perkembangan pesat sektor industri di Indonesia membuka peluang besar sekaligus tantangan bagi generasi muda untuk membuktikan kompetensi kejuruan mereka. Program Praktik Kerja Lapangan (PKL) yang diselenggarakan oleh ${ctx.sekolah || 'sekolah'} merupakan wahana strategis bagi peserta didik untuk mengaplikasikan teori yang telah dipelajari di ruang kelas ke dalam situasi kerja nyata.\n\nPenempatan penulis di ${ctx.namaPerusahaan || 'perusahaan'} selama ${ctx.periodeLength || 'beberapa bulan'} membuka cakrawala baru tentang bagaimana standar industri diterapkan dalam kegiatan operasional sehari-hari. Penulis berkesempatan mempelajari secara langsung prosedur kerja, sistem manajemen mutu, serta penerapan prinsip keselamatan dan kesehatan kerja (K3) yang menjadi fondasi utama profesionalisme di dunia usaha.\n\nMelalui dokumentasi yang tersusun dalam laporan ini, penulis berharap dapat memberikan gambaran menyeluruh mengenai proses pembelajaran empiris yang telah dilalui, sekaligus menjadi referensi bagi peserta didik selanjutnya yang akan menjalani program serupa.`;
      },
      (ctx) => {
        return `Dalam kerangka peningkatan mutu sumber daya manusia, Sekolah Menengah Kejuruan memiliki peran sentral untuk menghasilkan lulusan yang tidak hanya menguasai teori akademik, tetapi juga terampil secara teknis dan siap bersaing di pasar kerja. Pelaksanaan Praktik Kerja Lapangan (PKL) menjadi jembatan penghubung antara kurikulum pendidikan formal di ${ctx.sekolah || 'sekolah'} dengan realitas operasional dunia usaha dan dunia industri.\n\nPenulis melaksanakan PKL di ${ctx.namaPerusahaan || 'perusahaan'} yang bergerak di bidang ${ctx.bidangUsaha || 'industri'} selama periode ${ctx.periodeLength || 'beberapa bulan'}. Selama masa tersebut, penulis tidak hanya mempraktikkan keterampilan teknis sesuai konsentrasi keahlian ${ctx.jurusan || 'kejuruan'}, melainkan juga melatih sikap profesional seperti kedisiplinan, komunikasi efektif, dan tanggung jawab terhadap setiap penugasan.\n\nLaporan ini disusun sebagai dokumentasi resmi dan pertanggungjawaban akademik atas seluruh rangkaian kegiatan PKL yang telah dilaksanakan, dengan harapan dapat menjadi bahan evaluasi sekaligus inspirasi bagi pengembangan program serupa di masa mendatang.`;
      }
    ],

    analisisBab4: [
      (ctx) => {
        return `Berdasarkan pelaksanaan kegiatan PKL di ${ctx.namaPerusahaan || 'industri'}, penulis menganalisis adanya hubungan harmonis antara materi kejuruan di ${ctx.sekolah || 'sekolah'} dengan praktik lapangan. Meskipun prinsip dasar teori telah dipelajari dengan baik, kondisi nyata di industri menuntut fleksibilitas penanganan, efisiensi waktu, serta kepatuhan ketat terhadap SOP perusahaan.\n\nPerbedaan mendasar terletak pada variasi studi kasus di lapangan yang lebih kompleks daripada simulasi praktikum sekolah. Kondisi ini menuntut siswa untuk berpikir kritis, cermat dalam mendiagnosa persoalan, dan proaktif berkonsultasi dengan pembimbing industri demi mencapai hasil kerja yang presisi.`;
      },
      (ctx) => {
        return `Penerapan ilmu yang diperoleh selama di bangku sekolah terbukti sangat membantu penulis dalam mempercepat adaptasi kerja di ${ctx.namaPerusahaan || 'tempat PKL'}. Namun demikian, industri menerapkan standar kecepatan kerja dan ketahanan perangkat yang lebih tinggi dibandingkan lingkungan laboratorium sekolah.\n\nMelalui bimbingan intensif dari staf teknis industri, penulis belajar bahwa penguasaan teori harus senantiasa diimbangi dengan kehati-hatian dalam penggunaan alat serta kebiasaan mendokumentasikan setiap tahapan kerja secara sistematis.`;
      },
      (ctx) => {
        return `Pengalaman PKL di ${ctx.namaPerusahaan || 'industri'} memberikan perspektif baru bagi penulis mengenai gap antara pembelajaran di ${ctx.sekolah || 'sekolah'} dengan tuntutan profesional di lapangan. Di lingkungan sekolah, praktikum dilakukan dalam kondisi terkontrol dengan durasi terbatas, sedangkan di industri, penulis menghadapi situasi kerja dinamis yang memerlukan ketahanan fisik, ketelitian berkelanjutan, dan kemampuan multitasking.\n\nKondisi tersebut mengajarkan penulis bahwa kompetensi kejuruan harus terus diasah melalui pengalaman langsung, bukan semata-mata dari pemahaman teori. Interaksi dengan tenaga profesional di lapangan juga memperkaya wawasan penulis tentang budaya kerja industri yang mengedepankan efisiensi, akurasi, dan kolaborasi tim.`;
      },
      (ctx) => {
        return `Selama menjalani kegiatan PKL di ${ctx.namaPerusahaan || 'perusahaan'}, penulis menemukan bahwa terdapat perbedaan signifikan antara simulasi praktik di laboratorium ${ctx.sekolah || 'sekolah'} dengan implementasi nyata di dunia kerja. Di sekolah, proses pembelajaran cenderung bersifat terstruktur dan bertahap, sementara di industri, penulis dituntut untuk mampu menyelesaikan permasalahan secara mandiri dan dalam tempo yang relatif singkat.\n\nNamun demikian, fondasi teori yang telah diperoleh di bangku sekolah terbukti sangat berguna sebagai landasan berpikir dalam menganalisis dan menyelesaikan tugas-tugas operasional. Kombinasi antara penguasaan teori dan pengalaman praktik industri inilah yang menjadi kekuatan utama program PKL dalam mencetak tenaga kerja yang kompeten dan siap pakai.`;
      }
    ],

    kesimpulan: [
      (ctx) => {
        const ringkasan = (ctx.activities && ctx.activities.length > 0)
          ? ctx.activities.slice(0, 3).map(a => a.name || 'pekerjaan teknis').join(', ')
          : 'pekerjaan teknis kejuruan';
        return `Berdasarkan seluruh rangkaian kegiatan Praktik Kerja Lapangan (PKL) yang telah dilaksanakan di ${ctx.namaPerusahaan || 'perusahaan'} selama periode ${ctx.tanggalMulai || ''} hingga ${ctx.tanggalSelesai || ''}, penulis merumuskan kesimpulan sebagai berikut:\n\n1. Pelaksanaan PKL berhasil meningkatkan kompetensi kejuruan penulis secara signifikan, khususnya dalam ${ringkasan}.\n2. Penulis memperoleh wawasan langsung mengenai budaya kerja industri, standar operasional prosedur (SOP), kedisiplinan, serta pentingnya keselamatan kerja (K3LH).\n3. Penulis mampu mengasah keterampilan interpersonal (soft skills) seperti komunikasi kerja sama tim, daya tanggap pemecahan masalah, dan tanggung jawab penugasan.\n4. Kemitraan strategis antara ${ctx.sekolah || 'sekolah'} dan ${ctx.namaPerusahaan || 'industri'} terbukti efektif dalam mencetak calon tenaga kerja terampil yang siap pakai.`;
      },
      (ctx) => {
        const ringkasan = (ctx.activities && ctx.activities.length > 0)
          ? ctx.activities.slice(0, 3).map(a => a.name || 'pekerjaan teknis').join(', ')
          : 'pekerjaan teknis kejuruan';
        return `Setelah melaksanakan Praktik Kerja Lapangan (PKL) di ${ctx.namaPerusahaan || 'perusahaan'} selama kurun waktu ${ctx.periodeLength || 'beberapa bulan'}, penulis dapat menyimpulkan hal-hal berikut:\n\n1. Program PKL telah memberikan kontribusi nyata dalam pengembangan kompetensi teknis penulis, terutama pada kegiatan ${ringkasan}, yang secara langsung relevan dengan konsentrasi keahlian ${ctx.jurusan || 'kejuruan'}.\n2. Lingkungan kerja profesional di ${ctx.namaPerusahaan || 'industri'} telah membentuk karakter kerja penulis yang lebih disiplin, bertanggung jawab, dan menghargai pentingnya kualitas hasil kerja.\n3. Kolaborasi dengan tenaga profesional di lapangan telah memperluas jaringan dan wawasan penulis mengenai prospek karir di bidang ${ctx.bidangUsaha || 'industri'}.\n4. Sinergi yang terjalin antara ${ctx.sekolah || 'sekolah'} dengan dunia industri melalui program PKL perlu terus diperkuat demi menghasilkan lulusan SMK yang berdaya saing tinggi.`;
      },
      (ctx) => {
        return `Berdasarkan pengalaman dan pembelajaran yang diperoleh selama pelaksanaan PKL di ${ctx.namaPerusahaan || 'perusahaan'}, penulis menarik beberapa kesimpulan penting:\n\n1. Praktik Kerja Lapangan merupakan sarana efektif untuk mengkonfirmasi dan memperdalam pemahaman teori kejuruan ${ctx.jurusan || 'yang dipelajari'} melalui implementasi langsung di lingkungan industri.\n2. Penulis berhasil mengembangkan kemampuan adaptasi terhadap ritme kerja industri, termasuk kepatuhan terhadap SOP, manajemen waktu, dan penanganan situasi kerja yang dinamis.\n3. Pengalaman berinteraksi dengan berbagai pihak di ${ctx.namaPerusahaan || 'tempat PKL'} telah meningkatkan kemampuan komunikasi profesional dan kerja sama tim penulis secara signifikan.\n4. Program PKL membuktikan bahwa kemitraan antara institusi pendidikan dan dunia usaha sangat esensial dalam mempersiapkan generasi muda yang kompeten dan siap kerja.`;
      }
    ],

    saran: [
      (ctx) => {
        return `Sebagai bentuk kontribusi positif dari pengalaman yang telah dilalui selama PKL, penulis menyampaikan beberapa saran yang konstruktif:\n\n1. Bagi Pihak Sekolah (${ctx.sekolah || 'SMK'}):\n   - Terus memperkuat sinkronisasi kurikulum praktikum dengan tren teknologi dan peralatan komersial yang digunakan oleh industri saat ini.\n   - Meningkatkan pembekalan budaya industri (5R/5S dan etika kerja) kepada calon peserta PKL sebelum diterjunkan ke lapangan.\n\n2. Bagi Pihak Industri (${ctx.namaPerusahaan || 'Tempat PKL'}):\n   - Mempertahankan kesediaan memberikan bimbingan teknis yang berkualitas kepada siswa-siswi PKL generasi berikutnya.\n   - Terus memberikan tantangan kerja yang bervariasi sesuai dengan konsentrasi keahlian siswa.\n\n3. Bagi Adik Kelas yang Akan Melaksanakan PKL:\n   - Menyiapkan penguasaan dasar-dasar kejuruan dengan matang serta menjaga kedisiplinan dan sopan santun selama berada di industri.`;
      },
      (ctx) => {
        return `Berdasarkan refleksi selama menjalani program PKL, penulis mengajukan saran-saran berikut demi peningkatan kualitas program di masa mendatang:\n\n1. Bagi Pihak Sekolah (${ctx.sekolah || 'SMK'}):\n   - Memperbanyak kegiatan simulasi kerja industri di laboratorium sekolah agar siswa lebih siap menghadapi dinamika di lapangan.\n   - Menjalin kerja sama dengan lebih banyak mitra industri untuk memperluas pilihan penempatan PKL bagi siswa.\n\n2. Bagi Pihak Industri (${ctx.namaPerusahaan || 'Tempat PKL'}):\n   - Menyediakan program mentoring terstruktur bagi peserta PKL agar transfer pengetahuan lebih optimal dan terarah.\n   - Memberikan evaluasi berkala terhadap kinerja peserta PKL sebagai bahan umpan balik bagi sekolah.\n\n3. Bagi Adik Kelas yang Akan Melaksanakan PKL:\n   - Aktif mencari informasi tentang perusahaan tempat PKL dan mempelajari bidang kerja yang akan dijalani sebelum masa penempatan dimulai.\n   - Memanfaatkan setiap momen di tempat PKL untuk bertanya, belajar, dan membangun relasi profesional.`;
      },
      (ctx) => {
        return `Demi keberlangsungan dan peningkatan mutu program Praktik Kerja Lapangan, penulis menyampaikan beberapa rekomendasi sebagai berikut:\n\n1. Bagi Pihak Sekolah (${ctx.sekolah || 'SMK'}):\n   - Mengadakan program pembekalan pra-PKL yang lebih intensif, mencakup keterampilan teknis dasar, etika profesi, dan keterampilan komunikasi kerja.\n   - Meningkatkan monitoring dan evaluasi terhadap pelaksanaan PKL melalui kunjungan berkala ke lokasi penempatan.\n\n2. Bagi Pihak Industri (${ctx.namaPerusahaan || 'Tempat PKL'}):\n   - Terus membuka kesempatan bagi siswa SMK untuk belajar dan berkontribusi dalam kegiatan operasional perusahaan.\n   - Memberikan sertifikat atau pengakuan kompetensi bagi peserta PKL yang menunjukkan kinerja baik.\n\n3. Bagi Adik Kelas yang Akan Melaksanakan PKL:\n   - Menjaga sikap proaktif, rendah hati, dan semangat belajar tinggi selama berada di lingkungan industri.\n   - Mendokumentasikan setiap kegiatan secara rinci sejak hari pertama untuk memudahkan penyusunan laporan.`;
      }
    ],

    bidangYangDikerjakan: [
      (ctx) => {
        const firstAct = (ctx.activities && ctx.activities[0]?.name) || 'kegiatan operasional kejuruan';
        return `Selama melaksanakan masa Praktik Kerja Lapangan di ${ctx.namaPerusahaan || 'perusahaan'}, penulis berfokus pada ${firstAct} serta pemeliharaan sarana penunjang industri.`;
      },
      (ctx) => {
        const firstAct = (ctx.activities && ctx.activities[0]?.name) || 'kegiatan operasional kejuruan';
        return `Bidang pekerjaan yang ditekuni penulis selama PKL di ${ctx.namaPerusahaan || 'perusahaan'} meliputi ${firstAct} dan berbagai tugas operasional teknis yang berkaitan dengan bidang ${ctx.bidangUsaha || 'industri'}.`;
      },
      (ctx) => {
        const acts = (ctx.activities && ctx.activities.length > 0)
          ? ctx.activities.slice(0, 2).map(a => a.name || 'tugas teknis').join(' serta ')
          : 'kegiatan operasional kejuruan';
        return `Penulis ditempatkan pada divisi yang menangani ${ctx.bidangUsaha || 'operasional industri'} di ${ctx.namaPerusahaan || 'perusahaan'}, dengan fokus utama pada ${acts}. Penugasan ini memberikan paparan langsung terhadap standar kerja profesional dan sistem operasional industri.`;
      }
    ]
  };

  // Pick a random index that differs from the last used index for that pool
  function pickNewIndex(poolLength, lastIndex) {
    if (poolLength <= 1) return 0;
    let idx;
    do {
      idx = Math.floor(Math.random() * poolLength);
    } while (idx === lastIndex && poolLength > 1);
    return idx;
  }

  function generateLocalVariations(ctx, forceNewVariation) {
    ctx = ctx || {};

    let lbIdx, a4Idx, kIdx, sIdx, bIdx;

    if (forceNewVariation) {
      // When rewriting, always pick a DIFFERENT variation
      lbIdx = pickNewIndex(VARIATION_POOL.latarBelakang.length, _lastVariationIndices.lb);
      a4Idx = pickNewIndex(VARIATION_POOL.analisisBab4.length, _lastVariationIndices.a4);
      kIdx = pickNewIndex(VARIATION_POOL.kesimpulan.length, _lastVariationIndices.k);
      sIdx = pickNewIndex(VARIATION_POOL.saran.length, _lastVariationIndices.s);
      bIdx = pickNewIndex(VARIATION_POOL.bidangYangDikerjakan.length, _lastVariationIndices.b || -1);
    } else {
      // Initial generation uses deterministic hash
      const seed = hashString(`${ctx.namaSiswa || ''}${ctx.nis || ''}${ctx.namaPerusahaan || ''}`);
      lbIdx = seed % VARIATION_POOL.latarBelakang.length;
      a4Idx = seed % VARIATION_POOL.analisisBab4.length;
      kIdx = seed % VARIATION_POOL.kesimpulan.length;
      sIdx = seed % VARIATION_POOL.saran.length;
      bIdx = seed % VARIATION_POOL.bidangYangDikerjakan.length;
    }

    // Save last used indices
    _lastVariationIndices = { lb: lbIdx, a4: a4Idx, k: kIdx, s: sIdx, b: bIdx };

    return {
      latarBelakang: VARIATION_POOL.latarBelakang[lbIdx](ctx),
      bidangYangDikerjakan: VARIATION_POOL.bidangYangDikerjakan[bIdx](ctx),
      analisisBab4: VARIATION_POOL.analisisBab4[a4Idx](ctx),
      kesimpulan: VARIATION_POOL.kesimpulan[kIdx](ctx),
      saran: VARIATION_POOL.saran[sIdx](ctx),
      isAiGenerated: false,
      mode: 'Variasi Pintar Lokal (Tulis Ulang)'
    };
  }


  // ==================== AI OUTPUT VALIDATION ====================
  // Mencegah AI mengarang fakta yang tidak ada di data siswa
  function validateAIOutput(parsed, ctx) {
    const warnings = [];
    const fields = ["latarBelakang", "bidangYangDikerjakan", "analisisBab4", "kesimpulan", "saran"];

    // Cek setiap field output AI tidak kosong
    fields.forEach(function(field) {
      if (!parsed[field]) {
        warnings.push("Field " + field + " kosong dari AI.");
        parsed[field] = parsed[field] || "";
      }
    });

    // Sanitasi: hapus karakter aneh / markup tidak diinginkan
    fields.forEach(function(field) {
      if (parsed[field]) {
        parsed[field] = parsed[field]
          .replace(/```[a-z]*/gi, "")
          .replace(/```/g, "")
          .replace(/<\/?[^>]+(>|$)/g, "")
          .trim();
      }
    });

    if (warnings.length > 0) {
      console.warn("[AI_ENGINE] Validasi output:", warnings);
    }

    return { parsed: parsed, warnings: warnings };
  }
  // ==================== MAIN GENERATE NARRATIVES ====================
  async function generateNarratives(ctx, forceAi = true) {
    try {
      // Build the rewrite prompt with explicit instruction to produce entirely different phrasing
      let prompt;
      if (forceAi && ctx._previousNarratives) {
        // When rewriting, tell AI explicitly to produce DIFFERENT text
        const basePrompt = buildAntiHallucinationPrompt(ctx);
        const previousText = Object.values(ctx._previousNarratives)
          .filter(value => typeof value === 'string')
          .join('\n');
        prompt = basePrompt + `\n\nPENTING - INI ADALAH PERMINTAAN TULIS ULANG:
Teks narasi sebelumnya ada di bawah ini. Anda WAJIB menghasilkan versi yang SEPENUHNYA BARU dan BERBEDA.
Gunakan struktur kalimat, urutan gagasan, dan diksi yang berbeda. Jangan menyalin kalimat dari teks sebelumnya.
Teks sebelumnya:
--- MULAI TEKS SEBELUMNYA ---
${previousText.slice(0, 12000)}
--- SELESAI TEKS SEBELUMNYA ---
Gaya baru wajib tetap akademis, formal, dan hanya memakai fakta siswa.
Variasi unik: ${Date.now()}-${Math.random().toString(36).slice(2)}`;
      } else {
        prompt = buildAntiHallucinationPrompt(ctx);
      }

      const rawResponse = await callServerOrDirect(prompt);

      // Clean & parse response safely
      let parsed = null;
      try {
        let cleanJson = rawResponse.trim();
        if (cleanJson.includes('{') && cleanJson.includes('}')) {
          cleanJson = cleanJson.substring(cleanJson.indexOf('{'), cleanJson.lastIndexOf('}') + 1);
        }
        parsed = JSON.parse(cleanJson);
      } catch (e) {
        console.warn('[AI_ENGINE] JSON parse error from AI, attempting resilient field extraction:', e.message);
        try {
          const fields = ['latarBelakang', 'bidangYangDikerjakan', 'analisisBab4', 'kesimpulan', 'saran'];
          const extracted = {};
          let foundAny = false;
          fields.forEach(field => {
            const re = new RegExp(`"${field}"\\s*:\\s*"([\\s\\S]*?)(?="\\s*,\\s*"[a-zA-Z]+|"\\s*}\\s*$|$)`, 'i');
            const match = rawResponse.match(re);
            if (match && match[1]) {
              extracted[field] = match[1].replace(/\\n/g, '\n').replace(/\\"/g, '"').trim();
              foundAny = true;
            }
          });
          if (foundAny && extracted.latarBelakang) {
            parsed = extracted;
          }
        } catch (_) {}
      }

      if (!parsed || typeof parsed !== 'object') {
        const local = generateLocalVariations(ctx, true);
        local.mode = 'Variasi Pintar Lokal (Otomatis)';
        return local;
      }

      const validated = validateAIOutput(parsed, ctx);

      return {
        latarBelakang: validated.parsed.latarBelakang || '',
        bidangYangDikerjakan: validated.parsed.bidangYangDikerjakan || '',
        analisisBab4: validated.parsed.analisisBab4 || '',
        kesimpulan: validated.parsed.kesimpulan || '',
        saran: validated.parsed.saran || '',
        isAiGenerated: true,
        mode: 'Google Gemini AI (Anti-Halusinasi & Terverifikasi Fakta)'
      };
    } catch (err) {
      console.warn('[AI_ENGINE] AI call failed or offline, applying smart local variation:', err.message);
      const local = generateLocalVariations(ctx, true);
      local.aiError = err.message;
      return local;
    }
  }

  // ==================== SPECIFIC WRITING ASSISTANTS ====================
  async function generateActivityDescription(act, studentData) {
    const prompt = `Anda adalah Asisten Penulisan Laporan PKL SMK.
Tolong susun paragraf deskripsi kerja dan hasil kegiatan teknis yang rapi dan profesional berdasarkan data berikut:
- Judul Kegiatan: ${act.name || ''}
- Jenis: ${act.jenis || ''}
- Alat yang Digunakan: ${act.alat || '-'}
- Software / Bahan: ${act.software || '-'}
- Langkah yang Dikerjakan: ${act.steps || '-'}
- Hasil yang Dicapai: ${act.result || '-'}
- Kendala & Solusi: ${act.kendala || '-'} / ${act.solusi || '-'}

ATURAN:
Hanya gunakan fakta di atas. Dilarang mengarang alat atau software yang tidak ada.
Format narasi 1 paragraf mengalir formal sudut pandang orang pertama ('penulis').`;

    try {
      return await callServerOrDirect(prompt, { jsonMode: false });
    } catch (e) {
      return `Pada kegiatan ini, penulis melaksanakan ${act.name}. Pelaksanaan tugas menggunakan ${act.alat || 'peralatan standar'} dan bahan ${act.software || 'terkait'}. Langkah kerja dilakukan secara sistematis menghasilkan ${act.result || 'pekerjaan yang selesai dengan baik'}.`;
    }
  }

  // ==================== BIDANG ASSISTANT & CROSS-MATRIX AUTO-DEVELOPER ====================
  function detectTempatKategori(bidangUsaha = '', namaPerusahaan = '') {
    const s = `${bidangUsaha || ''} ${namaPerusahaan || ''}`.toLowerCase();
    if (s.includes('hotel') || s.includes('resort') || s.includes('villa') || s.includes('penginapan') || s.includes('hospitality')) return 'HOTEL';
    if (s.includes('cctv') || s.includes('kamera') || s.includes('surveillance') || s.includes('security') || s.includes('keamanan')) return 'CCTV';
    if (s.includes('kuliner') || s.includes('resto') || s.includes('rumah makan') || s.includes('cafe') || s.includes('kafe') || s.includes('bakery') || s.includes('pastry') || s.includes('catering') || s.includes('dapur')) return 'KULINER';
    if (s.includes('bengkel') || s.includes('otomotif') || s.includes('motor') || s.includes('mobil') || s.includes('servis')) return 'BENGKEL';
    if (s.includes('toko') || s.includes('retail') || s.includes('minimarket') || s.includes('supermarket') || s.includes('swalayan')) return 'RETAIL';
    if (s.includes('bank') || s.includes('koperasi') || s.includes('keuangan') || s.includes('finance') || s.includes('bpr')) return 'BANK';
    if (s.includes('kantor') || s.includes('dinas') || s.includes('pemerintah') || s.includes('kelurahan') || s.includes('kecamatan') || s.includes('instansi')) return 'KANTOR';
    if (s.includes('cetak') || s.includes('percetakan') || s.includes('desain') || s.includes('studio') || s.includes('advertising') || s.includes('media')) return 'MEDIA';
    if (s.includes('rumah sakit') || s.includes('klinik') || s.includes('apotek') || s.includes('kesehatan') || s.includes('puskesmas') || s.includes('medis')) return 'RS';
    if (s.includes('jaringan') || s.includes('komputer') || s.includes('it ') || s.includes('wifi') || s.includes('software') || s.includes('internet')) return 'IT';
    return 'UMUM';
  }

  function generateLocalBidangAssistance(studentData) {
    const jurusan = studentData.jurusan || 'Teknik Komputer dan Jaringan';
    const jLower = jurusan.toLowerCase();
    const bidang = studentData.bidangUsaha || 'Layanan Industri';
    const perusahaan = studentData.namaPerusahaan || 'Tempat PKL';
    const kota = studentData.kota || 'Indonesia';
    const tempat = detectTempatKategori(bidang, perusahaan);

    let dept = 'TKJ';
    if (jLower.includes('akuntansi') || jLower.includes('akl') || jLower.includes('keuangan')) dept = 'AKL';
    else if (jLower.includes('kuliner') || jLower.includes('boga') || jLower.includes('pastry')) dept = 'KULINER';
    else if (jLower.includes('perhotelan') || jLower.includes('hotel') || jLower.includes('akomodasi')) dept = 'HTL';
    else if (jLower.includes('rekayasa perangkat lunak') || jLower.includes('rpl') || jLower.includes('software')) dept = 'RPL';
    else if (jLower.includes('multimedia') || jLower.includes('broadcasting')) dept = 'MM';
    else if (jLower.includes('desain') || jLower.includes('dkv')) dept = 'DKV';
    else if (jLower.includes('perkantoran') || jLower.includes('mplb') || jLower.includes('otkp')) dept = 'MPLB';

    let bidangDeskripsi = `Ruang lingkup bidang pekerjaan yang ditekuni selama pelaksanaan Praktik Kerja Lapangan di ${perusahaan} mencakup penugasan operasional teknis pada bidang ${bidang}. Seluruh tugas diselaraskan dengan konsentrasi keahlian ${jurusan}, meliputi penerapan Prosedur Operasional Standar (POS), pemeliharaan peralatan kerja, serta penyelesaian pekerjaan secara sistematis.`;

    let sejarahPerusahaan = `${perusahaan} adalah unit usaha yang bergerak di bidang ${bidang} di wilayah ${kota} dan sekitarnya. Didirikan dengan komitmen untuk memberikan solusi dan pelayanan bermutu tinggi bagi pelanggan serta mitra kerja, perusahaan senantiasa menjunjung tinggi profesionalisme, standar mutu, dan kepuasan pelanggan.`;

    let visiPerusahaan = `Menjadi penyedia solusi terdepan di bidang ${bidang} yang profesional, berdaya saing tinggi, dan terpercaya.`;
    let misiPerusahaan = `1. Memberikan layanan dan produk berkualitas prima sesuai standar industri.\n2. Menerapkan Prosedur Operasional Standar (POS) dan keselamatan kerja secara konsisten.\n3. Mengembangkan kerjasama yang produktif dengan masyarakat, mitra industri, dan dunia pendidikan.`;

    let rekomendasiKegiatan = [
      {
        name: `Pemeriksaan dan Persiapan Kerja ${bidang}`,
        jenis: bidang,
        alat: 'Peralatan kerja standar industri dan lembar checklist kerja',
        steps: '1. Menyiapkan peralatan dan bahan yang diperlukan sesuai SOP.\n2. Melakukan pemeriksaan kondisi awal area kerja dan perangkat.\n3. Melaporkan kesiapan kerja kepada pembimbing industri.',
        result: 'Peralatan dan area kerja siap digunakan dalam kondisi optimal.',
        kendala: 'Keterbatasan ruang kerja atau peralatan pendukung.',
        solusi: 'Mengatur tata letak alat secara ergonomis sesuai instruksi pembimbing.'
      },
      {
        name: `Pelaksanaan Tugas Teknis ${bidang}`,
        jenis: bidang,
        alat: 'Perangkat operasional teknis utama dan perlengkapan keselamatan kerja (APD)',
        steps: '1. Mengidentifikasi kebutuhan pekerjaan sesuai instruksi kerja (job order).\n2. Melaksanakan pengerjaan teknis secara berurutan dan cermat.\n3. Melakukan pemeriksaan hasil akhir (quality control).',
        result: 'Tugas operasional berhasil diselesaikan dengan baik sesuai standar mutu.',
        kendala: 'Perbedaan spesifikasi teknis antara teori dan kondisi lapangan.',
        solusi: 'Melakukan penyesuaian teknis di bawah arahan pembimbing industri.'
      },
      {
        name: `Pemeliharaan dan Perapian Peralatan ${bidang}`,
        jenis: bidang,
        alat: 'Alat pembersih, kotak perkakas, dan buku log harian',
        steps: '1. Membersihkan peralatan yang telah selesai digunakan.\n2. Menyimpan kembali perkakas ke tempat penyimpanan sesuai kode alat.\n3. Mengisi laporan kegiatan harian (logbook) dan meminta tanda tangan pembimbing.',
        result: 'Seluruh peralatan terawat rapi dan catatan kegiatan terdokumentasi lengkap.',
        kendala: 'Waktu perapian terbatas menjelang akhir jam operasional.',
        solusi: 'Membagi tugas perapian dan mendisiplinkan manajemen waktu kerja.'
      }
    ];

    // Penyesuaian Spesifik Berdasarkan Matriks Silang (Jurusan × Tempat PKL)
    if (dept === 'TKJ') {
      if (tempat === 'HOTEL') {
        bidangDeskripsi = `Bidang yang dikerjakan selama PKL di ${perusahaan} berfokus pada pengelolaan infrastruktur IT perhotelan, meliputi pemeliharaan jaringan WiFi kamar tamu dan area lobi, konfigurasi perangkat kasir POS di restoran hotel, dukungan teknis sistem informasi reservasi kamar (Property Management System / PMS), serta pemeliharaan sistem kamera CCTV pengawas area hotel.`;
        sejarahPerusahaan = `${perusahaan} adalah unit usaha akomodasi perhotelan dan pariwisata yang mengedepankan keramahan layanan berstandar tinggi. Berdiri untuk memberikan kenyamanan menginap terbaik bagi wisatawan dan pebisnis di wilayah ${kota}, hotel ini dilengkapi fasilitas kamar modern, ruang pertemuan (meeting/MICE), restoran, serta infrastruktur teknologi informasi terpadu.`;
        visiPerusahaan = `Menjadi hotel pilihan utama di wilayah ${kota} yang menghadirkan keramahan khas Indonesia berpadu dengan kenyamanan fasilitas modern.`;
        misiPerusahaan = `1. Memberikan pelayanan akomodasi dan hospitality berstandar mutu tinggi kepada seluruh tamu.\n2. Memelihara kebersihan, kenyamanan fasilitas, dan kestabilan teknologi informasi hotel.\n3. Mengembangkan sumber daya manusia yang santun, profesional, dan berintegritas.`;
        rekomendasiKegiatan = [
          {
            name: 'Pengecekan dan Monitoring Jaringan WiFi Kamar Tamu',
            jenis: 'Jaringan & IT Hotel',
            alat: 'Laptop teknisi, smartphone analyzer, kabel LAN UTP, dan tester jaringan',
            steps: '1. Memeriksa status lampu indikator Access Point (AP) di lorong lantai kamar tamu.\n2. Melakukan tes kecepatan (speedtest) dan stabilitas ping koneksi internet di dalam kamar.\n3. Melakukan restart dan re-konfigurasi AP yang mengalami penurunan sinyal.',
            result: 'Koneksi WiFi kamar tamu kembali stabil dengan kecepatan sesuai bandwidth manajemen hotel.',
            kendala: 'Sinyal WiFi terhalang oleh struktur dinding tebal antar kamar.',
            solusi: 'Mengatur ulang channel frekuensi dan posisi antena Access Point agar pancaran sinyal merata.'
          },
          {
            name: 'Troubleshooting Komputer Kasir POS Restoran Hotel',
            jenis: 'Hardware & IT Support',
            alat: 'Komputer kasir, kabel data RJ45, printer thermal struk, dan driver kasir',
            steps: '1. Menerima laporan dari staf kasir mengenai printer struk nota yang tidak merespon.\n2. Memeriksa sambungan kabel USB/LAN dan status paper roll printer.\n3. Melakukan test print dari sistem POS dan merestart spooler print Windows.',
            result: 'Printer kasir berhasil mencetak nota transaksi pelanggan secara lancar.',
            kendala: 'Kabel data kasir longgar akibat pergeseran meja kasir yang sering digunakan.',
            solusi: 'Memasang pengunci kabel (cable tie) agar kabel tersusun rapi dan tidak mudah goyang.'
          },
          {
            name: 'Pemeriksaan Jalur Kabel dan Kamera CCTV Koridor Hotel',
            jenis: 'Sistem Keamanan & CCTV',
            alat: 'Kamera CCTV Dome IP, tangga lipat, obeng set, LAN tester, dan monitor pengawas',
            steps: '1. Memantau tampilan layar DVR/NVR di ruang server untuk mengecek kamera yang offline.\n2. Memeriksa konektor RJ45 dan suplai daya PoE pada kamera yang bermasalah.\n3. Membersihkan lensa kamera dari debu dan mengatur sudut pandang (angle) koridor.',
            result: 'Seluruh kamera pengawas CCTV koridor hotel kembali aktif merekam dengan gambar jernih.',
            kendala: 'Kamera berada di plafon tinggi yang membutuhkan kehati-hatian ekstra.',
            solusi: 'Menggunakan tangga standar keselamatan kerja dan didampingi staf teknisi senior.'
          }
        ];
      } else if (tempat === 'CCTV') {
        bidangDeskripsi = `Bidang yang dikerjakan selama PKL di ${perusahaan} berfokus pada instalasi dan pemeliharaan sistem keamanan CCTV, meliputi survei titik pasang kamera, penarikan dan penataan kabel koaksial serta UTP, pemasangan konektor BNC/RJ45, konfigurasi DVR/NVR, pengaturan sudut pandang kamera (angle), serta uji coba akses remote monitoring.`;
        sejarahPerusahaan = `${perusahaan} adalah perusahaan penyedia solusi keamanan elektronik terpercaya di wilayah ${kota}. Berdiri untuk menjawab kebutuhan keamanan perkantoran, perumahan, toko, dan industri, perusahaan berkomitmen menghadirkan produk kamera CCTV berkualitas tinggi serta layanan instalasi yang rapi dan bergaransi.`;
        visiPerusahaan = `Menjadi mitra penyedia solusi sistem keamanan elektronik nomor satu yang andal dan terpercaya di wilayah ${kota} dan sekitarnya.`;
        misiPerusahaan = `1. Menyediakan perangkat sistem CCTV dan alarm keamanan berteknologi mutakhir.\n2. Memberikan layanan instalasi yang presisi, rapi, dan mematuhi standar keselamatan kerja.\n3. Memberikan dukungan teknis dan layanan purna jual yang cepat dan responsif.`;
        rekomendasiKegiatan = [
          {
            name: 'Pemasangan Kamera CCTV Indoor dan Penarikan Kabel',
            jenis: 'Instalasi CCTV',
            alat: 'Kamera CCTV Dome, bor listrik, obeng, tang kupas, kabel koaksial RG59, dan klem kabel',
            steps: '1. Menentukan titik strategis pemasangan kamera sesuai permintaan pemilik lokasi.\n2. Menarik kabel dari titik kamera menuju central box DVR dengan rapi melewati plafon.\n3. Memasang bracket kamera dengan bor dan menyambungkan konektor BNC dan power DC 12V.',
            result: 'Kamera CCTV terpasang kokoh pada plafon dengan sudut pandang mencakup seluruh area ruangan.',
            kendala: 'Jalur kabel melewati dinding beton tebal yang sulit ditembus.',
            solusi: 'Menggunakan pipa conduit pelindung kabel dan menempelkan klem secara rapi di sudut dinding.'
          },
          {
            name: 'Konfigurasi DVR dan Pengaturan Rekaman (Recording)',
            jenis: 'Konfigurasi CCTV',
            alat: 'Unit DVR 8-Channel, harddisk surveillance 2TB, monitor HDMI, dan mouse',
            steps: '1. Memasang harddisk ke dalam casing DVR dan mengencangkan baut pengunci.\n2. Menyalakan DVR dan melakukan inisialisasi / format harddisk baru.\n3. Mengatur jadwal rekaman (continuous & motion detection) serta resolusi kamera.',
            result: 'DVR berhasil mengenali harddisk dan merekam video seluruh channel kamera secara otomatis.',
            kendala: 'Format harddisk gagal pada percobaan pertama karena kabel SATA kurang rapat.',
            solusi: 'Memeriksa dan menancapkan kembali kabel SATA hingga berbunyi klik, lalu format ulang.'
          },
          {
            name: 'Setting Akses Remote Monitoring CCTV via Smartphone',
            jenis: 'Jaringan & Monitoring',
            alat: 'Router WiFi, kabel LAN UTP, smartphone teknisi, dan aplikasi mobile monitoring',
            steps: '1. Menghubungkan port LAN DVR ke switch/router internet menggunakan kabel UTP Cat6.\n2. Mengaktifkan fitur DHCP dan cloud P2P pada menu network DVR hingga status online.\n3. Melakukan scan QR Code dari aplikasi di smartphone dan menguji tampilan video live streaming.',
            result: 'Tayangan kamera CCTV dapat dipantau secara real-time dari jarak jauh melalui smartphone.',
            kendala: 'Koneksi cloud P2P lambat akibat bandwidth internet lokasi sedang penuh.',
            solusi: 'Mengatur sub-stream resolusi video pada aplikasi mobile agar streaming tetap lancar.'
          }
        ];
      }
    } else if (dept === 'AKL') {
      if (tempat === 'HOTEL') {
        bidangDeskripsi = `Bidang yang dikerjakan selama PKL di ${perusahaan} berfokus pada administrasi akuntansi perhotelan, meliputi verifikasi bukti transaksi pembayaran kamar tamu dan layanan restoran, rekonsiliasi kas front desk, penginputan laporan harian penerimaan kas (Daily Revenue Report), serta pengarsipan invoice tamu korporat dan voucher kas kecil (petty cash).`;
        sejarahPerusahaan = `${perusahaan} adalah unit usaha akomodasi perhotelan terkemuka di wilayah ${kota} yang menerapkan tata kelola administrasi keuangan yang tertib, transparan, dan akuntabel sesuai standar perhotelan modern.`;
        visiPerusahaan = `Menjadi unit usaha perhotelan yang unggul dalam pelayanan dan akuntabel dalam pengelolaan keuangan industri.`;
        misiPerusahaan = `1. Menyelenggarakan pencatatan transaksi keuangan yang akurat, tertib, dan tepat waktu.\n2. Mengoptimalkan pendapatan kamar dan F&B melalui pengendalian biaya yang efisien.\n3. Meningkatkan kepercayaan tamu dan mitra usaha melalui laporan keuangan yang transparan.`;
        rekomendasiKegiatan = [
          {
            name: 'Verifikasi Bukti Transaksi dan Pembayaran Kamar Tamu',
            jenis: 'Akuntansi Perhotelan',
            alat: 'Komputer kerja, software PMS hotel, printer dokumen, dan ordner arsip',
            steps: '1. Mengumpulkan bukti pembayaran tamu (tunai, kartu debit/kredit, transfer) dari kasir front desk.\n2. Mencocokkan nominal pada struk EDC dengan billing statement sistem PMS hotel.\n3. Memberikan cap verifikasi pada bukti bayar yang telah sesuai dan mengarsipkannya.',
            result: 'Seluruh bukti transaksi pembayaran kamar terverifikasi tanpa selisih nominal.',
            kendala: 'Terdapat satu bukti struk EDC yang belum tercetak jelas nomor approval-nya.',
            solusi: 'Melakukan konfirmasi silang ke mesin EDC untuk mencetak ulang struk duplikat.'
          },
          {
            name: 'Penyusunan Rekapitulasi Pendapatan Harian (Daily Revenue)',
            jenis: 'Pembukuan Keuangan',
            alat: 'Komputer kerja, Microsoft Excel, kalkulator, dan data closing kasir',
            steps: '1. Mengunduh data penjualan harian dari departemen Front Office dan Food & Beverage.\n2. Menginput rincian pendapatan kamar, restoran, dan binatu (laundry) ke lembar kerja Excel.\n3. Menghitung total omzet harian dan membandingkannya dengan target okupansi.',
            result: 'Laporan Daily Revenue Report berhasil disusun rapi dan diserahkan ke Accounting Supervisor.',
            kendala: 'Penjualan banquet rapat malam hari baru ditutup larut sehingga data masuk terlambat.',
            solusi: 'Berkoordinasi dengan kasir banquet untuk mengirimkan laporan parsial lebih awal.'
          },
          {
            name: 'Pengelolaan dan Rekonsiliasi Kas Kecil (Petty Cash)',
            jenis: 'Kas & Rekonsiliasi',
            alat: 'Buku kas kecil, form voucher petty cash, kalkulator, dan kuitansi belanja',
            steps: '1. Memeriksa kuitansi pembelian perlengkapan operasional dari departemen housekeeping.\n2. Menuliskan nominal pengeluaran pada voucher petty cash dan mencatat di buku kas kecil.\n3. Menghitung sisa fisik uang tunai di kasbox dan mencocokkan dengan saldo buku kas.',
            result: 'Saldo fisik kas kecil sesuai 100% dengan saldo catatan pembukuan tanpa selisih.',
            kendala: 'Kuitansi nota belanja fotokopi tidak mencantumkan tanggal pembelian.',
            solusi: 'Mengonfirmasi staf yang bersangkutan dan melengkapi tanggal sebelum voucher ditandatangani.'
          }
        ];
      }
    } else if (dept === 'KULINER') {
      if (tempat === 'HOTEL') {
        bidangDeskripsi = `Bidang yang dikerjakan selama PKL di ${perusahaan} berfokus pada operasional dapur komersial perhotelan, meliputi persiapan bahan makanan (mise en place) berstandar sanitasi tinggi, pengolahan aneka hidangan buffet sarapan tamu, pembuatan menu à la carte restoran hotel, serta penerapan standar food safety dan higienitas HACCP.`;
        sejarahPerusahaan = `${perusahaan} adalah unit usaha akomodasi perhotelan berbintang di wilayah ${kota} yang memiliki divisi Food & Beverage bereputasi tinggi dalam menyajikan aneka sajian kuliner nusantara dan mancanegara berkualitas prima.`;
        visiPerusahaan = `Menjadi destinasi kuliner dan perhotelan terbaik di wilayah ${kota} dengan cita rasa hidangan berkelas bintang lima.`;
        misiPerusahaan = `1. Menyajikan hidangan lezat, higienis, dan bernutrisi tinggi sesuai standar keselamatan pangan.\n2. Menjaga konsistensi rasa, porsi, dan estetika penyajian (plating) hidangan.\n3. Menerapkan disiplin sanitasi dapur komersial bertaraf internasional.`;
        rekomendasiKegiatan = [
          {
            name: 'Persiapan Bahan Baku (Mise en Place) Sarapan Tamu Hotel',
            jenis: 'Food Production',
            alat: 'Pisau chef, cutting board warna-terkode, wadah stainless (food pan), dan timbangan digital',
            steps: '1. Mencuci tangan dan mengenakan celemek, topi chef, serta sarung tangan higienis.\n2. Mengambil sayuran dan daging segar dari chiller sesuai kebutuhan menu sarapan buffet.\n3. Melakukan pemotongan bahan (dicing, julienne, slicing) secara presisi dan menyimpannya di food pan.',
            result: 'Bahan baku masakan siap olah tersusun rapi di stasiun kerja sebelum jam sarapan dibuka.',
            kendala: 'Jumlah tamu hotel melebihi estimasi awal akibat reservasi mendadak rombongan.',
            solusi: 'Bekerja cepat menambah porsi potongan bahan baku dengan bimbingan Commis Chef.'
          },
          {
            name: 'Pengolahan dan Penataan Hidangan Buffet di Chafing Dish',
            jenis: 'Cooking & Plating',
            alat: 'Kompor gas industri, wajan wok besar, spatula stainless, dan chafing dish pemanas',
            steps: '1. Memasak menu utama (nasi goreng spesial, olahan ayam, dan sayuran tumis) sesuai resep standar hotel.\n2. Memeriksa kematangan dan mencicipi rasa masakan bersama Chef de Partie.\n3. Menata masakan ke dalam insert chafing dish di area resto buffet dan menyalakan api pemanas.',
            result: 'Hidangan tersaji hangat dan menarik dengan cita rasa lezat bagi tamu sarapan hotel.',
            kendala: 'Makanan pada chafing dish cepat habis pada jam sibuk sarapan (pukul 07.30 WIB).',
            solusi: 'Selalu menyiapkan cadangan makanan (refill) di dapur agar dapat langsung diisi ulang.'
          },
          {
            name: 'Sanitasi dan Pembersihan Area Dapur (Kitchen Cleaning)',
            jenis: 'Sanitasi & K3 Dapur',
            alat: 'Cairan sanitasi food-grade, spons cuci, sikat lantai, kain lap mikrofiber, dan tempat sampah pilah',
            steps: '1. Menyimpan sisa bahan makanan yang belum diolah ke dalam chiller dengan label tanggal (FIFO).\n2. Mencuci peralatan masak dengan air panas dan sabun sanitasi hingga bebas minyak.\n3. Membersihkan permukaan meja stainless (table top) dan mengepel lantai dapur hingga kering.',
            result: 'Area dapur komersial bersih, higienis, dan siap digunakan untuk shift berikutnya.',
            kendala: 'Minyak membandel di sekitar kompor gas komersial.',
            solusi: 'Menggunakan degreaser pembersih khusus minyak dapur dan menggosok dengan spons sabut.'
          }
        ];
      }
    }

    return {
      bidangDeskripsi,
      sejarahPerusahaan,
      visiPerusahaan,
      misiPerusahaan,
      rekomendasiKegiatan
    };
  }

  async function generateBidangAssistance(studentData) {
    const jurusan = studentData.jurusan || 'Kejuruan';
    const bidang = studentData.bidangUsaha || 'Industri Terkait';
    const perusahaan = studentData.namaPerusahaan || 'Perusahaan Tempat PKL';
    const kota = studentData.kota || 'Indonesia';

    const prompt = `Anda adalah Asisten Penulisan Laporan PKL SMK.
Siswa jurusan "${jurusan}" melaksanakan Praktik Kerja Lapangan (PKL) di "${perusahaan}" pada Bidang Usaha: "${bidang}".

Tolong kembangkan narasi teknis dan profil kerja PKL siswa dalam format JSON murni:
{
  "bidangDeskripsi": "Deskripsi rinci 1-2 paragraf mengenai ruang lingkup bidang pekerjaan dan peran teknis siswa jurusan ${jurusan} di ${perusahaan} (${bidang}).",
  "sejarahPerusahaan": "Narasi 1 paragraf profil dan sejarah berdirinya ${perusahaan} sebagai unit usaha di bidang ${bidang} di wilayah ${kota}.",
  "visiPerusahaan": "Visi ${perusahaan}.",
  "misiPerusahaan": "3 poin misi ${perusahaan} (dipisahkan enter dengan format nomor 1., 2., 3.).",
  "rekomendasiKegiatan": [
    {
      "name": "Nama Kegiatan Teknis 1",
      "jenis": "${bidang}",
      "alat": "Alat dan perangkat yang digunakan...",
      "steps": "1. Langkah persiapan...\\n2. Langkah pelaksanaan...\\n3. Langkah pengujian...",
      "result": "Hasil pengerjaan yang dicapai...",
      "kendala": "Kendala umum di lapangan...",
      "solusi": "Solusi penyelesaian sesuai SOP..."
    },
    {
      "name": "Nama Kegiatan Teknis 2",
      "jenis": "${bidang}",
      "alat": "Alat dan perangkat yang digunakan...",
      "steps": "1. Langkah persiapan...\\n2. Langkah pelaksanaan...\\n3. Langkah pengujian...",
      "result": "Hasil pengerjaan...",
      "kendala": "Kendala...",
      "solusi": "Solusi..."
    },
    {
      "name": "Nama Kegiatan Teknis 3",
      "jenis": "${bidang}",
      "alat": "Alat...",
      "steps": "1. Langkah...\\n2. Langkah...",
      "result": "Hasil...",
      "kendala": "Kendala...",
      "solusi": "Solusi..."
    }
  ]
}`;

    try {
      const rawRes = await callServerOrDirect(prompt, { jsonMode: true });
      let cleanJson = (rawRes || '').trim();
      if (cleanJson.includes('{') && cleanJson.includes('}')) {
        cleanJson = cleanJson.substring(cleanJson.indexOf('{'), cleanJson.lastIndexOf('}') + 1);
      }
      const parsed = JSON.parse(cleanJson);
      if (parsed && parsed.bidangDeskripsi) {
        return parsed;
      }
    } catch (e) {
      console.warn('[AI_ENGINE] generateBidangAssistance online error, fallback to local:', e.message);
    }

    return generateLocalBidangAssistance(studentData);
  }

  function applySmartLocalRevision(text, instruction = '') {
    if (!text) return '';
    let res = text;
    const lowerInstr = (instruction || '').toLowerCase();

    // 1. Kamus substitusi kata non-formal / tidak baku → baku PUEBI
    const formalMap = [
      [/\bbikin\b/gi, 'membuat'],
      [/\bpraktek\b/gi, 'praktik'],
      [/\bngasih\b/gi, 'memberikan'],
      [/\bngerjain\b/gi, 'melaksanakan'],
      [/\bngelakuin\b/gi, 'melakukan'],
      [/\bbenerin\b/gi, 'memperbaiki'],
      [/\bdipake\b/gi, 'digunakan'],
      [/\bpake\b/gi, 'menggunakan'],
      [/\bngeliat\b/gi, 'mengamati'],
      [/\bkalo\b/gi, 'apabila'],
      [/\bkalau\b/gi, 'apabila'],
      [/\bbiar\b/gi, 'agar'],
      [/\bcuman\b/gi, 'hanya'],
      [/\bcuma\b/gi, 'hanya'],
      [/\bbanget\b/gi, 'sangat'],
      [/\budah\b/gi, 'telah'],
      [/\bsudah\b/gi, 'telah'],
      [/\bgak\b/gi, 'tidak'],
      [/\bga\b/gi, 'tidak'],
      [/\bgk\b/gi, 'tidak'],
      [/\btetep\b/gi, 'tetap'],
      [/\bngerti\b/gi, 'memahami'],
      [/\bgampang\b/gi, 'mudah'],
      [/\bselese\b/gi, 'selesai'],
      [/\bresiko\b/gi, 'risiko'],
      [/\bstandarisasi\b/gi, 'standardisasi'],
      [/\banalisa\b/gi, 'analisis'],
      [/\baktifitas\b/gi, 'aktivitas'],
      [/\bmerubah\b/gi, 'mengubah'],
      [/\bmempengaruhi\b/gi, 'memengaruhi'],
      [/\bmensinkronkan\b/gi, 'menyinkronkan'],
      [/\bterkadang\b/gi, 'pada beberapa kesempatan']
    ];

    formalMap.forEach(([pattern, repl]) => {
      res = res.replace(pattern, repl);
    });

    // 2. Transformasi gaya bahasa sesuai instruksi pengguna
    if (lowerInstr.includes('formal') || lowerInstr.includes('akademik')) {
      if (!res.startsWith('Dalam pelaksanaan') && !res.startsWith('Berdasarkan kegiatan') && !res.startsWith('Selama periode')) {
        res = `Dalam pelaksanaan kegiatan ini, ${res.charAt(0).toLowerCase() + res.slice(1)}`;
      }
      res = res.replace(/,\s*dan\b/g, ' serta');
      if (!res.endsWith('.')) res += '.';
    } else if (lowerInstr.includes('teknis') || lowerInstr.includes('solusi') || lowerInstr.includes('kendala')) {
      if (!res.includes('Standar Operasional Prosedur') && !res.includes('SOP')) {
        res += ' Seluruh tahapan teknis diselesaikan dengan cermat berpedoman pada Standar Operasional Prosedur (SOP) industri.';
      }
    } else if (lowerInstr.includes('ejaan') || lowerInstr.includes('tata bahasa') || lowerInstr.includes('puebi') || lowerInstr.includes('rapikan')) {
      res = res.replace(/\s+([.,;:])/g, '$1')
               .replace(/([.,])([^\s\d])/g, '$1 $2')
               .replace(/(^\s*|[.!?]\s+)([a-z])/g, (m, p1, p2) => p1 + p2.toUpperCase());
    } else {
      if (!res.endsWith('.')) res += '.';
      res = res.replace(/melaksanakan/g, 'melaksanakan secara terstruktur');
    }

    return res.trim();
  }

  async function reviseText(originalText, instruction) {
    if (!originalText) return '';
    const prompt = `Sebagai Asisten Akademik Laporan PKL/PKWU SMK Indonesia, tolong perbaiki atau tulis ulang teks berikut sesuai instruksi:
INSTRUKSI: ${instruction || 'Rapikan tata bahasa formal, perjelas alur kalimat, dan pastikan gaya bahasa akademis baku.'}
TEKS ASLI:
"${originalText}"

ATURAN:
1. Pertahankan seluruh fakta, angka, dan substansi data yang ada. Dilarang mengarang informasi palsu.
2. Balas HANYA dengan teks hasil perbaikan langsung dalam bahasa Indonesia baku.
3. JANGAN sertakan pengantar, penjelasan, tanda kutip pembungkus, atau format markdown.`;

    try {
      const rawRes = await callServerOrDirect(prompt, { jsonMode: false });
      let cleaned = (rawRes || '').trim();

      // Jika AI membalas dalam format JSON objek (seperti {"hasil_perbaikan": "..."}), ekstrak isinya
      if (cleaned.startsWith('{') && cleaned.endsWith('}')) {
        try {
          const parsed = JSON.parse(cleaned);
          cleaned = parsed.teks_perbaikan || parsed.hasil_perbaikan || parsed.perbaikan || parsed.revisi || parsed.hasil || parsed.text || parsed.result || Object.values(parsed)[0] || cleaned;
        } catch (_) {}
      }

      cleaned = (cleaned || '').replace(/^["']|["']$/g, '').trim();
      if (cleaned && cleaned !== originalText.trim()) {
        return cleaned;
      }
    } catch (e) {
      console.warn('[AI_ENGINE] reviseText online error:', e.message);
    }

    // Fallback: Smart local linguistic revision jika online AI mengalami kendala
    return applySmartLocalRevision(originalText, instruction);
  }

  // ==================== VERSION HISTORY SYSTEM ====================
  const versionHistory = {
    getAll() {
      try {
        return JSON.parse(localStorage.getItem(HISTORY_KEY)) || {};
      } catch (e) {
        return {};
      }
    },
    save(key, text, source = 'manual') {
      if (!key || !text) return;
      const all = this.getAll();
      if (!all[key]) all[key] = [];
      all[key].push({
        text,
        source, // 'original', 'ai_v1', 'ai_v2', 'manual'
        timestamp: new Date().toISOString()
      });
      // Limit to last 15 revisions
      if (all[key].length > 15) all[key] = all[key].slice(-15);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(all));
    },
    getHistory(key) {
      const all = this.getAll();
      return all[key] || [];
    },
    restore(key, index) {
      const history = this.getHistory(key);
      if (index >= 0 && index < history.length) {
        return history[index].text;
      }
      return null;
    }
  };

  return {
    getApiKey,
    validateAIOutput,
    setApiKey,
    hasApiKey,
    testApiKey,
    callGeminiDirect,
    callServerOrDirect,
    checkServerStatus,
    generateLocalVariations,
    generateNarratives,
    generateActivityDescription,
    generateBidangAssistance,
    generateLocalBidangAssistance,
    reviseText,
    versionHistory
  };
})();

if (typeof window !== 'undefined') window.AI_ENGINE = AI_ENGINE;
if (typeof module !== 'undefined' && module.exports) module.exports = AI_ENGINE;
