/**
 * JokiLaporan.id — Jurusan Template System (scripts/jurusan-templates.js)
 * Menyediakan konteks jurusan, terminologi khas, dan panduan narasi per program keahlian
 * untuk meningkatkan relevansi hasil AI per jurusan.
 *
 * Digunakan oleh: generate.html, preview.html, workspace-ai.js, ai.js
 */

const JURUSAN_TEMPLATES = (() => {
  // ==================== DATA MASTER JURUSAN ====================
  const DATA = {
    // ── TEKNIK & REKAYASA ──────────────────────────────────────────
    'TKJ': {
      id: 'TKJ',
      nama: 'Teknik Komputer dan Jaringan',
      singkatan: 'TKJ',
      kelompok: 'Teknik Informatika dan Komunikasi',
      bidang: 'Teknologi Informasi & Komunikasi',
      terminologi: [
        'jaringan komputer', 'konfigurasi switch/router', 'subnetting', 'IP Address',
        'topologi jaringan', 'protokol TCP/IP', 'firewall', 'VPN', 'troubleshooting',
        'server lokal', 'instalasi sistem operasi', 'crimping kabel UTP', 'patch panel',
        'WiFi access point', 'bandwidth management', 'monitoring jaringan'
      ],
      kegiatanUmum: [
        'melakukan instalasi dan konfigurasi jaringan komputer',
        'membantu troubleshooting konektivitas jaringan',
        'memasang dan mengkonfigurasi perangkat jaringan (switch, router, access point)',
        'melakukan pemeliharaan dan monitoring jaringan',
        'mendokumentasikan topologi dan konfigurasi jaringan',
        'membantu instalasi sistem operasi dan perangkat lunak',
        'melakukan pengkabelan jaringan (crimping, instalasi)'
      ],
      konteksNarasi: 'Kegiatan PKL difokuskan pada penerapan ilmu jaringan komputer di lingkungan kerja nyata, mencakup konfigurasi perangkat, pemeliharaan infrastruktur jaringan, serta penanganan permasalahan teknis yang ditemui di lapangan.',
      formatCaption: 'Gambar dokumentasi kegiatan instalasi/konfigurasi jaringan',
      aiHint: 'Gunakan terminologi jaringan komputer yang tepat. Hindari klaim spesifik tentang protokol atau konfigurasi yang tidak terlihat di foto.'
    },

    'RPL': {
      id: 'RPL',
      nama: 'Rekayasa Perangkat Lunak',
      singkatan: 'RPL',
      kelompok: 'Teknik Informatika dan Komunikasi',
      bidang: 'Teknologi Informasi & Komunikasi',
      terminologi: [
        'pengembangan aplikasi', 'pemrograman web', 'database', 'SQL', 'frontend',
        'backend', 'framework', 'debugging', 'testing', 'deployment', 'UI/UX',
        'API', 'version control', 'Git', 'analisis kebutuhan', 'flowchart', 'ERD',
        'sistem informasi', 'prototype', 'dokumentasi teknis'
      ],
      kegiatanUmum: [
        'membantu pengembangan dan pemeliharaan aplikasi web/mobile',
        'melakukan debugging dan pengujian perangkat lunak',
        'membuat dan mengembangkan fitur pada sistem informasi',
        'mendokumentasikan proses pengembangan perangkat lunak',
        'menganalisis kebutuhan pengguna dan sistem',
        'mengelola database dan query SQL',
        'berpartisipasi dalam siklus pengembangan perangkat lunak'
      ],
      konteksNarasi: 'Kegiatan PKL berfokus pada penerapan konsep rekayasa perangkat lunak secara praktis, mulai dari analisis kebutuhan, perancangan, pengkodean, pengujian, hingga pemeliharaan sistem informasi di lingkungan industri.',
      formatCaption: 'Gambar dokumentasi kegiatan pengembangan perangkat lunak',
      aiHint: 'Gunakan terminologi pengembangan perangkat lunak yang tepat. Jika foto menampilkan antarmuka aplikasi, jelaskan fungsinya secara akurat berdasarkan yang terlihat.'
    },

    'MM': {
      id: 'MM',
      nama: 'Multimedia',
      singkatan: 'MM',
      kelompok: 'Teknik Informatika dan Komunikasi',
      bidang: 'Seni, Desain & Komunikasi Visual',
      terminologi: [
        'desain grafis', 'editing video', 'fotografi', 'videografi', 'animasi',
        'motion graphic', 'Adobe Photoshop', 'Adobe Illustrator', 'Adobe Premiere',
        'After Effects', 'infografis', 'layout', 'tipografi', 'komposisi visual',
        'konten kreatif', 'media sosial', 'branding', 'copywriting visual'
      ],
      kegiatanUmum: [
        'membuat dan mengedit konten visual (foto, video, desain grafis)',
        'membantu produksi konten media sosial perusahaan',
        'melakukan pengambilan foto dan video dokumentasi',
        'mengedit dan memproduksi materi promosi atau publikasi',
        'membantu desain brosur, spanduk, atau materi marketing',
        'melakukan pasca produksi (editing) video dan audio',
        'mendokumentasikan kegiatan perusahaan secara visual'
      ],
      konteksNarasi: 'Kegiatan PKL difokuskan pada penerapan keterampilan multimedia secara profesional, mencakup produksi konten kreatif, pengolahan media visual dan audio, serta pembuatan materi komunikasi visual untuk kebutuhan perusahaan.',
      formatCaption: 'Gambar dokumentasi proses produksi/desain multimedia',
      aiHint: 'Gunakan terminologi desain dan multimedia. Deskripsikan elemen visual yang terlihat dengan tepat.'
    },

    'TITL': {
      id: 'TITL',
      nama: 'Teknik Instalasi Tenaga Listrik',
      singkatan: 'TITL',
      kelompok: 'Teknik Ketenagalistrikan',
      bidang: 'Teknik Ketenagalistrikan',
      terminologi: [
        'instalasi listrik', 'panel listrik', 'MCB', 'kabel daya', 'grounding',
        'pemasangan saklar', 'pemasangan stop kontak', 'pembacaan gambar instalasi',
        'pengukuran tegangan', 'multimeter', 'K3 kelistrikan', 'PHB', 'instalasi daya',
        'wiring diagram', 'preventive maintenance', 'genset'
      ],
      kegiatanUmum: [
        'membantu instalasi listrik gedung atau fasilitas',
        'melakukan pemeliharaan panel listrik dan perangkat daya',
        'membantu pemasangan dan penggantian komponen kelistrikan',
        'melakukan pengukuran dan pengujian instalasi listrik',
        'mendokumentasikan pekerjaan instalasi dan pemeliharaan',
        'menerapkan prosedur K3 dalam pekerjaan kelistrikan',
        'membantu perbaikan gangguan kelistrikan'
      ],
      konteksNarasi: 'Kegiatan PKL difokuskan pada penerapan keterampilan teknik ketenagalistrikan di lapangan, mencakup instalasi, pemeliharaan, pengujian, dan perbaikan sistem kelistrikan dengan memperhatikan standar keselamatan kerja.',
      formatCaption: 'Gambar dokumentasi kegiatan instalasi/pemeliharaan listrik',
      aiHint: 'Gunakan terminologi kelistrikan yang tepat. Tekankan aspek keselamatan kerja (K3) jika relevan dengan foto.'
    },

    'TBSM': {
      id: 'TBSM',
      nama: 'Teknik dan Bisnis Sepeda Motor',
      singkatan: 'TBSM',
      kelompok: 'Teknik Otomotif',
      bidang: 'Teknik Otomotif',
      terminologi: [
        'perawatan sepeda motor', 'tune-up', 'servis berkala', 'sistem pengapian',
        'karburator', 'injeksi (EFI)', 'rem', 'suspensi', 'transmisi', 'mesin 4-tak',
        'diagnostic scanner', 'ganti oli', 'filter udara', 'busi', 'kampas rem',
        'rantai dan gir', 'kelistrikan motor', 'pengujian emisi'
      ],
      kegiatanUmum: [
        'melakukan servis berkala dan perawatan sepeda motor',
        'membantu perbaikan komponen mesin dan transmisi',
        'melakukan penggantian suku cadang dan pelumas',
        'membantu diagnosa kerusakan menggunakan alat diagnostik',
        'mendokumentasikan hasil servis dan perbaikan',
        'memberikan pelayanan kepada pelanggan bengkel',
        'menerapkan K3 di lingkungan bengkel'
      ],
      konteksNarasi: 'Kegiatan PKL difokuskan pada penerapan keterampilan teknik otomotif roda dua di bengkel resmi/umum, mencakup perawatan, perbaikan, dan diagnosa kondisi kendaraan secara profesional.',
      formatCaption: 'Gambar dokumentasi kegiatan servis/perawatan kendaraan',
      aiHint: 'Gunakan terminologi otomotif yang tepat. Jelaskan komponen kendaraan yang terlihat secara akurat.'
    },

    'TKR': {
      id: 'TKR',
      nama: 'Teknik Kendaraan Ringan Otomotif',
      singkatan: 'TKR',
      kelompok: 'Teknik Otomotif',
      bidang: 'Teknik Otomotif',
      terminologi: [
        'perawatan kendaraan', 'tune-up', 'mesin bensin/diesel', 'sistem pendingin',
        'transmisi manual/otomatis', 'sistem rem ABS', 'suspensi', 'kemudi',
        'sistem AC', 'kelistrikan kendaraan', 'OBD scanner', 'wheel alignment',
        'balancing roda', 'servis berkala', 'body repair', 'cat otomotif'
      ],
      kegiatanUmum: [
        'melakukan perawatan dan servis berkala kendaraan ringan',
        'membantu perbaikan mesin dan sistem transmisi',
        'melakukan diagnosis kerusakan menggunakan OBD scanner',
        'membantu perbaikan sistem rem, suspensi, dan kemudi',
        'mendokumentasikan hasil pemeriksaan dan perbaikan',
        'melakukan penggantian suku cadang dan pelumas',
        'menerapkan standar K3 di area workshop'
      ],
      konteksNarasi: 'Kegiatan PKL difokuskan pada penerapan keterampilan teknik otomotif kendaraan roda empat, mencakup diagnosa, perawatan, dan perbaikan berbagai sistem kendaraan ringan di lingkungan bengkel profesional.',
      formatCaption: 'Gambar dokumentasi kegiatan perawatan/perbaikan kendaraan',
      aiHint: 'Gunakan terminologi otomotif kendaraan roda empat yang tepat. Jelaskan komponen dan prosedur yang terlihat.'
    },

    'DPIB': {
      id: 'DPIB',
      nama: 'Desain Permodelan dan Informasi Bangunan',
      singkatan: 'DPIB',
      kelompok: 'Teknologi Konstruksi dan Properti',
      bidang: 'Arsitektur & Konstruksi',
      terminologi: [
        'gambar teknik', 'AutoCAD', 'SketchUp', 'Revit', 'BIM', 'denah bangunan',
        'tampak bangunan', 'potongan', 'site plan', 'as built drawing', 'RAB',
        'konstruksi bangunan', 'struktur', 'arsitektur', 'rendering 3D',
        'spesifikasi material', 'rencana kerja dan syarat'
      ],
      kegiatanUmum: [
        'membantu pembuatan dan pengeditan gambar teknik bangunan',
        'melakukan survey dan pengukuran lapangan',
        'membantu penyusunan dokumen perencanaan dan as built drawing',
        'membuat model 3D bangunan menggunakan perangkat lunak',
        'membantu pengawasan pekerjaan konstruksi di lapangan',
        'mendokumentasikan progress pembangunan',
        'membantu penyusunan RAB dan dokumen tender'
      ],
      konteksNarasi: 'Kegiatan PKL difokuskan pada penerapan keterampilan desain dan perencanaan bangunan secara profesional, mencakup pembuatan gambar teknik, pemodelan digital, serta dokumentasi proyek konstruksi.',
      formatCaption: 'Gambar dokumentasi kegiatan desain/perencanaan bangunan',
      aiHint: 'Gunakan terminologi arsitektur dan konstruksi yang tepat. Deskripsikan elemen bangunan atau proses perencanaan yang terlihat.'
    },

    'APHP': {
      id: 'APHP',
      nama: 'Agribisnis Pengolahan Hasil Pertanian',
      singkatan: 'APHP',
      kelompok: 'Agribisnis dan Agroteknologi',
      bidang: 'Pertanian & Agribisnis',
      terminologi: [
        'pengolahan hasil pertanian', 'sortasi', 'grading', 'pengemasan', 'GMP',
        'HACCP', 'sanitasi', 'pengujian mutu', 'bahan tambahan pangan', 'fermentasi',
        'pasteurisasi', 'cold chain', 'label produk', 'nilai tambah', 'agroindustri',
        'standar SNI', 'traceability'
      ],
      kegiatanUmum: [
        'membantu proses pengolahan hasil pertanian/perkebunan',
        'melakukan sortasi dan grading produk pertanian',
        'membantu pengemasan dan pelabelan produk',
        'menerapkan standar GMP dan sanitasi produksi',
        'membantu pengujian mutu dan kualitas produk',
        'mendokumentasikan proses produksi',
        'membantu analisis nilai tambah produk pertanian'
      ],
      konteksNarasi: 'Kegiatan PKL difokuskan pada penerapan ilmu agribisnis pengolahan hasil pertanian, mencakup proses produksi, pengendalian mutu, pengemasan, dan distribusi produk pertanian secara profesional.',
      formatCaption: 'Gambar dokumentasi kegiatan pengolahan hasil pertanian',
      aiHint: 'Gunakan terminologi agribisnis dan pengolahan pangan. Jelaskan proses atau bahan yang terlihat secara akurat.'
    },

    'ATPH': {
      id: 'ATPH',
      nama: 'Agribisnis Tanaman Pangan dan Hortikultura',
      singkatan: 'ATPH',
      kelompok: 'Agribisnis dan Agroteknologi',
      bidang: 'Pertanian & Agribisnis',
      terminologi: [
        'budidaya tanaman', 'persemaian', 'pengolahan lahan', 'pemupukan',
        'pengendalian OPT', 'pestisida', 'irigasi', 'panen dan pascapanen',
        'hidroponik', 'greenhouse', 'pupuk organik', 'kompos', 'analisis tanah',
        'benih bersertifikat', 'rotasi tanaman', 'GAP (Good Agricultural Practices)'
      ],
      kegiatanUmum: [
        'melakukan kegiatan budidaya tanaman pangan dan hortikultura',
        'membantu persiapan lahan dan persemaian benih',
        'melakukan pemupukan dan perawatan tanaman',
        'membantu pengendalian organisme pengganggu tanaman (OPT)',
        'mendokumentasikan pertumbuhan dan kondisi tanaman',
        'membantu kegiatan panen dan pascapanen',
        'menerapkan GAP (Good Agricultural Practices)'
      ],
      konteksNarasi: 'Kegiatan PKL difokuskan pada penerapan ilmu agribisnis tanaman pangan dan hortikultura secara praktis, mencakup seluruh proses budidaya mulai dari persiapan lahan hingga pascapanen.',
      formatCaption: 'Gambar dokumentasi kegiatan budidaya tanaman',
      aiHint: 'Gunakan terminologi pertanian yang tepat. Sebutkan nama tanaman, kondisi, dan tahapan budidaya yang terlihat secara akurat.'
    },

    'OTKP': {
      id: 'OTKP',
      nama: 'Otomatisasi dan Tata Kelola Perkantoran',
      singkatan: 'OTKP',
      kelompok: 'Bisnis dan Manajemen',
      bidang: 'Administrasi & Manajemen Perkantoran',
      terminologi: [
        'administrasi perkantoran', 'surat menyurat', 'pengarsipan dokumen', 'notulen rapat',
        'manajemen agenda', 'resepsionis', 'korespondensi bisnis', 'pengolah kata',
        'spreadsheet', 'presentasi', 'tata naskah dinas', 'filling system',
        'komunikasi bisnis', 'etika profesi', 'otomasi kantor', 'e-filing'
      ],
      kegiatanUmum: [
        'membantu pengelolaan administrasi dan surat menyurat',
        'melakukan pengarsipan dan pengelolaan dokumen kantor',
        'membantu pelayanan tamu dan komunikasi kantor',
        'menyusun notulen rapat dan laporan kegiatan',
        'mengoperasikan peralatan kantor dan perangkat lunak office',
        'membantu pengolahan data dan pembuatan laporan',
        'melayani dan mendistribusikan dokumen internal/eksternal'
      ],
      konteksNarasi: 'Kegiatan PKL difokuskan pada penerapan keterampilan administrasi dan tata kelola perkantoran modern, mencakup manajemen dokumen, korespondensi bisnis, pelayanan kantor, dan pengoperasian peralatan perkantoran.',
      formatCaption: 'Gambar dokumentasi kegiatan administrasi dan tata kelola kantor',
      aiHint: 'Gunakan terminologi administrasi perkantoran yang tepat. Jelaskan kegiatan atau dokumen yang terlihat secara akurat dan formal.'
    },

    'AKL': {
      id: 'AKL',
      nama: 'Akuntansi dan Keuangan Lembaga',
      singkatan: 'AKL',
      kelompok: 'Bisnis dan Manajemen',
      bidang: 'Akuntansi & Keuangan',
      terminologi: [
        'jurnal akuntansi', 'buku besar', 'neraca', 'laporan laba rugi', 'arus kas',
        'rekonsiliasi bank', 'faktur', 'nota', 'pembukuan', 'pajak', 'SPT',
        'aplikasi akuntansi', 'petty cash', 'piutang', 'hutang', 'aset',
        'debit kredit', 'siklus akuntansi', 'audit internal'
      ],
      kegiatanUmum: [
        'membantu pencatatan transaksi keuangan harian',
        'melakukan pengisian jurnal dan buku besar',
        'membantu pembuatan laporan keuangan',
        'membantu rekonsiliasi kas dan bank',
        'mengoperasikan perangkat lunak akuntansi',
        'membantu pengarsipan dokumen keuangan',
        'mendokumentasikan proses pencatatan keuangan'
      ],
      konteksNarasi: 'Kegiatan PKL difokuskan pada penerapan ilmu akuntansi dan keuangan di lingkungan kerja nyata, mencakup pencatatan transaksi, penyusunan laporan keuangan, serta pengelolaan dokumen keuangan sesuai standar akuntansi yang berlaku.',
      formatCaption: 'Gambar dokumentasi kegiatan pencatatan/pelaporan keuangan',
      aiHint: 'Gunakan terminologi akuntansi yang tepat. Jelaskan dokumen atau proses keuangan yang terlihat secara akurat.'
    },

    'BDP': {
      id: 'BDP',
      nama: 'Bisnis Daring dan Pemasaran',
      singkatan: 'BDP',
      kelompok: 'Bisnis dan Manajemen',
      bidang: 'Pemasaran & E-Commerce',
      terminologi: [
        'pemasaran digital', 'media sosial', 'e-commerce', 'marketplace', 'konten kreatif',
        'copywriting', 'SEO', 'iklan digital', 'analitik web', 'manajemen produk',
        'layanan pelanggan', 'CRM', 'strategi promosi', 'packaging', 'fulfillment',
        'transaksi online', 'ulasan produk', 'brand awareness'
      ],
      kegiatanUmum: [
        'membantu pengelolaan akun marketplace dan media sosial perusahaan',
        'membuat dan mengedit konten pemasaran digital',
        'membantu pelayanan pelanggan online (chat, email)',
        'membantu proses penjualan dan fulfillment produk',
        'mendokumentasikan kegiatan promosi dan pemasaran',
        'membantu analisis data penjualan dan trafik',
        'melakukan pengepakan dan pengiriman produk'
      ],
      konteksNarasi: 'Kegiatan PKL difokuskan pada penerapan ilmu pemasaran digital dan bisnis daring, mencakup pengelolaan marketplace, media sosial, pelayanan pelanggan, serta kegiatan promosi produk secara online maupun offline.',
      formatCaption: 'Gambar dokumentasi kegiatan pemasaran dan bisnis daring',
      aiHint: 'Gunakan terminologi pemasaran dan e-commerce yang tepat. Jelaskan platform, produk, atau aktivitas promosi yang terlihat secara akurat.'
    },

    'PHT': {
      id: 'PHT',
      nama: 'Perhotelan',
      singkatan: 'PHT',
      kelompok: 'Pariwisata',
      bidang: 'Perhotelan & Pariwisata',
      terminologi: [
        'housekeeping', 'front office', 'check-in/check-out', 'reservasi', 'concierge',
        'F&B (Food & Beverage)', 'room service', 'tata graha', 'standar SOP',
        'grooming', 'etika pelayanan', 'PMS hotel', 'rate kamar', 'occupancy',
        'turndown service', 'laundry', 'bed making', 'amenities'
      ],
      kegiatanUmum: [
        'membantu operasional departemen housekeeping/front office',
        'melakukan pembersihan dan perawatan kamar tamu',
        'membantu pelayanan check-in dan check-out tamu',
        'membantu pelayanan F&B (restoran/room service)',
        'mendokumentasikan standar operasional prosedur',
        'melakukan grooming dan pelayanan sesuai standar hotel',
        'membantu pengelolaan reservasi dan informasi tamu'
      ],
      konteksNarasi: 'Kegiatan PKL difokuskan pada penerapan keterampilan perhotelan di lingkungan industri hospitality, mencakup pelayanan tamu, pengelolaan kamar, operasional departemen hotel, serta penerapan standar layanan profesional.',
      formatCaption: 'Gambar dokumentasi kegiatan operasional hotel',
      aiHint: 'Gunakan terminologi perhotelan dan hospitality yang tepat. Deskripsikan kegiatan pelayanan atau fasilitas hotel yang terlihat.'
    },

    'KUL': {
      id: 'KUL',
      nama: 'Kuliner',
      singkatan: 'KUL',
      kelompok: 'Pariwisata',
      bidang: 'Kuliner & Tata Boga',
      terminologi: [
        'pengolahan makanan', 'mise en place', 'teknik memasak', 'pastry & bakery',
        'plating', 'higiene pangan', 'HACCP', 'food cost', 'resep standar',
        'peralatan dapur', 'bumbu dan rempah', 'garnis', 'menu engineering',
        'dapur produksi', 'cold kitchen', 'hot kitchen', 'pastry section'
      ],
      kegiatanUmum: [
        'membantu pengolahan dan penyajian makanan di dapur produksi',
        'melakukan mise en place sebelum kegiatan memasak',
        'membantu pembuatan pastry, bakery, atau masakan utama',
        'menerapkan standar higiene dan sanitasi dapur',
        'mendokumentasikan resep dan proses produksi makanan',
        'membantu pelayanan makanan dan minuman kepada tamu',
        'membantu pengelolaan bahan baku dan food cost'
      ],
      konteksNarasi: 'Kegiatan PKL difokuskan pada penerapan keterampilan kuliner di lingkungan dapur profesional, mencakup pengolahan bahan makanan, teknik memasak, penyajian, serta penerapan standar higiene dan keselamatan kerja.',
      formatCaption: 'Gambar dokumentasi kegiatan pengolahan/penyajian makanan',
      aiHint: 'Gunakan terminologi kuliner yang tepat. Jelaskan bahan, teknik memasak, atau proses penyajian yang terlihat.'
    },

    'TKRO': {
      id: 'TKRO',
      nama: 'Teknik Kendaraan Ringan Otomotif',
      singkatan: 'TKRO',
      kelompok: 'Teknik Otomotif',
      bidang: 'Teknik Otomotif',
      alias: 'TKR' // alias ke TKR
    }
  };

  // ==================== ALIAS & MAPPING ====================
  // Mapping nama panjang/variasi ke kode jurusan
  const ALIAS_MAP = {
    'teknik komputer jaringan': 'TKJ',
    'teknik komputer dan jaringan': 'TKJ',
    'rekayasa perangkat lunak': 'RPL',
    'multimedia': 'MM',
    'teknik instalasi tenaga listrik': 'TITL',
    'teknik dan bisnis sepeda motor': 'TBSM',
    'teknik kendaraan ringan': 'TKR',
    'teknik kendaraan ringan otomotif': 'TKR',
    'desain permodelan dan informasi bangunan': 'DPIB',
    'agribisnis pengolahan hasil pertanian': 'APHP',
    'agribisnis tanaman pangan dan hortikultura': 'ATPH',
    'otomatisasi dan tata kelola perkantoran': 'OTKP',
    'akuntansi dan keuangan lembaga': 'AKL',
    'akuntansi': 'AKL',
    'bisnis daring dan pemasaran': 'BDP',
    'pemasaran': 'BDP',
    'perhotelan': 'PHT',
    'kuliner': 'KUL',
    'tata boga': 'KUL',
  };

  // ==================== PUBLIC METHODS ====================

  /**
   * Dapatkan data template berdasarkan nama/kode jurusan (case-insensitive).
   * @param {string} jurusanInput - Nama jurusan atau kode (misal: 'TKJ', 'Teknik Komputer Jaringan')
   * @returns {object|null} Data template jurusan atau null jika tidak ditemukan.
   */
  function get(jurusanInput) {
    if (!jurusanInput) return null;
    const normalized = String(jurusanInput).trim().toUpperCase();

    // Coba match kode langsung
    if (DATA[normalized]) {
      const d = DATA[normalized];
      if (d.alias && DATA[d.alias]) return DATA[d.alias]; // resolve alias
      return d;
    }

    // Coba match via alias map (lowercase)
    const lc = jurusanInput.trim().toLowerCase();
    const aliasCode = ALIAS_MAP[lc];
    if (aliasCode && DATA[aliasCode]) return DATA[aliasCode];

    // Coba partial match pada nama jurusan
    const lowerInput = lc;
    for (const [code, tmpl] of Object.entries(DATA)) {
      if (!tmpl.nama) continue;
      if (tmpl.nama.toLowerCase().includes(lowerInput) || lowerInput.includes(tmpl.singkatan.toLowerCase())) {
        if (tmpl.alias && DATA[tmpl.alias]) return DATA[tmpl.alias];
        return tmpl;
      }
    }

    return null;
  }

  /**
   * Dapatkan daftar semua jurusan (untuk dropdown / pilihan).
   * @returns {Array} Array of {id, nama, singkatan, kelompok}
   */
  function list() {
    return Object.values(DATA)
      .filter(d => !d.alias) // jangan tampilkan alias
      .map(({ id, nama, singkatan, kelompok, bidang }) => ({ id, nama, singkatan, kelompok, bidang }))
      .sort((a, b) => a.kelompok.localeCompare(b.kelompok) || a.nama.localeCompare(b.nama));
  }

  /**
   * Buat ringkasan konteks jurusan untuk prompt AI.
   * @param {string} jurusanInput
   * @returns {string} Teks konteks jurusan untuk prompt
   */
  function buildAiContext(jurusanInput) {
    const tmpl = get(jurusanInput);
    if (!tmpl) return '';
    return [
      `Jurusan: ${tmpl.nama} (${tmpl.singkatan}) — Bidang: ${tmpl.bidang}`,
      `Terminologi khas: ${tmpl.terminologi.slice(0, 10).join(', ')}`,
      `Konteks kegiatan: ${tmpl.konteksNarasi}`,
      tmpl.aiHint ? `Panduan AI: ${tmpl.aiHint}` : ''
    ].filter(Boolean).join('\n');
  }

  /**
   * Dapatkan terminologi khas jurusan sebagai string.
   * @param {string} jurusanInput
   * @returns {string}
   */
  function getTerminologi(jurusanInput) {
    const tmpl = get(jurusanInput);
    return tmpl ? tmpl.terminologi.join(', ') : '';
  }

  /**
   * Dapatkan contoh kegiatan PKL untuk jurusan.
   * @param {string} jurusanInput
   * @returns {string[]}
   */
  function getKegiatanContoh(jurusanInput) {
    const tmpl = get(jurusanInput);
    return tmpl ? tmpl.kegiatanUmum : [];
  }

  /**
   * Dapatkan format caption foto untuk jurusan.
   * @param {string} jurusanInput
   * @returns {string}
   */
  function getCaptionFormat(jurusanInput) {
    const tmpl = get(jurusanInput);
    return tmpl ? tmpl.formatCaption : 'Gambar dokumentasi kegiatan PKL';
  }

  /**
   * Cek apakah jurusan dikenali sistem.
   * @param {string} jurusanInput
   * @returns {boolean}
   */
  function isKnown(jurusanInput) {
    return get(jurusanInput) !== null;
  }

  return { get, list, buildAiContext, getTerminologi, getKegiatanContoh, getCaptionFormat, isKnown };
})();

// Expose globally
if (typeof window !== 'undefined') window.JURUSAN_TEMPLATES = JURUSAN_TEMPLATES;
if (typeof module !== 'undefined') module.exports = JURUSAN_TEMPLATES;
