/**
 * JokiLaporan.id — LocalStorage Database (db.js)
 * Architecture: School -> Department -> Work Category -> Activity Type -> Dynamic Questions
 * Centralized Single Source of Truth for Templates & Formatting Rules
 */

const DB = (() => {
  const S = (typeof APP !== 'undefined' && APP.storage) ? APP.storage : {
    get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
    remove: (k) => localStorage.removeItem(k)
  };

  const KEYS = {
    schools: 'joki_db_schools',
    departments: 'joki_db_departments',
    workCategories: 'joki_db_work_categories',
    activityTypes: 'joki_db_activity_types',
    activityQuestions: 'joki_db_activity_questions',
    templates: 'joki_db_templates',
    sections: 'joki_db_sections',
    questions: 'joki_db_questions',
    qOptions: 'joki_db_question_options',
    contentTemplates: 'joki_db_content_templates',
    formattingRules: 'joki_db_formatting_rules',
    plans: 'joki_db_plans',
    seeded: 'joki_db_seeded',
    seedVersion: 'joki_db_seeded_v6'
  };

  // ==================== SEED DATA ====================
  const SEED = {
    schools: [
      { id: 'sch_1', name: 'SMK Negeri 1 Bandung', address: 'Jl. Wastukancana No. 3, Bandung', city: 'Bandung', province: 'Jawa Barat', active: true },
      { id: 'sch_2', name: 'SMK Negeri 2 Jakarta', address: 'Jl. Hayam Wuruk No. 18, Jakarta Pusat', city: 'Jakarta', province: 'DKI Jakarta', active: true },
      { id: 'sch_3', name: 'SMK Telkom Malang', address: 'Jl. Danau Ranau Sawojajar, Malang', city: 'Malang', province: 'Jawa Timur', active: true },
      { id: 'sch_4', name: 'SMK Muhammadiyah 1 Surabaya', address: 'Jl. Kapasan No. 36, Surabaya', city: 'Surabaya', province: 'Jawa Timur', active: true },
      { id: 'sch_pracimantoro', name: 'SMK Negeri 1 Pracimantoro', address: 'Jl. Raya Pracimantoro - Giritontro KM. 1', city: 'Wonogiri', province: 'Jawa Tengah', active: true },
      { id: 'sch_custom', name: 'Sekolah Lainnya', address: '', city: '', province: '', active: true }
    ],

    departments: [
      // Pracimantoro
      { id: 'dep_tkj_p', schoolId: 'sch_pracimantoro', name: 'Teknik Komputer dan Jaringan', shortName: 'TKJ', templateId: 'tpl_tkj', coverColor: 'Biru Muda', coverBg: '#dbeafe', coverBorder: '#93c5fd', active: true },
      { id: 'dep_rpl_p', schoolId: 'sch_pracimantoro', name: 'Rekayasa Perangkat Lunak', shortName: 'RPL', templateId: 'tpl_rpl', coverColor: 'Biru Muda', coverBg: '#dbeafe', coverBorder: '#93c5fd', active: true },
      { id: 'dep_akl_p', schoolId: 'sch_pracimantoro', name: 'Akuntansi dan Keuangan Lembaga', shortName: 'AKL', templateId: 'tpl_akl', coverColor: 'Kuning Muda', coverBg: '#fef9c3', coverBorder: '#fde047', active: true },
      { id: 'dep_hotel_p', schoolId: 'sch_pracimantoro', name: 'Perhotelan', shortName: 'HTL', templateId: 'tpl_hotel', coverColor: 'Merah Muda', coverBg: '#fce7f3', coverBorder: '#f472b6', active: true },
      { id: 'dep_kuliner_p', schoolId: 'sch_pracimantoro', name: 'Kuliner', shortName: 'KLR', templateId: 'tpl_kuliner', coverColor: 'Hijau Muda', coverBg: '#dcfce7', coverBorder: '#86efac', active: true },
      // Bandung
      { id: 'dep_tkj_1', schoolId: 'sch_1', name: 'Teknik Komputer dan Jaringan', shortName: 'TKJ', templateId: 'tpl_tkj', active: true },
      { id: 'dep_rpl_1', schoolId: 'sch_1', name: 'Rekayasa Perangkat Lunak', shortName: 'RPL', templateId: 'tpl_rpl', active: true },
      { id: 'dep_mm_1', schoolId: 'sch_1', name: 'Multimedia', shortName: 'MM', templateId: 'tpl_mm', active: true },
      { id: 'dep_akl_1', schoolId: 'sch_1', name: 'Akuntansi dan Keuangan Lembaga', shortName: 'AKL', templateId: 'tpl_akl', active: true },
      { id: 'dep_dkv_1', schoolId: 'sch_1', name: 'Desain Komunikasi Visual', shortName: 'DKV', templateId: 'tpl_dkv', active: true },
      // Jakarta
      { id: 'dep_tkj_2', schoolId: 'sch_2', name: 'Teknik Komputer dan Jaringan', shortName: 'TKJ', templateId: 'tpl_tkj', active: true },
      { id: 'dep_rpl_2', schoolId: 'sch_2', name: 'Rekayasa Perangkat Lunak', shortName: 'RPL', templateId: 'tpl_rpl', active: true },
      { id: 'dep_mplb_2', schoolId: 'sch_2', name: 'Manajemen Perkantoran dan Layanan Bisnis', shortName: 'MPLB', templateId: 'tpl_mplb', active: true },
      // Malang
      { id: 'dep_tkj_3', schoolId: 'sch_3', name: 'Teknik Komputer dan Jaringan', shortName: 'TKJ', templateId: 'tpl_tkj', active: true },
      { id: 'dep_rpl_3', schoolId: 'sch_3', name: 'Rekayasa Perangkat Lunak', shortName: 'RPL', templateId: 'tpl_rpl', active: true },
      // Surabaya
      { id: 'dep_tkj_4', schoolId: 'sch_4', name: 'Teknik Komputer dan Jaringan', shortName: 'TKJ', templateId: 'tpl_tkj', active: true },
      { id: 'dep_akl_4', schoolId: 'sch_4', name: 'Akuntansi dan Keuangan Lembaga', shortName: 'AKL', templateId: 'tpl_akl', active: true },
      // Custom school - generic
      { id: 'dep_generic', schoolId: 'sch_custom', name: 'Jurusan Lainnya', shortName: 'UMUM', templateId: 'tpl_generic', active: true }
    ],

    // ==================== WORK CATEGORIES (Bidang PKL / Bidang Usaha Industri) ====================
    workCategories: [
      // TKJ
      { id: 'wc_tkj_servis', departmentType: 'TKJ', name: 'Servis Laptop & Komputer', description: 'Reparasi hardware, instalasi OS, pembersihan, dan upgrade komponen' },
      { id: 'wc_tkj_jaringan', departmentType: 'TKJ', name: 'Jaringan Komputer & WiFi', description: 'Pemasangan kabel LAN, setting router, access point, dan hotspot' },
      { id: 'wc_tkj_cctv', departmentType: 'TKJ', name: 'Sistem Keamanan & CCTV', description: 'Instalasi kamera CCTV analog/IP, konfigurasi DVR/NVR, dan monitoring' },
      { id: 'wc_tkj_isp', departmentType: 'TKJ', name: 'ISP & Fiber Optic / Mikrotik', description: 'Splicing fiber optic, konfigurasi Mikrotik routerboard, dan maintenance jaringan' },
      { id: 'wc_tkj_maintenance', departmentType: 'TKJ', name: 'IT Support & Maintenance', description: 'Pemeliharaan rutin lab komputer, troubleshooting printer, dan periferal' },

      // KULINER
      { id: 'wc_klr_hotel', departmentType: 'KLR', name: 'Hotel & Resort (Kitchen / Pastry)', description: 'Operasional dapur komersial, persiapan bahan baku, dan pengolahan hidangan hotel' },
      { id: 'wc_klr_resto', departmentType: 'KLR', name: 'Restoran & Rumah Makan', description: 'Pengolahan aneka hidangan nusantara/internasional, plating, dan pelayanan' },
      { id: 'wc_klr_bakery', departmentType: 'KLR', name: 'Bakery & Toko Roti / Pastry', description: 'Produksi aneka roti, pastry, cookies, cake, dan teknik baking' },
      { id: 'wc_klr_cafe', departmentType: 'KLR', name: 'Café & Beverage', description: 'Pembuatan minuman kopi, mocktail, snack, dan standar pelayanan café' },
      { id: 'wc_klr_catering', departmentType: 'KLR', name: 'Catering & Jasa Boga', description: 'Pengolahan makanan skala besar, buffet, dan pengemasan bento' },

      // AKL
      { id: 'wc_akl_kantor', departmentType: 'AKL', name: 'Perusahaan / Korporasi', description: 'Pencatatan pembukuan, rekonsiliasi kas/bank, dan administrasi keuangan kantor' },
      { id: 'wc_akl_toko', departmentType: 'AKL', name: 'Toko / Minimarket / Retail', description: 'Pencatatan transaksi kasir, input nota penjualan, dan stock opname barang' },
      { id: 'wc_akl_koperasi', departmentType: 'AKL', name: 'Koperasi & Lembaga Keuangan', description: 'Administrasi simpan pinjam, pembukuan jurnal, dan laporan neraca' },
      { id: 'wc_akl_instansi', departmentType: 'AKL', name: 'Instansi Pemerintah / Dinas', description: 'Pengelolaan berkas SPJ, verifikasi bukti kas, dan inventarisasi aset' },

      // RPL
      { id: 'wc_rpl_web', departmentType: 'RPL', name: 'Web Development', description: 'Pengembangan website, slicing UI, penulisan backend API, dan database' },
      { id: 'wc_rpl_mobile', departmentType: 'RPL', name: 'Mobile App Development', description: 'Pembuatan aplikasi Android/iOS, integrasi REST API, dan testing' },
      { id: 'wc_rpl_desktop', departmentType: 'RPL', name: 'Desktop & Database Management', description: 'Pengembangan software kasir/inventori desktop dan administrasi SQL' },
      { id: 'wc_rpl_qa', departmentType: 'RPL', name: 'Software Testing & IT Support', description: 'Pengujian fitur aplikasi, quality assurance, pelaporan bug, dan dokumentasi' },

      // MM (Multimedia)
      { id: 'wc_mm_video', departmentType: 'MM', name: 'Produksi Video & Videografi', description: 'Shooting video, liputan event, company profile, dan konten video promosi' },
      { id: 'wc_mm_editing', departmentType: 'MM', name: 'Editing Video & Audio Mixing', description: 'Penyuntingan klip, transisi, audio dubbing, color grading, dan rendering' },
      { id: 'wc_mm_animasi', departmentType: 'MM', name: 'Animasi & Motion Graphics', description: 'Pembuatan bumper video, animasi teks 2D, animasi grafis, dan efek visual' },
      { id: 'wc_mm_foto', departmentType: 'MM', name: 'Fotografi Studio & Komersial', description: 'Pemotretan produk katalog, tata lampu studio, dan retouching foto' },

      // DKV (Desain Komunikasi Visual)
      { id: 'wc_dkv_branding', departmentType: 'DKV', name: 'Branding & Identitas Visual', description: 'Perancangan logo korporat, filosofi bentuk, brand guideline, dan stationery' },
      { id: 'wc_dkv_cetak', departmentType: 'DKV', name: 'Desain Grafis Media Cetak & Percetakan', description: 'Desain banner, brosur, pamflet, poster, baliho, dan standarisasi offset cetak' },
      { id: 'wc_dkv_digital', departmentType: 'DKV', name: 'Desain Konten Digital & Sosial Media', description: 'Perancangan feed dan story Instagram, banner web iklan, dan aset visual' },
      { id: 'wc_dkv_packaging', departmentType: 'DKV', name: 'Desain Kemasan & Label Produk', description: 'Perancangan jaring-jaring kardus kemasan, label stiker, dan mockup 3D' },

      // MPLB (Manajemen Perkantoran dan Layanan Bisnis)
      { id: 'wc_mplb_surat', departmentType: 'MPLB', name: 'Administrasi Persuratan & Korespondensi', description: 'Pengelolaan surat masuk dan keluar, pembuatan disposisi, dan drafting surat resmi' },
      { id: 'wc_mplb_arsip', departmentType: 'MPLB', name: 'Kearsipan & Filing Sistem', description: 'Pengelompokan arsip sistem abjad/nomor, penyusunan ordner, dan arsip digital' },
      { id: 'wc_mplb_pelayanan', departmentType: 'MPLB', name: 'Pelayanan Tamu & Resepsionis', description: 'Penerimaan tamu dinas, pencatatan buku tamu, dan etika komunikasi telepon PABX' },
      { id: 'wc_mplb_rapat', departmentType: 'MPLB', name: 'Pengelolaan Agenda & Rapat Kerja', description: 'Penyusunan jadwal kegiatan pimpinan, persiapan ruang rapat, dan notulensi' },

      // HTL (Perhotelan)
      { id: 'wc_htl_housekeeping', departmentType: 'HTL', name: 'Housekeeping & Tata Graha', description: 'Pembersihan kamar hotel, prosedur making bed standar bintang, dan kebersihan area' },
      { id: 'wc_htl_frontoffice', departmentType: 'HTL', name: 'Front Office & Pelayanan Tamu', description: 'Prosedur check-in/check-out, penanganan reservasi, informasi fasilitas, dan keycard' },
      { id: 'wc_htl_laundry', departmentType: 'HTL', name: 'Laundry & Pengelolaan Linen', description: 'Pencucian, flatwork ironer, pelipatan linen kamar, dan distribusi seragam staf' },
      { id: 'wc_htl_fb', departmentType: 'HTL', name: 'Food & Beverage Service', description: 'Penataan meja makan restoran, table manner, pelayanan jamuan tamu, dan room service' },

      // UMUM
      { id: 'wc_gen_admin', departmentType: 'UMUM', name: 'Administrasi & Pelayanan', description: 'Pengarsipan dokumen, pelayanan pelanggan, dan operasional kerja' }
    ],

    // ==================== ACTIVITY TYPES (Jenis Kegiatan PKL) ====================
    activityTypes: [
      // TKJ Activity Types
      { id: 'at_tkj_cctv', departmentType: 'TKJ', name: 'Instalasi & Setting CCTV', icon: 'camera', description: 'Pemasangan kamera, penarikan kabel, setting DVR/NVR, pengujian sudut pandang' },
      { id: 'at_tkj_wifi', departmentType: 'TKJ', name: 'Setting Jaringan & WiFi', icon: 'wifi', description: 'Konfigurasi router, SSID, password, DHCP pool, dan uji jangkauan sinyal' },
      { id: 'at_tkj_laptop', departmentType: 'TKJ', name: 'Servis Laptop', icon: 'laptop', description: 'Pemeriksaan keluhan, pembersihan thermal paste, ganti hardware, running test' },
      { id: 'at_tkj_pc', departmentType: 'TKJ', name: 'Servis / Rakit Komputer PC', icon: 'monitor', description: 'Perakitan PC, diagnosa motherboard/PSU/RAM, instalasi OS dan software' },
      { id: 'at_tkj_mikrotik', departmentType: 'TKJ', name: 'Konfigurasi Mikrotik Router', icon: 'server', description: 'Setup IP address, firewall NAT, DHCP server, queue bandwidth limiter' },
      { id: 'at_tkj_fo', departmentType: 'TKJ', name: 'Penyambungan Fiber Optic (Splicing)', icon: 'zap', description: 'Pengupasan core, cleaving sudut presisi, splicing, uji redaman OPM/OTDR' },
      { id: 'at_tkj_lan', departmentType: 'TKJ', name: 'Instalasi Kabel LAN & Crimping', icon: 'git-commit', description: 'Penarikan kabel UTP, crimping RJ45 standar T568B, testing LAN tester' },

      // KULINER Activity Types
      { id: 'at_klr_kitchen', departmentType: 'KLR', name: 'Kitchen Hotel / Masakan Utama', icon: 'flame', description: 'Pengolahan hidangan utama, teknik saute/grill/boil, kontrol rasa dan higienitas' },
      { id: 'at_klr_bakery', departmentType: 'KLR', name: 'Produksi Bakery & Roti', icon: 'pie-chart', description: 'Penimbangan bahan, mixing kalis elastis, proofing, pemanggangan suhu terukur' },
      { id: 'at_klr_prep', departmentType: 'KLR', name: 'Mise en Place (Persiapan Bahan)', icon: 'scissors', description: 'Pembersihan bahan mentah, teknik pemotongan presisi, penataan wadah kerja' },
      { id: 'at_klr_beverage', departmentType: 'KLR', name: 'Pembuatan Minuman / Barista', icon: 'coffee', description: 'Ekstraksi kopi espresso, peracikan mocktail/minuman segar, sanitasi bar' },
      { id: 'at_klr_plating', departmentType: 'KLR', name: 'Plating & Penyajian Makanan', icon: 'eye', description: 'Pemberian garnish, penataan estetika piring saji, standar temperatur saji' },

      // AKL Activity Types
      { id: 'at_akl_toko', departmentType: 'AKL', name: 'Transaksi Kasir & Toko', icon: 'shopping-cart', description: 'Pelayanan kasir, pencatatan struk, rekapitulasi kas masuk, dan closing kasir' },
      { id: 'at_akl_jurnal', departmentType: 'AKL', name: 'Pencatatan Jurnal & Transaksi', icon: 'file-text', description: 'Verifikasi bukti transaksi, pencatatan jurnal umum berpasangan, posting buku besar' },
      { id: 'at_akl_stok', departmentType: 'AKL', name: 'Pencatatan Stok & Stock Opname', icon: 'box', description: 'Pencatatan kartu stok gudang, perhitungan fisik barang, pelaporan selisih persediaan' },
      { id: 'at_akl_faktur', departmentType: 'AKL', name: 'Pembuatan Faktur & Dokumen Pajak', icon: 'clipboard', description: 'Penyusunan invoice penjualan, nota kredit, surat jalan, dan pengarsipan faktur' },
      { id: 'at_akl_software', departmentType: 'AKL', name: 'Input Software Akuntansi / Excel', icon: 'table', description: 'Input data master ke aplikasi Accurate/MYOB/Spreadsheet, pembuatan neraca saldo' },

      // RPL Activity Types
      { id: 'at_rpl_web', departmentType: 'RPL', name: 'Pengembangan Aplikasi Web', icon: 'globe', description: 'Slicing antarmuka responsive, penulisan logika backend, pembuatan endpoint' },
      { id: 'at_rpl_database', departmentType: 'RPL', name: 'Perancangan & Query Database', icon: 'database', description: 'Pembuatan tabel, normalisasi relasi, query SELECT/INSERT/UPDATE, backup data' },
      { id: 'at_rpl_mobile', departmentType: 'RPL', name: 'Pengembangan Aplikasi Mobile', icon: 'smartphone', description: 'Perancangan layar aplikasi, integrasi REST API, navigasi antar komponen' },
      { id: 'at_rpl_testing', departmentType: 'RPL', name: 'Software Testing & Debugging', icon: 'check-square', description: 'Uji fungsionalitas fitur, identifikasi bug/error console, perbaikan skrip program' },

      // MM Activity Types
      { id: 'at_mm_video', departmentType: 'MM', name: 'Shooting & Editing Video', icon: 'video', description: 'Pengambilan gambar, penyusunan timeline, cutting, color grading, dan ekspor Premiere Pro' },
      { id: 'at_mm_foto', departmentType: 'MM', name: 'Pemotretan & Retouching Foto', icon: 'camera', description: 'Setup lampu studio, pengambilan foto produk/model, dan olah digital di Photoshop' },
      { id: 'at_mm_motion', departmentType: 'MM', name: 'Pembuatan Motion Graphic & Intro', icon: 'film', description: 'Pemberian animasi keyframe grafis, penambahan sound effects, dan rendering After Effects' },

      // DKV Activity Types
      { id: 'at_dkv_logo', departmentType: 'DKV', name: 'Perancangan Desain Logo & Brand', icon: 'pen-tool', description: 'Sketsa konsep logo, digitalisasi vektor Illustrator, dan pemilihan palet warna korporat' },
      { id: 'at_dkv_cetak', departmentType: 'DKV', name: 'Desain Banner, Brosur & Media Promosi', icon: 'layout', description: 'Pengaturan tata letak, tipografi, format warna CMYK, dan persiapan file siap cetak' },
      { id: 'at_dkv_packaging', departmentType: 'DKV', name: 'Desain Kemasan & Label Produk', icon: 'package', description: 'Pembuatan pola jaring-jaring kemasan, penempatan label komposisi, dan visualisasi 3D' },

      // MPLB Activity Types
      { id: 'at_mplb_surat', departmentType: 'MPLB', name: 'Pengelolaan Surat Masuk & Keluar', icon: 'mail', description: 'Penerimaan surat, verifikasi, pencatatan buku agenda, pembuatan lembar disposisi' },
      { id: 'at_mplb_arsip', departmentType: 'MPLB', name: 'Penyusunan & Digitalisasi Arsip', icon: 'folder', description: 'Pemberian kode klasifikasi berkas, penyimpanan ordner, dan pemindaian (scan) ke PDF' },
      { id: 'at_mplb_tamu', departmentType: 'MPLB', name: 'Pelayanan Tamu & Telepon Kantor', icon: 'phone-call', description: 'Penerimaan tamu di front desk, pengisian buku tamu, dan sambungan telepon kantor' },
      { id: 'at_mplb_notula', departmentType: 'MPLB', name: 'Administrasi & Notulensi Rapat', icon: 'clipboard', description: 'Penyusunan daftar hadir rapat dinas, pencatatan jalannya rapat, dan pengetikan notulen' },

      // HTL Activity Types
      { id: 'at_htl_makingbed', departmentType: 'HTL', name: 'Pembersihan Kamar & Making Bed', icon: 'home', description: 'Pembersihan ruang kamar, penggantian linen, making bed standar 3 sheet/duvet' },
      { id: 'at_htl_bathroom', departmentType: 'HTL', name: 'Pembersihan & Sanitasi Kamar Mandi', icon: 'droplet', description: 'Pembersihan bathup/toilet/wastafel dengan chemical standar, pengeringan, dan restocking amenities' },
      { id: 'at_htl_checkin', departmentType: 'HTL', name: 'Pelayanan Front Desk & Check-in', icon: 'user-check', description: 'Registrasi identitas tamu, konfirmasi pesanan kamar, pencetakan keycard, dan penjelasan fasilitas' },
      { id: 'at_htl_fbserve', departmentType: 'HTL', name: 'Pelayanan Restoran (F&B Service)', icon: 'coffee', description: 'Penyambutan tamu di restoran hotel, pelayanan pesanan makanan/minuman, dan clear-up meja' },

      // UMUM Activity Types
      { id: 'at_gen_admin', departmentType: 'UMUM', name: 'Administrasi & Arsip Berkas', icon: 'archive', description: 'Penyusunan surat masuk/keluar, pengarsipan folder fisik/digital, rekapitulasi data' },
      { id: 'at_gen_operasional', departmentType: 'UMUM', name: 'Kegiatan Operasional Lapangan', icon: 'activity', description: 'Pelaksanaan tugas harian sesuai SOP, briefing kerja, dan pelaporan hasil kerja' }
    ],

    // ==================== ACTIVITY SPECIFIC QUESTIONS ====================
    // Pertanyaan khusus yang muncul otomatis saat Activity Type dipilih!
    activityQuestions: [
      // CCTV QUESTIONS
      { id: 'aq_cctv_1', activityTypeId: 'at_tkj_cctv', key: 'jenisKamera', label: 'Jenis Kamera CCTV', type: 'select', required: true, order: 1, options: ['IP Camera (Network)', 'Analog HD (TVI/AHD/CVI)', 'Wireless / WiFi Camera', 'PTZ (Pan-Tilt-Zoom) Camera'] },
      { id: 'aq_cctv_2', activityTypeId: 'at_tkj_cctv', key: 'dvrNvr', label: 'Merk & Tipe DVR / NVR', type: 'text', placeholder: 'Contoh: Hikvision DS-7204HQHI, Dahua NVR4108', required: true, order: 2 },
      { id: 'aq_cctv_3', activityTypeId: 'at_tkj_cctv', key: 'kabel', label: 'Jenis Kabel yang Digunakan', type: 'select', required: true, order: 3, options: ['Kabel UTP Cat 6 (dengan Balun/PoE)', 'Kabel Coaxial RG59 + Power', 'Kabel UTP Cat 5e', 'Koneksi Nirkabel (Wireless)'] },
      { id: 'aq_cctv_4', activityTypeId: 'at_tkj_cctv', key: 'jumlahKamera', label: 'Jumlah Unit Kamera Dipasang', type: 'text', placeholder: 'Contoh: 4 unit indoor, 2 unit outdoor', required: true, order: 4 },
      { id: 'aq_cctv_5', activityTypeId: 'at_tkj_cctv', key: 'alatPemasangan', label: 'Alat Pemasangan yang Dipakai', type: 'text', placeholder: 'Contoh: Tang crimping, bor listrik, tangga, tester kabel, obeng presisi', required: true, order: 5 },
      { id: 'aq_cctv_6', activityTypeId: 'at_tkj_cctv', key: 'langkahPemasangan', label: 'Langkah Pemasangan & Penarikan Kabel', type: 'textarea', placeholder: 'Jelaskan tahapan penarikan kabel, crimping konektor BNC/RJ45, dan pemasangan bracket kamera...', required: true, order: 6 },
      { id: 'aq_cctv_7', activityTypeId: 'at_tkj_cctv', key: 'konfigurasi', label: 'Konfigurasi DVR/NVR & Jaringan', type: 'textarea', placeholder: 'Pengaturan resolusi, format harddisk, setting IP address, dan konfigurasi live view...', required: true, order: 7 },
      { id: 'aq_cctv_8', activityTypeId: 'at_tkj_cctv', key: 'pengujian', label: 'Hasil Pengujian Kamera & Gambar', type: 'textarea', placeholder: 'Hasil pengecekan sudut pandang gambar (FOV), pengujian mode malam (Infrared/Night Vision), dan status perekaman...', required: true, order: 8 },

      // WIFI QUESTIONS
      { id: 'aq_wifi_1', activityTypeId: 'at_tkj_wifi', key: 'perangkat', label: 'Merk & Tipe Router / Access Point', type: 'text', placeholder: 'Contoh: Mikrotik RB750Gr3, TP-Link EAP225, Ruijie Reyee', required: true, order: 1 },
      { id: 'aq_wifi_2', activityTypeId: 'at_tkj_wifi', key: 'topologi', label: 'Topologi Jaringan', type: 'select', required: true, order: 2, options: ['Star Topology (Router -> Switch -> AP)', 'Point to Point (PTP)', 'Mesh Wireless Network', 'Bridge / Repeater Mode'] },
      { id: 'aq_wifi_3', activityTypeId: 'at_tkj_wifi', key: 'ipAddress', label: 'Konfigurasi IP & Gateway', type: 'text', placeholder: 'Contoh: IP Gateway 192.168.10.1/24, DHCP Range 192.168.10.10-100', required: true, order: 3 },
      { id: 'aq_wifi_4', activityTypeId: 'at_tkj_wifi', key: 'ssidFrekuensi', label: 'Nama SSID & Frekuensi', type: 'text', placeholder: 'Contoh: Hotspot-Staff (5 GHz) dan Tamu-Free (2.4 GHz)', required: true, order: 4 },
      { id: 'aq_wifi_5', activityTypeId: 'at_tkj_wifi', key: 'langkahSetting', label: 'Langkah Konfigurasi yang Dilakukan', type: 'textarea', placeholder: 'Tahapan setting interface, IP address, DHCP server, security WPA2/WPA3, dan pembatasan bandwidth...', required: true, order: 5 },
      { id: 'aq_wifi_6', activityTypeId: 'at_tkj_wifi', key: 'pengujian', label: 'Pengujian Konektivitas & Speedtest', type: 'textarea', placeholder: 'Hasil pengujian ping ke gateway/internet, pengujian jangkauan sinyal (RSSI), dan kecepatan upload/download...', required: true, order: 6 },

      // SERVIS LAPTOP QUESTIONS
      { id: 'aq_lap_1', activityTypeId: 'at_tkj_laptop', key: 'merkType', label: 'Merk & Tipe Laptop yang Diservis', type: 'text', placeholder: 'Contoh: Asus VivoBook A412D, Lenovo IdeaPad 3', required: true, order: 1 },
      { id: 'aq_lap_2', activityTypeId: 'at_tkj_laptop', key: 'keluhan', label: 'Keluhan / Gejala Kerusakan', type: 'textarea', placeholder: 'Contoh: Laptop sering mati mendadak saat dipakai bekerja, suhu panas, suara kipas bising...', required: true, order: 2 },
      { id: 'aq_lap_3', activityTypeId: 'at_tkj_laptop', key: 'pemeriksaan', label: 'Langkah Pemeriksaan Awal', type: 'textarea', placeholder: 'Pengecekan tegangan baterai/adaptor, pengecekan suhu menggunakan HWMonitor, pembongkaran casing bawah...', required: true, order: 3 },
      { id: 'aq_lap_4', activityTypeId: 'at_tkj_laptop', key: 'komponenAlat', label: 'Komponen & Alat yang Dipakai', type: 'text', placeholder: 'Contoh: Obeng presisi, thermal paste Arctic MX-4, kuas antistatis, opening pick', required: true, order: 4 },
      { id: 'aq_lap_5', activityTypeId: 'at_tkj_laptop', key: 'tindakan', label: 'Tindakan Reparasi yang Dilakukan', type: 'textarea', placeholder: 'Pembersihan debu heatsink dan kipas, penggantian thermal paste lama, pemasangan ulang RAM...', required: true, order: 5 },
      { id: 'aq_lap_6', activityTypeId: 'at_tkj_laptop', key: 'testingHasil', label: 'Running Test & Hasil Akhir', type: 'textarea', placeholder: 'Laptop dinyalakan dan diuji stress test selama 30 menit, suhu turun dari 85°C ke 52°C, sistem normal...', required: true, order: 6 },

      // SERVIS PC QUESTIONS
      { id: 'aq_pc_1', activityTypeId: 'at_tkj_pc', key: 'spesifikasi', label: 'Spesifikasi Komputer PC', type: 'text', placeholder: 'Contoh: Intel Core i5-10400, RAM 8GB DDR4, SSD NVMe 256GB, Motherboard H410', required: true, order: 1 },
      { id: 'aq_pc_2', activityTypeId: 'at_tkj_pc', key: 'keluhan', label: 'Masalah yang Terjadi / Tujuan Pekerjaan', type: 'textarea', placeholder: 'Contoh: Komputer no display (layar hitam) dan bunyi beep, atau perakitan unit PC kantor baru...', required: true, order: 2 },
      { id: 'aq_pc_3', activityTypeId: 'at_tkj_pc', key: 'tindakan', label: 'Langkah Pengerjaan / Perakitan', type: 'textarea', placeholder: 'Pembersihan pin RAM dengan penghapus, pengetesan power supply dengan multimeter, perakitan kabel...', required: true, order: 3 },
      { id: 'aq_pc_4', activityTypeId: 'at_tkj_pc', key: 'pengujian', label: 'Hasil Pengujian & Kondisi Akhir', type: 'textarea', placeholder: 'Tampilan bios berhasil muncul, sistem operasi boot lancar, seluruh port USB dan audio berfungsi...', required: true, order: 4 },

      // KITCHEN HOTEL QUESTIONS
      { id: 'aq_kh_1', activityTypeId: 'at_klr_kitchen', key: 'departemen', label: 'Departemen / Bagian Dapur', type: 'select', required: true, order: 1, options: ['Main Hot Kitchen (Western / Asian)', 'Banquet Kitchen', 'Garde Manger (Cold Kitchen / Salad)', 'Butchery (Meat & Poultry Preparation)'] },
      { id: 'aq_kh_2', activityTypeId: 'at_klr_kitchen', key: 'namaMenu', label: 'Nama Menu / Hidangan yang Dimasak', type: 'text', placeholder: 'Contoh: Grilled Chicken Breast with Mushroom Sauce & Mashed Potato', required: true, order: 2 },
      { id: 'aq_kh_3', activityTypeId: 'at_klr_kitchen', key: 'bahanUtama', label: 'Bahan Baku & Bumbu Utama', type: 'textarea', placeholder: 'Daftar bahan baku utama (daging, sayuran, kaldu, bumbu perasa, cream, dll)...', required: true, order: 3 },
      { id: 'aq_kh_4', activityTypeId: 'at_klr_kitchen', key: 'alatMasak', label: 'Peralatan Masak yang Digunakan', type: 'text', placeholder: 'Contoh: Saute pan, chopping board, chef knife, salamander, blender komersial', required: true, order: 4 },
      { id: 'aq_kh_5', activityTypeId: 'at_klr_kitchen', key: 'teknikMemasak', label: 'Teknik Memasak & Suhu Pematangan', type: 'textarea', placeholder: 'Jelaskan metode memasak (sauteing, searing, simmering), pengontrolan api dan waktu kematangan...', required: true, order: 5 },
      { id: 'aq_kh_6', activityTypeId: 'at_klr_kitchen', key: 'hygienePlating', label: 'Standar Higiene & Hasil Plating', type: 'textarea', placeholder: 'Penerapan K3LH dapur, pemakaian sarung tangan/apron, penataan piring hidangan dan uji rasa (tasting)...', required: true, order: 6 },

      // BAKERY QUESTIONS
      { id: 'aq_bak_1', activityTypeId: 'at_klr_bakery', key: 'produk', label: 'Nama Produk Roti / Pastry', type: 'text', placeholder: 'Contoh: Roti Manis Isi Coklat Keju, Butter Croissant, Choux Pastry', required: true, order: 1 },
      { id: 'aq_bak_2', activityTypeId: 'at_klr_bakery', key: 'bahanBaku', label: 'Bahan Baku & Takaran Utama', type: 'textarea', placeholder: 'Tepung cakra kembar, ragi instan, mentega, gula pasir, susu bubuk, air es, kuning telur...', required: true, order: 2 },
      { id: 'aq_bak_3', activityTypeId: 'at_klr_bakery', key: 'prosesMixing', label: 'Proses Pengadukan (Mixing)', type: 'textarea', placeholder: 'Penggunaan spiral mixer, kecepatan rendah dan tinggi hingga adonan mencapai kalis elastis (windowpane test)...', required: true, order: 3 },
      { id: 'aq_bak_4', activityTypeId: 'at_klr_bakery', key: 'fermentasiBaking', label: 'Fermentasi & Pemanggangan (Baking)', type: 'textarea', placeholder: 'Waktu resting 15 menit, proofing di lemari proofer 45 menit, suhu oven atas 180°C dan bawah 170°C selama 15 menit...', required: true, order: 4 },
      { id: 'aq_bak_5', activityTypeId: 'at_klr_bakery', key: 'finishingHasil', label: 'Penyelesaian (Finishing) & Kualitas Hasil', type: 'textarea', placeholder: 'Olesan margarin saat matang panas, tekstur serat roti lembut, warna kulit cokelat keemasan seragam...', required: true, order: 5 },

      // AKL TOKO / KASIR QUESTIONS
      { id: 'aq_tok_1', activityTypeId: 'at_akl_toko', key: 'jenisTransaksi', label: 'Jenis Transaksi yang Dilayani', type: 'select', required: true, order: 1, options: ['Penjualan Kasir Tunai / QRIS / Debit', 'Penerimaan Pasokan Barang dari Supplier', 'Retur Barang Rusak / Kadaluarsa', 'Rekonsiliasi Tutup Shift Kasir (Closing)'] },
      { id: 'aq_tok_2', activityTypeId: 'at_akl_toko', key: 'dokumen', label: 'Dokumen Transaksi yang Dibuat/Diverifikasi', type: 'text', placeholder: 'Contoh: Struk belanja kasir, nota kontan, surat jalan penerimaan barang', required: true, order: 2 },
      { id: 'aq_tok_3', activityTypeId: 'at_akl_toko', key: 'pengelolaanKas', label: 'Pengelolaan Kas & Rekonsiliasi', type: 'textarea', placeholder: 'Pengecekan modal awal kasir, penghitungan fisik uang tunai pada laci kasir saat pergantian shift...', required: true, order: 3 },
      { id: 'aq_tok_4', activityTypeId: 'at_akl_toko', key: 'softwareStok', label: 'Software Kasir & Pencatatan Stok', type: 'textarea', placeholder: 'Aplikasi POS kasir yang digunakan, pencocokan jumlah fisik barang dengan data di sistem, dan laporan akhir...', required: true, order: 4 },

      // AKL JURNAL QUESTIONS
      { id: 'aq_jur_1', activityTypeId: 'at_akl_jurnal', key: 'namaTransaksi', label: 'Uraian Transaksi yang Dicatat', type: 'text', placeholder: 'Contoh: Pembayaran beban listrik & air, pembelian perlengkapan kantor tunai, pelunasan piutang pelanggan', required: true, order: 1 },
      { id: 'aq_jur_2', activityTypeId: 'at_akl_jurnal', key: 'buktiTransaksi', label: 'Bukti Transaksi yang Diverifikasi', type: 'text', placeholder: 'Contoh: Kuitansi pembayaran, bukti kas keluar (BKK), faktur pembelian', required: true, order: 2 },
      { id: 'aq_jur_3', activityTypeId: 'at_akl_jurnal', key: 'jurnalDebetKredit', label: 'Analisis Akun Debet & Kredit', type: 'textarea', placeholder: 'Contoh: Debet: Beban Operasional (Rp 750.000), Kredit: Kas di Bank (Rp 750.000)...', required: true, order: 3 },
      { id: 'aq_jur_4', activityTypeId: 'at_akl_jurnal', key: 'postingLaporan', label: 'Posting Buku Besar & Hasil Pembukuan', type: 'textarea', placeholder: 'Proses posting ke buku besar akun bersangkutan dan pengecekan keseimbangan neraca saldo...', required: true, order: 4 },

      // RPL WEB DEV QUESTIONS
      { id: 'aq_web_1', activityTypeId: 'at_rpl_web', key: 'namaProyek', label: 'Nama Modul / Aplikasi Web', type: 'text', placeholder: 'Contoh: Modul Manajemen Inventori Barang, Sistem Pendaftaran Online', required: true, order: 1 },
      { id: 'aq_web_2', activityTypeId: 'at_rpl_web', key: 'techStack', label: 'Teknologi & Bahasa Pemrograman', type: 'text', placeholder: 'Contoh: HTML5, CSS3, JavaScript, PHP 8, MySQL, Bootstrap 5, Git', required: true, order: 2 },
      { id: 'aq_web_3', activityTypeId: 'at_rpl_web', key: 'database', label: 'Struktur Tabel & Database', type: 'text', placeholder: 'Contoh: Tabel users, products, categories dengan relasi one-to-many', required: true, order: 3 },
      { id: 'aq_web_4', activityTypeId: 'at_rpl_web', key: 'tahapanCoding', label: 'Tahapan Pengerjaan & Fitur Dibuat', type: 'textarea', placeholder: 'Pembuatan form input, validasi input data, penulisan query simpan data ke database, pembuatan tabel data...', required: true, order: 4 },
      { id: 'aq_web_5', activityTypeId: 'at_rpl_web', key: 'testingHasil', label: 'Pengujian Fitur & Hasil Kerja', type: 'textarea', placeholder: 'Pengujian create, read, update, delete (CRUD), pengecekan responsivitas pada mobile, aplikasi berjalan normal...', required: true, order: 5 },

      // MM VIDEO QUESTIONS
      { id: 'aq_mm_v1', activityTypeId: 'at_mm_video', key: 'namaKarya', label: 'Judul / Tema Video yang Diproduksi', type: 'text', placeholder: 'Contoh: Video Profil Perusahaan, Iklan Layanan Masyarakat, Dokumentasi Event', required: true, order: 1 },
      { id: 'aq_mm_v2', activityTypeId: 'at_mm_video', key: 'softwareAlat', label: 'Software & Perangkat Kamera', type: 'text', placeholder: 'Contoh: Sony A6400, Gimbal DJI Ronin, Adobe Premiere Pro 2024, Audition', required: true, order: 2 },
      { id: 'aq_mm_v3', activityTypeId: 'at_mm_video', key: 'resolusiFormat', label: 'Resolusi & Format Ekspor', type: 'select', required: true, order: 3, options: ['Full HD 1080p (1920x1080) H.264/MP4', '4K UHD (3840x2160) MP4', 'Vertical Video 1080x1920 (Reels/TikTok)', 'HD 720p H.264'] },
      { id: 'aq_mm_v4', activityTypeId: 'at_mm_video', key: 'langkahEditing', label: 'Tahapan Pengambilan & Editing Footage', type: 'textarea', placeholder: 'Jelaskan tahapan shooting, importing aset, rough cut, pemberian transisi, title text, dan color grading...', required: true, order: 4 },
      { id: 'aq_mm_v5', activityTypeId: 'at_mm_video', key: 'hasilAkhir', label: 'Hasil Evaluasi & Kualitas Output', type: 'textarea', placeholder: 'Jelaskan kesesuaian durasi, kejernihan audio, grading warna visual, dan persetujuan dari supervisor...', required: true, order: 5 },

      // DKV CETAK QUESTIONS
      { id: 'aq_dkv_c1', activityTypeId: 'at_dkv_cetak', key: 'jenisMedia', label: 'Jenis Media Promosi yang Didesain', type: 'select', required: true, order: 1, options: ['Roll Banner / X-Banner Promosi', 'Brosur Lipat 3 (Tri-Fold Brochure)', 'Poster Acara / Event A3', 'Spanduk / Baliho Reklame Outdoor', 'Katalog Produk / Booklet'] },
      { id: 'aq_dkv_c2', activityTypeId: 'at_dkv_cetak', key: 'dimensiResolusi', label: 'Ukuran Dimensi & Format Warna', type: 'text', placeholder: 'Contoh: Ukuran 60x160 cm, Mode Warna CMYK, Resolusi 300 DPI', required: true, order: 2 },
      { id: 'aq_dkv_c3', activityTypeId: 'at_dkv_cetak', key: 'softwareGrafis', label: 'Software Desain yang Digunakan', type: 'text', placeholder: 'Contoh: Adobe Illustrator 2024 dan Adobe Photoshop 2024', required: true, order: 3 },
      { id: 'aq_dkv_c4', activityTypeId: 'at_dkv_cetak', key: 'prosesDesain', label: 'Langkah Perancangan & Eksplorasi Layout', type: 'textarea', placeholder: 'Jelaskan penataan grid, pemilihan tipografi, perpaduan warna korporat, penempatan aset gambar, dan penambahan bleed/crop mark...', required: true, order: 4 },
      { id: 'aq_dkv_c5', activityTypeId: 'at_dkv_cetak', key: 'hasilCetak', label: 'Pengujian Hasil Cetak / Proofing', type: 'textarea', placeholder: 'Jelaskan ketepatan warna cetak (tidak meleset), keterbacaan teks, dan kualitas file Final Artwork (PDF/TIFF)...', required: true, order: 5 },

      // MPLB PERSURATAN QUESTIONS
      { id: 'aq_mplb_s1', activityTypeId: 'at_mplb_surat', key: 'jenisSurat', label: 'Jenis & Sifat Surat yang Diproses', type: 'select', required: true, order: 1, options: ['Surat Masuk Resmi / Kedinasan (Penting)', 'Surat Masuk Rutin / Pemberitahuan', 'Surat Keluar / Undangan Resmi Kantor', 'Surat Perjanjian Kerja / Dokumen MoU', 'Nota Dinas Internal'] },
      { id: 'aq_mplb_s2', activityTypeId: 'at_mplb_surat', key: 'nomorAsalSurat', label: 'Nomor Surat, Asal Instansi, & Perihal', type: 'text', placeholder: 'Contoh: No. 045/DK/IX/2025 dari Dinas Pendidikan perihal Undangan Koordinasi', required: true, order: 2 },
      { id: 'aq_mplb_s3', activityTypeId: 'at_mplb_surat', key: 'langkahAgenda', label: 'Prosedur Pencatatan & Lembar Disposisi', type: 'textarea', placeholder: 'Jelaskan penerimaan surat, verifikasi cap/lampiran, pencatatan ke buku agenda surat masuk, dan pembuatan lembar disposisi pimpinan...', required: true, order: 3 },
      { id: 'aq_mplb_s4', activityTypeId: 'at_mplb_surat', key: 'pengarsipanHasil', label: 'Penyampaian Disposisi & Pengarsipan Berkas', type: 'textarea', placeholder: 'Jelaskan penerusan surat kepada bagian terkait, penggandaan arsip, dan penyimpanan fisik ke dalam map ordner sesuai kode klasifikasi...', required: true, order: 4 },

      // HTL MAKING BED QUESTIONS
      { id: 'aq_htl_m1', activityTypeId: 'at_htl_makingbed', key: 'tipeKamar', label: 'Tipe Kamar Hotel yang Ditangani', type: 'select', required: true, order: 1, options: ['Deluxe Room (King Size Bed)', 'Superior Room (Twin Bed)', 'Standard Double Room', 'Suite Room / Family Room'] },
      { id: 'aq_htl_m2', activityTypeId: 'at_htl_makingbed', key: 'perlengkapanLinen', label: 'Perlengkapan Linen & Amenities Kamar', type: 'text', placeholder: 'Contoh: Bed pad, sheet 1-2-3 / duvet cover, pillow cases, towel set, dental kit', required: true, order: 2 },
      { id: 'aq_htl_m3', activityTypeId: 'at_htl_makingbed', key: 'tahapanMakingBed', label: 'Tahapan Stripping Linen & Making Bed', type: 'textarea', placeholder: 'Jelaskan penarikan linen kotor, pemasangan sheet bawah, sudut miter (mitering corner 45°), pemasangan duvet, dan penataan bantal...', required: true, order: 3 },
      { id: 'aq_htl_m4', activityTypeId: 'at_htl_makingbed', key: 'inspeksiKamar', label: 'Pemeriksaan Akhir (Room Inspection)', type: 'textarea', placeholder: 'Jelaskan kerapian permukaan bed (tanpa kerutan), kebersihan lantai kamar, ketersediaan amenities lengkap, dan update status kamar siap pakai...', required: true, order: 4 }
    ],

    templates: [
      { id: 'tpl_tkj', name: 'Laporan PKL TKJ', departmentType: 'TKJ', reportTitle: 'LAPORAN PRAKTIK KERJA LAPANGAN', active: true },
      { id: 'tpl_rpl', name: 'Laporan PKL RPL', departmentType: 'RPL', reportTitle: 'LAPORAN PRAKTIK KERJA LAPANGAN', active: true },
      { id: 'tpl_mm', name: 'Laporan PKL Multimedia', departmentType: 'MM', reportTitle: 'LAPORAN PRAKTIK KERJA LAPANGAN', active: true },
      { id: 'tpl_akl', name: 'Laporan PKL Akuntansi', departmentType: 'AKL', reportTitle: 'LAPORAN PRAKTIK KERJA LAPANGAN', active: true },
      { id: 'tpl_kuliner', name: 'Laporan PKL Kuliner', departmentType: 'KLR', reportTitle: 'LAPORAN PRAKTIK KERJA LAPANGAN', active: true },
      { id: 'tpl_dkv', name: 'Laporan PKL DKV', departmentType: 'DKV', reportTitle: 'LAPORAN PRAKTIK KERJA LAPANGAN', active: true },
      { id: 'tpl_mplb', name: 'Laporan PKL MPLB', departmentType: 'MPLB', reportTitle: 'LAPORAN PRAKTIK KERJA LAPANGAN', active: true },
      { id: 'tpl_hotel', name: 'Laporan PKL Perhotelan', departmentType: 'HTL', reportTitle: 'LAPORAN PRAKTIK KERJA LAPANGAN', active: true },
      { id: 'tpl_generic', name: 'Laporan PKL Umum', departmentType: 'UMUM', reportTitle: 'LAPORAN PRAKTIK KERJA LAPANGAN', active: true }
    ],

    // Questions per department type (Conclusion & Department-level questions)
    questions: [
      // TKJ
      { id: 'q_tkj_7', templateId: 'tpl_tkj', sectionKey: 'conclusion', type: 'textarea', label: 'Kesimpulan Pengalaman PKL', placeholder: 'Tuliskan kesimpulan dari pengalaman PKL di bidang teknologi & jaringan...', required: false, order: 1 },
      { id: 'q_tkj_8', templateId: 'tpl_tkj', sectionKey: 'conclusion', type: 'textarea', label: 'Saran untuk Sekolah & DU/DI', placeholder: 'Saran untuk kurikulum sekolah dan tempat PKL...', required: false, order: 2 },

      // RPL
      { id: 'q_rpl_8', templateId: 'tpl_rpl', sectionKey: 'conclusion', type: 'textarea', label: 'Kesimpulan Pengalaman PKL', placeholder: 'Tuliskan kesimpulan dari pengalaman pengembangan software...', required: false, order: 1 },
      { id: 'q_rpl_9', templateId: 'tpl_rpl', sectionKey: 'conclusion', type: 'textarea', label: 'Saran untuk Sekolah & Industri IT', placeholder: 'Saran untuk pembaruan materi pemrograman...', required: false, order: 2 },

      // AKL
      { id: 'q_akl_5', templateId: 'tpl_akl', sectionKey: 'conclusion', type: 'textarea', label: 'Kesimpulan Pengalaman PKL', placeholder: 'Tuliskan kesimpulan dari tata kelola akuntansi dan pembukuan...', required: false, order: 1 },
      { id: 'q_akl_6', templateId: 'tpl_akl', sectionKey: 'conclusion', type: 'textarea', label: 'Saran untuk Sekolah & Perusahaan', placeholder: 'Saran untuk pengoperasian software akuntansi di sekolah...', required: false, order: 2 },

      // KULINER
      { id: 'q_klr_7', templateId: 'tpl_kuliner', sectionKey: 'conclusion', type: 'textarea', label: 'Kesimpulan Pengalaman PKL', placeholder: 'Tuliskan kesimpulan dari pengalaman PKL bidang kuliner & tata boga...', required: false, order: 1 },
      { id: 'q_klr_8', templateId: 'tpl_kuliner', sectionKey: 'conclusion', type: 'textarea', label: 'Saran untuk Sekolah & Dapur Industri', placeholder: 'Saran pengenalan peralatan komersial di sekolah...', required: false, order: 2 },

      // MM
      { id: 'q_mm_1', templateId: 'tpl_mm', sectionKey: 'conclusion', type: 'textarea', label: 'Kesimpulan Pengalaman PKL Multimedia', placeholder: 'Tuliskan kesimpulan dari pengalaman produksi video, grafis, dan animasi...', required: false, order: 1 },
      { id: 'q_mm_2', templateId: 'tpl_mm', sectionKey: 'conclusion', type: 'textarea', label: 'Saran untuk Sekolah & Rumah Produksi', placeholder: 'Saran pembaruan software studio dan kamera praktikum di sekolah...', required: false, order: 2 },

      // DKV
      { id: 'q_dkv_1', templateId: 'tpl_dkv', sectionKey: 'conclusion', type: 'textarea', label: 'Kesimpulan Pengalaman PKL DKV', placeholder: 'Tuliskan kesimpulan dari perancangan identitas visual dan media promosi...', required: false, order: 1 },
      { id: 'q_dkv_2', templateId: 'tpl_dkv', sectionKey: 'conclusion', type: 'textarea', label: 'Saran untuk Sekolah & Studio Desain', placeholder: 'Saran pengenalan standarisasi cetak industri dan tren desain di sekolah...', required: false, order: 2 },

      // MPLB
      { id: 'q_mplb_1', templateId: 'tpl_mplb', sectionKey: 'conclusion', type: 'textarea', label: 'Kesimpulan Pengalaman PKL MPLB', placeholder: 'Tuliskan kesimpulan dari tata kelola administrasi dan pelayanan kantor...', required: false, order: 1 },
      { id: 'q_mplb_2', templateId: 'tpl_mplb', sectionKey: 'conclusion', type: 'textarea', label: 'Saran untuk Sekolah & Instansi Kantor', placeholder: 'Saran otomatisasi kearsipan digital dan aplikasi perkantoran di sekolah...', required: false, order: 2 },

      // HTL
      { id: 'q_htl_1', templateId: 'tpl_hotel', sectionKey: 'conclusion', type: 'textarea', label: 'Kesimpulan Pengalaman PKL Perhotelan', placeholder: 'Tuliskan kesimpulan dari pengalaman pelayanan tata graha dan keramahan hotel...', required: false, order: 1 },
      { id: 'q_htl_2', templateId: 'tpl_hotel', sectionKey: 'conclusion', type: 'textarea', label: 'Saran untuk Sekolah & Manajemen Hotel', placeholder: 'Saran fasilitas lab perhotelan dan standar grooming di sekolah...', required: false, order: 2 },

      // GENERIC
      { id: 'q_gen_3', templateId: 'tpl_generic', sectionKey: 'conclusion', type: 'textarea', label: 'Kesimpulan PKL', placeholder: 'Tuliskan kesimpulan yang didapat...', required: false, order: 1 },
      { id: 'q_gen_4', templateId: 'tpl_generic', sectionKey: 'conclusion', type: 'textarea', label: 'Saran', placeholder: 'Saran perbaikan ke depan...', required: false, order: 2 }
    ],

    questionOptions: [],

    contentTemplates: [
      // TKJ
      {
        id: 'ct_tkj_latar', templateId: 'tpl_tkj', sectionKey: 'bab1_latar',
        template: 'Perkembangan teknologi informasi dan komunikasi saat ini berkembang sangat pesat, khususnya di bidang jaringan komputer dan sistem informasi. Perkembangan ini menuntut sumber daya manusia yang kompeten dan terampil, terutama bagi siswa yang mengambil program keahlian {jurusan}. Praktik Kerja Lapangan (PKL) merupakan salah satu program yang dilaksanakan oleh {sekolah} sebagai bentuk pendidikan sistem ganda (PSG) untuk mendekatkan siswa dengan dunia industri. Melalui PKL di {perusahaan}, penulis mendapat kesempatan untuk mengaplikasikan ilmu yang telah dipelajari di sekolah sekaligus mempelajari teknologi terbaru yang digunakan di dunia industri.'
      },
      // RPL
      {
        id: 'ct_rpl_latar', templateId: 'tpl_rpl', sectionKey: 'bab1_latar',
        template: 'Di era digitalisasi yang semakin pesat, kebutuhan akan pengembang perangkat lunak yang kompeten semakin meningkat. Industri teknologi informasi membutuhkan tenaga ahli yang tidak hanya menguasai teori, tetapi juga memiliki pengalaman praktis dalam pengembangan aplikasi. Melalui program Praktik Kerja Lapangan (PKL) di {perusahaan}, siswa program keahlian {jurusan} dari {sekolah} mendapat kesempatan untuk terlibat langsung dalam proyek pengembangan perangkat lunak nyata.'
      },
      // AKL
      {
        id: 'ct_akl_latar', templateId: 'tpl_akl', sectionKey: 'bab1_latar',
        template: 'Akuntansi merupakan tulang punggung dari setiap kegiatan bisnis dan organisasi. Kemampuan dalam mencatat, menganalisis, dan menyajikan informasi keuangan secara akurat sangat diperlukan oleh setiap perusahaan. Melalui Praktik Kerja Lapangan (PKL) di {perusahaan}, penulis sebagai siswa program keahlian {jurusan} dari {sekolah} mendapat kesempatan untuk mempelajari dan mempraktikkan langsung pengelolaan keuangan di lingkungan kerja yang sesungguhnya.'
      },
      // KULINER
      {
        id: 'ct_klr_latar', templateId: 'tpl_kuliner', sectionKey: 'bab1_latar',
        template: 'Industri kuliner merupakan salah satu sektor yang terus berkembang pesat seiring meningkatnya kebutuhan masyarakat akan produk makanan dan minuman yang berkualitas. Kemampuan mengolah bahan makanan dengan teknik yang tepat, menjaga standar kebersihan dan sanitasi, serta menyajikan produk secara menarik menjadi kompetensi utama yang wajib dikuasai oleh lulusan program keahlian {jurusan}. Melalui Praktik Kerja Lapangan (PKL) yang dilaksanakan di {perusahaan}, penulis mendapatkan kesempatan untuk mengaplikasikan ilmu dan keterampilan memasak secara langsung dalam industri kuliner sesungguhnya.'
      },
      // MM
      {
        id: 'ct_mm_latar', templateId: 'tpl_mm', sectionKey: 'bab1_latar',
        template: 'Industri kreatif dan media digital berkembang dengan sangat pesat di era teknologi informasi saat ini. Kebutuhan akan konten audio visual, animasi, dan produksi video berkualitas tinggi menjadi sarana komunikasi visual yang sangat efektif bagi dunia usaha maupun masyarakat luas. Siswa program keahlian {jurusan} dituntut untuk menguasai kompetensi teknis produksi media, mulai dari pra-produksi, produksi pengambilan gambar, hingga pasca-produksi editing digital. Melalui Praktik Kerja Lapangan (PKL) di {perusahaan}, penulis berkesempatan menerapkan keterampilan multimedia dalam alur kerja profesional industri kreatif yang sesungguhnya.'
      },
      // DKV
      {
        id: 'ct_dkv_latar', templateId: 'tpl_dkv', sectionKey: 'bab1_latar',
        template: 'Desain Komunikasi Visual memegang peranan fundamental dalam membangun citra, daya tarik promosi, serta identitas merek suatu perusahaan di hadapan target audiens. Era persaingan bisnis modern menuntut perancangan grafis yang tidak hanya estetis, namun juga memiliki nilai fungsi, pesan komunikatif yang kuat, serta memenuhi standarisasi industri cetak maupun digital. Melalui program Praktik Kerja Lapangan (PKL) di {perusahaan}, penulis sebagai siswa program keahlian {jurusan} dari {sekolah} dapat mempraktikkan langsung proses pembuatan karya desain dari penerimaan brief klien hingga final artwork siap produksi.'
      },
      // MPLB
      {
        id: 'ct_mplb_latar', templateId: 'tpl_mplb', sectionKey: 'bab1_latar',
        template: 'Kelancaran roda operasional suatu organisasi atau perusahaan sangat ditentukan oleh ketertiban tata kelola administrasi perkantoran dan manajemen kearsipan yang efektif. Kebutuhan akan tenaga kerja yang memiliki keterampilan korespondensi terstandar, penguasaan otomatisasi tata usaha perkantoran, serta sikap pelayanan prima (service excellence) terus meningkat di berbagai instansi. Melalui kegiatan Praktik Kerja Lapangan (PKL) yang dilaksanakan di {perusahaan}, penulis mendapatkan pengalaman nyata dalam mengelola persuratan dinas, pengarsipan berkas manual maupun elektronik, serta etika komunikasi kantor profesional.'
      },
      // HTL
      {
        id: 'ct_htl_latar', templateId: 'tpl_hotel', sectionKey: 'bab1_latar',
        template: 'Sektor pariwisata dan industri perhotelan merupakan salah satu pilar perekonomian yang menuntut standar pelayanan dan keramahtamahan (hospitality) bertaraf prima. Kenyamanan, kebersihan kamar huni, dan kehangatan sambutan petugas hotel menjadi tolak ukur kepuasan para tamu. Siswa program keahlian {jurusan} dibekali dengan keterampilan operasional tata graha (housekeeping), pelayanan kantor depan (front office), serta etika grooming berstandar industri bintang. Melalui Praktik Kerja Lapangan (PKL) di {perusahaan}, penulis memperoleh kesempatan berharga untuk terjun langsung mempraktikkan standar operasional perhotelan yang sesungguhnya.'
      },
      // GENERIC
      {
        id: 'ct_gen_latar', templateId: 'tpl_generic', sectionKey: 'bab1_latar',
        template: 'Praktik Kerja Lapangan (PKL) merupakan salah satu program pendidikan yang bertujuan untuk memberikan pengalaman kerja nyata kepada siswa sebelum memasuki dunia kerja. Melalui PKL yang dilaksanakan di {perusahaan}, penulis sebagai siswa {sekolah} jurusan {jurusan} mendapat kesempatan untuk menerapkan ilmu yang telah dipelajari sekaligus mempelajari etika serta standar operasional di lingkungan kerja.'
      }
    ],

    // Formatting rules (Unified Single Source of Truth)
    formattingRules: [
      {
        id: 'fr_pracimantoro', templateId: 'all',
        name: 'Standar SMKN 1 Pracimantoro (3-2-2-2 cm)',
        font: 'Times New Roman',
        fontSize: 12,
        marginTop: 2.0,
        marginRight: 2.0,
        marginBottom: 2.0,
        marginLeft: 3.0,
        lineSpacing: 1.5,
        paragraphSpacing: 6,
        firstLineIndent: 1.25,
        headerFont: 'Times New Roman',
        headerSize: 14,
        numberingFormat: 'BAB I, BAB II',
        watermarkText: 'JokiLaporan.id - Versi Gratis',
        pageSize: 'A4'
      }
    ],

    plans: [
      {
        id: 'free', name: 'Gratis', price: 0, priceStr: 'Gratis',
        maxReports: 1, maxActivities: 10, maxPhotos: 20,
        canDocx: false, canPdfNoWatermark: false, revisions: 0,
        rewardRequired: true, active: true,
        features: ['1x Laporan Aktif', 'Maks. 10 Kegiatan', 'Maks. 20 Foto', 'Download PDF (via Reward)', 'Watermark di PDF']
      },
      {
        id: 'pro', name: 'Pro', price: 30000, priceStr: 'Rp 30.000',
        maxReports: 1, maxActivities: 50, maxPhotos: 100,
        canDocx: true, canPdfNoWatermark: true, revisions: 5,
        rewardRequired: false, active: true,
        features: ['1x Laporan', 'Maks. 50 Kegiatan', 'Maks. 100 Foto', 'Download PDF + DOCX', 'Tanpa Watermark', '5x Revisi']
      },
      {
        id: 'premium', name: 'Premium (AI-Assisted)', price: 50000, priceStr: 'Rp 50.000',
        maxReports: 3, maxActivities: -1, maxPhotos: -1,
        canDocx: true, canPdfNoWatermark: true, revisions: 10,
        rewardRequired: false, active: true,
        features: ['3x Laporan', 'Unlimited Kegiatan & Foto', 'Asistensi AI Bab I, IV, V (Gemini)', 'PDF + DOCX Tanpa Watermark', '10x Revisi', 'Prioritas Render']
      }
    ]
  };

  // ==================== SEED RUNNER ====================
  function seed() {
    const currentVersion = S.get(KEYS.seedVersion);
    if (currentVersion) return; // Up to date!

    // Populate or merge
    S.set(KEYS.schools, SEED.schools);
    S.set(KEYS.departments, SEED.departments);
    S.set(KEYS.workCategories, SEED.workCategories);
    S.set(KEYS.activityTypes, SEED.activityTypes);
    S.set(KEYS.activityQuestions, SEED.activityQuestions);
    S.set(KEYS.templates, SEED.templates);
    S.set(KEYS.questions, SEED.questions);
    S.set(KEYS.qOptions, SEED.questionOptions);
    S.set(KEYS.contentTemplates, SEED.contentTemplates);
    S.set(KEYS.formattingRules, SEED.formattingRules);
    S.set(KEYS.plans, SEED.plans);
    S.set(KEYS.seeded, true);
    S.set(KEYS.seedVersion, true);
    console.log('[DB] Seed data loaded successfully (v5 dynamic PKL hierarchy)');
  }

  // ==================== CRUD HELPERS ====================
  function getAll(key) { return S.get(key) || []; }
  function saveAll(key, data) { return S.set(key, data); }
  function findById(key, id) { return getAll(key).find(item => item.id === id) || null; }
  function findWhere(key, predicate) { return getAll(key).filter(predicate); }

  function insert(key, item) {
    const all = getAll(key);
    all.push(item);
    saveAll(key, all);
    return item;
  }

  function update(key, id, updates) {
    const all = getAll(key);
    const idx = all.findIndex(item => item.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates, updatedAt: new Date().toISOString() };
    saveAll(key, all);
    return all[idx];
  }

  function remove(key, id) {
    const all = getAll(key);
    const filtered = all.filter(item => item.id !== id);
    saveAll(key, filtered);
    return filtered.length < all.length;
  }

  // ==================== PUBLIC API ====================
  return {
    seed,

    // Schools
    schools: {
      getAll: () => getAll(KEYS.schools).filter(s => s.active !== false),
      getById: (id) => findById(KEYS.schools, id),
      create: (data) => insert(KEYS.schools, { id: 'sch_' + Date.now(), active: true, ...data }),
      update: (id, data) => update(KEYS.schools, id, data),
      delete: (id) => remove(KEYS.schools, id)
    },

    // Departments
    departments: {
      getAll: () => getAll(KEYS.departments).filter(d => d.active !== false),
      getBySchool: (schoolId) => findWhere(KEYS.departments, d => d.schoolId === schoolId && d.active !== false),
      getById: (id) => findById(KEYS.departments, id),
      create: (data) => insert(KEYS.departments, { id: 'dep_' + Date.now(), active: true, ...data }),
      update: (id, data) => update(KEYS.departments, id, data),
      delete: (id) => remove(KEYS.departments, id)
    },

    // Work Categories (Bidang Usaha PKL)
    workCategories: {
      getAll: () => getAll(KEYS.workCategories),
      getByDepartmentType: (deptType) => {
        const all = getAll(KEYS.workCategories);
        const filtered = all.filter(wc => wc.departmentType === deptType || wc.departmentType === 'UMUM');
        return filtered.length > 0 ? filtered : all.filter(wc => wc.departmentType === 'UMUM');
      },
      getById: (id) => findById(KEYS.workCategories, id),
      create: (data) => insert(KEYS.workCategories, { id: 'wc_' + Date.now(), ...data }),
      update: (id, data) => update(KEYS.workCategories, id, data),
      delete: (id) => remove(KEYS.workCategories, id)
    },

    // Activity Types (Jenis Kegiatan PKL)
    activityTypes: {
      getAll: () => getAll(KEYS.activityTypes),
      getByDepartmentType: (deptType) => {
        const all = getAll(KEYS.activityTypes);
        const filtered = all.filter(at => at.departmentType === deptType || at.departmentType === 'UMUM');
        return filtered.length > 0 ? filtered : all;
      },
      getById: (id) => findById(KEYS.activityTypes, id),
      create: (data) => insert(KEYS.activityTypes, { id: 'at_' + Date.now(), ...data }),
      update: (id, data) => update(KEYS.activityTypes, id, data),
      delete: (id) => remove(KEYS.activityTypes, id)
    },

    // Activity Questions (Pertanyaan Spesifik per Jenis Kegiatan)
    activityQuestions: {
      getAll: () => getAll(KEYS.activityQuestions),
      getByActivityType: (activityTypeId) =>
        findWhere(KEYS.activityQuestions, aq => aq.activityTypeId === activityTypeId).sort((a, b) => a.order - b.order),
      getById: (id) => findById(KEYS.activityQuestions, id),
      create: (data) => insert(KEYS.activityQuestions, { id: 'aq_' + Date.now(), ...data }),
      update: (id, data) => update(KEYS.activityQuestions, id, data),
      delete: (id) => remove(KEYS.activityQuestions, id)
    },

    // Templates
    templates: {
      getAll: () => getAll(KEYS.templates).filter(t => t.active !== false),
      getById: (id) => findById(KEYS.templates, id),
      create: (data) => insert(KEYS.templates, { id: 'tpl_' + Date.now(), active: true, ...data }),
      update: (id, data) => update(KEYS.templates, id, data),
      delete: (id) => remove(KEYS.templates, id)
    },

    // Questions (Conclusion & General Department Questions)
    questions: {
      getAll: () => getAll(KEYS.questions),
      getByTemplate: (templateId) => findWhere(KEYS.questions, q => q.templateId === templateId).sort((a, b) => a.order - b.order),
      getByTemplateAndSection: (templateId, sectionKey) =>
        findWhere(KEYS.questions, q => (q.templateId === templateId || q.templateId === 'tpl_generic') && q.sectionKey === sectionKey).sort((a, b) => a.order - b.order),
      getById: (id) => findById(KEYS.questions, id),
      create: (data) => insert(KEYS.questions, { id: 'q_' + Date.now(), ...data }),
      update: (id, data) => update(KEYS.questions, id, data),
      delete: (id) => remove(KEYS.questions, id)
    },

    // Question Options
    questionOptions: {
      getByQuestion: (questionId) => findWhere(KEYS.qOptions, o => o.questionId === questionId).sort((a, b) => a.order - b.order),
      create: (data) => insert(KEYS.qOptions, { id: 'opt_' + Date.now(), ...data }),
      update: (id, data) => update(KEYS.qOptions, id, data),
      delete: (id) => remove(KEYS.qOptions, id)
    },

    // Content Templates
    contentTemplates: {
      getByTemplate: (templateId) => findWhere(KEYS.contentTemplates, ct => ct.templateId === templateId || ct.templateId === 'all'),
      getByTemplateAndSection: (templateId, sectionKey) =>
        findWhere(KEYS.contentTemplates, ct => (ct.templateId === templateId || ct.templateId === 'all') && ct.sectionKey === sectionKey),
      create: (data) => insert(KEYS.contentTemplates, { id: 'ct_' + Date.now(), ...data }),
      update: (id, data) => update(KEYS.contentTemplates, id, data),
      delete: (id) => remove(KEYS.contentTemplates, id)
    },

    // Formatting Rules
    formattingRules: {
      getDefault: () => findWhere(KEYS.formattingRules, fr => fr.templateId === 'all')[0] || SEED.formattingRules[0],
      getByTemplate: (templateId) => findWhere(KEYS.formattingRules, fr => fr.templateId === templateId || fr.templateId === 'all')[0] || SEED.formattingRules[0],
      update: (id, data) => update(KEYS.formattingRules, id, data)
    },

    // Plans
    plans: {
      getAll: () => getAll(KEYS.plans).filter(p => p.active !== false),
      getById: (id) => findById(KEYS.plans, id) || SEED.plans.find(p => p.id === id),
      update: (id, data) => update(KEYS.plans, id, data)
    },

    // Raw access
    raw: { getAll, findById, findWhere, insert, update, remove }
  };
})();

// Auto-seed on load
if (typeof window !== 'undefined' || typeof global !== 'undefined') {
  DB.seed();
}

if (typeof module !== 'undefined') {
  module.exports = DB;
}
