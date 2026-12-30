/**
 * JokiLaporan.id — Template-Driven Document Generator (generator.js)
 * Produces structured report AST, HTML Live Preview, and pixel-perfect DOCX
 * conforming to official PKL guidelines SMKN 1 Pracimantoro (A4, Margin 3-2-2-2 cm, TNR 12pt, 1.5 line spacing).
 */

const GENERATOR = (() => {

  // ==================== CONFIGURATION CONSTANTS ====================
  // 1 cm = 566.929 dxa (~567 dxa) in docx

  // ==================== DYNAMIC CONFIG RESOLVER ====================
  function resolveConfig(templateId, guidelines) {
    let fr = null;
    if (typeof DB !== 'undefined' && DB.formattingRules) {
      fr = DB.formattingRules.getByTemplate(templateId);
    }
    const gFmt = guidelines && guidelines.format ? guidelines.format : null;
    const topCm = Number(gFmt?.marginTopCm) || (fr && fr.marginTop) || 2.0;
    const leftCm = Number(gFmt?.marginLeftCm) || (fr && fr.marginLeft) || 3.0;
    const bottomCm = Number(gFmt?.marginBottomCm) || (fr && fr.marginBottom) || 2.0;
    const rightCm = Number(gFmt?.marginRightCm) || (fr && fr.marginRight) || 2.0;
    const fontName = (gFmt?.font && String(gFmt.font).trim()) || (fr && fr.font) || 'Times New Roman';
    const fontSize = Number(gFmt?.fontSizePt) || (fr && fr.fontSize) || 12;
    const headerSize = (fr && fr.headerSize) ? fr.headerSize : Math.round(fontSize + 2);
    const lineSpacing = Number(gFmt?.lineHeight) || (fr && fr.lineSpacing) || 1.5;
    const firstLineIndent = Number(gFmt?.firstLineIndentCm) || (fr && fr.firstLineIndent) || 1.25;

    return {
      margins: {
        top: Math.round(topCm * 567),
        left: Math.round(leftCm * 567),
        bottom: Math.round(bottomCm * 567),
        right: Math.round(rightCm * 567)
      },
      font: fontName,
      bodySize: Math.round(fontSize * 2),
      titleSize: Math.round(headerSize * 2),
      captionSize: 20,
      lineSpacing: Math.round(lineSpacing * 240),
      firstLineIndent: Math.round(firstLineIndent * 567),
      paragraphSpacingAfter: 90,  // ~4.5pt = 6px in HTML preview
      headingSpacingBefore: 210,  // ~10.5pt = 14px in HTML preview
      headingSpacingAfter: 60,    // ~3pt = 4px in HTML preview
      watermarkText: (fr && fr.watermarkText) ? fr.watermarkText : 'JokiLaporan.id - Versi Gratis',
      rule: {
        marginTop: topCm,
        marginLeft: leftCm,
        marginBottom: bottomCm,
        marginRight: rightCm,
        font: fontName,
        fontSize,
        lineSpacing,
        firstLineIndent
      }
    };
  }

  const CONFIG = {
    margins: {
      top: 1134,    // 2.0 cm (Official SMKN 1 Pracimantoro guideline)
      left: 1701,   // 3.0 cm (Official binding margin)
      bottom: 1134, // 2.0 cm
      right: 1134   // 2.0 cm
    },
    font: 'Times New Roman',
    bodySize: 24,       // 12pt (half-points)
    titleSize: 28,      // 14pt (half-points)
    captionSize: 20,    // 10pt (half-points)
    lineSpacing: 360,   // 1.5 line spacing
    firstLineIndent: 709, // 1.25 cm
    paragraphSpacingAfter: 120, // 6pt
    headingSpacingBefore: 240,  // 12pt
    headingSpacingAfter: 120    // 6pt
  };

  // ==================== TEMPLATE RENDERING ====================
  function renderTemplate(template, data) {
    if (!template) return '';
    return template.replace(/\{(\w+)\}/g, (match, key) => {
      const val = getNestedValue(data, key);
      return val !== undefined && val !== null && val !== '' ? val : `[${key}]`;
    });
  }

  function getNestedValue(obj, key) {
    return key.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), obj);
  }


  // ==================== CASE NORMALIZATION HELPERS ====================
  // Kata sambung/preposisi yang tidak di-title-case (kecuali awal kalimat)
  const LOWER_WORDS_SET = new Set([
    'dan','atau','ke','di','dari','untuk','dengan','yang','oleh','pada','atas',
    'dalam','tentang','sebagai','serta','bagi','antara','adalah','akan','per',
    'juga','agar','supaya','karena','maka','tetapi','namun','melainkan','maupun',
    'hingga','sampai','sejak','selama','sehingga','walaupun','meskipun',
    'and','or','of','in','on','at','to','for','by','the','a','an','from','with','as'
  ]);

  // Singkatan yang selalu UPPERCASE
  const UPPER_ABBR_SET = new Set([
    'smk','sma','smp','sd','cv','pt','tb','tbk','rs','rsud','ud','pd','fa','jl','gg','rt','rw',
    'kcp','bpr','bumn','bumd','kpp','umkm','dudi','sop','pos','k3','k3lh','hrd','ceo','cto','id',
    'nis','nisn','nip','nim','pkl','ukk','tkj','tjkt','rpl','akl','mplb','otkp','dkv','mm','htl',
    'cctv','it','cpu','gpu','pc','lan','wan','vlan','wifi','dns','dhcp','nat','ip','isp','api','os','ui','ux',
    'usb','ram','ssd','hdd','dvr','nvr','ups','ac','led','fo','hk','vip','ppn','pph','npwp','spt',
    'atk','erd','dpi','cmyk','rgb','pabx','mice','smkn','sman','smpn','sdn','mts','ma','spbu','bca','bri','bni','btn'
  ]);

  /**
   * Title Case cerdas: singkatan tetap UPPERCASE, kata sambung tetap lowercase.
   * Contoh: "SMK NEGERI 1 PRACIMANTORO" => "SMK Negeri 1 Pracimantoro"
   *         "TOKO MAJU JAYA" => "Toko Maju Jaya"
   */
  function toTitleCase(str) {
    if (!str || typeof str !== 'string') return str;
    const trimmed = str.trim();
    if (!trimmed) return trimmed;
    return trimmed.split(/\s+/).map((word, idx) => {
      const clean = word.replace(/^[.,;:()\-"']+|[.,;:()\-"']+$/g, '');
      const lower = clean.toLowerCase();
      if (UPPER_ABBR_SET.has(lower)) return word.replace(clean, clean.toUpperCase());
      if (idx > 0 && LOWER_WORDS_SET.has(lower)) return word.toLowerCase();
      if (/^\d+$/.test(clean)) return word;
      return word.replace(clean, clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase());
    }).join(' ');
  }

  /**
   * Sentence case: hanya huruf pertama tiap kalimat yang kapital.
   * Dipakai untuk teks panjang (kesimpulan, saran, sejarah, visi, misi).
   * Contoh: "KAMI BERHARAP LAPORAN INI BERMANFAAT" => "Kami berharap laporan ini bermanfaat"
   */
  function toSentenceCase(str) {
    if (!str || typeof str !== 'string') return str;
    const trimmed = str.trim();
    if (!trimmed) return trimmed;
    // Lowercase semua, lalu kapitalkan awal tiap kalimat
    return trimmed.toLowerCase()
      .replace(/(^|[.!?]\s+)([a-z])/g, (m, sep, ch) => sep + ch.toUpperCase())
      .replace(/^([a-z])/, ch => ch.toUpperCase());
  }

  /**
   * Normalisasi nama orang: Title Case dengan gelar akademik yang tepat.
   * Contoh: "AHMAD FAUZI S.KOM M.T" => "Ahmad Fauzi S.Kom M.T"
   */
  function normalizeName(str) {
    if (!str || typeof str !== 'string') return str;
    return str.trim().split(/\s+/).map(word => {
      // Gelar akademik: mengandung titik di tengah (S.Kom, M.T, S.Sn, dll.)
      if (/^[A-Za-z]+(\.[A-Za-z]+)+\.?$/.test(word)) {
        return word.split('.').map(seg => seg ? seg.charAt(0).toUpperCase() + seg.slice(1).toLowerCase() : '').join('.');
      }
      const lower = word.toLowerCase();
      if (UPPER_ABBR_SET.has(lower)) return word.toUpperCase();
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    }).join(' ');
  }

  // ==================== DATE FORMATTING ====================
  function formatDateId(isoStr) {
    if (!isoStr) return '';
    const months = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }

  function getYear(isoStr) {
    if (!isoStr) return new Date().getFullYear();
    const d = new Date(isoStr);
    return isNaN(d.getTime()) ? new Date().getFullYear() : d.getFullYear();
  }

  // Helper: Convert Base64 / Data URL to Uint8Array for docx ImageRun
  function base64ToUint8Array(base64OrDataUrl) {
    if (!base64OrDataUrl) return null;
    try {
      let base64 = base64OrDataUrl;
      if (base64.includes(',')) {
        base64 = base64.split(',')[1];
      }
      const binaryString = atob(base64);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      return bytes;
    } catch (e) {
      console.warn('[GENERATOR] Failed to convert base64 to Uint8Array:', e);
      return null;
    }
  }

  // Helper: Deteksi kategori jurusan dari JURUSAN SISWA
  function detectDeptCategory(jurusan = '', templateId = '', bidangUsaha = '') {
    const j = (jurusan || '').toLowerCase();
    const t = (templateId || '').toLowerCase();
    const b = (bidangUsaha || '').toLowerCase();
    // CCTV / Keamanan / Surveillance — hanya jika jurusan terkait teknik/jaringan/keamanan atau kosong
    const isNonTechDept = (
      j.includes('akuntansi') || j.includes('akl') || j.includes('keuangan') ||
      j.includes('kuliner') || j.includes('boga') || j.includes('pastry') ||
      j.includes('perhotelan') || j.includes('hotel') || j.includes('pariwisata') ||
      j.includes('manajemen perkantoran') || j.includes('mplb') || j.includes('otkp') ||
      j.includes('desain komunikasi') || j.includes('dkv') || j.includes('grafis') ||
      j.includes('multimedia') || j.includes('animasi') || j.includes('broadcasting') ||
      j.includes('rekayasa perangkat lunak') || j.includes('rpl') ||
      j.includes('otomotif') || j.includes('tkr') || j.includes('tbsm') ||
      j.includes('farmasi') || j.includes('keperawatan') || j.includes('listrik') || j.includes('mesin')
    );
    if (
      !isNonTechDept && (
        b.includes('cctv') || b.includes('kamera') || b.includes('surveillance') ||
        j.includes('cctv') || j.includes('surveillance') || j.includes('keamanan sistem')
      )
    ) {
      return 'CCTV';
    }
    if (t === 'tpl_kuliner' || j.includes('kuliner') || j.includes('boga') || j.includes('tata boga') || j.includes('pastry') || j.includes('restoran')) {
      return 'KULINER';
    }
    if (t === 'tpl_akl' || j.includes('akuntansi') || j.includes('akl') || j.includes('keuangan')) {
      return 'AKL';
    }
    if (t === 'tpl_rpl' || j.includes('rekayasa perangkat lunak') || j.includes('rpl') || j.includes('software') || j.includes('pemrograman')) {
      return 'RPL';
    }
    if (t === 'tpl_mm' || j.includes('multimedia') || j.includes('animasi') || j.includes('broadcasting') || j.includes('penyiaran') || j.includes('audio video') || j.includes('film')) {
      return 'MM';
    }
    if (t === 'tpl_dkv' || j.includes('desain komunikasi') || j.includes('dkv') || j.includes('grafis') || j.includes('grafika')) {
      return 'DKV';
    }
    if (t === 'tpl_mplb' || j.includes('manajemen perkantoran') || j.includes('mplb') || j.includes('administrasi perkantoran') || j.includes('otkp') || j.includes('sekretaris')) {
      return 'MPLB';
    }
    if (t === 'tpl_hotel' || j.includes('perhotelan') || j.includes('hotel') || j.includes('akomodasi') || j.includes('pariwisata')) {
      return 'HTL';
    }
    if (t === 'tpl_tkj' || j.includes('teknik komputer') || j.includes('tkj') || j.includes('jaringan') || j.includes('komputer') || j.includes('telekomunikasi')) {
      return 'TKJ';
    }
    return 'UMUM';
  }

  // Helper: Deteksi jenis TEMPAT PKL dari bidangUsaha (bukan dari jurusan siswa)
  // Ini memungkinkan cross-matrix: TKJ di hotel → konten IT hotel, bukan konten TKJ generik
  function detectBidangTempatPKL(bidangUsaha = '', namaPerusahaan = '') {
    const b = (bidangUsaha || '').toLowerCase();
    const n = (namaPerusahaan || '').toLowerCase();
    const all = b + ' ' + n;

    // Hotel / Penginapan / Hospitality
    if (all.includes('hotel') || all.includes('resort') || all.includes('penginapan') ||
        all.includes('losmen') || all.includes('villa') || all.includes('guest house') ||
        all.includes('hospitality') || all.includes('akomodasi')) return 'TEMPAT_HOTEL';

    // Restoran / Katering / Food & Beverage
    if (all.includes('restoran') || all.includes('restaurant') || all.includes('rumah makan') ||
        all.includes('katering') || all.includes('catering') || all.includes('warung') ||
        all.includes('kafe') || all.includes('cafe') || all.includes('bakery') ||
        all.includes('pastry') || all.includes('tata boga') || all.includes('food') ||
        all.includes('kuliner') || all.includes('dapur')) return 'TEMPAT_KULINER';

    // Bengkel / Servis / Otomotif
    if (all.includes('bengkel') || all.includes('otomotif') || all.includes('servis') ||
        all.includes('mekanik') || all.includes('spare part') || all.includes('motor') ||
        all.includes('mobil') || all.includes('kendaraan') || all.includes('oli')) return 'TEMPAT_BENGKEL';

    // Toko / Minimarket / Retail
    if (all.includes('toko') || all.includes('minimarket') || all.includes('supermarket') ||
        all.includes('retail') || all.includes('swalayan') || all.includes('warung') ||
        all.includes('dagang') || all.includes('perdagangan') || all.includes('market')) return 'TEMPAT_RETAIL';

    // Bank / Keuangan / Asuransi / Koperasi
    if (all.includes('bank') || all.includes('koperasi') || all.includes('asuransi') ||
        all.includes('leasing') || all.includes('bpr') || all.includes('pegadaian') ||
        all.includes('keuangan') || all.includes('finance') || all.includes('bri') ||
        all.includes('bni') || all.includes('bca') || all.includes('mandiri')) return 'TEMPAT_BANK';

    // Perkantoran / Instansi / Pemerintahan
    if (all.includes('kantor') || all.includes('dinas') || all.includes('pemerintah') ||
        all.includes('kelurahan') || all.includes('kecamatan') || all.includes('puskesmas') ||
        all.includes('bpd') || all.includes('kpu') || all.includes('kejaksaan') ||
        all.includes('pengadilan') || all.includes('kabupaten') || all.includes('instansi')) return 'TEMPAT_KANTOR';

    // Percetakan / Desain / Media
    if (all.includes('percetakan') || all.includes('cetak') || all.includes('studio') ||
        all.includes('desain') || all.includes('media') || all.includes('advertis') ||
        all.includes('grafis') || all.includes('digital printing')) return 'TEMPAT_MEDIA';

    // CCTV / Keamanan / Elektronik
    if (all.includes('cctv') || all.includes('keamanan') || all.includes('security') ||
        all.includes('elektronik') || all.includes('listrik') || all.includes('kabel') ||
        all.includes('alarm') || all.includes('surveillance')) return 'TEMPAT_CCTV';

    // IT / Komputer / Jaringan
    if (all.includes('komputer') || all.includes('it ') || all.includes('jaringan') ||
        all.includes('internet') || all.includes('software') || all.includes('teknologi') ||
        all.includes('digital') || all.includes('informatika')) return 'TEMPAT_IT';

    // Rumah Sakit / Klinik / Apotek / Kesehatan
    if (all.includes('rumah sakit') || all.includes('klinik') || all.includes('apotek') ||
        all.includes('kesehatan') || all.includes('puskesmas') || all.includes('bidan') ||
        all.includes('rs ') || all.includes('medis') || all.includes('farmasi')) return 'TEMPAT_RS';

    return 'TEMPAT_UMUM'; // default
  }

  // Helper: Hasilkan teks jurusan spesifik berdasarkan KOMBINASI jurusan × bidang tempat PKL
  function getJurusanBidangText(ctx, v = 0) {
    const dept = ctx.deptCategory || 'UMUM'; // jurusan siswa
    if (dept === 'UMUM') {
      const jurLabel = ctx.jurusan || 'bidang keahlian terkait';
      const compLabel = ctx.namaPerusahaan || 'tempat pelaksanaan PKL';
      return `Bagi siswa kompetensi keahlian ${jurLabel}, kegiatan PKL di ${compLabel} memberikan pengalaman nyata dalam menerapkan kompetensi kejuruan, memahami prosedur kerja standar (SOP), serta melatih kedisiplinan dan kerja sama profesional sesuai kebutuhan industri.`;
    }
    const bidangTempat = detectBidangTempatPKL(ctx.bidangUsaha || '', ctx.namaPerusahaan || '');
    const j = ctx.jurusan || dept;
    const p = ctx.namaPerusahaan || 'tempat PKL';

    // ── CROSS-MATRIX TEKS ──────────────────────────────────────────────
    // Format: [jurusan_siswa][bidang_tempat_pkl] → teks relevan
    const matrix = {
      // ── TKJ di berbagai tempat ──
      TKJ: {
        TEMPAT_HOTEL:   (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (industri perhotelan) memberikan pengalaman berharga dalam mengelola infrastruktur IT hotel, meliputi pengaturan jaringan WiFi kamar tamu, konfigurasi sistem reservasi berbasis komputer (PMS), pemeliharaan kamera CCTV di area hotel, instalasi dan troubleshooting perangkat kasir di restoran hotel, serta manajemen server data tamu.`,
        TEMPAT_KULINER: (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (industri kuliner) membuka wawasan tentang pemanfaatan teknologi komputer dalam operasional dapur modern, mencakup pengoperasian sistem kasir digital (POS), pengelolaan stok bahan baku berbasis software, koneksi jaringan WiFi area makan, serta pemeliharaan perangkat elektronik dapur.`,
        TEMPAT_BENGKEL: (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (bengkel otomotif) memberikan pengalaman praktis dalam pengelolaan sistem IT bengkel, meliputi pengoperasian software estimasi dan pencatatan servis kendaraan, jaringan LAN antar komputer kasir-mekanik, pemeliharaan perangkat komputer kantor, serta implementasi sistem antrian digital.`,
        TEMPAT_RETAIL:  (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (toko/retail) mengasah kemampuan dalam pengelolaan sistem IT ritel, mencakup pengoperasian mesin kasir dan barcode scanner, konfigurasi jaringan komputer toko, pemeliharaan sistem CCTV area belanja, serta troubleshooting printer nota dan perangkat point-of-sale.`,
        TEMPAT_BANK:    (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (lembaga keuangan) memberikan pengalaman mengelola infrastruktur IT perbankan, mencakup pemeliharaan jaringan komputer teller, dukungan teknis sistem informasi nasabah, konfigurasi keamanan jaringan, serta perawatan mesin ATM dan perangkat keras operasional kantor.`,
        TEMPAT_KANTOR:  (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (kantor/instansi pemerintah) melatih kemampuan pengelolaan infrastruktur IT perkantoran, meliputi instalasi dan konfigurasi jaringan LAN/WiFi, pemeliharaan komputer pegawai, manajemen printer jaringan, konfigurasi email server, serta dukungan teknis IT harian bagi staf kantor.`,
        TEMPAT_CCTV:    (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (bidang CCTV & keamanan) sangat berguna untuk meningkatkan kemampuan dalam instalasi kamera CCTV, penarikan dan penataan kabel koaksial maupun UTP, konfigurasi DVR/NVR, pengaturan sudut pandang kamera (angle), pemeliharaan sistem pengawasan, serta pengoperasian software monitoring jarak jauh.`,
        TEMPAT_IT:      (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (perusahaan IT) sangat berguna untuk meningkatkan kemampuan dalam perakitan dan konfigurasi komputer, instalasi sistem operasi, manajemen IP addressing, konfigurasi routing dan switching, setting wireless access point, serta penanganan troubleshooting perangkat keras dan jaringan.`,
        TEMPAT_RS:      (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (fasilitas kesehatan) memberikan pengalaman dalam pengelolaan infrastruktur IT rumah sakit/klinik, meliputi pemeliharaan jaringan komputer administrasi pasien, dukungan teknis sistem rekam medis elektronik, konfigurasi WiFi area publik, serta perawatan perangkat cetak dan antrian digital.`,
        TEMPAT_MEDIA:   (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (media/percetakan) mengasah kemampuan dalam pengelolaan infrastruktur IT studio kreatif, mencakup konfigurasi jaringan komputer desain, pemeliharaan workstation berspesifikasi tinggi, manajemen server penyimpanan file desain, serta troubleshooting printer dan perangkat output cetak.`,
        TEMPAT_UMUM:    (c) => `Bagi siswa jurusan ${j}, PKL di ${p} sangat berguna untuk meningkatkan kemampuan dalam perakitan komputer, instalasi sistem operasi, penarikan dan crimping kabel LAN, konfigurasi routing dan switching, setting wireless access point, serta penanganan troubleshooting perangkat keras dan jaringan.`
      },
      // ── AKL di berbagai tempat ──
      AKL: {
        TEMPAT_HOTEL:   (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (industri perhotelan) memberikan pengalaman berharga dalam akuntansi perhotelan, mencakup pencatatan pendapatan kamar dan restoran harian, rekonsiliasi kas front office, pengelolaan invoice tamu korporat, laporan okupansi hotel, serta pencatatan biaya operasional housekeeping dan F&B.`,
        TEMPAT_KULINER: (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (industri kuliner) mengasah kemampuan pembukuan usaha F&B, mencakup pencatatan omzet penjualan harian, pengelolaan struk dan nota pembayaran, rekap biaya bahan baku, perhitungan HPP menu, serta pelaporan keuangan sederhana usaha kuliner.`,
        TEMPAT_BENGKEL: (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (bengkel) memberikan pengalaman dalam pencatatan keuangan usaha servis otomotif, meliputi pembuatan faktur servis, pencatatan pembelian spare part, rekonsiliasi pendapatan harian, pengelolaan piutang langganan, serta pelaporan laba rugi bengkel per bulan.`,
        TEMPAT_RETAIL:  (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (toko/retail) mengasah keahlian dalam akuntansi perdagangan, mencakup pencatatan penjualan dan pembelian barang dagang, rekonsiliasi kas mesin kasir, pengelolaan stok barang, perhitungan margin keuntungan produk, serta pelaporan omzet dan laba rugi toko.`,
        TEMPAT_BANK:    (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (lembaga keuangan) memberikan pengalaman mendalam dalam administrasi keuangan perbankan, mencakup verifikasi slip setoran dan penarikan, pembukuan transaksi harian, rekonsiliasi saldo teller, pengelolaan dokumen kredit, serta kepatuhan pelaporan keuangan sesuai standar.`,
        TEMPAT_KANTOR:  (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (kantor/instansi) melatih keahlian akuntansi perkantoran, meliputi pengelolaan petty cash, pencatatan SPPD dan reimbursement, verifikasi tagihan vendor, pembukuan anggaran kegiatan, serta penyusunan laporan pertanggungjawaban keuangan instansi.`,
        TEMPAT_RS:      (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (fasilitas kesehatan) memberikan pengalaman dalam akuntansi rumah sakit/klinik, mencakup pencatatan tagihan pasien dan klaim asuransi BPJS, rekonsiliasi pendapatan harian poli/UGD, pengelolaan faktur obat dan alat kesehatan, serta pelaporan keuangan bulanan fasilitas kesehatan.`,
        TEMPAT_UMUM:    (c) => `Bagi siswa jurusan ${j}, PKL di ${p} sangat berguna untuk meningkatkan kemampuan dalam verifikasi bukti transaksi keuangan, pencatatan jurnal umum, posting ke buku besar, pengoperasian aplikasi spreadsheet dan software akuntansi, rekonsiliasi kas/bank, serta penyusunan laporan keuangan industri.`
      },
      // ── KULINER di berbagai tempat ──
      KULINER: {
        TEMPAT_HOTEL:   (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (hotel) membuka pengalaman dunia F&B perhotelan, mencakup persiapan dan penyajian breakfast buffet tamu hotel, pengolahan menu à la carte restoran, standar plating berstandar bintang, koordinasi kitchen brigade dapur hotel, serta higienitas food safety bertaraf internasional.`,
        TEMPAT_KULINER: (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (restoran/katering) sangat berguna untuk meningkatkan kemampuan dalam persiapan bahan makanan (mise en place), teknik memasak dan pengolahan hidangan berstandar industri, pengoperasian peralatan dapur komersial, penerapan sanitasi dan K3, serta seni penyajian hidangan (plating).`,
        TEMPAT_KANTOR:  (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (kantor/instansi dengan layanan katering) memberikan pengalaman dalam penyelenggaraan katering rapat dan jamuan resmi, mencakup perencanaan menu jamuan pejabat, persiapan snack box dan nasi kotak berstandar, penyajian prasmanan resmi, serta tata cara servis makanan dalam acara formal.`,
        TEMPAT_RS:      (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (rumah sakit) memberikan pengalaman khusus dalam pengolahan makanan diit pasien, mencakup penyusunan menu makan pasien sesuai kebutuhan kalori, pengolahan makanan lunak/diit, standar higienitas gizi rumah sakit, distribusi tray makanan ke bangsal, serta penataan porsi standar gizi.`,
        TEMPAT_UMUM:    (c) => `Bagi siswa jurusan ${j}, PKL di ${p} sangat berguna untuk meningkatkan kemampuan dalam persiapan bahan makanan (mise en place), teknik memasak dan pengolahan hidangan berstandar industri, pengoperasian peralatan dapur komersial, penerapan sanitasi dan K3, serta seni penyajian hidangan (plating).`
      },
      // ── HTL (Perhotelan) di berbagai tempat ──
      HTL: {
        TEMPAT_HOTEL:   (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (hotel) sangat berguna untuk menguasai standar operasional industri hospitality, mencakup tata graha (housekeeping, room cleaning & making bed), penataan linen dan binatu, pelayanan front desk dan reservasi tamu, penanganan keluhan tamu dengan keramahan profesional, serta standar kebersihan dan sanitasi hotel berbintang.`,
        TEMPAT_KULINER: (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (restoran/katering) mengembangkan kompetensi perhotelan pada sisi Food & Beverage Service, mencakup tata cara servis makanan dan minuman tamu, pengetahuan menu dan wine pairing, set up meja makan (table setting) standar restoran, pengambilan pesanan tamu (taking order), serta standar kebersihan area dining.`,
        TEMPAT_KANTOR:  (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (kantor/instansi) mengasah keterampilan pelayanan prima dalam konteks perkantoran, mencakup layanan resepsionis profesional, tata cara menerima tamu penting, pengelolaan ruang rapat dan fasilitas, penyiapan akomodasi tamu VIP instansi, serta standar komunikasi dan etiket profesional.`,
        TEMPAT_RS:      (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (fasilitas kesehatan) memberikan pengalaman dalam pelayanan hospitality di lingkungan medis, mencakup penyambutan pasien/pengunjung dengan ramah, pengelolaan kebersihan dan kerapian ruang tunggu, penyiapan ruang konsultasi/periksa, distribusi fasilitas pasien (linen, selimut), serta standar kebersihan area publik.`,
        TEMPAT_UMUM:    (c) => `Bagi siswa jurusan ${j}, PKL di ${p} sangat berguna untuk menguasai standar operasional industri hospitality, mencakup tata graha (housekeeping, room cleaning & making bed), penataan linen dan binatu, pelayanan front desk dan reservasi tamu, penanganan keluhan tamu dengan keramahan profesional, serta standar kebersihan dan sanitasi.`
      },
      // ── RPL di berbagai tempat ──
      RPL: {
        TEMPAT_HOTEL:   (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (hotel) memberikan pengalaman pengembangan dan pemeliharaan sistem IT perhotelan, mencakup customisasi sistem reservasi online hotel, pemeliharaan aplikasi front office (PMS), pengembangan fitur website booking kamar, serta manajemen database tamu hotel.`,
        TEMPAT_RETAIL:  (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (toko/retail) mengasah kemampuan pengembangan sistem informasi ritel, mencakup pemeliharaan aplikasi kasir (POS), pengembangan fitur manajemen stok barang, pembuatan laporan penjualan otomatis, serta integrasi barcode scanner dengan database produk.`,
        TEMPAT_KANTOR:  (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (kantor/instansi) memberikan pengalaman dalam pengembangan sistem informasi perkantoran, mencakup pembuatan aplikasi manajemen surat masuk/keluar, sistem absensi digital, otomatisasi laporan berbasis spreadsheet/database, serta pemeliharaan website resmi instansi.`,
        TEMPAT_UMUM:    (c) => `Bagi siswa jurusan ${j}, PKL di ${p} sangat berguna untuk meningkatkan kemampuan dalam perancangan arsitektur perangkat lunak, penulisan kode program (coding), perancangan dan manajemen basis data, pengujian sistem (testing), serta debugging dan pemeliharaan aplikasi.`
      },
      // ── MM (Multimedia) di berbagai tempat ──
      MM: {
        TEMPAT_HOTEL:   (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (hotel) memberikan pengalaman produksi konten kreatif industri hospitality, mencakup pembuatan video promosi fasilitas hotel, fotografi produk kamar dan restoran, desain materi promosi digital (banner sosmed, flyer), pembuatan video tour virtual hotel, serta pengelolaan konten Instagram/TikTok hotel.`,
        TEMPAT_KULINER: (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (restoran/kuliner) mengasah kemampuan produksi konten F&B, mencakup fotografi menu makanan (food photography), pembuatan video proses memasak (cooking video), desain template menu digital, produksi iklan kuliner untuk media sosial, serta editing video promosi restoran.`,
        TEMPAT_MEDIA:   (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (percetakan/studio media) sangat berguna untuk meningkatkan kemampuan dalam pra-produksi naskah dan storyboard, pengoperasian kamera profesional dan tata pencahayaan (lighting), penyuntingan video non-linear (editing), pembuatan animasi 2D/3D, motion graphics, serta tata suara dan ekspor konten digital berstandar industri.`,
        TEMPAT_KANTOR:  (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (kantor/instansi) memberikan pengalaman produksi multimedia untuk keperluan pemerintahan/perkantoran, mencakup pembuatan video dokumentasi kegiatan dinas, desain infografis laporan tahunan, produksi video sosialisasi program, serta pengelolaan galeri foto kegiatan resmi.`,
        TEMPAT_UMUM:    (c) => `Bagi siswa jurusan ${j}, PKL di ${p} sangat berguna untuk meningkatkan kemampuan dalam pra-produksi naskah dan storyboard, pengoperasian kamera profesional dan tata pencahayaan (lighting), penyuntingan video non-linear (editing), pembuatan animasi 2D/3D, motion graphics, serta tata suara dan ekspor konten digital berstandar industri.`
      },
      // ── DKV di berbagai tempat ──
      DKV: {
        TEMPAT_HOTEL:   (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (hotel) memberikan pengalaman dalam branding dan desain visual hospitality, mencakup perancangan desain menu restoran, pembuatan signage dan wayfinding hotel, desain materi promosi kamar (flyer, brosur), pembuatan template kartu ucapan tamu, serta perancangan identitas visual program loyalitas hotel.`,
        TEMPAT_RETAIL:  (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (toko/retail) mengasah kemampuan desain komunikasi visual ritel, mencakup perancangan banner dan poster promosi toko, desain kemasan produk unggulan, pembuatan label harga yang menarik, desain materi branding musiman (hari raya, sale), serta layout katalog produk cetak/digital.`,
        TEMPAT_MEDIA:   (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (studio desain/percetakan) sangat berguna untuk mengasah keahlian dalam penerjemahan brief desain, eksplorasi konsep kreatif, perancangan identitas visual (branding & logo), tipografi dan tata letak media publikasi, pengoperasian software grafis vektor/raster, serta standarisasi persiapan file pra-cetak (pre-press).`,
        TEMPAT_UMUM:    (c) => `Bagi siswa jurusan ${j}, PKL di ${p} sangat berguna untuk mengasah keahlian dalam penerjemahan brief desain, eksplorasi konsep kreatif, perancangan identitas visual (branding & logo), tipografi dan tata letak media publikasi, pengoperasian software grafis vektor/raster, serta standarisasi persiapan file pra-cetak (pre-press).`
      },
      // ── MPLB di berbagai tempat ──
      MPLB: {
        TEMPAT_HOTEL:   (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (hotel) mengembangkan kompetensi administrasi perkantoran dalam konteks hospitality, mencakup pengelolaan korespondensi tamu VIP, manajemen reservasi kamar via surat elektronik, pengarsipan dokumen kontrak korporat, penyusunan laporan occupancy harian, serta koordinasi administrasi antar departemen hotel.`,
        TEMPAT_BANK:    (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (lembaga keuangan) mengasah kemampuan administrasi layanan perbankan, mencakup pengelolaan dokumen pembukaan rekening nasabah, pengarsipan berkas kredit, pengoperasian mesin kantor (printer, scanner, mesin fotokopi), penyambutan nasabah dengan standar pelayanan prima, serta pengelolaan surat menyurat dinas.`,
        TEMPAT_KANTOR:  (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (kantor/instansi pemerintah) sangat berguna untuk meningkatkan kemampuan dalam tata kelola korespondensi dan persuratan resmi, manajemen kearsipan manual maupun digital, pelayanan prima (service excellence), pengelolaan agenda pimpinan dan rapat kerja, serta otomatisasi administrasi perkantoran modern.`,
        TEMPAT_RS:      (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (fasilitas kesehatan) memberikan pengalaman administrasi dalam lingkungan medis, mencakup pengelolaan rekam medis dan antrian pasien, pengarsipan berkas klaim BPJS, korespondensi dengan dinas kesehatan, penyusunan laporan kegiatan poli/klinik, serta pelayanan informasi pasien yang ramah dan profesional.`,
        TEMPAT_UMUM:    (c) => `Bagi siswa jurusan ${j}, PKL di ${p} sangat berguna untuk meningkatkan kemampuan dalam tata kelola korespondensi dan persuratan resmi, manajemen kearsipan manual maupun digital, pelayanan prima (service excellence), pengelolaan agenda pimpinan dan rapat kerja, serta otomatisasi administrasi perkantoran modern.`
      },
      // ── CCTV di berbagai tempat ──
      CCTV: {
        TEMPAT_HOTEL:   (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (hotel) memberikan pengalaman instalasi sistem keamanan berbasis CCTV untuk industri perhotelan, mencakup pemasangan kamera di area lobi, koridor, parkir, dan ruang publik hotel, konfigurasi NVR hotel, pengaturan akses remote monitoring manajemen hotel, serta pemeliharaan berkala sistem pengawasan.`,
        TEMPAT_RETAIL:  (c) => `Bagi siswa jurusan ${j}, PKL di ${p} (toko/retail) mengasah kemampuan instalasi CCTV untuk pengamanan area perbelanjaan, mencakup penentuan titik kamera strategis di kasir, etalase, dan pintu masuk, konfigurasi DVR toko, pengaturan rekaman terjadwal, serta troubleshooting gangguan sistem pengawasan.`,
        TEMPAT_UMUM:    (c) => `Bagi siswa jurusan ${j}, PKL di ${p} sangat berguna untuk meningkatkan kemampuan dalam instalasi kamera CCTV, penarikan dan penataan kabel koaksial maupun UTP, konfigurasi DVR/NVR, pengaturan sudut pandang kamera (angle), pemeliharaan sistem pengawasan, serta pengoperasian software monitoring jarak jauh.`
      },
      // ── Jurusan Umum / Lainnya (tidak pernah dipaksa ke TKJ) ──
      UMUM: {
        TEMPAT_HOTEL:   (c) => `Bagi siswa jurusan ${j}, PKL di ${p} memberikan pengalaman praktik kerja nyata di lingkungan industri perhotelan dan pelayanan yang sesuai dengan kompetensi keahlian ${j}.`,
        TEMPAT_KULINER: (c) => `Bagi siswa jurusan ${j}, PKL di ${p} memberikan pengalaman kerja operasional pada industri kuliner serta penerapan disiplin kerja, ketelitian, dan pelayanan profesional.`,
        TEMPAT_RETAIL:  (c) => `Bagi siswa jurusan ${j}, PKL di ${p} memberikan pengalaman langsung dalam operasional usaha, pelayanan pelanggan, dan pengelolaan aktivitas kerja sesuai kompetensi keahlian ${j}.`,
        TEMPAT_KANTOR:  (c) => `Bagi siswa jurusan ${j}, PKL di ${p} mengasah keterampilan administrasi, koordinasi tim, dan pelaksanaan tugas profesional sesuai bidang keahlian ${j}.`,
        TEMPAT_UMUM:    (c) => `Bagi siswa jurusan ${j}, PKL di ${p} sangat berguna untuk menerapkan ilmu pengetahuan dan keterampilan praktis sesuai kompetensi keahlian ${j} dalam lingkungan kerja nyata, sekaligus membentuk kedisiplinan, tanggung jawab, dan etos kerja profesional.`
      }
    };

    // Ambil teks dari matrix: jurusan siswa + bidang tempat PKL (fallback netral UMUM, BUKAN TKJ)
    const deptMatrix = matrix[dept] || matrix['UMUM'];
    const fn = deptMatrix[bidangTempat] || deptMatrix['TEMPAT_UMUM'];
    if (fn) return fn(ctx);

    // Fallback ke teks generik sesuai jurusan pengguna
    const deptList = TEXT_VARIANTS.jurusanBab1[dept];
    if (deptList) return (deptList[v % deptList.length] || deptList[0])(ctx);
    return matrix['UMUM']['TEMPAT_UMUM'](ctx);
  }

  // ==================== ANTI-PLAGIARISM MULTI-VARIANT TEXT SYSTEM ====================
  // Provides 4 distinct narrative styles per jurusan to guarantee unique reports across peers:
  // Variant 0: Formal & Akademis (Struktur Baku & Mendalam)
  // Variant 1: Praktisi & Industri (Fokus Keterampilan Kerja & Etos Industri)
  // Variant 2: Dinamis & Inovatif (Fokus Transformasi Modern & Efisiensi)
  // Variant 3: Prosedural & Standar Mutu (Fokus SOP, K3LH, & Pengujian Presisi)

  function getVariantIndex(data) {
    if (data && typeof data.variantIndex === 'number' && data.variantIndex >= 0) {
      return Math.floor(data.variantIndex) % 20;
    }
    const seed = `${data?.nis || ''}_${data?.namaSiswa || ''}_${data?.namaPerusahaan || ''}_${data?.kelas || ''}`.trim();
    if (!seed) return 0;
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash << 5) - hash + seed.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash) % 20;
  }

  // ==================== 20-VARIANT TEXT LIBRARY ====================
  // Each array must contain exactly 20 unique entries (indices 0–19).
  // The getVariantIndex() hash distributes students evenly across all 20 styles.
  const TEXT_VARIANTS = {
    kataPengantar: {
      p1: [
        /* v0 */ (c) => `Puji syukur selalu terpanjatkan atas kehadirat Allah SWT yang telah melimpahkan nikmat, rahmat, serta hidayah-Nya kepada penulis. Pada kesempatan ini penulis menyampaikan terima kasih kepada semua pihak yang terlibat dalam penyusunan laporan sehingga penulis dapat menyelesaikan kegiatan Praktik Kerja Lapangan (PKL) yang dilaksanakan pada tanggal ${c.tanggalMulai} sampai dengan ${c.tanggalSelesai} dan juga telah selesai dalam menyusun laporan Praktik Kerja Lapangan (PKL).`,
        /* v1 */ (c) => `Rasa syukur yang mendalam penulis haturkan ke hadirat Tuhan Yang Maha Esa atas limpahan kesehatan dan kemudahan yang diberikan, sehingga rangkaian kegiatan Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} terhitung sejak ${c.tanggalMulai} hingga ${c.tanggalSelesai} dapat terlaksana dengan baik, lancar, serta tersusunnya laporan pertanggungjawaban ini.`,
        /* v2 */ (c) => `Segala puji dan syukur penulis panjatkan kepada Allah SWT yang telah menganugerahkan kekuatan, bimbingan, dan kelancaran kepada penulis selama menjalani program Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} pada periode ${c.tanggalMulai} s.d. ${c.tanggalSelesai}, hingga naskah laporan akhir ini dapat dirampungkan sebagaimana mestinya.`,
        /* v3 */ (c) => `Dengan memanjatkan puji dan syukur ke hadirat Tuhan Yang Maha Kuasa, penulis bersyukur telah menyelesaikan seluruh rangkaian tugas Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} dari tanggal ${c.tanggalMulai} sampai dengan ${c.tanggalSelesai}. Laporan ini merupakan wujud rangkuman komprehensif atas ilmu dan pengalaman yang diperoleh di dunia kerja.`,
        /* v4 */ (c) => `Alhamdulillah, dengan penuh rasa syukur penulis panjatkan kepada Allah SWT yang telah memberikan nikmat berupa kesehatan, ilmu, dan ketekunan, sehingga penulis berhasil menuntaskan Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} selama periode ${c.tanggalMulai} hingga ${c.tanggalSelesai} serta berhasil menyusun laporan ini.`,
        /* v5 */ (c) => `Puji dan syukur penulis sampaikan ke hadirat Allah Yang Maha Kuasa atas karunia iman, sehat, dan kemudahan yang dianugerahkan, sehingga program Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} yang berlangsung dari ${c.tanggalMulai} sampai ${c.tanggalSelesai} berjalan dengan lancar dan laporan pertanggungjawaban ini dapat tersusun dengan baik.`,
        /* v6 */ (c) => `Syukur alhamdulillah senantiasa penulis panjatkan ke hadirat Tuhan Yang Maha Esa, yang telah memberikan petunjuk, kekuatan, serta semangat yang tak ternilai selama pelaksanaan Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan}, yang dilaksanakan pada tanggal ${c.tanggalMulai} sampai dengan ${c.tanggalSelesai}.`,
        /* v7 */ (c) => `Atas berkat rahmat dan ridho Allah SWT, penulis bersyukur dapat merampungkan kegiatan Praktik Kerja Lapangan (PKL) yang berlangsung di ${c.namaPerusahaan} pada rentang tanggal ${c.tanggalMulai} s.d. ${c.tanggalSelesai}, serta menyelesaikan penyusunan laporan akhir PKL ini sebagai bukti tanggungjawab akademis.`,
        /* v8 */ (c) => `Dengan mengucap puji syukur ke hadirat Tuhan Yang Maha Esa atas segala nikmat, kemudahan, dan karunia-Nya, penulis akhirnya mampu menyelesaikan kegiatan Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} dari tanggal ${c.tanggalMulai} hingga ${c.tanggalSelesai} beserta penyusunan laporan ini.`,
        /* v9 */ (c) => `Puji syukur yang tak terhingga penulis panjatkan kepada Allah SWT atas pertolongan dan bimbingan-Nya selama proses Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan}. Dengan ridho-Nya, seluruh rangkaian kegiatan sejak ${c.tanggalMulai} hingga ${c.tanggalSelesai} dapat terselesaikan dengan penuh rasa syukur.`,
        /* v10 */ (c) => `Penulis memanjatkan puji syukur ke hadirat Tuhan Yang Maha Esa atas kemurahan dan kasih sayang-Nya yang tiada batas. Karenanya, seluruh program Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} pada periode ${c.tanggalMulai} sampai ${c.tanggalSelesai} dapat diselesaikan dengan hasil yang membanggakan.`,
        /* v11 */ (c) => `Dengan segenap rasa syukur kepada Tuhan Yang Maha Esa atas petunjuk dan kemudahan yang telah dilimpahkan, penulis dengan bangga menyatakan telah berhasil menyelesaikan Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} mulai tanggal ${c.tanggalMulai} sampai dengan ${c.tanggalSelesai}.`,
        /* v12 */ (c) => `Segala puji hanya milik Allah SWT, Tuhan Yang Maha Esa, yang atas izin-Nya kegiatan Praktik Kerja Lapangan (PKL) yang penulis laksanakan di ${c.namaPerusahaan} selama rentang ${c.tanggalMulai} hingga ${c.tanggalSelesai} dapat berjalan dengan baik dan laporan ini dapat tersusun tepat waktu.`,
        /* v13 */ (c) => `Tiada ungkapan yang paling pantas selain rasa syukur kepada Allah SWT atas nikmat yang berlimpah, sehingga penulis mampu menyelesaikan Praktik Kerja Lapangan (PKL) yang dilaksanakan di ${c.namaPerusahaan} sejak ${c.tanggalMulai} hingga ${c.tanggalSelesai} dengan lancar dan hasil yang memuaskan.`,
        /* v14 */ (c) => `Penulis memanjatkan syukur yang sebesar-besarnya kepada Allah Subhanahu wa Ta'ala atas segala limpahan rahmat dan hidayah-Nya, yang menjadikan penulis mampu mengikuti dan menyelesaikan Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} pada ${c.tanggalMulai} sampai dengan ${c.tanggalSelesai}.`,
        /* v15 */ (c) => `Dengan penuh rasa takzim, penulis memanjatkan puji syukur kehadirat Tuhan Yang Maha Esa yang senantiasa memberikan kesehatan, ilmu, dan rezeki kepada hamba-Nya. Atas karunia tersebut, penulis dapat melaksanakan PKL di ${c.namaPerusahaan} dari ${c.tanggalMulai} s.d. ${c.tanggalSelesai} serta menyusun laporan ini dengan baik.`,
        /* v16 */ (c) => `Ungkapan rasa syukur tiada hentinya penulis sampaikan kepada Tuhan Yang Maha Esa atas perlindungan dan bimbingan yang senantiasa menyertai penulis dalam setiap langkah, termasuk selama melaksanakan PKL di ${c.namaPerusahaan} dari ${c.tanggalMulai} hingga ${c.tanggalSelesai}.`,
        /* v17 */ (c) => `Segala puji bagi Allah SWT, yang atas rahmat dan karunia-Nya, penulis diberi kemampuan untuk menjalani dan menyelesaikan program Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} pada tanggal ${c.tanggalMulai} s/d ${c.tanggalSelesai} serta berhasil menuangkannya dalam bentuk laporan tertulis ini.`,
        /* v18 */ (c) => `Rasa syukur dan terima kasih yang tulus penulis haturkan ke hadirat Allah SWT yang telah memudahkan segala urusan, sehingga kegiatan Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} yang berlangsung dari tanggal ${c.tanggalMulai} sampai ${c.tanggalSelesai} dapat penulis ikuti hingga tuntas.`,
        /* v19 */ (c) => `Penulis bersyukur kepada Allah Yang Maha Pengasih lagi Maha Penyayang atas setiap nikmat yang diberikan, sehingga kegiatan Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} dari ${c.tanggalMulai} sampai dengan ${c.tanggalSelesai} berjalan dengan baik dan laporan ini dapat disusun dengan penuh kesungguhan.`
      ],
      p2: [
        /* v0 */ (c) => `Laporan ini dibuat sebagai bentuk pertanggungjawaban secara tertulis atas pelaksanaan Praktik Kerja Lapangan yang telah saya lakukan di ${c.namaPerusahaan}. Selama proses pengerjaan hingga pembuatan laporan ini, penulis mendapatkan banyak bantuan, dukungan, dan arahan dari berbagai pihak. Oleh karena itu, dalam kesempatan ini, penulis ingin menyampaikan rasa terima kasih kepada :`,
        /* v1 */ (c) => `Penyusunan laporan PKL ini dimaksudkan untuk mendokumentasikan setiap tahapan kegiatan, kompetensi teknis, serta pengalaman industri yang telah dipelajari di ${c.namaPerusahaan}. Keberhasilan ini tidak terlepas dari bimbingan dan dukungan berharga dari berbagai pihak. Rasa hormat dan terima kasih sebesar-besarnya penulis haturkan kepada:`,
        /* v2 */ (c) => `Karya tulis ini disusun sebagai salah satu syarat kelulusan dan pemenuhan kurikulum kejuruan setelah melaksanakan praktik kerja di ${c.namaPerusahaan}. Penulis menyadari sepenuhnya bahwa penyusunan laporan ini dapat terselesaikan berkat bantuan, motivasi, dan fasilitas dari berbagai pihak. Pada kesempatan berharga ini, penulis mengucapkan terima kasih kepada:`,
        /* v3 */ (c) => `Laporan ini menjadi bukti tertulis dari dedikasi dan keterlibatan langsung penulis dalam kegiatan operasional di ${c.namaPerusahaan}. Segala ilmu, arahan, dan kesempatan yang telah diberikan oleh para pembimbing sangatlah berharga bagi masa depan penulis. Untuk itu, penulis menyampaikan ucapan terima kasih yang tulus kepada:`,
        /* v4 */ (c) => `Laporan Praktik Kerja Lapangan ini merupakan hasil dokumentasi dan refleksi atas pengalaman nyata yang penulis peroleh selama bertugas di ${c.namaPerusahaan}. Berhasilnya penyelesaian laporan ini tidak lepas dari bantuan berbagai pihak yang berjasa. Dengan tulus penulis menyampaikan penghargaan dan terima kasih kepada:`,
        /* v5 */ (c) => `Dokumen laporan ini disusun guna memenuhi persyaratan akademis dan sebagai wujud pertanggungjawaban atas kegiatan PKL yang penulis ikuti di ${c.namaPerusahaan}. Selama proses penyusunan, penulis mendapatkan dukungan penuh dari berbagai pihak yang sangat berjasa. Maka dari itu, penulis mengucapkan terima kasih yang tulus kepada:`,
        /* v6 */ (c) => `Sebagai bentuk tanggung jawab dan bukti keterlibatan nyata dalam dunia kerja industri, laporan PKL ini penulis susun dengan sepenuh hati setelah menjalani kegiatan di ${c.namaPerusahaan}. Keberhasilan penyusunan laporan ini merupakan hasil dukungan dan bimbingan dari berbagai pihak terkait. Karenanya, penulis mengucapkan rasa terima kasih kepada:`,
        /* v7 */ (c) => `Laporan kegiatan Praktik Kerja Lapangan (PKL) ini penulis buat sebagai bahan evaluasi diri dan pemenuhan persyaratan dari sekolah setelah menjalani kegiatan di ${c.namaPerusahaan}. Penulis amat berterima kasih atas segala kontribusi dan dukungan dari pihak-pihak yang telah membantu. Secara khusus, penulis mengucapkan terima kasih kepada:`,
        /* v8 */ (c) => `Penulis mempersembahkan laporan pelaksanaan PKL ini sebagai rekam jejak pembelajaran yang penulis tempuh selama bertugas di ${c.namaPerusahaan}. Terwujudnya laporan ini merupakan buah dari bimbingan, doa, dan dukungan yang diberikan oleh banyak pihak. Oleh karena itu, penulis mengucapkan rasa syukur dan terima kasih kepada:`,
        /* v9 */ (c) => `Laporan ini tersusun sebagai bagian dari pertanggungjawaban akademis penulis atas program PKL yang diikuti di ${c.namaPerusahaan}. Dalam proses penyusunannya, penulis merasakan betapa besar peran dan dukungan dari berbagai pihak yang tidak bisa disebutkan satu persatu. Dengan bangga dan rasa terima kasih, penulis sampaikan apresiasi kepada:`,
        /* v10 */ (c) => `Naskah laporan ini merupakan salah satu keluaran penting dari program PKL yang penulis ikuti di ${c.namaPerusahaan}. Di balik tersusunnya laporan ini, terdapat peran besar dari orang-orang berjasa yang telah mendampingi dan membimbing penulis. Oleh karenanya, penulis menyampaikan rasa hormat dan terima kasih kepada:`,
        /* v11 */ (c) => `Laporan akhir PKL ini merupakan catatan atas segenap pengalaman berharga yang penulis peroleh selama menjalani penugasan di ${c.namaPerusahaan}. Dengan segala keterbatasan yang ada, penulis mampu menyelesaikan laporan ini berkat bimbingan dan dukungan dari berbagai pihak yang baik hati. Dengan penuh kerendahan hati, penulis mengucapkan terima kasih kepada:`,
        /* v12 */ (c) => `Penulisan laporan PKL ini merupakan bukti nyata dari proses belajar yang penulis jalani selama mengikuti kegiatan kerja praktik di ${c.namaPerusahaan}. Keberhasilan ini tentunya tidak luput dari kontribusi dan bantuan banyak pihak. Oleh sebab itu, penulis dengan hormat mengucapkan terima kasih yang sebesar-besarnya kepada:`,
        /* v13 */ (c) => `Tersusunnya laporan kegiatan PKL ini tidak terlepas dari peran serta seluruh pihak yang telah memberikan waktu, tenaga, dan pikirannya selama penulis bertugas di ${c.namaPerusahaan}. Penulis merasa sangat bersyukur mendapatkan dukungan luar biasa dari banyak pihak selama proses ini. Dengan setulus hati, penulis mengucapkan terima kasih kepada:`,
        /* v14 */ (c) => `Laporan Praktik Kerja Lapangan yang penulis susun ini merupakan hasil dari proses panjang yang penuh pembelajaran selama penulis berada di ${c.namaPerusahaan}. Keberhasilan yang diraih tentu tidak lepas dari peranan banyak pihak yang memberikan dukungan dan motivasi. Penulis mengucapkan terima kasih yang tak terhingga kepada:`,
        /* v15 */ (c) => `Dengan segala kerendahan hati, penulis mempersembahkan laporan PKL ini sebagai wujud syukur dan tanggungjawab atas kepercayaan yang diberikan oleh sekolah dan ${c.namaPerusahaan}. Banyak pihak yang turut berjasa dalam terselesaikannya laporan ini. Karenanya, penulis ingin mengucapkan terima kasih yang tulus dan sepenuh hati kepada:`,
        /* v16 */ (c) => `Laporan ini merupakan rangkuman perjalanan belajar penulis selama melaksanakan Praktik Kerja Lapangan di ${c.namaPerusahaan}. Dalam setiap langkah penyusunan laporan ini, penulis mendapat dukungan, arahan, dan semangat dari berbagai pihak. Oleh karena itu, penulis ingin mengucapkan terima kasih yang sebesar-besarnya kepada:`,
        /* v17 */ (c) => `Sebagai bentuk pertanggungjawaban akademis dan bukti keikutsertaan aktif dalam program PKL di ${c.namaPerusahaan}, penulis menyusun laporan ini dengan sepenuh kemampuan. Penulis amat menyadari bahwa pencapaian ini terwujud atas bantuan berbagai pihak. Maka penulis mengucapkan penghargaan serta terima kasih kepada:`,
        /* v18 */ (c) => `Laporan ini merupakan dokumentasi komprehensif atas kegiatan Praktik Kerja Lapangan yang penulis laksanakan dengan penuh semangat di ${c.namaPerusahaan}. Penulis sangat berterima kasih kepada semua pihak yang telah mendukung dan membantu dalam proses penyusunan laporan ini. Secara khusus, rasa terima kasih penulis sampaikan kepada:`,
        /* v19 */ (c) => `Penyusunan laporan akhir PKL ini merupakan satu tahap penting yang menandai selesainya perjalanan penulis di ${c.namaPerusahaan}. Setiap proses dalam penyusunannya sarat dengan bantuan, dorongan, dan petunjuk dari berbagai pihak yang berhati mulia. Penulis dengan bangga mengucapkan terima kasih dan penghargaan yang tulus kepada:`
      ],
      closing: [
        /* v0 */ () => `Laporan ini jauh dari kata kesempurnaan, kritik dan saran yang bersifat membangun sangat saya butuhkan. Harapan saya semoga laporan yang memuat pengalaman dan pengetahuan yang didapatkan selama melaksanakan Praktik Kerja Lapangan (PKL) ini dapat bermanfaat.`,
        /* v1 */ () => `Penulis menyadari bahwa dalam penyusunan laporan ini masih terdapat berbagai kekurangan. Oleh karena itu, penulis sangat mengharapkan saran serta kritik yang membangun dari para pembaca sekalian demi penyempurnaan di masa mendatang. Semoga laporan ini memberi manfaat dan wawasan bagi pembaca.`,
        /* v2 */ () => `Tiada gading yang tak retak, demikian halnya dengan penulisan laporan ini. Penulis senantiasa terbuka menerima kritik dan masukan yang konstruktif dari berbagai pihak. Akhir kata, besar harapan penulis semoga hasil pengalaman kerja ini mampu memberikan inspirasi dan referensi bagi adik-adik tingkat serta kemajuan almamater tercinta.`,
        /* v3 */ () => `Menyadari keterbatasan ilmu dan pengalaman yang dimiliki, penulis memohon maaf apabila terdapat kekeliruan dalam penulisan laporan ini. Segala bentuk tanggapan dan evaluasi yang mendidik akan diterima dengan senang hati. Semoga laporan ini dapat menjadi sumbangsih wawasan yang berguna bagi dunia pendidikan kejuruan.`,
        /* v4 */ () => `Penulis menyadari masih banyak kekurangan dalam penyajian laporan ini, dan dengan rendah hati terbuka terhadap setiap masukan dan koreksi yang membangun. Semoga laporan ini bermanfaat dan menginspirasi bagi semua pihak yang membacanya.`,
        /* v5 */ () => `Penulis memohon maaf yang sebesar-besarnya apabila dalam penulisan laporan ini masih terdapat kelemahan dan kekurangan. Kritik dan saran yang konstruktif sangat penulis nantikan demi perbaikan kualitas laporan ke depan. Semoga laporan ini berdaya guna bagi dunia pendidikan kejuruan.`,
        /* v6 */ () => `Penulis sangat menyadari bahwa laporan ini masih memerlukan banyak penyempurnaan. Oleh karena itu, kritik dan saran yang membangun sangat penulis harapkan dari semua pihak. Semoga laporan ini menjadi referensi yang berguna bagi generasi penerus yang akan melaksanakan PKL.`,
        /* v7 */ () => `Kesempurnaan hanya milik Tuhan Yang Maha Esa, sedangkan kekurangan adalah milik penulis. Maka penulis dengan lapang dada menerima segala bentuk kritik dan saran yang membangun. Semoga laporan PKL ini dapat memberikan manfaat nyata bagi seluruh pihak yang membutuhkan.`,
        /* v8 */ () => `Dalam kerendahan hati, penulis menyadari masih banyak hal yang perlu ditingkatkan dalam laporan ini. Penulis berharap agar pembaca berkenan memberikan kritik dan saran yang membangun. Semoga laporan ini menjadi awal yang baik bagi penulis dalam menapaki karir di dunia kerja.`,
        /* v9 */ () => `Penulis mengucapkan permohonan maaf yang tulus atas segala kekurangan yang mungkin dijumpai dalam laporan ini. Masukan dan koreksi yang bersifat membangun sangat penulis harapkan demi peningkatan kualitas di masa mendatang. Semoga laporan ini bermanfaat luas bagi dunia pendidikan kejuruan nasional.`,
        /* v10 */ () => `Sebagai penutup, penulis menyampaikan rasa maaf atas segala ketidaksempurnaan dalam laporan ini. Setiap kritik dan saran yang diberikan akan menjadi bahan perbaikan yang sangat berharga. Penulis berharap laporan ini dapat menjadi sumber referensi bagi adik-adik yang hendak melaksanakan PKL.`,
        /* v11 */ () => `Laporan ini tentu belum sempurna dan masih memerlukan masukan dari berbagai pihak. Penulis terbuka dan siap menerima setiap kritik dan saran yang membangun untuk penyempurnaan laporan ini. Harapan penulis, kiranya laporan ini menjadi bekal berharga bagi perjalanan karir ke depan.`,
        /* v12 */ () => `Penulis memohon maaf bila laporan ini masih terdapat kekurangan baik dari segi isi maupun penulisan. Saran dan masukan yang membangun sangat penulis butuhkan sebagai bahan evaluasi ke depan. Semoga laporan ini menjadi karya yang bermanfaat bagi perkembangan dunia pendidikan kejuruan.`,
        /* v13 */ () => `Penulis sepenuhnya menyadari bahwa laporan ini belum mencapai taraf sempurna. Segala kritik dan saran yang bersifat membangun dari para pembaca akan sangat membantu penulis untuk terus berkembang. Akhirnya, semoga laporan ini memberikan kontribusi positif bagi seluruh pemangku kepentingan dunia pendidikan.`,
        /* v14 */ () => `Tiada karya yang sempurna, begitu pula laporan ini. Penulis mohon maaf atas kekurangan yang ada dan sangat mengharapkan kritik serta saran yang membangun dari para pembaca. Besar harapan penulis agar laporan ini bisa menjadi referensi dan motivasi bagi generasi penerus.`,
        /* v15 */ () => `Dengan penuh kerendahan hati, penulis memohon maaf atas segala kekurangan yang terdapat dalam laporan ini. Saran, masukan, dan kritik yang bersifat konstruktif sangat penulis harapkan demi peningkatan kualitas penulisan ke depannya. Semoga laporan ini bermanfaat bagi banyak pihak.`,
        /* v16 */ () => `Penulis berharap laporan ini dapat bermanfaat dan menjadi bahan referensi bagi pihak-pihak yang memerlukannya. Namun penulis sadar sepenuhnya bahwa karya ini masih jauh dari sempurna. Oleh karena itu, penulis dengan tangan terbuka menerima segala bentuk masukan demi perbaikan.`,
        /* v17 */ () => `Penulis menyadari bahwa laporan ini masih memiliki banyak hal yang perlu diperbaiki dan disempurnakan. Oleh karena itu, saran dan kritik yang membangun dari pembaca sangat penulis butuhkan. Semoga laporan ini menjadi langkah awal yang baik dalam perjalanan penulis menuju dunia kerja profesional.`,
        /* v18 */ () => `Akhir kata, penulis mengucapkan permohonan maaf yang sebesar-besarnya apabila terdapat kesalahan dan kekurangan dalam penyusunan laporan ini. Penulis sangat mengharapkan masukan dan saran yang membangun dari berbagai pihak. Semoga laporan ini memberikan nilai tambah bagi kemajuan pendidikan kejuruan di Indonesia.`,
        /* v19 */ () => `Laporan ini adalah wujud terbaik dari kemampuan penulis saat ini, namun penulis tetap menyadari masih banyak ruang untuk perbaikan. Masukan yang bersifat membangun dan konstruktif dari semua pihak sangat penulis harapkan. Semoga laporan ini dapat menjadi karya yang bermakna bagi perkembangan diri penulis dan dunia pendidikan.
`
      ]
    },

    bab1: {
      latarBelakang: [
        /* v0 */ (c, jurText) => `Praktik Kerja Lapangan (PKL) adalah salah satu kegiatan yang wajib diikuti oleh siswa SMK, dengan tujuan memberikan pengalaman langsung dalam berbagai tugas dan lingkungan kerja. Melalui PKL, siswa bisa mendapatkan pengetahuan teori dari sekolah sekaligus mengaplikasikan langsung ilmu yang sudah dipelajari. Sehingga siswa bisa tahu cara kerja di industri, mulai dari metode kerja, cara menggunakan alat, sampai cara menerapkan aturan kerja yang berlaku. Selain itu, PKL juga membantu siswa mengenal lingkungan kerja secara langsung, sehingga bisa lebih siap menghadapi dunia kerja setelah lulus.\n\nPelaksanaan PKL berperan penting bagi siswa SMK karena dapat meningkatkan keterampilan, pengetahuan, dan pengalaman bekerja. Selama masa pelaksanaan PKL, para siswa diajarkan untuk bersikap disiplin, tanggung jawab, serta mampu bekerja sama dengan rekan sekerja. Siswa juga belajar berkomunikasi dengan baik, serta belajar mengatasi berbagai masalah yang muncul di lapangan. ${jurText} Dengan adanya kegiatan ini, diharapkan siswa menjadi lebih siap dalam bekerja, baik dalam hal keterampilan maupun sikap saat bekerja di ${c.namaPerusahaan}.`,
        /* v1 */ (c, jurText) => `Di era perkembangan teknologi dan persaingan industri modern, dunia kerja menuntut ketersediaan sumber daya manusia yang memiliki keahlian teruji, etos kerja tinggi, dan adaptif terhadap kemajuan zaman. Sekolah Menengah Kejuruan (SMK) sebagai lembaga pencetak tenaga kerja siap pakai memiliki tanggung jawab besar untuk menyelaraskan kurikulum pendidikannya dengan standar industri (DU/DI). Salah satu wujud nyata dari upaya tersebut adalah melalui penyelenggaraan program Praktik Kerja Lapangan (PKL).\n\nMelalui kegiatan PKL, para siswa tidak hanya mengamati, namun terlibat secara langsung dalam ritme kerja operasional harian. Proses ini membiasakan siswa mematuhi Prosedur Operasional Standar (POS), memprioritaskan keselamatan dan kesehatan kerja (K3LH), serta mengasah keterampilan berpikir kritis dalam menuntaskan penugasan lapangan. ${jurText} Seluruh proses belajar dan bekerja di ${c.namaPerusahaan} ini membentuk kedisiplinan dan profesionalisme yang sangat diperlukan dalam menghadapi dunia usaha.`,
        /* v2 */ (c, jurText) => `Pendidikan sistem kejuruan berorientasi pada pembentukan keahlian vokasional terapan yang selaras dengan kebutuhan dunia usaha dan dunia industri. Teori dan praktikum yang diberikan di bangku sekolah merupakan fondasi penting, namun pengalaman nyata di lapangan merupakan kunci utama dalam membentuk kompetensi yang utuh. Praktik Kerja Lapangan (PKL) hadir sebagai jembatan emas yang menghubungkan bekal teoritis siswa dengan realitas dinamika kerja yang sesungguhnya.\n\nSelama melaksanakan PKL, siswa berinteraksi langsung dengan para praktisi berpengalaman, menghadapi berbagai situasi kerja yang membutuhkan ketelitian, inisiatif, serta kerja sama tim yang solid. Pengalaman ini melatih siswa untuk tanggap, bertanggung jawab, dan memiliki komitmen mutu yang tinggi terhadap hasil kerja. ${jurText} Pelaksanaan PKL di ${c.namaPerusahaan} terbukti memberikan akselerasi yang signifikan terhadap kesiapan karir dan kematangan vokasi penulis.`,
        /* v3 */ (c, jurText) => `Tuntutan profesionalisme di dunia usaha mensyaratkan lulusan SMK memiliki kompetensi teknis yang kuat diimbangi dengan karakter kerja yang tangguh. Pengetahuan akademis semata tidaklah cukup tanpa adanya pembiasaan terhadap kultur kerja industri yang dinamis, cepat, dan berorientasi pada efisiensi. Oleh sebab itu, program Praktik Kerja Lapangan (PKL) menjadi pilar utama dalam kurikulum pendidikan kejuruan guna menumbuhkan kemandirian serta mentalitas kerja yang handal.\n\nDalam pelaksanaannya, PKL memberikan ruang seluas-luasnya bagi siswa untuk menguji pemahaman teori, mengeksplorasi penggunaan peralatan industri mutakhir, serta memahami alur koordinasi antar bagian dalam suatu institusi. ${jurText} Keikutsertaan penulis dalam kegiatan operasional di ${c.namaPerusahaan} telah membuka wawasan baru dan meningkatkan rasa percaya diri dalam melangkah menuju jenjang karir profesional.`,
        /* v4 */ (c, jurText) => `Sekolah Menengah Kejuruan (SMK) hadir dengan misi utama mencetak tenaga kerja yang terampil, kompeten, dan berkarakter sesuai kebutuhan industri. Salah satu program unggulan dalam mewujudkan misi tersebut adalah Praktik Kerja Lapangan (PKL), yang mempertemukan siswa secara langsung dengan dinamika nyata dunia usaha dan dunia industri (DU/DI).\n\nDalam pelaksanaannya, PKL menjadi wahana pembelajaran multi-dimensi bagi siswa. Selain melatih keahlian teknis sesuai bidang keahlian, PKL juga membentuk karakter kerja yang profesional, diantaranya: ketepatan waktu, kedisiplinan, rasa tanggung jawab, dan kemampuan berkolaborasi dalam tim. ${jurText} Semua kompetensi tersebut penulis kembangkan secara nyata selama bertugas di lingkungan ${c.namaPerusahaan}.`,
        /* v5 */ (c, jurText) => `Kualitas sumber daya manusia (SDM) merupakan faktor kunci yang menentukan daya saing suatu bangsa di pentas global. Untuk menghasilkan SDM yang unggul, lembaga pendidikan kejuruan dituntut mampu menjembatani dunia akademis dengan dunia kerja secara nyata. Program Praktik Kerja Lapangan (PKL) di SMK merupakan salah satu bentuk kongkret dari upaya strategis tersebut.\n\nMelalui PKL, siswa ditempa untuk memahami bagaimana teori-teori yang dipelajari di kelas dapat diaplikasikan dan bahkan dikembangkan dalam konteks kerja industri yang sesungguhnya. ${jurText} Pengalaman berharga ini, yang penulis peroleh di ${c.namaPerusahaan}, menjadi pondasi yang kokoh untuk melangkah ke jenjang karir berikutnya.`,
        /* v6 */ (c, jurText) => `Kemajuan industri yang pesat menuntut tersedianya angkatan kerja yang tidak hanya mampu secara teknis, tetapi juga memiliki kemampuan adaptasi dan pola pikir yang inovatif. Sekolah Menengah Kejuruan (SMK) berperan aktif dalam mencetak tenaga kerja demikian melalui kurikulum yang berorientasi pada praktik dan relevansi industri, salah satunya melalui program Praktik Kerja Lapangan (PKL).\n\nProgram PKL pada dasarnya adalah laboratorium nyata di mana siswa menghadapi tantangan kerja sesungguhnya, bukan sekadar simulasi. ${jurText} Selama bertugas di ${c.namaPerusahaan}, penulis berkesempatan untuk mengintegrasikan berbagai kompetensi kejuruan dalam menyelesaikan pekerjaan nyata, sebuah pengalaman yang tak ternilai harganya.`,
        /* v7 */ (c, jurText) => `Dunia pendidikan kejuruan di Indonesia terus bertransformasi guna menghasilkan lulusan yang relevan dan siap bersaing di era industri modern. Program Praktik Kerja Lapangan (PKL) merupakan tulang punggung dari transformasi tersebut, karena secara langsung menempatkan siswa SMK dalam ekosistem kerja yang nyata dan produktif.\n\nPKL memberikan kesempatan emas bagi siswa untuk menyerap budaya kerja profesional, mulai dari cara berkomunikasi, mengelola waktu, hingga menyelesaikan tugas dengan standar mutu yang ditetapkan industri. ${jurText} Melalui pengalaman langsung di ${c.namaPerusahaan}, penulis mendapatkan gambaran nyata dan komprehensif tentang tuntutan serta peluang di dunia kerja masa depan.`,
        /* v8 */ (c, jurText) => `Revolusi industri yang terus bergulir menuntut setiap individu untuk terus belajar dan mengembangkan kompetensinya secara berkelanjutan. Bagi siswa SMK, program Praktik Kerja Lapangan (PKL) merupakan salah satu gerbang terpenting untuk memasuki dan memahami dinamika dunia kerja modern sebelum benar-benar terjun ke dalamnya.\n\nSelama program PKL berlangsung, siswa ditantang untuk mandiri, proaktif, dan kritis dalam menghadapi berbagai situasi kerja yang kompleks. ${jurText} Keterlibatan penulis dalam kegiatan operasional di ${c.namaPerusahaan} telah memberikan pelajaran hidup yang jauh melampaui apa yang bisa didapatkan di dalam kelas.`,
        /* v9 */ (c, jurText) => `Keselarasan antara kurikulum pendidikan kejuruan dengan kebutuhan nyata industri adalah tantangan yang terus diupayakan oleh lembaga pendidikan SMK di seluruh Indonesia. Program Praktik Kerja Lapangan (PKL) hadir sebagai solusi konkret untuk menutup kesenjangan tersebut, dengan cara menempatkan siswa langsung di jantung operasional industri.\n\nDengan terjun langsung ke lapangan, siswa bukan hanya belajar mengoperasikan alat atau menjalankan prosedur, melainkan juga belajar membangun mentalitas seorang profesional sejati. ${jurText} Praktik di ${c.namaPerusahaan} telah membentuk karakter penulis menjadi lebih matang, tangguh, dan siap menghadapi persaingan global.`,
        /* v10 */ (c, jurText) => `Menyiapkan generasi muda yang kompeten, produktif, dan berkarakter merupakan amanah mulia yang diemban oleh Sekolah Menengah Kejuruan (SMK). Program Praktik Kerja Lapangan (PKL) adalah manifestasi nyata dari amanah tersebut, sebuah program yang dirancang untuk memberi siswa pengalaman kerja yang autentik dan terstruktur.\n\nDalam program PKL, setiap siswa berpeluang untuk mengukur sejauh mana kompetensinya telah berkembang dan aspek apa yang masih perlu ditingkatkan. ${jurText} Kesempatan berharga tersebut penulis manfaatkan sebaik-baiknya selama menjalani tugas di ${c.namaPerusahaan}, sehingga penulis kini merasa lebih siap dan percaya diri menatap masa depan.`,
        /* v11 */ (c, jurText) => `Program Praktik Kerja Lapangan (PKL) merupakan komponen kurikuler wajib yang sangat penting dalam sistem pendidikan kejuruan di Indonesia. Melalui program ini, siswa SMK mendapatkan kesempatan untuk menjembatani jurang antara pengetahuan teori yang diperoleh di sekolah dengan kenyataan praktis di lapangan kerja industri.\n\nProgram PKL secara efektif melatih siswa untuk beradaptasi, berkolaborasi, dan berkontribusi secara nyata di lingkungan kerja profesional. ${jurText} Pengalaman yang penulis dapatkan selama berada di ${c.namaPerusahaan} tidak hanya memperkaya keterampilan teknis, tetapi juga membentuk karakter kerja yang kokoh dan dapat diandalkan.`,
        /* v12 */ (c, jurText) => `Dalam upaya meningkatkan kualitas pendidikan vokasional di Indonesia, pemerintah melalui Kemendikbudristek mewajibkan seluruh siswa SMK untuk mengikuti program Praktik Kerja Lapangan (PKL). Kewajiban ini bukan tanpa alasan; PKL terbukti menjadi salah satu media paling efektif dalam mempersiapkan siswa memasuki dunia kerja.\n\nSelama PKL, siswa tidak hanya menjadi pengamat pasif, tetapi terlibat aktif dalam proses produksi dan layanan di tempat kerja yang sesungguhnya. ${jurText} Keterlibatan aktif inilah yang menjadikan PKL di ${c.namaPerusahaan} sebagai pengalaman paling berkesan dan mendidik dalam perjalanan akademis penulis.`,
        /* v13 */ (c, jurText) => `Link and match antara dunia pendidikan dengan dunia usaha dan industri adalah cita-cita besar yang terus diwujudkan oleh ekosistem pendidikan kejuruan di Indonesia. Praktik Kerja Lapangan (PKL) adalah instrumen utama dalam mewujudkan link and match tersebut, dengan mempertemukan langsung kompetensi siswa SMK dengan kebutuhan riil industri.\n\nMelalui PKL, siswa berkesempatan untuk menerapkan keahliannya, mengenal budaya perusahaan, dan membangun jaringan profesional sejak dini. ${jurText} Penulis sangat bersyukur mendapatkan kesempatan untuk melaksanakan PKL di ${c.namaPerusahaan} yang telah memberikan banyak pelajaran berharga.`,
        /* v14 */ (c, jurText) => `Transformasi pendidikan vokasional menuntut integrasi yang lebih erat antara sekolah dan industri. Dalam kerangka ini, Praktik Kerja Lapangan (PKL) menjadi instrumen strategis yang memungkinkan siswa SMK untuk belajar langsung dari pelaku industri yang berpengalaman, sekaligus menerapkan ilmu yang telah dikuasai.\n\nPKL mendorong siswa untuk berpikir kritis, bertindak profesional, dan terus berinovasi dalam menghadapi tantangan kerja nyata. ${jurText} Pengalaman penulis di ${c.namaPerusahaan} telah memperkaya perspektif dan memberikan gambaran yang jelas tentang jalur karir yang ingin penulis tempuh ke depannya.`,
        /* v15 */ (c, jurText) => `Sekolah Menengah Kejuruan (SMK) mengemban tugas mulia untuk mempersiapkan generasi muda yang siap kerja, siap wirausaha, dan siap bersaing di level nasional maupun internasional. Program Praktik Kerja Lapangan (PKL) adalah salah satu pilar utama dalam mewujudkan tugas mulia tersebut.\n\nDengan mengikuti PKL, siswa mendapatkan paparan langsung terhadap standar kerja industri, etika profesi, dan budaya perusahaan yang tidak bisa sepenuhnya dipelajari di bangku sekolah. ${jurText} Seluruh pengalaman berharga ini penulis dapatkan secara nyata selama menjalani PKL di ${c.namaPerusahaan}, yang telah sangat memperkaya wawasan dan kesiapan kerja penulis.`,
        /* v16 */ (c, jurText) => `Dalam era globalisasi dan digitalisasi yang kian mengakselerasi perubahan di segala sektor, kompetensi tenaga kerja menjadi aset utama yang paling berharga. Sekolah Menengah Kejuruan (SMK) dituntut untuk terus beradaptasi dan menghasilkan lulusan yang mampu menjawab tantangan zaman. Program Praktik Kerja Lapangan (PKL) adalah salah satu media adaptasi tersebut.\n\nMelalui PKL, siswa dilatih untuk memiliki kompetensi yang relevan, fleksibel, dan kontekstual sesuai dengan kebutuhan industri yang terus berkembang. ${jurText} Proses pembelajaran lapangan yang penulis jalani di ${c.namaPerusahaan} telah membuktikan secara langsung bahwa pendidikan kejuruan yang baik adalah pendidikan yang merespon kebutuhan industri secara nyata.`,
        /* v17 */ (c, jurText) => `Menurut Undang-Undang Sistem Pendidikan Nasional, pendidikan kejuruan bertujuan untuk menyiapkan peserta didik terutama untuk bekerja dalam bidang tertentu. Salah satu implementasi terpenting dari tujuan ini adalah program Praktik Kerja Lapangan (PKL), yang menjadi jembatan antara ruang kelas dan dunia nyata kerja.\n\nProgram PKL dirancang untuk memastikan bahwa setiap siswa SMK tidak hanya menguasai teori, tetapi juga mahir dalam praktik yang sesungguhnya. ${jurText} Penulis sangat bersyukur dapat mengimplementasikan ilmu dan keahlian tersebut secara langsung dalam setiap tugas yang diberikan selama PKL di ${c.namaPerusahaan}.`,
        /* v18 */ (c, jurText) => `Perkembangan teknologi dan perubahan lanskap industri yang begitu cepat menuntut adanya sinergi yang kuat antara lembaga pendidikan dan pelaku industri. Sekolah Menengah Kejuruan (SMK) merespons tantangan ini salah satunya melalui program Praktik Kerja Lapangan (PKL), yang dirancang untuk memastikan relevansi kompetensi siswa dengan kebutuhan industri terkini.\n\nPKL menjadi media yang efektif bagi siswa untuk mengalami, mengamati, dan menganalisis praktik kerja yang sesungguhnya. ${jurText} Semua wawasan dan keterampilan yang penulis peroleh di ${c.namaPerusahaan} akan menjadi bekal berharga yang penulis bawa sepanjang karir profesional penulis di masa mendatang.`,
        /* v19 */ (c, jurText) => `Salah satu indikator keberhasilan pendidikan kejuruan adalah kemampuan lulusannya untuk segera diserap oleh dunia kerja dan industri dengan kompetensi yang relevan. Untuk mencapai indikator tersebut, Sekolah Menengah Kejuruan (SMK) menyelenggarakan program Praktik Kerja Lapangan (PKL) sebagai bagian integral dari kurikulum pendidikannya.\n\nPKL pada hakikatnya adalah pengalaman magang terstruktur yang memungkinkan siswa untuk menjadi bagian dari tim kerja yang nyata, merasakan tekanan dan kepuasan kerja yang sesungguhnya. ${jurText} Penulis merasa sangat beruntung mendapatkan lingkungan PKL yang kondusif dan penuh pembelajaran di ${c.namaPerusahaan}, yang telah membentuk penulis menjadi pribadi yang lebih siap dan matang.`
      ],
      tujuan: [
        /* v0 */ () => [
          'Meningkatkan kompetensi keahlian yang telah diperoleh di sekolah.',
          'Bertambahnya wawasan mengenai dunia kerja khususnya berupa pengalaman secara langsung/nyata dalam rangka menanamkan iklim kerja positif yang berorientasi pada mutu proses dan hasil kerja.',
          'Meningkatkan hard skills serta tertanamnya etos kerja yang tinggi sesuai Prosedur Operasional Standar (POS) dan budaya di dunia kerja.',
          'Memperkuat kemampuan produktif sesuai dengan konsentrasi keahlian yang dipelajari.',
          'Mengembangkan kemampuan sesuai perkembangan dunia kerja dengan bimbingan/arahan pembimbing dunia kerja dan dapat berkontribusi kepada dunia kerja.',
          'Memperkuat karakter sesuai dengan nilai-nilai yang tumbuh dari budaya dunia kerja dan sesuai dengan Profil Pelajar Pancasila.',
          'Mengembangkan kemandirian belajar dan kemampuan kewirausahaan peserta PKL, dan peningkatan keahlian profesional sebagai bekal untuk meningkatkan taraf hidup dan pengembangan diri secara berkelanjutan.',
          'Menumbuhkan keahlian melalui peningkatan kepercayaan diri yang selanjutnya akan mendorong mereka untuk meningkatkan keahlian profesionalnya pada tingkat yang lebih tinggi.'
        ],
        /* v1 */ () => [
          'Mengaplikasikan secara langsung teori dan keterampilan kejuruan yang telah dipelajari di sekolah ke dalam lingkungan kerja industri yang sesungguhnya.',
          'Memahami alur kerja profesional, struktur organisasi industri, dan mekanisme koordinasi tugas di tempat kerja.',
          'Menumbuhkan budaya kerja industri yang disiplin, jujur, teliti, bertanggung jawab, dan mengutamakan keselamatan kerja (K3LH).',
          'Mengembangkan keterampilan komunikasi, adaptasi sosial, serta kemampuan bekerja sama secara efektif dalam tim kerja.',
          'Mengenal dan mengoperasikan teknologi, peralatan, serta perangkat lunak mutakhir yang digunakan secara luas di dunia usaha.',
          'Membentuk mentalitas pantang menyerah serta kemampuan pemecahan masalah (troubleshooting) saat menghadapi kendala teknis di lapangan.',
          'Mempersiapkan kematangan diri siswa sebagai calon tenaga kerja terampil yang memiliki daya saing unggul di pasar kerja.',
          'Mempererat hubungan kemitraan strategis yang saling menguntungkan antara sekolah kejuruan dan pihak dunia industri (DU/DI).'
        ],
        /* v2 */ () => [
          'Menyelaraskan kompetensi dasar vokasi dari sekolah dengan kualifikasi standar kerja yang dibutuhkan oleh mitra industri.',
          'Melatih kemampuan beradaptasi dengan ritme, tekanan, dan target produktivitas yang berlaku di industri modern.',
          'Memperoleh wawasan nyata mengenai etika profesi, standar kepuasan pelanggan, serta orientasi mutu pelayanan prima.',
          'Mengembangkan inisiatif mandiri, kepemimpinan, dan kemandirian dalam merencanakan serta mengeksekusi tugas kerja harian.',
          'Menguji kecakapan siswa dalam mengintegrasikan berbagai aspek pengetahuan kejuruan untuk menyelesaikan proyek kerja nyata.',
          'Membangun portofolio pengalaman kerja yang bernilai tambah sebagai bekal portofolio karir pasca kelulusan dari sekolah kejuruan.',
          'Mengasah kepekaan terhadap peluang inovasi dan pengembangan potensi kewirausahaan (technopreneurship) di bidang keahlian.',
          'Memberikan umpan balik konstruktif bagi sekolah guna terus memperbaharui kurikulum praktikum agar selalu relevan dengan industri.'
        ],
        /* v3 */ () => [
          'Memperdalam penguasaan Prosedur Operasional Standar (POS) kerja dan sistem manajemen mutu industri.',
          'Meningkatkan efisiensi kerja, kecermatan penggunaan alat kerja, serta kebiasaan pemeliharaan inventaris industri secara bertanggung jawab.',
          'Menumbuhkan kesadaran lingkungan dan kepatuhan terhadap regulasi keselamatan kerja di area operasional tempat PKL.',
          'Melatih keterampilan mendokumentasikan, mencatat, dan melaporkan hasil pekerjaan secara sistematis dan akuntabel.',
          'Memperluas jaringan relasi profesional antara siswa dengan para praktisi dan pimpinan di lingkungan dunia kerja.',
          'Membangkitkan motivasi diri untuk terus belajar sepanjang hayat (lifelong learning) guna mengikuti percepatan inovasi industri.',
          'Membuktikan kompetensi keahlian siswa sehingga membuka peluang rekrutmen kerja langsung oleh pihak perusahaan tempat PKL.',
          'Mendukung tercapainya visi kejuruan dalam menghasilkan lulusan yang cerdas, kompeten, berakhlak mulia, dan siap kerja.'
        ],
        /* v4 */ () => [
          'Memperoleh pengalaman kerja nyata yang relevan dengan konsentrasi keahlian yang ditempuh.',
          'Membangun kemampuan beradaptasi di lingkungan kerja baru yang memiliki standar, budaya, dan prosedur operasional yang berbeda.',
          'Melatih kemandirian, inisiatif, dan rasa tanggung jawab dalam menyelesaikan setiap tugas yang diberikan pembimbing lapangan.',
          'Mengidentifikasi dan mempelajari alur kerja, sistem manajemen, serta teknologi yang digunakan di tempat pelaksanaan PKL.',
          'Mengenal etika dan profesionalisme kerja yang menjadi standar dalam lingkungan industri yang kompetitif.',
          'Mengembangkan kemampuan komunikasi yang efektif dengan rekan kerja, atasan, dan klien di tempat PKL.',
          'Mendapatkan gambaran nyata tentang peluang, tantangan, dan jalur karir di bidang keahlian yang dipilih.',
          'Memperkuat komitmen dan motivasi untuk terus meningkatkan kompetensi diri sebagai modal utama di dunia kerja.'
        ],
        /* v5 */ () => [
          'Menerapkan ilmu dan keterampilan yang diperoleh dari sekolah secara langsung dalam konteks pekerjaan nyata.',
          'Memahami dan menginternalisasi budaya kerja yang positif, termasuk disiplin, kerja keras, dan orientasi pada hasil.',
          'Mengembangkan kemampuan teknis (hard skills) dan non-teknis (soft skills) secara seimbang sesuai tuntutan dunia kerja.',
          'Mendapatkan pemahaman mendalam mengenai struktur organisasi dan peran masing-masing divisi dalam perusahaan.',
          'Menguasai penggunaan peralatan, mesin, dan perangkat lunak terkini yang relevan dengan bidang keahlian.',
          'Melatih kemampuan menganalisis permasalahan dan menemukan solusi yang tepat dan efisien sesuai SOP.',
          'Mempersiapkan diri secara mental dan keterampilan untuk langsung memasuki pasar kerja pasca kelulusan.',
          'Memberikan kontribusi nyata bagi kemajuan operasional perusahaan tempat PKL melalui kinerja yang terbaik.'
        ],
        /* v6 */ () => [
          'Mewujudkan sinergi antara pembelajaran berbasis teori di sekolah dengan praktik langsung di dunia industri.',
          'Mengembangkan kemampuan berpikir analitis dan pemecahan masalah melalui penanganan kasus kerja yang nyata.',
          'Menginternalisasi nilai-nilai profesionalisme, integritas, dan etos kerja yang tinggi dari budaya industri.',
          'Memperluas wawasan keilmuan dan keahlian di luar batasan kurikulum formal sekolah.',
          'Membangun jejaring (networking) profesional yang berguna bagi perkembangan karir di masa depan.',
          'Mengasah kemampuan manajemen waktu dan prioritas kerja dalam kondisi industri yang dinamis dan penuh tekanan.',
          'Memvalidasi kesesuaian antara minat dan bakat pribadi dengan tuntutan nyata di bidang keahlian yang dipilih.',
          'Meningkatkan kesiapan dan daya saing lulusan SMK di pasar kerja lokal, nasional, maupun internasional.'
        ],
        /* v7 */ () => [
          'Mendapatkan pengalaman lapangan yang autentik untuk memperkuat kompetensi kejuruan yang telah dipelajari.',
          'Membiasakan diri dengan ritme, tata tertib, dan standar kualitas yang berlaku di lingkungan industri profesional.',
          'Mengembangkan kreativitas dan inovasi dalam menyelesaikan tantangan dan tugas kerja yang bervariasi.',
          'Mempelajari mekanisme koordinasi antar bagian dan pentingnya sinergi tim dalam mencapai tujuan perusahaan.',
          'Menguasai teknologi dan perangkat terkini yang menjadi tulang punggung operasional industri masa kini.',
          'Meningkatkan kepercayaan diri dan kesiapan mental dalam menghadapi tekanan dan tuntutan dunia kerja.',
          'Memperoleh referensi dan pengalaman yang dapat memperkuat portofolio akademis dan profesional penulis.',
          'Turut berkontribusi dalam mendukung produktivitas dan kualitas layanan perusahaan tempat PKL.'
        ],
        /* v8 */ () => [
          'Menjalani proses pembelajaran berbasis kerja (work-based learning) yang komprehensif dan terstruktur.',
          'Mengidentifikasi kesenjangan antara kompetensi yang dimiliki dengan kompetensi yang dibutuhkan oleh industri.',
          'Mengembangkan mentalitas growth mindset dan ketahanan (resilience) dalam menghadapi tantangan kerja.',
          'Memperoleh pengetahuan praktis mengenai manajemen proyek, kendali mutu, dan efisiensi operasional.',
          'Melatih kemampuan presentasi, pelaporan, dan dokumentasi kerja secara profesional.',
          'Membangun karakter kerja yang baik seperti disiplin, jujur, teliti, dan bertanggung jawab.',
          'Mempersiapkan fondasi yang kokoh untuk melanjutkan pendidikan ke jenjang yang lebih tinggi atau memasuki dunia kerja.',
          'Memperkaya pengalaman dan wawasan sebagai bekal pengembangan diri secara berkelanjutan (continuous improvement).'
        ],
        /* v9 */ () => [
          'Mengimplementasikan secara langsung kompetensi keahlian yang diperoleh dari bangku sekolah ke dalam pekerjaan nyata.',
          'Menumbuhkan jiwa profesionalisme dan etos kerja yang tinggi sesuai dengan tuntutan industri modern.',
          'Melatih kemampuan berkomunikasi, bernegosiasi, dan berkolaborasi dalam tim kerja yang multidisiplin.',
          'Mendapatkan pemahaman komprehensif tentang ekosistem bisnis dan industri di bidang yang relevan.',
          'Mengembangkan kemampuan adaptasi terhadap perubahan teknologi dan tren industri yang dinamis.',
          'Memperoleh bimbingan langsung dari para praktisi berpengalaman yang menjadi mentor di tempat PKL.',
          'Membuktikan dan mengukur standar kompetensi diri dalam konteks penilaian kerja industri yang objektif.',
          'Memperkuat tekad dan motivasi untuk menjadi tenaga kerja yang kompeten, produktif, dan berdaya saing tinggi.'
        ],
        /* v10 */ () => [
          'Menghubungkan secara langsung pengetahuan akademis dengan kebutuhan praktis di lingkungan industri.',
          'Membentuk dan memperkuat karakter kerja yang profesional, bertanggung jawab, dan berorientasi pada kualitas.',
          'Meningkatkan keterampilan teknis dan manajerial yang dibutuhkan dalam pengelolaan tugas kerja sehari-hari.',
          'Memperoleh wawasan nyata tentang dinamika pasar, persaingan bisnis, dan inovasi di bidang industri.',
          'Mengembangkan keahlian dalam penggunaan teknologi, perangkat lunak, dan sistem yang relevan dengan bidang keahlian.',
          'Melatih kemampuan pengambilan keputusan yang cepat, tepat, dan bertanggung jawab dalam situasi kerja nyata.',
          'Membangun rasa percaya diri dan kesiapan untuk memasuki pasar kerja dengan bekal pengalaman praktis.',
          'Memberikan kontribusi positif bagi pengembangan kemitraan antara sekolah dan dunia usaha secara berkelanjutan.'
        ],
        /* v11 */ () => [
          'Mempraktikkan dan mengasah keterampilan teknis sesuai konsentrasi keahlian dalam lingkungan kerja industri.',
          'Memahami secara mendalam struktur, budaya, dan sistem manajemen di tempat pelaksanaan PKL.',
          'Mengembangkan kemampuan berpikir sistematis dan terstruktur dalam menyelesaikan permasalahan kerja.',
          'Melatih kepatuhan terhadap standar keselamatan kerja (K3LH) dan regulasi yang berlaku di lingkungan industri.',
          'Memperoleh pengalaman yang memperkaya portofolio akademis dan profesional sebagai calon tenaga kerja.',
          'Mengidentifikasi peluang pengembangan karir dan wirausaha berdasarkan pengalaman nyata di industri.',
          'Membangun jaringan profesional dengan para praktisi industri yang berpengalaman di bidangnya.',
          'Memperkuat komitmen terhadap pendidikan berkelanjutan dan pengembangan kompetensi sepanjang hayat.'
        ],
        /* v12 */ () => [
          'Mendapatkan pengalaman kerja langsung yang memperkuat dan mengkontekstualisasikan pengetahuan dari sekolah.',
          'Mengembangkan kemampuan untuk bekerja secara efektif dalam lingkungan tim yang beragam dan dinamis.',
          'Melatih kepekaan terhadap standar mutu, efisiensi, dan ketepatan waktu dalam penyelesaian pekerjaan.',
          'Memperoleh pemahaman tentang pentingnya etika kerja, kejujuran, dan integritas dalam lingkungan profesional.',
          'Mengasah keterampilan teknis yang spesifik sesuai bidang kerja yang dijalani selama PKL.',
          'Membiasakan diri dengan penggunaan alat, teknologi, dan sistem informasi yang relevan dengan industri.',
          'Mempersiapkan mental dan keterampilan untuk menghadapi tantangan nyata di pasar kerja global.',
          'Mendukung program link and match pemerintah antara pendidikan vokasi dan kebutuhan industri nasional.'
        ],
        /* v13 */ () => [
          'Memperoleh paparan nyata terhadap lingkungan, budaya, dan standar kerja industri yang profesional.',
          'Mengembangkan kompetensi yang relevan dengan kebutuhan pasar kerja melalui pengalaman kerja langsung.',
          'Melatih kemampuan untuk mengikuti instruksi, prosedur, dan protokol kerja dengan akurat dan efisien.',
          'Membangun mentalitas proaktif, inisiatif, dan kemampuan untuk belajar dari setiap pengalaman kerja.',
          'Menguasai keterampilan teknis dan non-teknis yang menjadi standar kompetensi di dunia industri.',
          'Memperoleh bimbingan dan mentoring dari profesional berpengalaman untuk mengakselerasi pertumbuhan karir.',
          'Membangun reputasi dan rekam jejak awal yang positif sebagai calon tenaga kerja muda yang berprestasi.',
          'Memperkuat hubungan kerjasama antara sekolah dan industri untuk mendukung kemajuan pendidikan vokasi.'
        ],
        /* v14 */ () => [
          'Menerapkan dan menguji kompetensi keahlian dalam situasi kerja nyata yang penuh dinamika.',
          'Memperoleh pemahaman yang komprehensif tentang proses bisnis dan operasional di bidang industri terkait.',
          'Melatih kemampuan manajerial, termasuk perencanaan, pelaksanaan, pengawasan, dan evaluasi tugas kerja.',
          'Mengembangkan kemampuan komunikasi bisnis yang efektif, baik secara lisan maupun tertulis.',
          'Membiasakan diri dengan penggunaan sistem, perangkat, dan teknologi yang mutakhir di industri.',
          'Menumbuhkan jiwa kewirausahaan (entrepreneurship) melalui pembelajaran dan pengamatan di lingkungan bisnis.',
          'Mempersiapkan diri secara holistik (teknis, mental, dan karakter) untuk memasuki dunia kerja profesional.',
          'Membangun landasan karir yang kuat berdasarkan pengalaman dan koneksi profesional yang diperoleh selama PKL.'
        ],
        /* v15 */ () => [
          'Mengintegrasikan kompetensi akademis dengan pengalaman praktis untuk membentuk profil tenaga kerja yang komprehensif.',
          'Memperoleh pemahaman nyata tentang tantangan, tuntutan, dan dinamika di dunia kerja masa kini.',
          'Melatih kemampuan analitik dan pemecahan masalah dalam konteks pekerjaan yang sesungguhnya.',
          'Mengembangkan soft skills yang krusial seperti komunikasi, kerja tim, kepemimpinan, dan manajemen diri.',
          'Menguasai teknologi dan inovasi terkini yang menjadi penggerak produktivitas di industri relevan.',
          'Membangun kesiapan karir melalui pengalaman langsung, portofolio kerja, dan jejaring profesional.',
          'Menginternalisasi standar keselamatan, kesehatan kerja, dan lingkungan (K3LH) sebagai bagian dari etos kerja.',
          'Mendorong terciptanya lulusan SMK yang tidak hanya siap kerja tetapi juga siap berkarya dan berinovasi.'
        ],
        /* v16 */ () => [
          'Merealisasikan konsep pembelajaran berbasis produksi dan industri yang menjadi ciri khas pendidikan vokasional.',
          'Memperoleh pengalaman kerja yang autentik dan terstruktur sebagai bagian dari kurikulum pendidikan kejuruan.',
          'Mengembangkan kompetensi teknis dan profesional yang sesuai dengan standar kualifikasi industri nasional.',
          'Melatih disiplin diri, manajemen waktu, dan tanggung jawab dalam mengemban tugas kerja.',
          'Mengenal dan memahami regulasi, standar, dan protokol yang berlaku di sektor industri terkait.',
          'Memperoleh bimbingan praktis dari mentor industri yang berpengalaman untuk mempercepat kurva pembelajaran.',
          'Membangun kepercayaan diri dan kompetensi sebagai modal utama dalam memasuki persaingan dunia kerja.',
          'Memberikan sumbangsih nyata dalam mendukung produktivitas dan inovasi di tempat pelaksanaan PKL.'
        ],
        /* v17 */ () => [
          'Melengkapi proses pendidikan dengan pengalaman kerja nyata yang tidak dapat diperoleh di dalam kelas.',
          'Menguji dan mengvalidasi kompetensi yang dimiliki dalam konteks pekerjaan industri yang sesungguhnya.',
          'Mengembangkan mentalitas profesional yang siap menghadapi tekanan, target, dan dinamika dunia kerja.',
          'Memperluas wawasan tentang peluang karir, spesialisasi, dan perkembangan teknologi di bidang keahlian.',
          'Melatih kecakapan dalam menggunakan sumber daya secara efektif dan efisien untuk mencapai target kerja.',
          'Membangun kemampuan belajar mandiri dan adaptasi cepat terhadap lingkungan dan teknologi baru.',
          'Memperkuat hubungan antara sekolah dan industri melalui kemitraan PKL yang produktif dan saling menguntungkan.',
          'Mempersiapkan generasi muda yang kompeten, inovatif, dan berkarakter untuk menghadapi era industri 4.0.'
        ],
        /* v18 */ () => [
          'Menyelaraskan kompetensi lulusan dengan kebutuhan nyata dunia usaha dan industri melalui praktik langsung.',
          'Membiasakan siswa dengan lingkungan kerja nyata sehingga tidak mengalami culture shock saat memasuki pasar kerja.',
          'Mengembangkan keterampilan problem-solving dan critical thinking dalam menghadapi tantangan operasional.',
          'Memperoleh pemahaman tentang pentingnya standar mutu, K3LH, dan etika kerja dalam operasional industri.',
          'Melatih kemampuan bekerja secara kolaboratif dalam tim yang heterogen dan multidisiplin.',
          'Menguasai alur kerja (workflow) dan sistem informasi manajemen yang digunakan di tempat PKL.',
          'Membangun portofolio pengalaman kerja yang meningkatkan nilai kompetitif di pasar kerja.',
          'Mendorong siswa untuk menjadi agen perubahan yang inovatif dan produktif bagi kemajuan industri Indonesia.'
        ],
        /* v19 */ () => [
          'Memperoleh pengalaman bekerja di lingkungan industri nyata yang akan menjadi bekal berharga pasca lulus.',
          'Mengaplikasikan, menguji, dan menyempurnakan kompetensi teknis yang diperoleh selama proses belajar di sekolah.',
          'Melatih kemampuan beradaptasi, berkolaborasi, dan berkontribusi secara efektif dalam tim kerja profesional.',
          'Memahami ekosistem industri secara holistik, termasuk struktur organisasi, alur kerja, dan budaya perusahaan.',
          'Mengembangkan kompetensi non-teknis yang kritis seperti komunikasi, kepemimpinan, dan pengelolaan konflik.',
          'Menginternalisasi etos kerja yang tinggi, termasuk integritas, disiplin, dan orientasi pada kualitas hasil.',
          'Mempersiapkan fondasi karir yang kuat berdasarkan pengalaman nyata, relasi profesional, dan portofolio kerja.',
          'Berkontribusi pada peningkatan kualitas pendidikan vokasi melalui umpan balik antara sekolah dan industri.'
        ]
      ]
    },

    // ── Cross-matrix: jurusan × bidang tempat PKL ──────────────────────
    // Setiap jurusan punya teks berbeda tergantung di mana tempat PKL-nya
    jurusanBab1: {
      TKJ: [
        (c) => `Bagi siswa yang mengambil jurusan ${c.jurusan || 'Teknik Komputer dan Jaringan (TKJ)'}, PKL di ${c.namaPerusahaan} sangat berguna untuk meningkatkan kemampuan dalam perakitan komputer, instalasi sistem operasi, penarikan dan crimping kabel LAN, konfigurasi routing dan switching, setting wireless access point, serta penanganan troubleshooting perangkat keras dan jaringan.`,
        (c) => `Bagi siswa jurusan ${c.jurusan || 'Teknik Komputer dan Jaringan (TKJ)'}, kegiatan PKL memberikan pemahaman mendalam mengenai arsitektur jaringan komputer modern, manajemen IP addressing, manajemen bandwidth pada router Mikrotik, perawatan server lokal, serta pemeliharaan infrastruktur jaringan secara terstruktur.`,
        (c) => `Bagi peserta didik kompetensi keahlian ${c.jurusan || 'Teknik Komputer dan Jaringan (TKJ)'}, program magang kerja ini melatih keahlian diagnosa kerusakan perangkat IT, pemulihan konektivitas internet kantor, pengamanan jaringan lokal melalui konfigurasi firewall, serta standarisasi dokumentasi topologi jaringan.`,
        (c) => `Bagi siswa konsentrasi keahlian ${c.jurusan || 'Teknik Komputer dan Jaringan (TKJ)'}, pelaksanaan PKL menjadi sarana aplikatif dalam menguasai manajemen jaringan berbasis kabel dan nirkabel, instalasi sistem operasi jaringan, pengujian redaman transmisi, serta pelayanan teknis IT support di industri.`
      ],
      CCTV: [
        (c) => `Bagi siswa yang mengambil jurusan ${c.jurusan || 'Teknik Komputer dan Jaringan (TKJ)'}, PKL di bidang CCTV sangat berguna untuk meningkatkan kemampuan dalam instalasi kamera CCTV, penarikan dan penataan kabel koaksial maupun UTP, konfigurasi DVR/NVR, pengaturan sudut pandang kamera (angle), pemeliharaan sistem pengawasan, serta pengoperasian software monitoring jarak jauh.`,
        (c) => `Bagi siswa jurusan ${c.jurusan || 'Teknik Komputer dan Jaringan'}, praktik kerja pada spesialisasi sistem keamanan CCTV memperkaya keahlian penentuan titik kamera strategis, penyambungan konektor BNC dan DC jack, pengaturan resolusi rekaman harddisk, serta integrasi sistem keamanan pengawasan berbasis IP camera.`,
        (c) => `Bagi siswa kejuruan ${c.jurusan}, penugasan pada bidang sistem surveillance CCTV melatih penguasaan teknik pemasangan kamera indoor dan outdoor, penataan jalur pipa conduit pelindung kabel, konfigurasi cloud remote monitoring via aplikasi ponsel pintar, serta audit rutin kualitas perekaman.`,
        (c) => `Bagi siswa ${c.jurusan}, kegiatan PKL pada bidang CCTV security system mempertajam kompetensi perancangan skema instalasi kamera keamanan, kalkulasi kapasitas penyimpanan DVR/NVR, pengujian infra-red night vision, serta pemeliharaan berkala lensa dan koneksi daya kamera.`
      ],
      RPL: [
        (c) => `Bagi siswa yang mengambil jurusan ${c.jurusan || 'Rekayasa Perangkat Lunak (RPL)'}, PKL sangat berguna untuk meningkatkan kemampuan dalam perancangan arsitektur perangkat lunak, penulisan kode program (coding), perancangan dan manajemen basis data, pengujian sistem (testing), serta debugging dan pemeliharaan aplikasi.`,
        (c) => `Bagi siswa program keahlian ${c.jurusan || 'Rekayasa Perangkat Lunak'}, PKL di industri teknologi mengasah pemahaman seputar siklus hidup pengembangan piranti lunak (SDLC), implementasi framework modern, integrasi RESTful API, serta kolaborasi manajemen repositori menggunakan Git.`,
        (c) => `Bagi peserta didik keahlian ${c.jurusan || 'Rekayasa Perangkat Lunak'}, pengalaman industri ini melatih kecakapan dalam perancangan UI/UX yang responsif, normalisasi relasi basis data SQL, pengujian fungsionalitas fitur (QA testing), serta penulisan kode yang bersih dan terdokumentasi.`,
        (c) => `Bagi siswa konsentrasi ${c.jurusan || 'Rekayasa Perangkat Lunak'}, keterlibatan dalam proyek perangkat lunak industri memperkuat keahlian pemecahan logika algoritma, optimalisasi performa aplikasi web/mobile, pelaporan issue bug secara sistematis, serta standarisasi deployment aplikasi.`
      ],
      AKL: [
        (c) => `Bagi siswa yang mengambil jurusan ${c.jurusan || 'Akuntansi dan Keuangan Lembaga (AKL)'}, PKL sangat berguna untuk meningkatkan kemampuan dalam verifikasi bukti transaksi keuangan, pencatatan jurnal umum, posting ke buku besar, pengoperasian aplikasi spreadsheet dan software akuntansi, rekonsiliasi kas/bank, serta penyusunan laporan keuangan industri.`,
        (c) => `Bagi siswa jurusan ${c.jurusan || 'Akuntansi dan Keuangan Lembaga'}, kegiatan PKL memperkuat kompetensi dalam ketelitian mengaudit kuitansi dan faktur, perhitungan pajak transaksi, penyusunan neraca saldo berimbang, serta tata kelola kearsipan dokumen keuangan yang akuntabel.`,
        (c) => `Bagi peserta didik program ${c.jurusan || 'Akuntansi dan Keuangan Lembaga'}, pengalaman kerja di bagian administrasi keuangan melatih kecepatan dan akurasi input data transaksi ke software akuntansi komputer, rekonsiliasi selisih kas fisik, serta kepatuhan pada standar akuntansi keuangan.`,
        (c) => `Bagi siswa konsentrasi keahlian ${c.jurusan || 'Akuntansi dan Keuangan Lembaga'}, praktik di industri melatih etika kerahasiaan data finansial, penataan buku kas harian, pengelolaan administrasi utang-piutang, serta penyajian laporan laba rugi secara transparan dan tepat waktu.`
      ],
      KULINER: [
        (c) => `Bagi siswa yang mengambil jurusan ${c.jurusan || 'Kuliner'}, PKL sangat berguna untuk meningkatkan kemampuan dalam persiapan bahan makanan (mise en place), teknik memasak dan pengolahan hidangan berstandar industri, pengoperasian peralatan dapur komersial, penerapan sanitasi, higiene dan keselamatan kerja (K3), serta seni penyajian hidangan (plating).`,
        (c) => `Bagi siswa jurusan ${c.jurusan || 'Kuliner / Tata Boga'}, pengalaman PKL di dapur profesional melatih keterampilan memotong bahan baku dengan presisi, pengontrolan temperatur pengolahan makanan, konsistensi uji cita rasa, serta standarisasi porsi dan higienitas food safety industri.`,
        (c) => `Bagi peserta didik keahlian ${c.jurusan || 'Kuliner'}, keterlibatan langsung di industri makanan mengasah kemampuan manajemen waktu persiapan pesanan, teknik baking and pastry terukur, koordinasi tim dapur (kitchen brigade), serta estetika garnish dan kemasan modern.`,
        (c) => `Bagi siswa konsentrasi ${c.jurusan || 'Kuliner'}, praktik industri memberikan wawasan berharga terkait pengelolaan inventaris bahan pangan (FIFO), teknik pengolahan menu nusantara maupun kontinental, sanitasi area kerja berkala, serta keramahan standar pelayanan makanan.`
      ],
      MM: [
        (c) => `Bagi siswa yang mengambil jurusan ${c.jurusan || 'Multimedia'}, PKL sangat berguna untuk meningkatkan kemampuan dalam pra-produksi naskah dan storyboard, pengoperasian kamera profesional dan tata pencahayaan (lighting), penyuntingan video non-linear (editing), pembuatan animasi 2D/3D, motion graphics, serta tata suara dan ekspor konten digital berstandar industri.`,
        (c) => `Bagi siswa jurusan ${c.jurusan || 'Multimedia'}, praktik kerja industri kreatif melatih kepekaan visual dalam framing sinematik, penguasaan software editing terkemuka (Adobe Premiere & After Effects), teknik color grading profesional, serta penyelarasan tempo ritme audio visual.`,
        (c) => `Bagi peserta didik keahlian ${c.jurusan || 'Multimedia'}, kegiatan magang memperdalam keterampilan pemotretan komersial studio, pembuatan bumper animasi logo, desain aset grafis digital pendukung tayangan, serta manajemen rendering format video berkualitas tinggi.`,
        (c) => `Bagi siswa konsentrasi ${c.jurusan || 'Multimedia'}, keterlibatan dalam produksi media industri mengasah kreativitas konseptualisasi naskah iklan, teknik perekaman audio bebas noise, koordinasi tim kreatif lapangan, serta standarisasi publikasi konten multi-platform.`
      ],
      DKV: [
        (c) => `Bagi siswa yang mengambil jurusan ${c.jurusan || 'Desain Komunikasi Visual (DKV)'}, PKL sangat berguna untuk mengasah keahlian dalam penerjemahan brief desain, eksplorasi konsep kreatif, perancangan identitas visual (branding & logo), tipografi dan tata letak media publikasi, pengoperasian software grafis vektor/raster, serta standarisasi persiapan file pra-cetak (pre-press).`,
        (c) => `Bagi siswa jurusan ${c.jurusan || 'Desain Komunikasi Visual'}, pengalaman di studio desain melatih pemahaman psikologi warna komersial, pembuatan ilustrasi vektor presisi menggunakan drawing tablet, penataan hierarki visual media promosi, serta penyesuaian resolusi cetak minimal 300 DPI.`,
        (c) => `Bagi peserta didik program ${c.jurusan || 'Desain Komunikasi Visual'}, keterlibatan pada proyek industri grafis mempertajam keterampilan perancangan desain kemasan produk (packaging), pembuatan mock-up visual 3D, pemilihan media kertas cetak, serta koreksi warna CMYK.`,
        (c) => `Bagi siswa konsentrasi ${c.jurusan || 'Desain Komunikasi Visual'}, praktik kerja industri menumbuhkan kemampuan komunikasi persuasif melalui karya grafis, kedisiplinan tenggat waktu revisi desain klien, etika hak cipta visual, serta kerapian penataan file Final Artwork (FAW).`
      ],
      MPLB: [
        (c) => `Bagi siswa yang mengambil jurusan ${c.jurusan || 'Manajemen Perkantoran dan Layanan Bisnis (MPLB)'}, PKL sangat berguna untuk meningkatkan kemampuan dalam tata kelola korespondensi dan persuratan resmi, manajemen kearsipan manual maupun digital, pelayanan prima (service excellence), pengelolaan agenda pimpinan dan rapat kerja, serta otomatisasi administrasi perkantoran modern.`,
        (c) => `Bagi siswa kejuruan ${c.jurusan || 'Manajemen Perkantoran dan Layanan Bisnis'}, kegiatan PKL memperkuat kemahiran mengetik cepat dan tepat, penataan berkas dengan sistem filing abjad/nomor yang terstruktur, pengoperasian mesin kantor modern, serta teknik komunikasi telepon dinas (PABX).`,
        (c) => `Bagi peserta didik program ${c.jurusan || 'Manajemen Perkantoran'}, penugasan di instansi melatih keramahan profesional dalam menerima tamu kedinasan, penyusunan lembar disposisi persuratan pimpinan, pembuatan notulen rapat yang ringkas dan padat, serta digitalisasi arsip PDF.`,
        (c) => `Bagi siswa konsentrasi keahlian ${c.jurusan || 'Manajemen Perkantoran'}, praktik kerja industri menanamkan budaya kerapian kantor 5S, pengelolaan logistik ATK, penyusunan jadwal pertemuan pimpinan secara akurat, serta penguasaan aplikasi pengolah dokumen bisnis modern.`
      ],
      HTL: [
        (c) => `Bagi siswa yang mengambil jurusan ${c.jurusan || 'Perhotelan'}, PKL sangat berguna untuk menguasai standar operasional industri hospitality, mencakup tata graha (housekeeping, room cleaning & making bed), penataan linen dan binatu, pelayanan front desk dan reservasi tamu, penanganan keluhan tamu dengan keramahan profesional, serta standar kebersihan dan sanitasi hotel berbintang.`,
        (c) => `Bagi siswa jurusan ${c.jurusan || 'Perhotelan'}, pengalaman di industri akomodasi melatih kecepatan dan kerapian penataan tempat tidur (making bed metode 3-sheet atau duvet), penguasaan chemical pembersih kamar mandi, standar grooming personal bintang lima, serta etika kesantunan bertaraf internasional.`,
        (c) => `Bagi peserta didik program ${c.jurusan || 'Perhotelan'}, penugasan di hotel memperdalam keterampilan pelayanan kantor depan (check-in/check-out), pengoperasian sistem reservasi kamar (PMS), pemeriksaan kelengkapan room amenities, serta koordinasi efisien antar divisi operasional hotel.`,
        (c) => `Bagi siswa konsentrasi keahlian ${c.jurusan || 'Perhotelan'}, praktik kerja lapangan membentuk kepekaan tinggi terhadap kepuasan tamu, ketelitian inspeksi kesiapan kamar siap huni, penanganan layanan penatu (laundry), serta standar sanitasi higienitas ruang publik hotel.`
      ]
    },
    bab2: {
      sejarahSuffix: [
        /* v0 */ (c) => `${c.namaPerusahaan} adalah unit usaha/perusahaan yang bergerak di bidang ${c.bidangUsaha || 'layanan industri dan jasa'}. Didirikan dengan komitmen kuat untuk menjawab kebutuhan masyarakat dan dunia industri, perusahaan senantiasa menjunjung tinggi integritas, kepuasan mitra, dan kualitas layanan di wilayah ${c.kota} dan sekitarnya.`,
        /* v1 */ (c) => `Berdiri di tengah perkembangan sektor industri yang kompetitif, ${c.namaPerusahaan} hadir sebagai entitas profesional yang berdedikasi dalam bidang ${c.bidangUsaha || 'layanan teknis dan industri'}. Melalui dedikasi tinggi serta tenaga kerja berpengalaman, perusahaan terus berkembang menjadi mitra terpercaya di wilayah ${c.kota} dan sekitarnya.`,
        /* v2 */ (c) => `${c.namaPerusahaan} merupakan perusahaan yang terus berinovasi dalam penyediaan solusi unggul di sektor ${c.bidangUsaha || 'industri terpadu'}. Berakar dari semangat memberikan pelayanan terbaik dan bernilai tambah bagi pelanggan, perusahaan senantiasa mempertahankan standar mutu tinggi di wilayah ${c.kota} dan sekitarnya.`,
        /* v3 */ (c) => `Sejak awal berdirinya, ${c.namaPerusahaan} telah menorehkan reputasi positif dalam pengembangan operasional di bidang ${c.bidangUsaha || 'layanan profesional'}. Didukung oleh manajemen yang solid serta komitmen pelayanan prima, perusahaan berkomitmen memberikan kontribusi nyata bagi masyarakat ${c.kota} dan sekitarnya.`,
        /* v4 */ (c) => `${c.namaPerusahaan} merupakan salah satu pelaku usaha yang telah tumbuh dan berkembang dengan pesat di bidang ${c.bidangUsaha || 'layanan industri'}. Dengan visi yang jelas dan misi yang terukur, perusahaan berkomitmen untuk selalu memberikan nilai terbaik bagi pelanggan dan mitra bisnis di wilayah ${c.kota}.`,
        /* v5 */ (c) => `Sebagai perusahaan yang bergerak di bidang ${c.bidangUsaha || 'industri dan jasa'}, ${c.namaPerusahaan} telah membuktikan dirinya sebagai pemain yang handal dan terpercaya di pasar. Komitmen terhadap kualitas, keandalan, dan kepuasan pelanggan menjadi pilar utama yang menggerakkan seluruh operasional perusahaan di ${c.kota}.`,
        /* v6 */ (c) => `${c.namaPerusahaan} berdiri atas dasar semangat dan visi untuk memberikan solusi terbaik di bidang ${c.bidangUsaha || 'layanan profesional'}. Dengan sumber daya manusia yang terlatih dan berdedikasi, perusahaan terus memposisikan diri sebagai mitra kerja pilihan yang kredibel bagi masyarakat dan industri di ${c.kota}.`,
        /* v7 */ (c) => `Mengusung semangat profesionalisme dan inovasi, ${c.namaPerusahaan} hadir sebagai solusi terpercaya di bidang ${c.bidangUsaha || 'operasional industri'}. Didukung oleh tim yang berpengalaman dan fasilitas yang terus ditingkatkan, perusahaan secara konsisten memberikan layanan berkualitas tinggi kepada pelanggannya di ${c.kota}.`,
        /* v8 */ (c) => `Dengan pengalaman dan rekam jejak yang solid di bidang ${c.bidangUsaha || 'layanan industri'}, ${c.namaPerusahaan} telah menjadi nama yang dikenal dan dipercaya di industri ini. Komitmen perusahaan terhadap standar operasional yang tinggi menjadikannya mitra pilihan bagi berbagai kalangan di wilayah ${c.kota} dan sekitarnya.`,
        /* v9 */ (c) => `${c.namaPerusahaan} adalah entitas bisnis yang memiliki fokus dan kepakaran dalam bidang ${c.bidangUsaha || 'layanan teknis'}. Sejak pertama kali beroperasi, perusahaan selalu mengedepankan kepuasan pelanggan dan keunggulan kualitas sebagai dua pilar utama yang tak bisa dikompromikan demi menjaga reputasinya di ${c.kota}.`,
        /* v10 */ (c) => `Dibangun di atas fondasi kepercayaan dan kompetensi yang kuat, ${c.namaPerusahaan} berkiprah di bidang ${c.bidangUsaha || 'jasa dan industri'} sebagai mitra yang andal dan bertanggung jawab. Dengan pendekatan yang berorientasi pada solusi, perusahaan terus bertumbuh dan berkontribusi bagi kemajuan industri di wilayah ${c.kota}.`,
        /* v11 */ (c) => `${c.namaPerusahaan} merupakan perusahaan yang beroperasi di bidang ${c.bidangUsaha || 'layanan industri terpadu'}, dengan misi untuk memberikan layanan yang efisien, andal, dan bernilai tinggi. Didukung oleh manajemen yang profesional dan tim yang berdedikasi, perusahaan senantiasa berupaya melampaui ekspektasi pelanggan di ${c.kota}.`,
        /* v12 */ (c) => `Kehadiran ${c.namaPerusahaan} di bidang ${c.bidangUsaha || 'layanan dan jasa industri'} didasari oleh komitmen kuat untuk menghadirkan layanan yang berkualitas, tepat waktu, dan berorientasi pada kepuasan pelanggan. Perusahaan terus berkembang dan berinovasi untuk menjawab tantangan industri di ${c.kota} dan sekitarnya.`,
        /* v13 */ (c) => `${c.namaPerusahaan} adalah perusahaan yang telah membangun reputasi yang kokoh dalam bidang ${c.bidangUsaha || 'layanan profesional'}. Dengan semangat untuk terus berkembang dan berinovasi, perusahaan senantiasa beradaptasi dengan perkembangan kebutuhan pasar dan industri di wilayah ${c.kota}.`,
        /* v14 */ (c) => `Sebagai pelaku usaha yang dinamis dan inovatif, ${c.namaPerusahaan} telah menempatkan dirinya sebagai salah satu rujukan utama di bidang ${c.bidangUsaha || 'jasa dan industri'}. Dengan sumber daya dan kapabilitas yang terus dikembangkan, perusahaan memberikan layanan prima yang konsisten di ${c.kota} dan sekitarnya.`,
        /* v15 */ (c) => `${c.namaPerusahaan}, yang bergerak di bidang ${c.bidangUsaha || 'layanan industri'}, telah membuktikan diri sebagai organisasi yang mampu bertahan dan berkembang di tengah persaingan yang ketat. Kunci keberhasilan perusahaan terletak pada komitmen teguhnya terhadap kualitas, integritas, dan kepuasan pelanggan di ${c.kota}.`,
        /* v16 */ (c) => `Didirikan dengan semangat untuk memberdayakan dan memberikan solusi nyata bagi masyarakat dan industri, ${c.namaPerusahaan} kini telah berkembang menjadi perusahaan yang disegani di bidang ${c.bidangUsaha || 'layanan teknis dan industri'} di wilayah ${c.kota} dan sekitarnya.`,
        /* v17 */ (c) => `${c.namaPerusahaan} berkomitmen untuk menjadi penyedia layanan unggulan di bidang ${c.bidangUsaha || 'jasa industri'} yang selalu relevan dengan kebutuhan pasar. Dengan manajemen yang adaptif dan tim yang berkompetensi tinggi, perusahaan senantiasa berupaya memberikan dampak positif bagi pelanggan dan komunitas di ${c.kota}.`,
        /* v18 */ (c) => `Sebagai institusi yang berorientasi pada pelayanan prima, ${c.namaPerusahaan} telah membangun kepercayaan pelanggan di bidang ${c.bidangUsaha || 'layanan profesional dan industri'}. Landasan kuat perusahaan berupa integritas, kompetensi, dan inovasi menjadikannya pilihan utama di wilayah ${c.kota} dan sekitarnya.`,
        /* v19 */ (c) => `Dengan visi yang progresif dan misi yang berorientasi pada pelanggan, ${c.namaPerusahaan} hadir sebagai solusi komprehensif di bidang ${c.bidangUsaha || 'layanan industri dan jasa'}. Perusahaan berkomitmen untuk terus meningkatkan kapasitas dan kualitas layanannya guna memenuhi kebutuhan masyarakat dan industri di ${c.kota}.`
      ],
      produkJasaSuffix: [
        /* v0 */ (c) => `${c.namaPerusahaan} menyediakan ragam produk dan jasa unggulan di bidang ${c.bidangUsaha || 'operasional industri'}, yang dikerjakan dengan standar mutu ketat, pengawasan profesional, serta dukungan purna jual yang memadai bagi seluruh mitra dan pelanggan.`,
        /* v1 */ (c) => `Layanan dan produk yang ditawarkan oleh ${c.namaPerusahaan} mencakup solusi komprehensif pada bidang ${c.bidangUsaha || 'industri terkait'}. Seluruh produk dan jasa dirancang untuk memenuhi ekspektasi pengguna melalui penerapan Prosedur Operasional Standar (POS) yang terukur.`,
        /* v2 */ (c) => `Portofolio bisnis ${c.namaPerusahaan} meliputi penyediaan produk bermutu tinggi dan layanan terintegrasi pada sektor ${c.bidangUsaha || 'teknis profesional'}. Inovasi berkelanjutan dan kepuasan pengguna menjadi prioritas utama dalam setiap proses penyerahan hasil kerja.`,
        /* v3 */ (c) => `Dalam menjalankan aktivitas bisnisnya, ${c.namaPerusahaan} fokus menghadirkan layanan dan produk berdaya saing pada lingkup ${c.bidangUsaha || 'jasa dan industri'}. Didukung fasilitas memadai dan tenaga terampil, perusahaan memastikan setiap hasil kerja memiliki keunggulan kompetitif.`,
        /* v4 */ (c) => `${c.namaPerusahaan} menawarkan berbagai layanan dan produk yang dirancang untuk memenuhi kebutuhan spesifik pelanggan di bidang ${c.bidangUsaha || 'operasional teknis'}. Setiap layanan dieksekusi dengan presisi tinggi oleh tim profesional yang berpengalaman di bidangnya.`,
        /* v5 */ (c) => `Ragam layanan dan produk dari ${c.namaPerusahaan} di sektor ${c.bidangUsaha || 'jasa industri'} dirancang untuk memberikan nilai tambah yang nyata bagi pelanggan. Dengan dukungan teknologi terkini dan tenaga ahli berdedikasi, perusahaan menjamin kualitas dan keandalan setiap hasil kerjanya.`,
        /* v6 */ (c) => `Cakupan layanan ${c.namaPerusahaan} di bidang ${c.bidangUsaha || 'industri dan jasa profesional'} mencakup berbagai solusi terpadu yang dirancang untuk menjawab kebutuhan klien secara efektif dan efisien. Standar mutu tinggi dan ketepatan waktu menjadi komitmen yang selalu dijaga dalam setiap pekerjaan.`,
        /* v7 */ (c) => `${c.namaPerusahaan} menyediakan solusi layanan yang komprehensif dan terintegrasi di bidang ${c.bidangUsaha || 'teknis industri'}. Dengan memanfaatkan teknologi terkini dan sumber daya manusia yang terlatih, perusahaan menghadirkan hasil kerja yang memenuhi standar kualitas tertinggi bagi setiap pelanggan.`,
        /* v8 */ (c) => `Keunggulan kompetitif ${c.namaPerusahaan} terletak pada kemampuannya menyediakan produk dan layanan berkualitas di bidang ${c.bidangUsaha || 'jasa dan operasional industri'} dengan harga yang kompetitif. Kepercayaan pelanggan dibangun melalui konsistensi kualitas dan kehandalan layanan purna jual yang responsif.`,
        /* v9 */ (c) => `Sebagai perusahaan yang berfokus pada ${c.bidangUsaha || 'layanan teknis industri'}, ${c.namaPerusahaan} menawarkan rangkaian produk dan jasa yang disesuaikan dengan kebutuhan unik setiap pelanggan. Komitmen terhadap standar kualitas yang ketat menjamin kepuasan pelanggan di setiap tahapan layanan.`,
        /* v10 */ (c) => `${c.namaPerusahaan} menyajikan portofolio layanan yang kaya dan beragam di bidang ${c.bidangUsaha || 'industri dan jasa profesional'}. Setiap produk dan layanan dikembangkan melalui proses riset dan pengembangan yang ketat untuk memastikan relevansi dan kualitasnya di pasar.`,
        /* v11 */ (c) => `Produk dan layanan yang menjadi unggulan ${c.namaPerusahaan} di sektor ${c.bidangUsaha || 'teknis dan industri'} telah terbukti memberikan dampak positif bagi para pelanggan dan mitra bisnis. Dengan standar operasional yang terukur dan tim yang berdedikasi, perusahaan terus berinovasi untuk meningkatkan kualitas penawarannya.`,
        /* v12 */ (c) => `${c.namaPerusahaan} mengkhususkan diri dalam penyediaan solusi di bidang ${c.bidangUsaha || 'layanan jasa dan industri'} yang memenuhi standar kualitas dan keselamatan tertinggi. Setiap proyek dikerjakan dengan penuh tanggung jawab oleh tim ahli yang berpengalaman dan berkomitmen terhadap kepuasan klien.`,
        /* v13 */ (c) => `Portofolio layanan ${c.namaPerusahaan} di bidang ${c.bidangUsaha || 'operasional dan jasa industri'} dirancang untuk memberikan kemudahan, efisiensi, dan nilai tambah yang nyata bagi setiap pelanggan. Inovasi produk dan layanan terus dilakukan untuk memastikan relevansi perusahaan di tengah persaingan yang dinamis.`,
        /* v14 */ (c) => `${c.namaPerusahaan} berkomitmen untuk menghadirkan produk dan layanan terbaik di bidang ${c.bidangUsaha || 'jasa teknis industri'} yang memenuhi, bahkan melampaui, harapan pelanggan. Setiap detail pekerjaan diperhatikan dengan seksama untuk memastikan hasil akhir yang sempurna dan memuaskan.`,
        /* v15 */ (c) => `Sebagai penyedia solusi di bidang ${c.bidangUsaha || 'layanan industri'}, ${c.namaPerusahaan} menawarkan produk dan jasa yang telah teruji kualitas dan keandalannya. Didukung oleh infrastruktur yang memadai dan tim profesional yang terlatih, perusahaan siap melayani berbagai kebutuhan klien dengan standar terbaik.`,
        /* v16 */ (c) => `Layanan-layanan inti ${c.namaPerusahaan} di sektor ${c.bidangUsaha || 'teknis dan jasa industri'} mencakup berbagai solusi yang dibutuhkan oleh pelanggan modern. Dengan pendekatan yang berorientasi pada kepuasan pelanggan, perusahaan memastikan setiap interaksi memberikan pengalaman layanan yang positif dan berkesan.`,
        /* v17 */ (c) => `${c.namaPerusahaan} hadir dengan tawaran produk dan layanan yang inovatif dan kompetitif di bidang ${c.bidangUsaha || 'operasional industri'}. Dengan dukungan teknologi mutakhir dan tenaga kerja yang terampil, perusahaan siap menjadi solusi terpercaya bagi semua kebutuhan pelanggan.`,
        /* v18 */ (c) => `Dalam menjalankan misinya, ${c.namaPerusahaan} secara konsisten menghadirkan produk dan layanan yang relevan dan berkualitas tinggi di bidang ${c.bidangUsaha || 'jasa industri terpadu'}. Kepuasan pelanggan adalah prioritas utama yang menjadi tolak ukur keberhasilan setiap pekerjaan yang dilakukan perusahaan.`,
        /* v19 */ (c) => `${c.namaPerusahaan} menyediakan layanan yang luas dan menyeluruh di sektor ${c.bidangUsaha || 'operasional dan jasa profesional'}, dengan komitmen untuk memberikan solusi terbaik bagi setiap tantangan yang dihadapi pelanggan. Keunggulan operasional, keahlian tim, dan inovasi berkelanjutan menjadi landasan kuat pelayanan perusahaan.`
      ]
    },

    bab4: {
      penerapanIlmu: [
        /* v0 */ (c) => `Teori dasar kejuruan dan etika kerja yang telah diperoleh selama pembelajaran di ${c.sekolah} dapat diterapkan secara nyata saat menyelesaikan tugas operasional industri. Penerapan ilmu tersebut memudahkan penulis dalam beradaptasi dengan ritme kerja dan alur penanganan masalah di lapangan.`,
        /* v1 */ (c) => `Materi keilmuan yang dipelajari di bangku sekolah terbukti menjadi landasan yang sangat relevan saat penulis diterjunkan langsung di tempat kerja. Landasan teori mempermudah pemahaman terhadap instruksi kerja pembimbing lapangan serta meminimalisir kesalahan dalam mengoperasikan peralatan industri.`,
        /* v2 */ (c) => `Keterkaitan antara kurikulum sekolah dengan kebutuhan industri terasa sangat nyata selama masa penugasan. Pengetahuan teoritis dan praktikum bengkel sekolah memberikan pemahaman konseptual yang kuat, sehingga penulis mampu melaksanakan tugas teknis dengan cepat dan tepat sesuai SOP perusahaan.`,
        /* v3 */ (c) => `Penerapan disiplin ilmu kejuruan yang diajarkan oleh para guru di sekolah menjadi bekal utama penulis dalam menunjukkan performa kerja terbaik. Bekal tersebut memungkinkan penulis untuk beradaptasi secara fleksibel terhadap variasi kasus dan tantangan praktis yang ditemui di tempat PKL.`,
        /* v4 */ (c) => `Setiap kompetensi dasar yang diajarkan di ${c.sekolah} terbukti memiliki relevansi langsung dengan tugas-tugas yang penulis emban di tempat PKL. Pemahaman yang kuat atas teori kejuruan memberikan kepercayaan diri yang besar dalam menghadapi setiap instruksi dan penugasan dari pembimbing lapangan.`,
        /* v5 */ (c) => `Ilmu pengetahuan yang penulis serap selama bertahun-tahun di ${c.sekolah} menjadi senjata utama dalam menghadapi setiap tantangan kerja di lapangan. Kemampuan untuk mengkorelasikan teori dengan praktik nyata menjadikan penulis lebih efisien dan efektif dalam menyelesaikan setiap pekerjaan yang diberikan.`,
        /* v6 */ (c) => `Pembelajaran yang penulis terima di ${c.sekolah} memberikan fondasi yang solid untuk memahami dan mengeksekusi tugas-tugas teknis di tempat PKL. Relevansi antara materi pelajaran dan pekerjaan nyata terasa sangat erat, sehingga proses adaptasi penulis di lingkungan kerja dapat berlangsung dengan lebih cepat dan lancar.`,
        /* v7 */ (c) => `Bekal ilmu dari ${c.sekolah} terbukti sangat bermanfaat dalam menunjang performa kerja penulis di ${c.namaPerusahaan}. Pemahaman mendalam terhadap konsep-konsep kejuruan membantu penulis menganalisis situasi kerja dengan lebih baik dan menemukan solusi yang tepat untuk setiap permasalahan yang muncul.`,
        /* v8 */ (c) => `Sinergi yang kuat antara materi pendidikan dari ${c.sekolah} dan tuntutan kerja di ${c.namaPerusahaan} menjadikan pengalaman PKL penulis sangat produktif dan bermakna. Teori yang dipelajari di kelas menjadi panduan praktis yang andal dalam menyelesaikan setiap pekerjaan dengan standar kualitas industri.`,
        /* v9 */ (c) => `Penulis dengan bangga dapat mengkonfirmasi bahwa kurikulum di ${c.sekolah} telah mempersiapkan dirinya dengan sangat baik untuk menghadapi realitas kerja di industri. Setiap topik yang diajarkan di kelas menemukan aplikasi nyatanya selama penulis menjalani PKL di ${c.namaPerusahaan}, membuktikan efektivitas pembelajaran berbasis industri.`,
        /* v10 */ (c) => `Integrasi antara teori akademis dari ${c.sekolah} dan praktik kerja nyata di ${c.namaPerusahaan} menciptakan pengalaman belajar yang holistik dan komprehensif. Kemampuan penulis untuk mentranslasikan pengetahuan teoritis ke dalam tindakan praktis yang efektif menjadi aset berharga yang diakui oleh pembimbing lapangan.`,
        /* v11 */ (c) => `Relevansi kompetensi yang diajarkan di ${c.sekolah} dengan kebutuhan aktual industri terasa sangat tinggi. Hal ini memungkinkan penulis untuk segera berkontribusi secara produktif di ${c.namaPerusahaan} sejak hari-hari pertama PKL, tanpa memerlukan waktu adaptasi yang terlalu panjang.`,
        /* v12 */ (c) => `Penguasaan penulis atas teori-teori kejuruan dari ${c.sekolah} menjadi aset yang sangat berharga selama menjalani PKL. Kemampuan untuk memahami dan menginterpretasikan instruksi teknis dari pembimbing lapangan di ${c.namaPerusahaan} secara akurat menjadi kunci produktivitas dan kualitas kerja penulis.`,
        /* v13 */ (c) => `Penulis merasakan secara langsung manfaat besar dari pendidikan yang diterimanya di ${c.sekolah} saat mengaplikasikan ilmu tersebut dalam kondisi kerja nyata di ${c.namaPerusahaan}. Kesiapan teknis yang baik memungkinkan penulis untuk bekerja secara mandiri dan bertanggung jawab sesuai dengan standar yang ditetapkan perusahaan.`,
        /* v14 */ (c) => `Kedalaman pemahaman penulis terhadap materi kejuruan dari ${c.sekolah} terbukti menjadi modal yang sangat berharga dalam menjalankan tugas-tugas PKL. Kemampuan untuk menganalisis, merencanakan, dan mengeksekusi pekerjaan secara sistematis mencerminkan kualitas pendidikan yang penulis terima.`,
        /* v15 */ (c) => `Pengalaman PKL di ${c.namaPerusahaan} memvalidasi efektivitas kurikulum pendidikan di ${c.sekolah} dalam mempersiapkan siswa untuk dunia kerja. Penulis berhasil menerapkan ilmu pengetahuan yang diperoleh untuk menyelesaikan berbagai tugas dengan tingkat keberhasilan yang tinggi dan mendapat apresiasi dari pembimbing.`,
        /* v16 */ (c) => `Kesesuaian yang tinggi antara materi pembelajaran di ${c.sekolah} dan tuntutan kerja di ${c.namaPerusahaan} menjadi bukti nyata keberhasilan kurikulum berbasis industri dalam mempersiapkan calon tenaga kerja yang kompeten. Penulis merasa bersyukur memiliki fondasi pengetahuan yang kuat sebagai modal utama dalam menjalani PKL.`,
        /* v17 */ (c) => `Ilmu dan keterampilan yang penulis kembangkan di ${c.sekolah} memberikan competitive advantage yang nyata dalam menjalankan tugas-tugas PKL di ${c.namaPerusahaan}. Kemampuan untuk berpikir kritis dan bertindak berdasarkan pengetahuan yang terstruktur menjadikan penulis sebagai aset bagi tim kerja.`,
        /* v18 */ (c) => `Penulis mensyukuri fondasi pendidikan yang kokoh dari ${c.sekolah} yang telah membekalinya dengan pengetahuan dan keterampilan yang relevan untuk diaplikasikan langsung di ${c.namaPerusahaan}. Kemampuan beradaptasi yang cepat dan kualitas kerja yang baik menjadi buah dari pendidikan kejuruan yang berkualitas tersebut.`,
        /* v19 */ (c) => `Pengalaman PKL di ${c.namaPerusahaan} menjadi ajang pembuktian bahwa ilmu yang diperoleh di ${c.sekolah} memiliki nilai dan aplikasi nyata di dunia kerja. Penulis berhasil menerapkan berbagai kompetensi kejuruan secara efektif, yang tidak hanya meningkatkan produktivitas tetapi juga memperkuat kepercayaan diri sebagai calon tenaga kerja profesional.`
      ],
      analisisTeori: [
        /* v0 */ () => `Meskipun dasar teori yang diajarkan di sekolah telah memadai, dalam praktik industri sesungguhnya terdapat variasi kondisi lapangan yang menuntut fleksibilitas, ketelitian tinggi, serta kecepatan pengambilan keputusan. Perbedaan ini memberikan pelajaran berharga bagi siswa untuk bersikap adaptif terhadap dinamika industri modern.`,
        /* v1 */ () => `Dalam pelaksanaan kerja sesungguhnya, ditemukan beberapa penyesuaian antara prosedur baku di buku pelajaran dengan kondisi riil di tempat kerja. Situasi lapangan seringkali menuntut improvisasi teknis yang cerdas dan efisien tanpa mengorbankan standar mutu serta keselamatan kerja (K3LH).`,
        /* v2 */ () => `Secara umum teori di sekolah dan praktik di industri saling melengkapi. Kendati demikian, industri lebih menitikberatkan pada kecepatan, efisiensi biaya, dan ketepatan waktu pengerjaan. Pembelajaran langsung ini mendidik siswa untuk memiliki ketahanan kerja dan kecakapan dalam mengelola prioritas penugasan.`,
        /* v3 */ () => `Dinamika kerja di industri memperlihatkan bahwa keberhasilan penyelesaian tugas tidak hanya bergantung pada kecakapan teknis, melainkan juga kemampuan komunikasi koordinatif dan ketenangan menghadapi kendala mendadak. Pengalaman ini memperkaya wawasan aplikatif siswa melampaui batasan ruang kelas.`,
        /* v4 */ () => `Pertemuan antara teori sekolah dan praktik industri menghasilkan sebuah kesadaran baru bahwa kompetensi sejati adalah kemampuan untuk beradaptasi. Industri tidak selalu mengikuti panduan buku teks, dan di sinilah kreativitas, inisiatif, serta kemampuan berpikir di luar kebiasaan menjadi sangat berharga.`,
        /* v5 */ () => `Penulis menemukan bahwa terdapat gap yang bermakna antara teori di buku teks dengan realitas di lapangan, namun gap ini justru menjadi ruang belajar yang paling berharga. Kemampuan untuk menjembatani gap tersebut melalui observasi, bertanya, dan bereksperimen merupakan keterampilan yang paling penulis kembangkan selama PKL.`,
        /* v6 */ () => `Salah satu pelajaran terpenting dari PKL adalah bahwa dunia industri memiliki ritme, standar, dan logikanya sendiri yang tidak selalu tertuang dalam kurikulum sekolah. Kemampuan untuk membaca situasi, mengambil keputusan dengan cepat, dan bertindak proaktif adalah kompetensi yang paling terasah selama menjalani PKL.`,
        /* v7 */ () => `Pengalaman di lapangan mengajarkan kepada penulis bahwa teori adalah kompas, bukan peta yang kaku. Industri menuntut fleksibilitas dan kemampuan improvisasi yang tinggi, sehingga siswa yang mampu menguasai dasar teori dengan baik akan lebih mudah beradaptasi dengan berbagai variasi kondisi kerja yang ditemui.`,
        /* v8 */ () => `Analisis penulis menunjukkan bahwa kompetensi yang dibutuhkan di industri jauh lebih multidimensi dari apa yang diajarkan di kelas. Selain kecakapan teknis, industri sangat menghargai kemampuan interpersonal, ketahanan mental, dan semangat untuk terus belajar dan berkembang dari setiap pengalaman kerja.`,
        /* v9 */ () => `Perbedaan antara teori dan praktik yang penulis temukan di lapangan bukan merupakan kekurangan, melainkan adalah kekayaan pembelajaran tersendiri. Setiap penyimpangan dari prosedur standar yang ditemui menjadi kasus studi berharga yang memperkaya pemahaman penulis secara aplikatif dan kontekstual.`,
        /* v10 */ () => `Pengalaman PKL mempertegas pemahaman penulis bahwa pendidikan kejuruan dan dunia industri harus terus berevolusi bersama. Teori yang kuat memberikan landasan, namun kemampuan untuk belajar dari pengalaman nyata dan mengadaptasi pengetahuan sesuai konteks adalah kunci sukses di dunia kerja yang dinamis.`,
        /* v11 */ () => `Satu hal yang paling berkesan dari pengalaman PKL adalah menyadari bahwa setiap hari di lapangan adalah kesempatan untuk belajar hal baru. Industri adalah guru terbaik yang selalu menghadirkan tantangan baru, mendorong penulis untuk terus mengasah kecakapan teknis maupun non-teknis secara simultan.`,
        /* v12 */ () => `Teori yang matang dan pengalaman lapangan yang kaya ternyata merupakan dua sisi mata uang yang tidak terpisahkan. Penulis menyimpulkan bahwa penguasaan teori yang baik memang penting, namun kemampuan untuk mengaplikasikannya secara fleksibel dan kontekstual dalam kondisi kerja nyata adalah penentu keberhasilan sesungguhnya.`,
        /* v13 */ () => `PKL mengajarkan kepada penulis bahwa kecepatan, ketepatan, dan kualitas adalah tiga pilar utama yang selalu diutamakan di dunia industri. Memenuhi ketiga standar tersebut secara konsisten membutuhkan tidak hanya kecakapan teknis yang mumpuni, tetapi juga manajemen diri, disiplin, dan etos kerja yang tinggi.`,
        /* v14 */ () => `Salah satu pelajaran terpenting yang penulis petik dari PKL adalah pentingnya komunikasi yang efektif dalam menyelesaikan pekerjaan. Kemampuan untuk memahami instruksi dengan tepat, bertanya dengan tepat sasaran, dan melaporkan hasil kerja dengan jelas adalah keterampilan yang sangat dihargai di lingkungan industri profesional.`,
        /* v15 */ () => `Pengalaman PKL memperkuat keyakinan penulis bahwa keberhasilan di dunia kerja adalah perpaduan antara kompetensi teknis yang solid dan karakter kerja yang profesional. Industri tidak hanya mencari tenaga kerja yang pintar, tetapi juga yang memiliki integritas, dedikasi, dan semangat untuk terus berkembang.`,
        /* v16 */ () => `Refleksi penulis atas pengalaman PKL menghasilkan sebuah kesimpulan penting: kemampuan untuk belajar dengan cepat dari kesalahan adalah kompetensi paling berharga yang bisa dimiliki seorang pekerja muda. Budaya industri yang dinamis dan kompetitif menghargai mereka yang responsif terhadap umpan balik dan terus berupaya meningkatkan diri.`,
        /* v17 */ () => `PKL membuktikan bahwa gap antara pendidikan formal dan kebutuhan industri, meskipun ada, dapat dijembatani dengan kemauan untuk belajar, beradaptasi, dan berkolaborasi. Penulis keluar dari pengalaman PKL dengan pemahaman yang jauh lebih matang tentang apa yang diperlukan untuk sukses di dunia kerja sesungguhnya.`,
        /* v18 */ () => `Pengamatan mendalam selama PKL mengungkapkan bahwa industri yang maju tidak hanya mengandalkan prosedur baku, tetapi juga mendorong inovasi dan penyempurnaan berkelanjutan. Budaya kaizen yang penulis saksikan di lingkungan kerja menjadi inspirasi besar untuk selalu berupaya memberikan yang terbaik dalam setiap pekerjaan.`,
        /* v19 */ () => `Melalui proses refleksi mendalam atas pengalaman PKL, penulis menyadari bahwa kompetensi yang paling sulit diukur namun paling tinggi nilainya adalah kemampuan untuk bekerja secara efektif dalam konteks tim yang beragam. Kolaborasi, empati, dan komunikasi lintas fungsi adalah fondasi dari setiap kesuksesan di lingkungan kerja modern.`
      ]
    },

    bab5: {
      kesimpulan: [
        /* v0 */ (c, ringkasan) => `Berdasarkan pelaksanaan Praktik Kerja Lapangan (PKL) yang telah dilaksanakan di ${c.namaPerusahaan} selama periode ${c.tanggalMulai} sampai dengan ${c.tanggalSelesai}, penulis menarik kesimpulan sebagai berikut:\n\n1. PKL telah memberikan pengalaman nyata yang memperkaya kompetensi kejuruan ${c.jurusan} yang sebelumnya diperoleh di ${c.sekolah}.\n2. Penulis dapat memahami ritme kerja, kedisiplinan, tanggung jawab profesional, dan budaya kerja yang menjadi standar di dunia industri.\n3. Kegiatan harian yang dilaksanakan meningkatkan keterampilan teknis (${ringkasan}) dan kemampuan komunikasi kerja (soft skills).\n4. Kerja sama yang baik antara sekolah dan industri terbukti sangat efektif dalam mencetak calon tenaga kerja yang siap pakai.`,
        /* v1 */ (c, ringkasan) => `Setelah menuntaskan seluruh rangkaian program Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} terhitung sejak ${c.tanggalMulai} hingga ${c.tanggalSelesai}, penulis merumuskan beberapa poin kesimpulan:\n\n1. Kegiatan PKL sukses menjembatani kesenjangan antara teori pembelajaran di ${c.sekolah} dengan kebutuhan nyata di dunia kerja profesional.\n2. Penulis memperoleh peningkatan keahlian praktis yang signifikan, terutama pada lingkup ${ringkasan}.\n3. Terbentuknya etos kerja yang kuat, mencakup kedisiplinan kehadiran, kepatuhan SOP kerja, serta kesadaran keselamatan kerja (K3LH).\n4. Interaksi langsung dengan para praktisi industri meningkatkan kematangan mental, rasa percaya diri, dan kesiapan karir masa depan.`,
        /* v2 */ (c, ringkasan) => `Dari seluruh kegiatan Praktik Kerja Lapangan (PKL) yang telah dijalani di ${c.namaPerusahaan} dari tanggal ${c.tanggalMulai} s.d. ${c.tanggalSelesai}, dapat diambil kesimpulan utama sebagai berikut:\n\n1. Pembelajaran berbasis industri memberikan wawasan mendalam mengenai alur operasional kerja dan standar kualitas yang diterapkan oleh ${c.namaPerusahaan}.\n2. Siswa mampu mengaplikasikan dan mengembangkan kompetensi konsentrasi keahlian ${c.jurusan}, khususnya dalam ${ringkasan}.\n3. Terlatihnya kemampuan pemecahan masalah (troubleshooting) secara logis dan terstruktur ketika menghadapi tantangan di lapangan.\n4. Kemitraan PKL ini menjadi sarana strategis dalam membangun link and match antara dunia pendidikan kejuruan dan dunia industri.`,
        /* v3 */ (c, ringkasan) => `Menutup laporan pelaksanaan Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} untuk masa penugasan ${c.tanggalMulai} sampai ${c.tanggalSelesai}, penulis menyimpulkan hal-hal penting berikut:\n\n1. Pengalaman kerja langsung di industri menumbuhkan pemahaman utuh mengenai tanggung jawab profesional dan etika kerja seorang teknisi/praktisi ${c.jurusan}.\n2. Keterampilan vokasional penulis terasah dengan baik melalui pengerjaan tugas rutin dan penanganan proyek di bidang ${ringkasan}.\n3. Terjalinnya kemampuan adaptasi dan komunikasi interpersonal yang harmonis bersama rekan kerja dan pembimbing lapangan.\n4. Program PKL membuktikan diri sebagai media pembinaan karakter dan kompetensi yang sangat berharga sebelum memasuki pasar kerja global.`,
        /* v4 */ (c, ringkasan) => `Sebagai penutup dari perjalanan Praktik Kerja Lapangan (PKL) yang dilaksanakan di ${c.namaPerusahaan} dari ${c.tanggalMulai} hingga ${c.tanggalSelesai}, penulis merangkum beberapa kesimpulan penting:\n\n1. Program PKL telah berhasil menghubungkan secara langsung kompetensi teoritis ${c.jurusan} dari ${c.sekolah} dengan tuntutan nyata di lingkungan kerja industri.\n2. Penulis berhasil mengembangkan keterampilan teknis yang relevan dalam bidang ${ringkasan} di bawah bimbingan para profesional berpengalaman.\n3. Pengalaman ini telah membentuk karakter kerja penulis menjadi lebih matang, disiplin, dan bertanggung jawab.\n4. Program PKL terbukti menjadi investasi pendidikan yang sangat berharga dalam mempersiapkan generasi penerus bangsa yang kompeten.`,
        /* v5 */ (c, ringkasan) => `Merefleksikan perjalanan Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} selama periode ${c.tanggalMulai} sampai ${c.tanggalSelesai}, penulis merumuskan poin-poin kesimpulan berikut:\n\n1. PKL memberikan kontribusi yang sangat signifikan dalam memperkuat dan mengkontekstualisasikan kompetensi ${c.jurusan} yang penulis miliki.\n2. Penulis telah berhasil menguasai dan menerapkan berbagai keterampilan teknis di bidang ${ringkasan} secara efektif dalam kondisi kerja nyata.\n3. Nilai-nilai profesional seperti kejujuran, tanggung jawab, dan kerja keras telah terpatri kuat dalam karakter penulis melalui pengalaman PKL ini.\n4. Sinergi antara dunia pendidikan dan industri yang dimanifestasikan dalam program PKL adalah kunci dalam menciptakan SDM Indonesia yang unggul.`,
        /* v6 */ (c, ringkasan) => `Program Praktik Kerja Lapangan (PKL) yang penulis jalani di ${c.namaPerusahaan} dari ${c.tanggalMulai} s.d. ${c.tanggalSelesai} telah memberikan banyak pelajaran berharga. Secara garis besar, penulis menarik kesimpulan sebagai berikut:\n\n1. PKL adalah media pembelajaran yang efektif untuk mengukur dan meningkatkan kompetensi siswa ${c.jurusan} dalam konteks industri nyata.\n2. Melalui keterlibatan langsung dalam ${ringkasan}, penulis berhasil mengembangkan keterampilan teknis yang relevan dan aplikatif.\n3. Pengalaman berinteraksi dengan lingkungan kerja profesional telah meningkatkan kemampuan komunikasi dan kolaborasi penulis secara signifikan.\n4. Program PKL layak untuk terus dipertahankan dan ditingkatkan kualitasnya sebagai bagian integral dari kurikulum pendidikan kejuruan.`,
        /* v7 */ (c, ringkasan) => `Mengakhiri laporan Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} yang berlangsung dari ${c.tanggalMulai} hingga ${c.tanggalSelesai}, penulis menyusun kesimpulan sebagai berikut:\n\n1. Kegiatan PKL adalah pengalaman yang paling mendidik dan membentuk karakter dalam perjalanan akademis penulis sebagai siswa ${c.jurusan}.\n2. Kompetensi teknis di bidang ${ringkasan} yang penulis kembangkan selama PKL menjadi aset berharga yang akan terus diaplikasikan di masa depan.\n3. Penulis mendapatkan gambaran nyata dan komprehensif tentang dinamika dunia kerja profesional yang tidak bisa diperoleh hanya dari buku teks.\n4. Kualitas dan keberhasilan PKL sangat bergantung pada sinergi yang baik antara pihak sekolah, industri, siswa, dan orang tua.`,
        /* v8 */ (c, ringkasan) => `Berdasarkan pengalaman Praktik Kerja Lapangan (PKL) yang telah penulis jalani di ${c.namaPerusahaan} pada periode ${c.tanggalMulai} sampai ${c.tanggalSelesai}, penulis merumuskan kesimpulan sebagai berikut:\n\n1. PKL adalah program yang secara efektif mempercepat kematangan vokasional dan profesional siswa ${c.jurusan} secara signifikan.\n2. Pengalaman langsung dalam ${ringkasan} memberikan konteks nyata yang memperkuat dan memperdalam pemahaman penulis atas kompetensi kejuruan.\n3. Lingkungan kerja yang profesional dan suportif di ${c.namaPerusahaan} telah menciptakan kondisi belajar yang optimal bagi penulis.\n4. Manfaat PKL jauh melampaui aspek teknis semata, karena juga membentuk karakter, jaringan, dan perspektif yang diperlukan untuk sukses di dunia kerja.`,
        /* v9 */ (c, ringkasan) => `Penulis menutup laporan Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} yang berlangsung pada ${c.tanggalMulai} – ${c.tanggalSelesai} ini dengan sejumlah kesimpulan yang bermakna:\n\n1. Pelaksanaan PKL berhasil mengintegrasikan pengetahuan teoretis ${c.jurusan} dengan pengalaman kerja praktis secara harmonis dan produktif.\n2. Keterampilan di bidang ${ringkasan} yang penulis kembangkan selama PKL merupakan bekal berharga untuk karir profesional di masa mendatang.\n3. Pengalaman PKL mengajarkan penulis nilai-nilai integritas, profesionalisme, dan komitmen terhadap kualitas yang menjadi landasan sukses karir.\n4. Program PKL terbukti menjadi jembatan yang efektif dalam membangun hubungan saling menguntungkan antara sekolah dan dunia industri.`,
        /* v10 */ (c, ringkasan) => `Dengan berakhirnya program Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} pada tanggal ${c.tanggalSelesai}, penulis merumuskan beberapa kesimpulan penting berikut:\n\n1. Program PKL berhasil mengkatalisis perkembangan kompetensi penulis sebagai siswa ${c.jurusan} secara terukur dan signifikan.\n2. Penguasaan keterampilan teknis dalam bidang ${ringkasan} semakin menguat berkat paparan langsung terhadap praktik kerja industri.\n3. Budaya kerja yang profesional di ${c.namaPerusahaan} memberikan dampak positif yang besar terhadap pembentukan karakter dan etos kerja penulis.\n4. PKL adalah investasi terbaik dalam pengembangan SDM yang menghasilkan manfaat nyata bagi siswa, sekolah, dan industri secara bersamaan.`,
        /* v11 */ (c, ringkasan) => `Laporan Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} ini penulis tutup dengan sejumlah kesimpulan yang penulis anggap penting:\n\n1. PKL adalah momen transformatif yang mengubah penulis dari seorang pelajar menjadi seorang calon profesional yang lebih matang dan siap.\n2. Pengalaman mengerjakan tugas-tugas di bidang ${ringkasan} secara nyata telah menjawab berbagai pertanyaan teoritis yang selama ini penulis miliki.\n3. Kemampuan penulis untuk berkolaborasi, berkomunikasi, dan berkontribusi secara efektif dalam tim kerja meningkat secara dramatis selama PKL.\n4. Penulis sangat merekomendasikan program PKL sebagai komponen wajib yang tidak bisa digantikan dalam kurikulum pendidikan kejuruan.`,
        /* v12 */ (c, ringkasan) => `Akhir dari perjalanan Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} dari ${c.tanggalMulai} sampai ${c.tanggalSelesai} meninggalkan pelajaran-pelajaran berharga yang penulis rangkum dalam kesimpulan berikut:\n\n1. PKL adalah pengalaman yang paling relevan dan aplikatif dalam mempersiapkan penulis sebagai calon tenaga kerja di bidang ${c.jurusan}.\n2. Peningkatan signifikan dalam kompetensi teknis, khususnya dalam bidang ${ringkasan}, adalah pencapaian yang paling penulis syukuri.\n3. Pengalaman berinteraksi langsung dengan profesional industri memperluas perspektif dan memperkaya wawasan karir penulis secara substansial.\n4. Sinergi yang dibangun melalui PKL antara ${c.sekolah} dan ${c.namaPerusahaan} adalah contoh nyata dari pendidikan vokasi yang berkualitas.`,
        /* v13 */ (c, ringkasan) => `Menelaah keseluruhan pengalaman Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} dari ${c.tanggalMulai} hingga ${c.tanggalSelesai}, penulis sampai pada beberapa kesimpulan yang bermakna:\n\n1. PKL adalah wahana yang paling efektif bagi penulis untuk menguji, memvalidasi, dan mengembangkan kompetensi ${c.jurusan} yang selama ini dipelajari.\n2. Penulis berhasil menguasai berbagai keterampilan teknis di bidang ${ringkasan} yang akan menjadi aset berharga dalam perjalanan karir ke depan.\n3. Nilai-nilai luhur seperti disiplin, tanggung jawab, dan rasa hormat antar sesama menjadi pelajaran karakter terpenting yang penulis petik dari PKL.\n4. Program PKL yang berkualitas adalah kunci dalam mewujudkan link and match yang sesungguhnya antara pendidikan vokasi dan dunia industri.`,
        /* v14 */ (c, ringkasan) => `Mengenang seluruh rangkaian kegiatan Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} selama ${c.tanggalMulai} sampai ${c.tanggalSelesai}, penulis merangkum butir-butir kesimpulan berikut:\n\n1. Pelaksanaan PKL telah memberikan kontribusi yang sangat besar dalam membentuk identitas profesional penulis sebagai siswa ${c.jurusan}.\n2. Kompetensi teknis penulis di bidang ${ringkasan} telah terasah dan terkonfirmasi melalui pengerjaan tugas-tugas nyata di lapangan industri.\n3. PKL mengajarkan kepada penulis bahwa kunci sukses di dunia kerja adalah perpaduan antara kompetensi teknis yang mumpuni dan karakter kerja yang luhur.\n4. Penulis optimis dan siap untuk memasuki dunia kerja profesional dengan bekal pengalaman, keterampilan, dan karakter yang telah terbentuk melalui PKL.`,
        /* v15 */ (c, ringkasan) => `Sebagai penutup dari dokumentasi perjalanan Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} yang berlangsung dari ${c.tanggalMulai} hingga ${c.tanggalSelesai}, penulis menyusun beberapa kesimpulan kunci:\n\n1. Program PKL terbukti menjadi salah satu pilar terkuat dalam mempersiapkan penulis sebagai calon profesional yang kompeten di bidang ${c.jurusan}.\n2. Penguasaan kompetensi di bidang ${ringkasan} yang penulis peroleh selama PKL merupakan aset langsung yang dapat segera dimanfaatkan di pasar kerja.\n3. Pengalaman yang kaya dan mendidik di ${c.namaPerusahaan} telah mentransformasi penulis menjadi pribadi yang lebih matang, profesional, dan siap bersaing.\n4. Kolaborasi yang harmonis antara dunia pendidikan dan industri yang dicontohkan dalam program PKL ini adalah model yang patut terus dikembangkan.`,
        /* v16 */ (c, ringkasan) => `Penulis menutup laporan Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} ini dengan rasa syukur yang mendalam dan sejumlah pelajaran berharga yang dapat disimpulkan:\n\n1. PKL adalah pengalaman yang secara fundamental memperkuat dan mendewasakan kompetensi penulis sebagai siswa ${c.jurusan} yang siap memasuki dunia kerja.\n2. Pengalaman langsung dalam bidang ${ringkasan} memberikan dimensi pembelajaran yang tidak bisa digantikan oleh metode pendidikan lainnya.\n3. Lingkungan kerja yang positif, suportif, dan menantang di ${c.namaPerusahaan} terbukti menjadi faktor paling kritis dalam keberhasilan PKL penulis.\n4. Penulis pulang dari PKL dengan tidak hanya keterampilan teknis yang lebih baik, tetapi juga dengan karakter, jaringan, dan motivasi yang jauh lebih kuat.`,
        /* v17 */ (c, ringkasan) => `Dengan berakhirnya kegiatan Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} pada tanggal ${c.tanggalSelesai}, penulis menyampaikan kesimpulan sebagai pertanggungjawaban atas seluruh proses yang telah dijalani:\n\n1. PKL di ${c.namaPerusahaan} telah berhasil mewujudkan tujuan pembelajaran berbasis industri, yaitu membentuk penulis menjadi calon tenaga kerja yang kompeten di bidang ${c.jurusan}.\n2. Peningkatan kompetensi teknis dalam bidang ${ringkasan} adalah bukti nyata efektivitas program PKL dalam mengasah keahlian siswa.\n3. Pengalaman bekerja dalam lingkungan profesional yang sesungguhnya telah membangun fondasi yang kokoh bagi penulis untuk memulai karir yang sukses.\n4. Penulis merekomendasikan penguatan kemitraan antara ${c.sekolah} dan dunia industri untuk memastikan keberlanjutan dan peningkatan kualitas program PKL.`,
        /* v18 */ (c, ringkasan) => `Menutup bab terakhir dari laporan Praktik Kerja Lapangan (PKL) di ${c.namaPerusahaan} yang dilaksanakan dari ${c.tanggalMulai} sampai ${c.tanggalSelesai}, penulis menyusun beberapa kesimpulan reflektif:\n\n1. Keseluruhan program PKL di ${c.namaPerusahaan} berhasil memenuhi dan bahkan melampaui ekspektasi penulis sebagai siswa ${c.jurusan} yang ingin memperoleh pengalaman kerja nyata.\n2. Kompetensi teknis di bidang ${ringkasan} yang penulis kembangkan selama PKL akan menjadi modal utama penulis dalam membangun karir yang sukses.\n3. Kepemimpinan yang bijaksana, lingkungan yang kondusif, dan bimbingan yang tulus dari pihak ${c.namaPerusahaan} adalah faktor kunci yang menjadikan PKL penulis berhasil.\n4. Penulis meninggalkan program PKL ini dengan rasa percaya diri yang lebih besar, keterampilan yang lebih tajam, dan semangat yang semakin membara untuk berprestasi.`,
        /* v19 */ (c, ringkasan) => `Sebagai simpulan dari seluruh rangkaian Praktik Kerja Lapangan (PKL) yang penulis jalani di ${c.namaPerusahaan} pada periode ${c.tanggalMulai} s.d. ${c.tanggalSelesai}, penulis menyampaikan butir-butir kesimpulan berikut:\n\n1. Program PKL telah terbukti secara konkret mampu mengakselerasi kematangan kompetensi penulis sebagai calon tenaga kerja di bidang ${c.jurusan}.\n2. Penguasaan dan penerapan keterampilan teknis di bidang ${ringkasan} selama PKL adalah pencapaian yang paling berarti dan paling penulis banggakan.\n3. Pengalaman nyata di dunia kerja telah membekali penulis dengan perspektif, mentalitas, dan jaringan yang tak ternilai harganya untuk masa depan.\n4. Program PKL yang berjalan dengan baik, seperti yang penulis alami di ${c.namaPerusahaan}, adalah bukti nyata bahwa sinergi antara sekolah dan industri adalah kunci kemajuan pendidikan vokasi nasional.`
      ],
      saran: [
        /* v0 */ (c) => `1. Bagi Sekolah (${c.sekolah}):\n   - Terus memperluas kemitraan dengan industri bereputasi agar daya serap siswa PKL semakin tinggi.\n   - Memperbaharui fasilitas praktikum di sekolah agar selalu selaras dengan perkembangan standar industri terkini.\n\n2. Bagi Industri (${c.namaPerusahaan}):\n   - Mempertahankan dan meningkatkan program pendampingan bagi siswa PKL untuk mencetak generasi muda yang kompeten.\n   - Terus memberikan kesempatan praktis yang menantang sesuai konsentrasi keahlian ${c.jurusan}.\n\n3. Bagi Siswa Adik Kelas:\n   - Mempersiapkan kemampuan dasar kejuruan dan etika kerja secara optimal sebelum berangkat PKL.\n   - Memanfaatkan waktu PKL sebaik mungkin untuk belajar, proaktif bertanya, dan mendokumentasikan setiap pengalaman kerja.`,
        /* v1 */ (c) => `1. Bagi Pihak Sekolah (${c.sekolah}):\n   - Meningkatkan porsi materi praktikum yang sesuai dengan perkembangan teknologi dan tren industri modern.\n   - Memberikan pembekalan soft skills dan budaya kerja industri secara lebih intensif sebelum masa pemberangkatan PKL.\n\n2. Bagi Pihak Dunia Industri (${c.namaPerusahaan}):\n   - Memberikan rotasi penugasan berkala agar siswa PKL dapat mempelajari berbagai divisi kerja secara komprehensif.\n   - Terus membina komunikasi yang erat dengan guru pembimbing sekolah dalam memonitor perkembangan capaian siswa.\n\n3. Bagi Adik-Adik Kelas:\n   - Menjaga kedisiplinan, sopan santun, serta nama baik almamater sekolah selama berada di lingkungan industri.\n   - Membiasakan diri mencatat jurnal kegiatan harian secara disiplin agar memudahkan penyusunan laporan akhir.`,
        /* v2 */ (c) => `1. Saran untuk Sekolah (${c.sekolah}):\n   - Memfasilitasi workshop atau kuliah umum bersama praktisi industri tamu secara berkala di sekolah.\n   - Memperbaharui perangkat dan piranti lunak di laboratorium agar selalu relevan dengan spesifikasi kerja industri.\n\n2. Saran untuk Industri (${c.namaPerusahaan}):\n   - Membuka peluang rekrutmen atau prioritas kerja bagi peserta PKL yang menunjukkan prestasi dan loyalitas tinggi.\n   - Mempertahankan suasana kerja yang ramah dan suportif yang telah tercipta dengan sangat baik bagi siswa magang.\n\n3. Saran untuk Siswa Calon Peserta PKL:\n   - Menguasai dasar-dasar keselamatan kerja (K3LH) serta tata tertib yang berlaku di tempat penugasan.\n   - Tidak ragu untuk proaktif bertanya kepada pembimbing industri apabila menemui hal baru yang belum dipahami.`,
        /* v3 */ (c) => `1. Rekomendasi untuk Sekolah (${c.sekolah}):\n   - Mengintegrasikan standar uji kompetensi industri secara langsung ke dalam modul pembelajaran kelas.\n   - Melakukan evaluasi berkala terhadap masukan dari pihak DU/DI demi penyempurnaan kurikulum kejuruan.\n\n2. Rekomendasi untuk Perusahaan (${c.namaPerusahaan}):\n   - Terus melanjutkan jalinan kemitraan link and match bersama sekolah demi mendukung penyiapan SDM muda Indonesia.\n   - Memberikan sertifikat atau catatan evaluasi kompetensi sebagai bukti portofolio prestasi siswa peserta PKL.\n\n3. Pesan untuk Rekan Siswa dan Adik Kelas:\n   - Tunjukkan dedikasi, kejujuran, dan inisiatif tinggi dalam setiap pekerjaan yang diamanahkan oleh pembimbing.\n   - Jadikan momentum PKL sebagai sarana menempa diri dan membangun relasi kerja yang berharga untuk masa depan.`,
        /* v4 */ (c) => `1. Untuk Sekolah (${c.sekolah}):\n   - Memperbanyak program kunjungan industri dan magang singkat agar siswa lebih siap sebelum mengikuti PKL formal.\n   - Mengembangkan modul pembelajaran berbasis kasus industri nyata untuk memperkuat relevansi kurikulum.\n\n2. Untuk Perusahaan (${c.namaPerusahaan}):\n   - Membentuk program mentoring terstruktur bagi siswa PKL dengan penunjukan mentor yang kompeten dan berdedikasi.\n   - Memberikan proyek atau tantangan nyata kepada siswa PKL agar pengalaman belajar mereka lebih bermakna dan berkesan.\n\n3. Untuk Siswa PKL Berikutnya:\n   - Datanglah ke tempat PKL dengan persiapan mental dan teknis yang matang serta sikap yang penuh semangat.\n   - Jadilah pengamat yang aktif dan pemelajar yang proaktif dalam setiap kesempatan yang ada selama PKL.`,
        /* v5 */ (c) => `1. Untuk Pihak Sekolah (${c.sekolah}):\n   - Meningkatkan frekuensi monitoring dan kunjungan guru pembimbing ke tempat PKL untuk memastikan kualitas pembelajaran.\n   - Membangun sistem database alumni PKL untuk memfasilitasi berbagi pengalaman antara siswa senior dan junior.\n\n2. Untuk Pihak Industri (${c.namaPerusahaan}):\n   - Mengembangkan modul onboarding khusus untuk siswa PKL agar proses orientasi berlangsung lebih efektif dan efisien.\n   - Memberikan feedback tertulis yang komprehensif kepada setiap siswa PKL di akhir masa penugasan sebagai bahan evaluasi diri.\n\n3. Untuk Peserta PKL Selanjutnya:\n   - Manfaatkan setiap peluang untuk belajar hal baru, bahkan dari hal-hal yang tampak sepele sekalipun.\n   - Jagalah nama baik dan reputasi sekolah di manapun kalian ditugaskan, karena kalian adalah duta sekolah.`,
        /* v6 */ (c) => `1. Saran bagi Sekolah (${c.sekolah}):\n   - Menjalin kemitraan yang lebih erat dan berkelanjutan dengan dunia industri untuk memastikan relevansi kurikulum.\n   - Mempersiapkan siswa PKL tidak hanya secara teknis, tetapi juga secara mental dan emosional untuk menghadapi tantangan di lapangan.\n\n2. Saran bagi Industri (${c.namaPerusahaan}):\n   - Terus berkomitmen untuk menjadi mitra pendidikan yang aktif dan bertanggung jawab dalam mencetak tenaga kerja berkualitas.\n   - Menyediakan lingkungan belajar yang aman, nyaman, dan kondusif bagi setiap siswa PKL yang bertugas.\n\n3. Saran bagi Siswa:\n   - Bersikaplah rendah hati, terbuka untuk belajar, dan hormati setiap orang yang ada di lingkungan kerja PKL.\n   - Jadikan setiap kritik dan koreksi sebagai bahan bakar untuk terus berkembang dan meningkatkan diri.`,
        /* v7 */ (c) => `1. Masukan untuk Sekolah (${c.sekolah}):\n   - Menyelenggarakan program pembekalan PKL yang lebih komprehensif, mencakup aspek teknis, etika, dan kesehatan mental.\n   - Mengembangkan mekanisme umpan balik dari industri untuk secara berkelanjutan memperbarui dan memperkuat kurikulum.\n\n2. Masukan untuk Industri (${c.namaPerusahaan}):\n   - Mengalokasikan sumber daya yang memadai untuk program PKL sebagai bentuk investasi nyata dalam pengembangan SDM masa depan.\n   - Mengintegrasikan siswa PKL ke dalam proyek-proyek nyata perusahaan agar pengalaman belajar mereka lebih berdampak.\n\n3. Masukan untuk Calon Peserta PKL:\n   - Tentukan tujuan yang jelas dan terukur yang ingin kalian capai selama PKL sebelum memulai penugasan.\n   - Bangun hubungan yang positif dan profesional dengan semua pihak di tempat PKL, karena relasi adalah aset jangka panjang.`,
        /* v8 */ (c) => `1. Rekomendasi kepada Sekolah (${c.sekolah}):\n   - Memperkuat pendidikan karakter dan etos kerja sebagai fondasi non-teknis yang tak kalah pentingnya dari kompetensi keahlian.\n   - Membangun portal informasi PKL yang komprehensif untuk memudahkan siswa dalam merencanakan dan menjalani program PKL.\n\n2. Rekomendasi kepada Industri (${c.namaPerusahaan}):\n   - Merancang program PKL yang terstruktur dengan jelas, mencakup tujuan pembelajaran, target pencapaian, dan mekanisme evaluasi.\n   - Melibatkan siswa PKL dalam kegiatan-kegiatan yang benar-benar bermakna dan sesuai dengan konsentrasi keahlian mereka.\n\n3. Rekomendasi kepada Siswa:\n   - Dokumentasikan setiap kegiatan, pembelajaran, dan pengalaman selama PKL dengan tertib dan detail untuk memudahkan penyusunan laporan.\n   - Tunjukkan inisiatif dan kreativitas kalian, karena pembimbing industri sangat menghargai siswa yang proaktif dan bersemangat.`,
        /* v9 */ (c) => `1. Saran Konstruktif untuk Sekolah (${c.sekolah}):\n   - Mengembangkan kurikulum yang lebih adaptif dan responsif terhadap perkembangan teknologi dan kebutuhan industri terkini.\n   - Meningkatkan kapasitas dan kompetensi guru pembimbing PKL agar dapat memberikan dukungan yang lebih efektif kepada siswa.\n\n2. Saran Konstruktif untuk Industri (${c.namaPerusahaan}):\n   - Mengembangkan program reward dan recognition bagi siswa PKL yang menunjukkan performa dan prestasi yang luar biasa.\n   - Menjaga dan mempererat hubungan alumni PKL sebagai sumber calon tenaga kerja potensial bagi perusahaan di masa depan.\n\n3. Saran untuk Diri Sendiri dan Teman Sejawat:\n   - Jadikan pengalaman PKL sebagai batu lompatan untuk terus mengembangkan diri dan meraih prestasi yang lebih tinggi.\n   - Berbagi pengalaman dan pengetahuan yang diperoleh selama PKL kepada teman-teman dan adik kelas sebagai kontribusi positif.`,
        /* v10 */ (c) => `1. Harapan untuk Sekolah (${c.sekolah}):\n   - Terus berinovasi dalam metode pembelajaran yang lebih industry-oriented untuk mempersiapkan siswa menghadapi dunia kerja.\n   - Membangun ekosistem kewirausahaan di sekolah yang mendorong siswa untuk berani bermimpi besar dan bertindak kreatif.\n\n2. Harapan untuk Industri (${c.namaPerusahaan}):\n   - Menjadi pelopor dalam membangun ekosistem PKL yang berkualitas dan menginspirasi perusahaan-perusahaan lain untuk ikut berpartisipasi.\n   - Terus membuka pintu bagi generasi muda yang penuh potensi untuk belajar dan berkontribusi di lingkungan perusahaan.\n\n3. Harapan untuk Rekan-Rekan Siswa:\n   - Jadilah generasi yang tidak hanya cerdas secara teknis, tetapi juga memiliki karakter yang kuat dan berdedikasi tinggi.\n   - Manfaatkan setiap kesempatan belajar dengan maksimal, karena setiap pengalaman adalah aset berharga untuk masa depan.`,
        /* v11 */ (c) => `1. Untuk Pihak Sekolah (${c.sekolah}):\n   - Meningkatkan kualitas dan kuantitas kerjasama dengan mitra industri untuk memberikan lebih banyak pilihan PKL kepada siswa.\n   - Menyelenggarakan forum reguler antara guru, siswa, dan alumni PKL untuk berbagi pengalaman dan menyempurnakan program.\n\n2. Untuk Pihak Perusahaan (${c.namaPerusahaan}):\n   - Mengembangkan jalur karir yang jelas bagi eks-peserta PKL yang berprestasi sebagai bentuk apresiasi dan loyalitas.\n   - Berpartisipasi aktif dalam program-program pendidikan vokasi pemerintah untuk mendukung kemajuan SDM nasional.\n\n3. Untuk Penerus PKL:\n   - Pelajari profil dan kebutuhan industri di tempat PKL sebelum memulai, agar dapat memberikan kontribusi yang lebih bermakna.\n   - Jadilah pribadi yang disiplin, jujur, dan penuh inisiatif, karena kualitas diri adalah reputasi terbaik yang bisa kalian bangun.`,
        /* v12 */ (c) => `1. Saran bagi Pihak Sekolah (${c.sekolah}):\n   - Memperkuat program bimbingan karir yang membantu siswa menemukan passion dan jalur karir yang paling sesuai.\n   - Membangun database informasi industri yang komprehensif untuk membantu siswa dalam memilih tempat PKL yang tepat.\n\n2. Saran bagi Pihak Perusahaan (${c.namaPerusahaan}):\n   - Melibatkan siswa PKL dalam diskusi dan rapat tim untuk memberikan mereka paparan langsung terhadap proses pengambilan keputusan industri.\n   - Menyediakan fasilitas dan sumber daya yang memadai bagi siswa PKL agar mereka dapat belajar dan berkarya secara optimal.\n\n3. Saran bagi Para Siswa:\n   - Rancang rencana belajar PKL yang terstruktur sejak hari pertama agar pengalaman yang didapatkan lebih terarah dan bermakna.\n   - Bangun jejaring profesional yang positif selama PKL, karena koneksi yang kalian buat hari ini bisa menjadi peluang karir di masa depan.`,
        /* v13 */ (c) => `1. Rekomendasi untuk Institusi Sekolah (${c.sekolah}):\n   - Menerapkan sistem penilaian PKL yang lebih holistik, mencakup aspek teknis, soft skills, dan etika kerja secara berimbang.\n   - Memfasilitasi akses siswa terhadap informasi industri terkini melalui langganan jurnal teknis, seminar, dan forum online.\n\n2. Rekomendasi untuk Mitra Industri (${c.namaPerusahaan}):\n   - Menyusun kurikulum PKL yang terstruktur dengan jelas, mencakup road map pembelajaran yang terukur dan dapat dievaluasi.\n   - Menunjuk pembimbing lapangan yang tidak hanya kompeten secara teknis, tetapi juga memiliki passion dalam pengembangan SDM.\n\n3. Rekomendasi untuk Peserta PKL Berikutnya:\n   - Jadikan PKL sebagai kesempatan emas untuk membangun personal branding yang positif dan profesional sejak dini.\n   - Selalu berusaha untuk memberikan nilai tambah (added value) kepada perusahaan, bukan sekadar memenuhi kewajiban PKL.`,
        /* v14 */ (c) => `1. Untuk Penyelenggara Pendidikan (${c.sekolah}):\n   - Terus mendorong inovasi dalam model pelaksanaan PKL yang lebih adaptif dan relevan dengan tuntutan industri 4.0.\n   - Mengembangkan program PKL berbasis proyek (project-based PKL) yang memungkinkan siswa menghasilkan karya nyata selama penugasan.\n\n2. Untuk Mitra Kerja (${c.namaPerusahaan}):\n   - Melanjutkan dan mengembangkan kemitraan yang berharga ini sebagai investasi strategis dalam membangun ekosistem industri yang berkelanjutan.\n   - Memberikan apresiasi yang tulus dan umpan balik yang konstruktif kepada setiap peserta PKL sebagai motivasi untuk terus berkembang.\n\n3. Untuk Generasi Penerus:\n   - Hadapi setiap tantangan PKL dengan semangat positif, rasa ingin tahu yang tinggi, dan keinginan yang tulus untuk belajar.\n   - Jadikan PKL bukan sekadar kewajiban akademis, tetapi sebagai batu lompatan nyata menuju karir impian yang gemilang.`,
        /* v15 */ (c) => `1. Pesan untuk Sekolah (${c.sekolah}):\n   - Tingkatkan kualitas pembekalan PKL dengan memasukkan materi kesehatan dan keselamatan kerja (K3LH) yang lebih komprehensif.\n   - Dorong siswa untuk aktif mencari dan memilih tempat PKL yang paling relevan dengan konsentrasi keahlian dan minat karir mereka.\n\n2. Pesan untuk Perusahaan (${c.namaPerusahaan}):\n   - Jadikanlah program PKL sebagai salah satu strategi rekrutmen proaktif untuk mendapatkan bibit-bibit unggul tenaga kerja masa depan.\n   - Terus tingkatkan program CSR (Corporate Social Responsibility) perusahaan salah satunya melalui penerimaan siswa PKL yang berkualitas.\n\n3. Pesan untuk Rekan Siswa:\n   - Manfaatkan moment PKL untuk mengeksplorasi diri dan memastikan bahwa jalur karir yang kalian pilih adalah yang benar-benar sesuai.\n   - Bekerjalah dengan penuh integritas dan berikan yang terbaik, karena reputasi yang kalian bangun hari ini adalah fondasi karir masa depan.`,
        /* v16 */ (c) => `1. Himbauan untuk Sekolah (${c.sekolah}):\n   - Mengembangkan partnership yang lebih strategis dengan industri, bukan hanya untuk PKL tetapi juga untuk penyaluran kerja lulusan.\n   - Menggunakan teknologi digital untuk menciptakan sistem monitoring dan evaluasi PKL yang lebih transparan dan akuntabel.\n\n2. Himbauan untuk Industri (${c.namaPerusahaan}):\n   - Jadilah pelopor best practice dalam penyelenggaraan program PKL yang berkualitas dan dapat menjadi referensi bagi perusahaan lain.\n   - Terus berkontribusi aktif dalam dialog kebijakan pendidikan vokasi nasional untuk mendorong perbaikan sistem yang lebih sistemik.\n\n3. Himbauan untuk Para Pelajar:\n   - Persiapkan diri secara maksimal sebelum PKL dengan mempelajari profil, produk, dan budaya perusahaan tempat kalian akan bertugas.\n   - Selama PKL, jadilah sumber solusi, bukan sumber masalah; dan tinggalkan kesan positif yang tak terlupakan.`,
        /* v17 */ (c) => `1. Masukan Konstruktif untuk Sekolah (${c.sekolah}):\n   - Membangun mekanisme triangulasi evaluasi PKL yang melibatkan sekolah, industri, dan siswa untuk menghasilkan penilaian yang komprehensif.\n   - Mengintegrasikan pengalaman PKL ke dalam portofolio akademis siswa yang dapat digunakan sebagai referensi dalam melamar kerja.\n\n2. Masukan Konstruktif untuk Perusahaan (${c.namaPerusahaan}):\n   - Mengembangkan program pasca-PKL, seperti program internship atau job placement, untuk peserta PKL yang berprestasi.\n   - Terus berinvestasi dalam pengembangan kapasitas pembimbing lapangan melalui pelatihan mentoring dan coaching yang berkualitas.\n\n3. Masukan untuk Generasi Muda:\n   - Kembangkan growth mindset sejak dini; percayalah bahwa setiap kemampuan dapat terus diasah melalui kerja keras dan ketekunan.\n   - Jadikan pengalaman PKL sebagai pijakan untuk berani bermimpi lebih besar dan bekerja lebih keras dalam meraih impian tersebut.`,
        /* v18 */ (c) => `1. Aspirasi untuk Sekolah (${c.sekolah}):\n   - Menjadi pelopor dalam penyelenggaraan model pendidikan vokasi berbasis industri yang bisa menjadi rujukan nasional.\n   - Terus meningkatkan skor kompetensi lulusan agar mampu bersaing tidak hanya di level lokal, tetapi juga di arena internasional.\n\n2. Aspirasi untuk Industri (${c.namaPerusahaan}):\n   - Terus memperkuat peran sebagai mitra strategis pendidikan vokasi yang tidak hanya menerima tetapi juga aktif membentuk kompetensi generasi muda.\n   - Membangun tradisi unggulan PKL yang menjadikan ${c.namaPerusahaan} sebagai destinasi PKL pilihan utama bagi siswa-siswa terbaik.\n\n3. Aspirasi untuk Rekan Siswa:\n   - Buktikan kepada dunia bahwa lulusan SMK Indonesia mampu bersaing dan berprestasi di level yang paling tinggi.\n   - Jadikan semangat belajar yang kalian tunjukkan selama PKL sebagai api yang tak pernah padam sepanjang perjalanan karir kalian.`,
        /* v19 */ (c) => `1. Saran Strategis untuk Sekolah (${c.sekolah}):\n   - Mendesain ulang program PKL dengan fokus pada learning outcome yang terukur dan selaras dengan kerangka kualifikasi nasional.\n   - Membangun sistem informasi PKL yang terintegrasi untuk memfasilitasi pencocokan antara siswa dan industri secara lebih efektif.\n\n2. Saran Strategis untuk Industri (${c.namaPerusahaan}):\n   - Mengembangkan blueprint program PKL jangka panjang yang mendukung transformasi digital dan inovasi berkelanjutan di perusahaan.\n   - Aktif berpartisipasi dalam forum multi-stakeholder tentang pendidikan vokasi untuk berkontribusi dalam pembuatan kebijakan yang lebih baik.\n\n3. Saran Strategis untuk Siswa:\n   - Jadikan PKL sebagai momentum untuk mengembangkan personal brand yang kuat, autentik, dan bernilai tinggi di mata industri.\n   - Investasikan waktu dan energi dengan bijak selama PKL untuk memaksimalkan setiap kesempatan belajar yang ada.`
      ]
    }
  };


  // ==================== BUILD CONTEXT ====================
  function buildContext(data) {
    data = data || {};
    const activities = data.activities || [];
    const ringkasanKegiatan = activities.length > 0
      ? activities.slice(0, 3).map(a => a.name || a.kegiatan || 'kegiatan PKL').join(', ')
      : 'berbagai kegiatan operasional industri';

    const tglMulai = formatDateId(data.tanggalMulai);
    const tglSelesai = formatDateId(data.tanggalSelesai);
    const tahun = getYear(data.tanggalSelesai || data.tanggalMulai);

    let periodeLength = '[durasi]';
    if (data.tanggalMulai && data.tanggalSelesai) {
      const ms = new Date(data.tanggalSelesai) - new Date(data.tanggalMulai);
      if (!isNaN(ms) && ms > 0) {
        const weeks = Math.round(ms / (7 * 24 * 60 * 60 * 1000));
        const months = Math.round(weeks / 4);
        periodeLength = months >= 1 ? `${months} bulan` : `${weeks} minggu`;
      }
    }

    const variantIndex = getVariantIndex(data);
    const deptCategory = detectDeptCategory(data.jurusan, data.templateId, data.bidangUsaha);
    let defaultBidangUsaha = data.jurusan
      ? `Operasional dan Layanan di Bidang ${toTitleCase(data.jurusan)}`
      : 'Operasional dan Layanan Dunia Usaha / Industri';
    if (deptCategory === 'TKJ') {
      defaultBidangUsaha = 'Teknologi Informasi dan Jaringan Komputer';
    } else if (deptCategory === 'CCTV') {
      defaultBidangUsaha = data.bidangUsaha || 'Instalasi, Pemeliharaan, dan Pengoperasian Sistem CCTV dan Jaringan Keamanan';
    } else if (deptCategory === 'KULINER') {
      defaultBidangUsaha = 'Industri Kuliner, Tata Boga, Pengolahan Makanan dan Pelayanan Restoran';
    } else if (deptCategory === 'AKL') {
      defaultBidangUsaha = 'Jasa Keuangan, Akuntansi, Perpajakan, dan Administrasi Bisnis';
    } else if (deptCategory === 'RPL') {
      defaultBidangUsaha = 'Pengembangan Perangkat Lunak dan Rekayasa Aplikasi Komputer';
    } else if (deptCategory === 'MM') {
      defaultBidangUsaha = 'Produksi Media Digital, Videografi, Audio Visual, dan Animasi Multimedia';
    } else if (deptCategory === 'DKV') {
      defaultBidangUsaha = 'Desain Grafis, Komunikasi Visual, Periklanan, dan Publikasi Media Kreatif';
    } else if (deptCategory === 'MPLB') {
      defaultBidangUsaha = 'Manajemen Perkantoran, Tata Kelola Administrasi Bisnis, dan Pelayanan Informasi';
    } else if (deptCategory === 'HTL') {
      defaultBidangUsaha = 'Akomodasi Perhotelan, Tata Graha (Housekeeping), dan Pelayanan Tamu (Front Office)';
    }

    return {
      // Variant & Dept categorization
      variantIndex,
      deptCategory,

      // Student
      namaSiswa: normalizeName(data.namaSiswa || ''),
      nis: data.nis || data.nim || '',
      kelas: toTitleCase(data.kelas || ''),
      jurusan: toTitleCase(data.jurusan || ''),

      // School
      sekolah: toTitleCase(data.sekolah || 'SMK Negeri 1 Pracimantoro'),
      kota: toTitleCase(data.kota || 'Wonogiri'),
      kepalaSekolah: normalizeName(data.kepalaSekolah || 'Heppy Budi Kurniawan, S.Sn., M.Pd.'),
      nipKepalaSekolah: data.nipKepalaSekolah || '19750512 200501 1 008',
      koordinatorHubin: normalizeName(data.koordinatorHubin || 'Sika Agusta Fermi Susila, S.ST.'),
      ketuaJurusan: normalizeName(data.ketuaJurusan || 'Ketua Konsentrasi Keahlian'),
      nipKetuaJurusan: data.nipKetuaJurusan || '....................................',
      guruPembimbing: normalizeName(data.guruPembimbing || 'Guru Pembimbing'),
      nipGuruPembimbing: data.nipGuruPembimbing || '....................................',

      // Company
      perusahaan: toTitleCase(data.namaPerusahaan || 'NAMA INDUSTRI PKL'),
      namaPerusahaan: toTitleCase(data.namaPerusahaan || 'NAMA INDUSTRI PKL'),
      alamatPerusahaan: toTitleCase(data.alamatPerusahaan || 'Alamat Tempat PKL'),
      bidangUsaha: toTitleCase(data.bidangUsaha || defaultBidangUsaha),
      namaPembimbing: normalizeName(data.namaPembimbing || 'Pembimbing Industri'),
      jabatanPembimbing: toTitleCase(data.jabatanPembimbing || 'Pembimbing Lapangan'),

      // Company profile
      sejarahPerusahaan: toSentenceCase(data.sejarahPerusahaan || ''),
      visiPerusahaan: toSentenceCase(data.visiPerusahaan || ''),
      misiPerusahaan: toSentenceCase(data.misiPerusahaan || ''),

      // Dates & Numbers
      tanggalMulai: tglMulai || '....................',
      tanggalSelesai: tglSelesai || '....................',
      periodeLength,
      tahun: tahun || 2026,

      // Photos
      coverPhoto: data.coverPhoto || '',
      activities: activities,

      // Summary
      ringkasanKegiatan,
      kesimpulan: toSentenceCase(data.kesimpulan || ''),
      saran: toSentenceCase(data.saran || ''),

      // AI & Smart Variation Narratives
      aiNarratives: data.aiNarratives || (typeof AI_ENGINE !== 'undefined' ? AI_ENGINE.generateLocalVariations({
        namaSiswa: data.namaSiswa,
        nis: data.nis || data.nim,
        sekolah: data.sekolah || 'SMK Negeri 1 Pracimantoro',
        kota: data.kota || 'Wonogiri',
        jurusan: data.jurusan || '',
        namaPerusahaan: data.namaPerusahaan || 'NAMA INDUSTRI PKL',
        bidangUsaha: data.bidangUsaha || defaultBidangUsaha,
        periodeLength,
        tanggalMulai: tglMulai,
        tanggalSelesai: tglSelesai,
        activities
      }) : null),

      ...(data.answers || {})
    };
  }

  // ==================== SECTION GENERATORS ====================

  function genCover(data, ctx) {
    const hasCompany = ctx.namaPerusahaan && ctx.namaPerusahaan !== 'NAMA INDUSTRI PKL' && ctx.namaPerusahaan.trim() !== '';
    let companyLine = hasCompany ? `PADA ${ctx.namaPerusahaan.toUpperCase().trim()}` : 'PADA [NAMA INDUSTRI / PERUSAHAAN PKL]';
    if (hasCompany && (ctx.namaPerusahaan.toUpperCase().startsWith('DI ') || ctx.namaPerusahaan.toUpperCase().startsWith('PADA '))) {
      companyLine = ctx.namaPerusahaan.toUpperCase().trim();
    }

    const deptUpper = (ctx.jurusan || 'PROGRAM KEAHLIAN').toUpperCase();
    const deptLine = `KONSENTRASI KEAHLIAN ${deptUpper}`;
    const academicYear = `TAHUN PELAJARAN ${ctx.tahun || new Date().getFullYear()}/${Number(ctx.tahun || new Date().getFullYear()) + 1}`;

    return {
      type: 'cover',
      title1: 'LAPORAN',
      title2: 'PRAKTIK KERJA LAPANGAN (PKL)',
      title3: companyLine,
      subtitle: academicYear,
      maksud: 'Diajukan untuk Memenuhi Sebagian Persyaratan Menyelesaikan Praktik Kerja Lapangan (PKL)\ndan Mengikuti Uji Kompetensi Keahlian (UKK)',
      logo: data.coverPhoto || 'assets/LOGO-SMKN-1-PRACI-822x1024.png',
      disusunOleh: 'Disusun oleh :',
      studentData: [
        { label: 'NAMA', value: ctx.namaSiswa ? ctx.namaSiswa.toUpperCase() : '.................................' },
        { label: 'NIS / NISN', value: ctx.nis || '.................................' },
        { label: 'KELAS', value: ctx.kelas ? ctx.kelas.toUpperCase() : '.................................' },
        { label: 'KOMPETENSI KEAHLIAN', value: deptUpper }
      ],
      institution: {
        provinsi: 'PEMERINTAH PROVINSI JAWA TENGAH',
        dinas: 'DINAS PENDIDIKAN DAN KEBUDAYAAN',
        department: deptLine,
        school: (ctx.sekolah || 'SMK NEGERI 1 PRACIMANTORO').toUpperCase(),
        city: (ctx.kota || 'KABUPATEN WONOGIRI').toUpperCase(),
        year: `${ctx.tahun || 2026}`
      }
    };
  }

  function genPengesahan(data, ctx) {
    return {
      type: 'pengesahan',
      year: `TAHUN PELAJARAN ${ctx.tahun || new Date().getFullYear()}/${Number(ctx.tahun || new Date().getFullYear()) + 1}`,
      title: 'LEMBAR PENGESAHAN',
      subtitle: 'LAPORAN PRAKTIK KERJA LAPANGAN (PKL)',
      studentData: [
        { label: 'Nama Siswa', value: ctx.namaSiswa || '.................................' },
        { label: 'Nomor Induk Siswa (NIS)', value: ctx.nis || '.................................' },
        { label: 'Kelas', value: ctx.kelas || '.................................' },
        { label: 'Kompetensi Keahlian', value: ctx.jurusan || '.................................' },
        { label: 'Tempat / Industri PKL', value: ctx.namaPerusahaan || '.................................' },
        { label: 'Waktu Pelaksanaan', value: `${ctx.tanggalMulai} s.d. ${ctx.tanggalSelesai}` },
        { label: 'Judul Laporan', value: ctx.namaPerusahaan ? `Laporan Praktik Kerja Lapangan di ${ctx.namaPerusahaan}` : 'Laporan Praktik Kerja Lapangan' }
      ],
      statement: 'Laporan Praktik Kerja Lapangan ini telah diperiksa, disetujui, dan disahkan oleh Tim Pembimbing serta Pihak Sekolah pada:',
      dateStatement: `Hari, Tanggal : ${ctx.tanggalSelesai || '....................'}\nTempat : ${ctx.sekolah || 'SMK Negeri 1 Pracimantoro'}`,
      signatureLeft: {
        role: 'Ketua Konsentrasi Keahlian,',
        name: ctx.ketuaJurusan || 'Ketua Konsentrasi Keahlian',
        nip: ctx.nipKetuaJurusan || '....................................'
      },
      signatureRight: {
        placeDate: `${ctx.kota || 'Wonogiri'}, ${ctx.tanggalSelesai || '....................'}`,
        role: 'Guru Pembimbing PKL,',
        name: ctx.guruPembimbing || ctx.namaPembimbing || 'Guru Pembimbing PKL',
        nip: ctx.nipGuruPembimbing || '....................................'
      },
      signatureCenter: {
        approvalText: 'Mengesahkan,',
        role: `Kepala ${ctx.sekolah || 'SMK Negeri 1 Pracimantoro'}`,
        name: ctx.kepalaSekolah || 'Heppy Budi Kurniawan, S.Sn., M.Pd.',
        nip: ctx.nipKepalaSekolah || '19750512 200501 1 008'
      }
    };
  }

  function genKataPengantar(data, ctx, contentTemplates) {
    const manualKp = data?.manualEdits?.katapengantar;
    // Dynamic 10-point acknowledgements exactly matching Image 3
    const ct = (contentTemplates || []).find(c => c.sectionKey === 'kata_pengantar');
    const fullText = manualKp?.fullText || (ct ? renderTemplate(ct.template, ctx) : '');

    const v = (ctx && typeof ctx.variantIndex === 'number') ? ctx.variantIndex : 0;
    const p1 = (manualKp?.paragraphs && manualKp.paragraphs[0]) || TEXT_VARIANTS.kataPengantar.p1[v](ctx);
    const p2 = (manualKp?.paragraphs && manualKp.paragraphs[1]) || TEXT_VARIANTS.kataPengantar.p2[v](ctx);

    const items = (manualKp?.acknowledgements || manualKp?.items) || [
      `1. ${ctx.kepalaSekolah}, selaku Kepala ${ctx.sekolah}, yang telah memberikan dukungan dan bimbingan selama pelaksanaan PKL.`,
      `2. ${ctx.koordinatorHubin}, selaku Wks. Hubin ${ctx.sekolah}, yang telah membantu koordinasi dan perizinan PKL.`,
      `3. ${ctx.ketuaJurusan}, selaku Kepala program keahlian ${ctx.jurusan}, yang telah membantu dalam penyusunan program dan memberikan arahan yang berharga.`,
      `4. ${ctx.guruPembimbing}, selaku pembimbing PKL, yang telah senantiasa membimbing dan mendampingi penulis selama proses ini.`,
      `5. Bapak/Ibu dewan guru pengajar yang telah mendampingi selama kegiatan pembelajaran dan PKL.`,
      `6. Pimpinan dan jajaran manajemen di ${ctx.namaPerusahaan}, yang telah memberikan izin serta kesempatan bagi penulis untuk melaksanakan PKL di perusahaan ini.`,
      `7. ${ctx.namaPembimbing}, selaku pembimbing di ${ctx.namaPerusahaan}, yang telah memberikan bimbingan dan pengetahuan yang sangat bermanfaat.`,
      `8. Kedua Orang tua penulis yang telah mendukung kegiatan PKL ini selama ${ctx.periodeLength} dalam segi materi maupun spiritual.`,
      `9. Semua pihak di ${ctx.namaPerusahaan} yang telah mengajarkan banyak hal dan berbagai pengalaman berharga serta berkontribusi dalam membantu kegiatan PKL ini yang tidak bisa penulis sebutkan satu per satu.`,
      `10. Semua teman-teman yang telah mendukung penulis dalam kegiatan PKL ini yang tidak dapat penulis sebutkan satu per satu.`
    ];

    const pClosing = TEXT_VARIANTS.kataPengantar.closing[v](ctx);

    return {
      type: 'katapengantar',
      title: 'KATA PENGANTAR',
      paragraph1: p1,
      paragraph2: p2,
      acknowledgements: items,
      paragraphClosing: pClosing,
      signature: {
        role: 'Penulis',
        name: ctx.namaSiswa
      },
      rawText: fullText || `${p1}\n\n${p2}\n\n${items.join('\n')}\n\n${pClosing}\n\nPenulis\n\n${ctx.namaSiswa}`
    };
  }

  function genDaftarIsi(data, ctx) {
    return {
      type: 'daftarisi',
      title: 'DAFTAR ISI',
      entries: [
        { label: 'HALAMAN JUDUL', page: 'i', level: 0 },
        { label: 'LEMBAR PENGESAHAN', page: 'ii', level: 0 },
        { label: 'KATA PENGANTAR', page: 'iii', level: 0 },
        { label: 'DAFTAR ISI', page: 'iv', level: 0 },
        { label: 'DAFTAR GAMBAR', page: 'v', level: 0 },
        { label: 'DAFTAR TABEL', page: 'vi', level: 0 },
        { label: 'BAB I PENDAHULUAN', page: '1', level: 0, bold: true },
        { label: 'A. Latar Belakang', page: '1', level: 1 },
        { label: 'B. Tujuan Pelaksanaan Praktik Kerja Lapangan', page: '2', level: 1 },
        { label: 'C. Waktu dan Tempat Pelaksanaan PKL', page: '3', level: 1 },
        { label: 'D. Bidang yang Dikerjakan', page: '3', level: 1 },
        { label: 'BAB II GAMBARAN PERUSAHAAN', page: '4', level: 0, bold: true },
        { label: 'A. Sejarah Singkat Industri', page: '4', level: 1 },
        { label: 'B. Visi, Misi, dan Tujuan Perusahaan', page: '5', level: 1 },
        { label: 'C. Struktur Organisasi', page: '6', level: 1 },
        { label: 'D. Produk atau Jasa yang Dihasilkan', page: '7', level: 1 },
        { label: 'E. Peraturan dan Tata Tertib Kerja', page: '8', level: 1 },
        { label: 'BAB III KEGIATAN PRAKTIK KERJA LAPANGAN', page: '9', level: 0, bold: true },
        { label: 'A. Deskripsi Kegiatan Harian', page: '9', level: 1 },
        { label: 'B. Prosedur dan Teknik Pekerjaan', page: '11', level: 1 },
        { label: 'C. Peralatan dan Bahan yang Digunakan', page: '12', level: 1 },
        { label: 'D. Hasil Kerja yang Dicapai', page: '13', level: 1 },
        { label: 'E. Kendala dan Solusi', page: '15', level: 1 },
        { label: 'BAB IV PEMBAHASAN', page: '16', level: 0, bold: true },
        { label: 'A. Keterkaitan kegiatan PKL dengan Kompetensi Keahlian', page: '16', level: 1 },
        { label: 'B. Penerapan Ilmu yang Didapatkan di Sekolah', page: '17', level: 1 },
        { label: 'C. Sinkronisasi Kebutuhan Industri Terhadap Lulusan / Alumni', page: '18', level: 1 },
        { label: 'D. Analisis Perbedaan Teori dan Praktik', page: '19', level: 1 },
        { label: 'BAB V PENUTUP', page: '20', level: 0, bold: true },
        { label: 'A. Kesimpulan', page: '20', level: 1 },
        { label: 'B. Saran untuk Sekolah dan Industri', page: '21', level: 1 },
        { label: 'LAMPIRAN-LAMPIRAN', page: '22', level: 0, bold: true },
        { label: 'A. Agenda dan Daftar Hadir', page: '22', level: 1 },
        { label: 'B. Foto Kegiatan', page: '23', level: 1 },
        { label: 'C. Fotokopi Sertifikat PKL', page: '25', level: 1 }
      ]
    };
  }

  function genDaftarGambar(data, ctx) {
  const activities = data.activities || [];
  const entries = [];
  let imgCounter = 1;

  // Image entries (Daftar Gambar)
  activities.forEach((act, actIdx) => {
    const photos = act.photos || [];
    photos.forEach((ph, pIdx) => {
      let caption = (ph.caption || '').trim();
      if (!caption) {
        caption = (photos.length > 1)
          ? `Dokumentasi ${act.name || `Kegiatan ${actIdx + 1}`} (Foto ${pIdx + 1})`
          : `Dokumentasi ${act.name || `Kegiatan ${actIdx + 1}`}`;
      }
      entries.push({
        number: `Foto Lampiran ${imgCounter}`,
        caption: caption,
        page: `${23 + Math.floor((imgCounter - 1) / 2)}`
      });
      imgCounter++;
    });
  });

  // Bump version comment — Tabel & Lampiran sync
  // Ensure Tabel 4.1 & 4.2 rows never split awkwardly in DOCX
  // Also fallback entry in Daftar Gambar if empty
  if (entries.length === 0) {
    entries.push({
      number: 'Foto Lampiran 1',
      caption: `Dokumentasi Pelaksanaan Kegiatan PKL di ${ctx.namaPerusahaan}`,
      page: '23'
    });
  }

  // Table entries (Daftar Tabel) - static
  entries.push(
    { number: 'Tabel 4.1', caption: 'Keterkaitan Kegiatan PKL Dengan Kompetensi Keahlian', page: '16' },
    { number: 'Tabel 4.2', caption: 'Sinkronisasi Kebutuhan Industri Terhadap Lulusan / Alumni', page: '18' }
  );

  return {
    type: 'daftargambar',
    title: 'DAFTAR GAMBAR DAN TABEL',
    entries
  };
}

function genBab1(data, ctx, contentTemplates) {
  const ai = ctx.aiNarratives || {};
  const v = (ctx && typeof ctx.variantIndex === 'number') ? ctx.variantIndex : 0;

  // Gunakan matriks silang: Jurusan Siswa × Bidang Tempat PKL
  const defaultJurusanSpesifik = getJurusanBidangText(ctx, v);

  const defaultLatarBelakang = (TEXT_VARIANTS.bab1.latarBelakang[v] || TEXT_VARIANTS.bab1.latarBelakang[0])(ctx, defaultJurusanSpesifik);
  const manualB1 = data?.manualEdits?.bab1;
  const latarBelakang = manualB1?.subSections?.['A.'] || ai.latarBelakang || defaultLatarBelakang;

  const tujuanItems = (TEXT_VARIANTS.bab1.tujuan[v] || TEXT_VARIANTS.bab1.tujuan[0])(ctx);

  const bidangTempat = detectBidangTempatPKL(ctx.bidangUsaha || '', ctx.namaPerusahaan || '');
  let defaultBidang = ctx.bidangUsaha || '';

  if (!defaultBidang || defaultBidang === 'operasional teknis industri') {
    if (ctx.deptCategory === 'TKJ') {
      if (bidangTempat === 'TEMPAT_HOTEL') {
        defaultBidang = 'infrastruktur jaringan komputer, WiFi kamar tamu dan area publik hotel, pemeliharaan sistem reservasi berbasis komputer (PMS), serta perawatan perangkat CCTV hotel';
      } else if (bidangTempat === 'TEMPAT_CCTV') {
        defaultBidang = 'instalasi kamera CCTV, penarikan kabel koaksial dan UTP, konfigurasi DVR/NVR, pengaturan angle kamera, pemeliharaan sistem pengawasan, serta monitoring jarak jauh';
      } else if (bidangTempat === 'TEMPAT_KULINER') {
        defaultBidang = 'pemeliharaan komputer kasir POS, konfigurasi jaringan WiFi kafe/restoran, sistem inventori stok bahan berbasis software, dan troubleshooting perangkat printer kasir';
      } else if (bidangTempat === 'TEMPAT_BANK') {
        defaultBidang = 'pemeliharaan jaringan komputer perbankan, dukungan teknis workstation staf, konfigurasi keamanan LAN, serta pemeliharaan hardware kantor';
      } else if (bidangTempat === 'TEMPAT_KANTOR') {
        defaultBidang = 'instalasi dan konfigurasi jaringan LAN/WiFi perkantoran, maintenance komputer dinas, manajemen printer jaringan, serta dukungan teknis harian bagi pegawai';
      } else {
        defaultBidang = 'instalasi sistem operasi, perakitan dan perawatan komputer, crimping kabel LAN, konfigurasi jaringan lokal (LAN/WLAN), serta troubleshooting hardware dan jaringan';
      }
    } else if (ctx.deptCategory === 'AKL') {
      if (bidangTempat === 'TEMPAT_HOTEL') {
        defaultBidang = 'pencatatan transaksi pendapatan kamar dan restoran hotel, rekonsiliasi kas front office, pengelolaan faktur tamu korporat, dan penyusunan laporan keuangan perhotelan';
      } else if (bidangTempat === 'TEMPAT_KULINER') {
        defaultBidang = 'pencatatan transaksi penjualan harian restoran, rekapitulasi nota pembelian bahan makanan, perhitungan HPP menu masakan, dan rekonsiliasi kasir';
      } else if (bidangTempat === 'TEMPAT_BENGKEL') {
        defaultBidang = 'pencatatan transaksi servis kendaraan, pengelolaan faktur pembelian suku cadang (spare part), rekonsiliasi kas harian, dan pembukuan bengkel';
      } else if (bidangTempat === 'TEMPAT_RETAIL') {
        defaultBidang = 'pembukuan penjualan barang dagangan, pencatatan mutasi kas kasir harian, verifikasi faktur suplier, dan rekapitulasi stok opname toko';
      } else if (bidangTempat === 'TEMPAT_BANK') {
        defaultBidang = 'verifikasi slip setoran dan penarikan nasabah, pembukuan transaksi harian teller, rekonsiliasi saldo kas, dan administrasi dokumen perbankan';
      } else {
        defaultBidang = 'pencatatan transaksi keuangan, pembukuan jurnal dan buku besar, administrasi perpajakan, rekonsiliasi kas, serta penyusunan laporan keuangan industri';
      }
    } else if (ctx.deptCategory === 'KULINER') {
      if (bidangTempat === 'TEMPAT_HOTEL') {
        defaultBidang = 'pengolahan hidangan sarapan prasmanan (buffet), persiapan menu à la carte restoran hotel, plating standar bintang, serta penerapan standar hygiene & HACCP dapur hotel';
      } else if (bidangTempat === 'TEMPAT_RS') {
        defaultBidang = 'pengolahan makanan diit pasien rumah sakit, penataan porsi kalori standar gizi, pengolahan makanan lunak, dan higienitas sanitasi instalasi gizi';
      } else {
        defaultBidang = 'pengolahan bahan makanan, persiapan resep (mise en place), teknik memasak standar industri, sanitasi dapur, serta penyajian hidangan (plating)';
      }
    } else if (ctx.deptCategory === 'HTL') {
      if (bidangTempat === 'TEMPAT_KULINER') {
        defaultBidang = 'pelayanan makanan dan minuman (F&B service), penataan meja makan (table setting), taking order, pelayanan tamu restoran, serta standar kebersihan dining room';
      } else if (bidangTempat === 'TEMPAT_KANTOR') {
        defaultBidang = 'pelayanan resepsionis kantor, penerimaan tamu kedinasan, penyiapan ruang rapat pertemuan, serta standar etiket hospitality perkantoran';
      } else {
        defaultBidang = 'operasional tata graha (housekeeping, making bed), pelayanan tamu front office, penyiapan kamar tamu standar hotel, dan penanganan reservasi';
      }
    } else if (ctx.deptCategory === 'CCTV') {
      defaultBidang = 'instalasi kamera CCTV, penarikan kabel, konfigurasi DVR/NVR, pengaturan angle kamera, pemeliharaan sistem pengawasan, serta monitoring melalui software jarak jauh';
    } else if (ctx.deptCategory === 'RPL') {
      defaultBidang = 'pengembangan perangkat lunak, perancangan antarmuka aplikasi, manajemen basis data, dan pengujian sistem piranti lunak';
    } else if (ctx.deptCategory === 'MM') {
      defaultBidang = 'produksi video komersial, penyuntingan video dan audio, motion graphic, fotografi studio, serta pengolahan konten multimedia digital';
    } else if (ctx.deptCategory === 'DKV') {
      defaultBidang = 'perancangan desain identitas merek (branding), tata letak media promosi cetak dan digital, ilustrasi grafis, serta persiapan artwork pra-cetak';
    } else if (ctx.deptCategory === 'MPLB') {
      defaultBidang = 'pengelolaan surat masuk dan keluar, pengarsipan berkas manual/digital, pencatatan agenda rapat, pelayanan tamu, serta administrasi perkantoran';
    } else {
      defaultBidang = 'operasional teknis industri sesuai standar operasional prosedur perusahaan';
    }
  }

  const bidangContent = manualB1?.subSections?.['D.'] || ai.bidangYangDikerjakan || `Bidang yang dikerjakan selama PKL meliputi ${defaultBidang} (Disesuaikan dengan konsentrasi keahlian ${ctx.jurusan}).`;

  return {
    type: 'chapter',
    heading: 'BAB I',
    subheading: 'PENDAHULUAN',
    sections: [
      {
        label: 'A.',
        title: 'Latar Belakang',
        type: 'paragraph',
        content: latarBelakang
      },
      {
        label: 'B.',
        title: 'Tujuan Pelaksanaan Praktik Kerja Lapangan',
        type: manualB1?.subSections?.['B.'] ? 'paragraph' : 'list',
        content: manualB1?.subSections?.['B.'] || tujuanItems
      },
      {
        label: 'C.',
        title: 'Waktu dan Tempat Pelaksanaan PKL',
        type: manualB1?.subSections?.['C.'] ? 'paragraph' : 'sub_numbered',
        content: manualB1?.subSections?.['C.'] || undefined,
        items: manualB1?.subSections?.['C.'] ? undefined : [
          { no: '1.', text: `Waktu pelaksanaan Praktik Kerja Lapangan dilaksanakan pada tanggal ${ctx.tanggalMulai} sampai dengan ${ctx.tanggalSelesai}.` },
          { no: '2.', text: `Tempat pelaksanaan Praktik Kerja Lapangan di ${ctx.namaPerusahaan}, beralamat di ${ctx.alamatPerusahaan}.` }
        ]
      },
      {
        label: 'D.',
        title: 'Bidang yang Dikerjakan',
        type: 'paragraph',
        content: bidangContent
      }
    ]
  };
}

function genBab2(data, ctx) {
  const bidangTempat = detectBidangTempatPKL(ctx.bidangUsaha || '', ctx.namaPerusahaan || '');

  let defaultSejarah = `${ctx.namaPerusahaan} adalah perusahaan yang bergerak di bidang ${ctx.bidangUsaha || 'layanan industri dan jasa'}. Berdiri untuk menjawab kebutuhan masyarakat dan dunia usaha, perusahaan senantiasa berkomitmen memberikan pelayanan prima dan solusi terbaik di wilayah ${ctx.kota} dan sekitarnya.`;
  let defaultProdukJasa = `${ctx.namaPerusahaan} bergerak dalam penyediaan produk dan layanan jasa unggulan di bidang ${ctx.bidangUsaha || 'industri dan jasa'}, dengan komitmen memberikan pelayanan berkualitas, dukungan teknis terpadu, serta inovasi berkelanjutan bagi pelanggan dan mitra industri.`;

  // Profil & Sejarah Perusahaan disesuaikan dengan jenis TEMPAT PKL sebenarnya
  if (bidangTempat === 'TEMPAT_HOTEL') {
    defaultSejarah = `${ctx.namaPerusahaan} adalah unit usaha akomodasi perhotelan dan jasa pariwisata yang mengedepankan keramahtamahan berstandar tinggi. Berdiri untuk memberikan pengalaman menginap terbaik bagi para tamu dan pelancong, hotel senantiasa berkomitmen menjaga kenyamanan fasilitas kamar, kelezatan sajian hidangan, dan keramahan pelayanan di wilayah ${ctx.kota} dan sekitarnya.`;
    defaultProdukJasa = `${ctx.namaPerusahaan} menyediakan akomodasi kamar menginap berbagai tipe, fasilitas ruang pertemuan (meeting/MICE), layanan kebersihan tata graha (housekeeping), layanan binatu (laundry), serta restoran hotel dengan aneka hidangan berkualitas.`;
  } else if (bidangTempat === 'TEMPAT_KULINER') {
    defaultSejarah = `${ctx.namaPerusahaan} adalah unit usaha yang bergerak di bidang industri kuliner dan tata boga. Berdiri untuk menjawab kebutuhan masyarakat akan hidangan makanan dan minuman yang lezat, higienis, dan berkualitas prima, perusahaan senantiasa berkomitmen memberikan pelayanan ramah, inovasi olahan resep, serta menjaga standar mutu terbaik di wilayah ${ctx.kota} dan sekitarnya.`;
    defaultProdukJasa = `${ctx.namaPerusahaan} bergerak dalam penyediaan produk makanan dan minuman unggulan, mencakup aneka menu hidangan lezat, olahan pastry dan bakery, racikan minuman segar, serta layanan pemesanan katering untuk berbagai acara.`;
  } else if (bidangTempat === 'TEMPAT_CCTV') {
    defaultSejarah = `${ctx.namaPerusahaan} adalah perusahaan yang bergerak di bidang instalasi dan pemeliharaan sistem keamanan elektronik, khususnya ${ctx.bidangUsaha || 'sistem CCTV dan jaringan pengawasan'}. Berdiri untuk menjawab kebutuhan masyarakat dan dunia usaha akan solusi keamanan yang andal, perusahaan senantiasa berkomitmen memberikan layanan instalasi kamera CCTV, pemeliharaan sistem pengawasan, serta dukungan teknis terpadu di wilayah ${ctx.kota} dan sekitarnya.`;
    defaultProdukJasa = `${ctx.namaPerusahaan} menyediakan layanan instalasi dan perawatan sistem keamanan elektronik secara profesional, meliputi pemasangan kamera CCTV indoor dan outdoor, penarikan dan penataan kabel koaksial/UTP, konfigurasi DVR/NVR, pengaturan sudut pandang kamera, pemeliharaan berkala sistem pengawasan, serta layanan monitoring jarak jauh melalui aplikasi.`;
  } else if (bidangTempat === 'TEMPAT_BENGKEL') {
    defaultSejarah = `${ctx.namaPerusahaan} adalah bengkel perawatan dan perbaikan kendaraan bermotor yang terpercaya. Berdiri untuk memberikan solusi servis otomotif yang presisi dan berkualitas, bengkel senantiasa berkomitmen memberikan pelayanan cepat, penggunaan suku cadang bermutu, dan kepuasan pelanggan di wilayah ${ctx.kota} dan sekitarnya.`;
    defaultProdukJasa = `${ctx.namaPerusahaan} menyediakan layanan servis berkala, tune-up mesin, penggantian oli dan filter, perbaikan sistem transmisi dan rem, perbaikan kelistrikan kendaraan, penjualan suku cadang (spare part) asli, serta konsultasi teknis perawatan otomotif.`;
  } else if (bidangTempat === 'TEMPAT_RETAIL') {
    defaultSejarah = `${ctx.namaPerusahaan} adalah toko ritel penyedia kebutuhan masyarakat yang beroperasi secara modern dan ramah pelanggan. Berdiri untuk mendekatkan akses belanja produk berkualitas dengan harga bersaing, toko senantiasa mengutamakan kelengkapan barang dagang, kerapian display etalase, dan pelayanan kasir yang cepat di wilayah ${ctx.kota} dan sekitarnya.`;
    defaultProdukJasa = `${ctx.namaPerusahaan} menyediakan aneka produk kebutuhan harian, sembako, perlengkapan rumah tangga, produk konsumsi kemasan, serta layanan kasir digital dan kemudahan pembayaran bagi konsumen umum.`;
  } else if (bidangTempat === 'TEMPAT_BANK') {
    defaultSejarah = `${ctx.namaPerusahaan} adalah lembaga keuangan perbankan / koperasi yang beroperasi dengan tata kelola profesional dan akuntabel. Berdiri untuk memberikan kontribusi nyata dalam perekonomian masyarakat, lembaga senantiasa berkomitmen menjaga ketertiban administrasi transaksi, transparansi pelaporan, serta pelayanan nasabah prima di wilayah ${ctx.kota} dan sekitarnya.`;
    defaultProdukJasa = `${ctx.namaPerusahaan} menyediakan layanan pembukaan rekening, penghimpunan simpanan dan deposito, penyaluran kredit permodalan, administrasi transaksi perbankan, serta layanan konsultasi keuangan terpercaya.`;
  } else if (bidangTempat === 'TEMPAT_KANTOR') {
    defaultSejarah = `${ctx.namaPerusahaan} adalah instansi/perkantoran yang bertugas menyelenggarakan pelayanan publik dan tata kelola administrasi pemerintahan secara profesional dan akuntabel. Berdiri untuk mengabdi kepada masyarakat dan memfasilitasi pembangunan daerah, instansi senantiasa menjunjung tinggi integritas, ketertiban administrasi persuratan, dan pelayanan prima di wilayah ${ctx.kota} dan sekitarnya.`;
    defaultProdukJasa = `${ctx.namaPerusahaan} menyelenggarakan layanan administrasi perkantoran terpadu, pengelolaan korespondensi dinas, tata kelola kearsipan resmi, pelayanan perizinan publik, serta fasilitasi pertemuan dan koordinasi kedinasan.`;
  } else if (bidangTempat === 'TEMPAT_MEDIA') {
    defaultSejarah = `${ctx.namaPerusahaan} adalah unit usaha yang bergerak di bidang percetakan, desain grafis, dan industri kreatif media digital. Berdiri untuk menjawab kebutuhan promosi dan publikasi visual, perusahaan senantiasa berkomitmen memproduksi karya visual berkualitas tinggi, komunikatif, dan bernilai seni di wilayah ${ctx.kota} dan sekitarnya.`;
    defaultProdukJasa = `${ctx.namaPerusahaan} menyediakan layanan digital printing, cetak offset, pembuatan banner dan materi promosi cetak, perancangan identitas visual (branding), desain kemasan, serta pengolahan konten multimedia digital.`;
  } else if (bidangTempat === 'TEMPAT_IT') {
    defaultSejarah = `${ctx.namaPerusahaan} adalah perusahaan teknologi yang bergerak di bidang rekayasa perangkat lunak, infrastruktur jaringan, dan solusi digital. Berdiri untuk menjawab kebutuhan transformasi digital modern, perusahaan senantiasa berkomitmen menghadirkan produk piranti lunak inovatif dan andal di wilayah ${ctx.kota} dan sekitarnya.`;
    defaultProdukJasa = `${ctx.namaPerusahaan} menyediakan layanan instalasi jaringan komputer, pengembangan aplikasi web dan mobile, pengadaan perangkat IT, perakitan dan maintenance komputer, serta dukungan teknis troubleshooting sistem informasi.`;
  } else if (bidangTempat === 'TEMPAT_RS') {
    defaultSejarah = `${ctx.namaPerusahaan} adalah fasilitas pelayanan kesehatan yang berdedikasi memberikan perawatan medis berkualitas, ramah, dan mengutamakan keselamatan pasien. Berdiri untuk meningkatkan taraf kesehatan masyarakat, rumah sakit/klinik senantiasa menjaga kebersihan fasilitas, kesiapsiagaan tenaga medis, dan mutu pelayanan di wilayah ${ctx.kota} dan sekitarnya.`;
    defaultProdukJasa = `${ctx.namaPerusahaan} menyelenggarakan pelayanan rawat jalan, rawat inap, instalasi farmasi, laboratorium medis, administrasi rekam medis pasien, serta pelayanan kesehatan terpadu bagi masyarakat luas.`;
  } else {
    // Fallback berdasarkan kategori jurusan jika tempat bersifat umum
    if (ctx.deptCategory === 'CCTV') {
      defaultSejarah = `${ctx.namaPerusahaan} adalah perusahaan yang bergerak di bidang instalasi dan pemeliharaan sistem keamanan elektronik, khususnya ${ctx.bidangUsaha || 'sistem CCTV dan jaringan pengawasan'}. Berdiri untuk menjawab kebutuhan masyarakat dan dunia usaha akan solusi keamanan yang andal, perusahaan senantiasa berkomitmen memberikan layanan instalasi kamera CCTV, pemeliharaan sistem pengawasan, serta dukungan teknis terpadu di wilayah ${ctx.kota} dan sekitarnya.`;
      defaultProdukJasa = `${ctx.namaPerusahaan} menyediakan layanan instalasi dan perawatan sistem keamanan elektronik secara profesional, meliputi pemasangan kamera CCTV indoor dan outdoor, penarikan dan penataan kabel koaksial/UTP, konfigurasi DVR/NVR, pengaturan sudut pandang kamera, pemeliharaan berkala sistem pengawasan, serta layanan monitoring jarak jauh melalui aplikasi.`;
    } else if (ctx.deptCategory === 'KULINER') {
      defaultSejarah = `${ctx.namaPerusahaan} adalah unit usaha yang bergerak di bidang industri kuliner dan tata boga. Berdiri untuk menjawab kebutuhan masyarakat akan hidangan makanan dan minuman yang lezat, higienis, dan berkualitas prima, perusahaan senantiasa berkomitmen memberikan pelayanan ramah, inovasi olahan resep, serta menjaga standar mutu terbaik di wilayah ${ctx.kota} dan sekitarnya.`;
      defaultProdukJasa = `${ctx.namaPerusahaan} bergerak dalam penyediaan produk dan layanan jasa kuliner unggulan, mencakup pengolahan menu hidangan utama, pastry dan bakery, racikan minuman segar, serta layanan katering dan jamuan makan untuk pelanggan publik maupun instansi.`;
    } else if (ctx.deptCategory === 'AKL') {
      defaultSejarah = `${ctx.namaPerusahaan} adalah entitas usaha/lembaga yang beroperasi dengan tata kelola keuangan profesional dan terpercaya. Berdiri untuk memberikan kontribusi nyata dalam perekonomian dan pelayanan masyarakat, perusahaan senantiasa berkomitmen menjaga ketertiban administrasi transaksi, akuntabilitas pelaporan, serta pelayanan berkualitas di wilayah ${ctx.kota} dan sekitarnya.`;
      defaultProdukJasa = `${ctx.namaPerusahaan} menyediakan layanan operasional dan produk unggulan di bidang usahanya yang didukung oleh sistem pembukuan terstruktur, pengelolaan administrasi transaksi yang akuntabel, serta kepatuhan pelaporan keuangan sesuai standar akuntansi yang berlaku.`;
    } else if (ctx.deptCategory === 'RPL') {
      defaultSejarah = `${ctx.namaPerusahaan} adalah perusahaan teknologi yang bergerak di bidang rekayasa perangkat lunak dan solusi digital. Berdiri untuk menjawab kebutuhan transformasi digital modern, perusahaan senantiasa berkomitmen menghadirkan produk piranti lunak inovatif dan andal di wilayah ${ctx.kota} dan sekitarnya.`;
      defaultProdukJasa = `${ctx.namaPerusahaan} menyediakan layanan pengembangan aplikasi web dan mobile, sistem informasi manajemen, integrasi basis data, serta pemeliharaan dan audit perangkat lunak untuk mitra industri.`;
    } else if (ctx.deptCategory === 'MM') {
      defaultSejarah = `${ctx.namaPerusahaan} adalah rumah produksi kreatif dan media digital yang berfokus pada industri audio-visual dan multimedia. Berdiri untuk menjawab tingginya kebutuhan konten kreatif di era digital, perusahaan senantiasa berkomitmen memproduksi karya visual berkualitas tinggi, komunikatif, dan bernilai seni di wilayah ${ctx.kota} dan sekitarnya.`;
      defaultProdukJasa = `${ctx.namaPerusahaan} menyediakan layanan produksi video iklan komersial, company profile, dokumentasi acara profesional, pembuatan motion graphic dan animasi, fotografi studio/produk, serta pengelolaan konten media sosial.`;
    } else if (ctx.deptCategory === 'DKV') {
      defaultSejarah = `${ctx.namaPerusahaan} adalah agensi periklanan dan studio desain komunikasi visual yang bergerak dalam penyediaan solusi grafis kreatif. Berdiri untuk membantu mitra bisnis membangun identitas visual yang kuat, perusahaan senantiasa berkomitmen menghadirkan perancangan desain yang estetis, fungsional, dan komunikatif di wilayah ${ctx.kota} dan sekitarnya.`;
      defaultProdukJasa = `${ctx.namaPerusahaan} menyediakan layanan perancangan identitas merek (logo & brand guideline), desain kemasan produk, materi promosi cetak dan digital (banner, brosur, poster), digital imaging/retouching, serta konsultasi komunikasi visual komersial.`;
    } else if (ctx.deptCategory === 'MPLB') {
      defaultSejarah = `${ctx.namaPerusahaan} adalah organisasi / instansi yang beroperasi dengan standar tata kelola manajemen perkantoran dan administrasi modern. Berdiri untuk memberikan pelayanan prima dan efisiensi operasional bagi pelanggan maupun mitra kerja, lembaga senantiasa berkomitmen menjaga ketertiban persuratan, akurasi arsip, dan pelayanan informasi prima di wilayah ${ctx.kota} dan sekitarnya.`;
      defaultProdukJasa = `${ctx.namaPerusahaan} menyelenggarakan layanan operasional perkantoran terpadu, pengelolaan korespondensi dinas, tata kelola kearsipan manual dan elektronik, pelayanan front office dan penerimaan tamu, serta fasilitasi pertemuan dan rapat dinas.`;
    } else if (ctx.deptCategory === 'HTL') {
      defaultSejarah = `${ctx.namaPerusahaan} adalah unit usaha akomodasi perhotelan dan jasa pariwisata yang mengedepankan keramahtamahan berstandar tinggi. Berdiri untuk memberikan pengalaman menginap terbaik bagi para tamu dan pelancong, hotel senantiasa berkomitmen menjaga kebersihan fasilitas kamar, kelezatan sajian hidangan, dan kesantunan pelayanan di wilayah ${ctx.kota} dan sekitarnya.`;
      defaultProdukJasa = `${ctx.namaPerusahaan} menyediakan akomodasi kamar menginap berbagai tipe, fasilitas ruang rapat dan perjamuan (banquet/MICE), layanan kebersihan tata graha (housekeeping), layanan pencucian (laundry), serta restoran hotel dengan aneka hidangan berkualitas.`;
    }
  }

    const manualB2 = data?.manualEdits?.bab2;
    const sejarah = manualB2?.subSections?.['A.'] || ctx.sejarahPerusahaan || defaultSejarah;

    const visiMisi = manualB2?.subSections?.['B.'] || `Visi Perusahaan:\n${ctx.visiPerusahaan || 'Menjadi penyedia solusi industri dan layanan unggulan yang profesional, berintegritas, dan terpercaya.'}\n\nMisi dan Tujuan Perusahaan:\n${ctx.misiPerusahaan || '1. Memberikan pelayanan berkualitas tinggi dan berorientasi pada kepuasan pelanggan.\n2. Mengembangkan sumber daya manusia dan tenaga kerja yang terampil, berintegritas, dan berwawasan luas.\n3. Berkontribusi nyata terhadap kemajuan dunia usaha dan industri.'}`;

    const strukturOrg = manualB2?.subSections?.['C.'] || `Struktur organisasi di ${ctx.namaPerusahaan} disusun dalam bentuk bagan fungsional yang menghubungkan pimpinan, manajer operasional, pembimbing industri, dan staf pelaksana teknis. Seluruh jajaran bekerja secara sinergis untuk memastikan standar operasional prosedur (SOP) terlaksana dengan baik, serta membimbing siswa PKL dalam melaksanakan tugas lapangan.`;

    const produkJasa = manualB2?.subSections?.['D.'] || defaultProdukJasa;

    const tataTertibIntro = `Peraturan dan tata tertib adalah aturan yang harus diikuti oleh setiap orang dalam suatu lingkungan, baik disekolah maupun di tempat kerja. Aturan ini dibuat agar semua kegiatan bisa berjalan dengan rapi, tertib, dan lancar tanpa ada gangguan sama sekali. Selain itu, aturan juga digunakan untuk mengontrol sikap dan tindakan seseorang agar lebih tertib, patuh, serta menghormati orang lain di sekitar.`;

    const tataTertibRules = [
      'Hadir tepat waktu sebelum jam kerja operasional dimulai dan mengisi absensi kehadiran.',
      'Mengenakan seragam kerja rapi, sopan, dan Alat Pelindung Diri (APD) sesuai standar K3.',
      'Menjaga kebersihan, kerapian, serta ketertiban ruang kerja dan lingkungan industri.',
      'Mengoperasikan peralatan kerja sesuai Prosedur Operasional Standar (POS).',
      `Menjaga nama baik almamater ${ctx.sekolah} dan ${ctx.namaPerusahaan}.`
    ];

    return {
      type: 'chapter',
      heading: 'BAB II',
      subheading: 'GAMBARAN PERUSAHAAN',
      sections: [
        {
          label: 'A.',
          title: 'Sejarah Singkat Industri',
          type: 'paragraph',
          content: sejarah
        },
        {
          label: 'B.',
          title: 'Visi, Misi, dan Tujuan Perusahaan',
          type: 'paragraph',
          content: visiMisi
        },
        {
          label: 'C.',
          title: 'Struktur Organisasi',
          type: 'paragraph',
          content: strukturOrg
        },
        {
          label: 'D.',
          title: 'Produk atau Jasa yang Dihasilkan',
          type: 'paragraph',
          content: produkJasa
        },
        {
          label: 'E.',
          title: 'Peraturan dan Tata Tertib Kerja',
          type: manualB2?.subSections?.['E.'] ? 'paragraph' : 'tatatertib',
          content: manualB2?.subSections?.['E.'] || undefined,
          intro: manualB2?.subSections?.['E.'] ? undefined : tataTertibIntro,
          rules: manualB2?.subSections?.['E.'] ? undefined : tataTertibRules,
          jamKerja: manualB2?.subSections?.['E.'] ? undefined : 'Hari Senin s.d. Jumat (Pukul 08.00 - 16.00 WIB)'
        }
      ]
    };
  }

  function genBab3(data, ctx) {
    const activities = data.activities || [];
    let activityItems = [];
    let imgCounter = 1;

    let defaultAlat = ctx.activities && ctx.activities[0]?.alat ? ctx.activities[0].alat : 'Peralatan kerja standar industri';
    let defaultLangkah = [
      `Melakukan persiapan alat dan bahan kerja yang dibutuhkan sesuai SOP bidang ${ctx.bidangUsaha || 'industri'}.`,
      'Melaksanakan pengerjaan teknis sesuai instruksi pembimbing lapangan.',
      'Melakukan evaluasi hasil kerja, pemeriksaan mutu, dan perapian area kerja.'
    ];
    const bidangTempat = detectBidangTempatPKL(ctx.bidangUsaha || '', ctx.namaPerusahaan || '');

    if (ctx.deptCategory === 'TKJ') {
      if (bidangTempat === 'TEMPAT_HOTEL') {
        defaultAlat = 'Laptop teknisi, crimping tool, LAN tester, kabel UTP Cat6, konektor RJ45, access point, software PMS hotel, IP scanner, dan kamera CCTV';
        defaultLangkah = [
          'Melakukan pengecekan kestabilan jaringan internet WiFi di area kamar tamu, restoran, lobi, dan kantor operasional hotel.',
          'Melakukan penanganan troubleshooting dan pemeliharaan komputer workstation front desk, kasir restoran, serta printer nota.',
          'Melakukan pemeriksaan jalur kabel dan sudut pandang kamera pengawas CCTV di koridor serta area parkir hotel.'
        ];
      } else if (bidangTempat === 'TEMPAT_CCTV') {
        defaultAlat = 'Kamera CCTV (indoor/outdoor), DVR/NVR, kabel koaksial dan UTP, BNC connector, power supply 12V, crimping tool, bor listrik, dan software monitoring jarak jauh';
        defaultLangkah = [
          'Melakukan survei lokasi dan menentukan titik strategis penempatan kamera CCTV sesuai kebutuhan sudut pandang (angle).',
          'Menarik dan menata jalur kabel koaksial/UTP dari titik kamera menuju central control unit DVR/NVR dengan rapi dan aman.',
          'Memasang konektor BNC/RJ45, menghubungkan ke DVR/NVR, mengatur konfigurasi rekaman, dan menguji akses monitoring secara langsung.'
        ];
      } else if (bidangTempat === 'TEMPAT_KULINER') {
        defaultAlat = 'Komputer kasir POS, barcode scanner, printer thermal nota kasir, router WiFi, kabel LAN UTP, dan crimping tool';
        defaultLangkah = [
          'Melakukan pengecekan koneksi jaringan komputer kasir POS dan printer struk di area kasir dan dapur (kitchen printer).',
          'Melakukan pemeliharaan access point WiFi area pelanggan agar koneksi internet tetap lancar dan stabil.',
          'Membantu staf kasir dalam input data menu baru atau update harga pada sistem database kasir.'
        ];
      } else if (bidangTempat === 'TEMPAT_BANK') {
        defaultAlat = 'Workstation PC, kabel LAN Cat6, switch gigabit, tester jaringan, printer validasi slip, dan software monitoring jaringan';
        defaultLangkah = [
          'Melakukan pengecekan konektivitas jaringan komputer teller dan customer service ke server lokal bank.',
          'Melakukan perawatan rutin perangkat PC kerja staf, instalasi update keamanan, dan troubleshooting printer perbankan.',
          'Membantu pengawasan kestabilan jaringan komunikasi data internal demi kelancaran transaksi nasabah.'
        ];
      } else if (bidangTempat === 'TEMPAT_KANTOR') {
        defaultAlat = 'Laptop/PC teknisi, crimping tool, LAN tester, kabel UTP Cat6, switch hub, printer jaringan multifungsi, dan flashdisk bootable OS';
        defaultLangkah = [
          'Melakukan instalasi dan konfigurasi sistem operasi serta software perkantoran pada unit komputer pegawai.',
          'Melakukan penarikan dan crimping kabel LAN untuk penambahan titik jaringan baru di ruang kerja instansi.',
          'Melakukan setting printer sharing dan troubleshooting kendala jaringan serta periferal kantor harian.'
        ];
      } else {
        defaultAlat = 'Laptop, crimping tool, kabel tester (LAN tester), kabel UTP Cat5e/Cat6, konektor RJ45, obeng set, dan flashdisk bootable';
        defaultLangkah = [
          'Melakukan persiapan alat dan bahan kerja jaringan sesuai SOP teknis.',
          'Melaksanakan penarikan kabel, pengkabelan (crimping RJ45), instalasi OS, serta konfigurasi perangkat jaringan.',
          'Melakukan pengetesan koneksi (ping test), troubleshooting kendala, dan evaluasi hasil kerja.'
        ];
      }
    } else if (ctx.deptCategory === 'AKL') {
      if (bidangTempat === 'TEMPAT_HOTEL') {
        defaultAlat = 'Komputer kerja, Microsoft Excel, software PMS hotel, mesin kasir POS restoran, nota/invoice tamu, dan formulir rekap harian';
        defaultLangkah = [
          'Mengumpulkan dan memverifikasi kelengkapan bukti transaksi pembayaran kamar tamu, laundry, dan restoran hotel.',
          'Melakukan rekapitulasi harian (daily revenue report) serta mencatat penerimaan kas ke dalam spreadsheet/sistem akuntansi.',
          'Mengarsipkan lembar invoice tamu, bukti pembayaran kartu kredit/debit, dan voucher petty cash secara tertib.'
        ];
      } else if (bidangTempat === 'TEMPAT_KULINER') {
        defaultAlat = 'Komputer kasir, Microsoft Excel, struk penjualan kasir POS, nota pembelian bahan baku, dan buku kas harian';
        defaultLangkah = [
          'Mencocokkan jumlah uang fisik hasil penjualan di laci kasir dengan laporan total pada mesin kasir (cash closing).',
          'Mencatat bukti nota pembelian bahan makanan dan operasional dapur ke dalam buku kas pengeluaran.',
          'Menyusun rekapitulasi penjualan harian dan menghitung margin laba kotor usaha F&B.'
        ];
      } else if (bidangTempat === 'TEMPAT_BENGKEL') {
        defaultAlat = 'Komputer kasir, Microsoft Excel, nota order servis (work order), faktur suku cadang, dan formulir kuitansi';
        defaultLangkah = [
          'Memverifikasi lembar order servis kendaraan dan mencocokkan suku cadang yang digunakan dengan nota suku cadang.',
          'Mencatat penerimaan pembayaran jasa perbaikan dan penjualan onderdil ke dalam buku kas harian bengkel.',
          'Menyusun rekapitulasi omzet servis mingguan/bulanan dan mengarsipkan nota transaksi pelanggan.'
        ];
      } else if (bidangTempat === 'TEMPAT_RETAIL') {
        defaultAlat = 'Komputer kasir POS, Microsoft Excel, struk penjualan register, faktur suplier, dan lembar cek stok barang';
        defaultLangkah = [
          'Melakukan rekonsiliasi kas register antara total penjualan sistem dengan uang kas fisik saat pergantian shift kasir.',
          'Memverifikasi kesesuaian faktur pengiriman barang dari suplier dengan fisik barang dagangan yang diterima.',
          'Membantu input data barang masuk dan rekapitulasi mutasi kasir harian ke dalam program spreadsheet.'
        ];
      } else if (bidangTempat === 'TEMPAT_BANK') {
        defaultAlat = 'Komputer teller/administrasi, mesin hitung uang, slip transaksi setoran/penarikan, dan software perbankan';
        defaultLangkah = [
          'Memeriksa keabsahan dan kelengkapan dokumen slip transaksi nasabah (tanda tangan, nominal, nomor rekening).',
          'Menginput data transaksi keuangan nasabah ke dalam aplikasi sistem perbankan dengan ketelitian tinggi.',
          'Melakukan pencocokan (balancing) saldo kas akhir hari antara sistem dengan kas fisik di kas khasanah/teller.'
        ];
      } else {
        defaultAlat = 'Komputer kerja, Microsoft Excel, formulir jurnal, kalkulator, dan dokumen bukti transaksi';
        defaultLangkah = [
          'Mengumpulkan dan memverifikasi keabsahan bukti dokumen transaksi keuangan.',
          'Melakukan pencatatan jurnal transaksi ke dalam spreadsheet atau software akuntansi.',
          'Mencocokkan saldo kas (rekonsiliasi) dan menyusun arsip dokumen keuangan secara teratur.'
        ];
      }
    } else if (ctx.deptCategory === 'KULINER') {
      if (bidangTempat === 'TEMPAT_HOTEL') {
        defaultAlat = 'Pisau chef, cutting board, kompor komersial, oven combi, timbangan digital, chafing dish, dan peralatan plating hotel';
        defaultLangkah = [
          'Melakukan persiapan bahan makanan (mise en place) dengan standar sanitasi tinggi untuk sarapan prasmanan (buffet hotel).',
          'Melaksanakan pengolahan masakan sesuai resep standar bintang hotel dan mematuhi aturan food safety HACCP.',
          'Melakukan plating, penataan pada chafing dish pemanas buffet, dan menjaga higienitas area stasiun dapur.'
        ];
      } else if (bidangTempat === 'TEMPAT_RS') {
        defaultAlat = 'Peralatan masak khusus instalasi gizi, timbangan digital gram, pisau potong, food pan, sealer kemasan, dan trolley makanan pasien';
        defaultLangkah = [
          'Menimbang dan memotong bahan makanan sesuai takaran resep diit pasien (rendah garam, diit diabetes, dsb).',
          'Melakukan proses perebusan/pengolahan makanan lunak dengan standar higienitas ketat rumah sakit.',
          'Menata porsi makanan ke dalam wadah tertutup sesuai daftar kamar rawat inap dan mengantarkannya ke trolley distribusi.'
        ];
      } else {
        defaultAlat = 'Peralatan masak komersial, pisau chef, cutting board, timbangan digital, wajan/panci industri, dan wadah saji';
        defaultLangkah = [
          'Melakukan mise en place (pemotongan, penimbangan, dan bumbu) serta memastikan higienitas area dapur.',
          'Melaksanakan proses pengolahan bahan masakan sesuai resep standar operasional industri.',
          'Melakukan penataan hidangan (plating), kontrol mutu cita rasa, dan pembersihan peralatan dapur setelah selesai.'
        ];
      }
    } else if (ctx.deptCategory === 'HTL') {
      if (bidangTempat === 'TEMPAT_KULINER') {
        defaultAlat = 'Baki saji (service tray), napkin, glassware, cutlery/silverware, chinaware, menu list, dan POS mobile restoran';
        defaultLangkah = [
          'Melakukan persiapan restoran meliputi sweeping, mopping, dan penataan meja makan (table set-up) standar perhotelan.',
          'Menyambut tamu dengan ramah (greeting), mempersilakan duduk, membagikan buku menu, dan mencatat pesanan (taking order).',
          'Menyajikan pesanan makanan/minuman dengan teknik etiket servis yang benar serta melakukan clear-up meja.'
        ];
      } else if (bidangTempat === 'TEMPAT_KANTOR') {
        defaultAlat = 'Meja resepsionis, buku tamu VIP, pesawat telepon PABX, formulir appointment, dan perlengkapan jamuan ruang rapat';
        defaultLangkah = [
          'Menerima dan menyapa tamu kedinasan dengan senyum, salam, dan sapa sesuai standar etiket hospitality.',
          'Mencatat identitas tamu pada buku registrasi dan mengonfirmasikan kedatangan ke staf/pejabat terkait.',
          'Menyiapkan ruang rapat pimpinan, kelengkapan minuman jamuan tamu, dan menjaga kerapian area lobi/ruang tunggu.'
        ];
      } else {
        defaultAlat = 'Housekeeping trolley, linen sheet, duvet cover, pillow case, vacuum cleaner, chemical pembersih kamar, caddy bag, dan guest amenities';
        defaultLangkah = [
          'Menyiapkan perlengkapan kamar dan linen bersih pada trolley kerja sesuai alokasi kamar yang menjadi tanggung jawab.',
          'Membersihkan area kamar tidur, mengganti sprei dan sarung bantal (making bed), serta membersihkan kamar mandi secara higienis.',
          'Melengkapi amenities tamu, memeriksa kondisi perlengkapan kamar (AC, TV, lampu), dan mengupdate status kamar ke supervisor.'
        ];
      }
    } else if (ctx.deptCategory === 'CCTV') {
      defaultAlat = 'Kamera CCTV (indoor/outdoor), DVR/NVR, kabel koaksial dan UTP, BNC connector, power supply, obeng, bor listrik, dan software monitoring';
      defaultLangkah = ['Melakukan survei lokasi dan menentukan titik pemasangan kamera sesuai kebutuhan pengawasan.', 'Menarik dan merapikan kabel koaksial/UTP dari kamera menuju DVR/NVR sesuai jalur yang aman.', 'Memasang kamera, mengatur sudut pandang (angle), menghubungkan ke DVR/NVR, dan melakukan uji coba rekaman serta akses remote.'];
    } else if (ctx.deptCategory === 'RPL') {
      defaultAlat = 'Laptop, Visual Studio Code, Git, dan basis data server';
      defaultLangkah = ['Menganalisis kebutuhan modul atau fitur yang akan dikembangkan.', 'Menuliskan kode program dan mengintegrasikan dengan database.', 'Melakukan testing fungsi dan debugging error aplikasi.'];
    } else if (ctx.deptCategory === 'MM') {
      defaultAlat = 'Kamera DSLR/Mirrorless, tripod, lighting, microphone clip-on, PC editing, Adobe Premiere Pro, dan After Effects';
      defaultLangkah = ['Menyiapkan naskah, shot list, dan setting pencahayaan serta kamera.', 'Mengambil rekaman video (shooting) dan audio di lokasi.', 'Melakukan editing footage, color grading, audio mixing, dan rendering video.'];
    } else if (ctx.deptCategory === 'DKV') {
      defaultAlat = 'Komputer grafis, drawing tablet, Adobe Illustrator, Adobe Photoshop, dan printer warna';
      defaultLangkah = ['Mempelajari brief kreatif dan target audiens dari pembimbing/klien.', 'Membuat sketsa konsep desain dan eksplorasi tipografi/warna.', 'Menggambar secara digital pada software grafis dan mengekspor file siap cetak (FAW).'];
    } else if (ctx.deptCategory === 'MPLB') {
      defaultAlat = 'Komputer kantor, printer-scanner multifungsi, pesawat telepon/PABX, map ordner, dan lembar disposisi';
      defaultLangkah = ['Menerima dan memeriksa kelengkapan surat masuk atau keluar.', 'Mencatat data surat pada buku agenda dan menyerahkan ke pimpinan untuk disposisi.', 'Menggandakan dan mengarsipkan surat ke dalam ordner sesuai sistem penyimpanan.'];
    }

    if (activities.length > 0) {
      activityItems = activities.map((act, idx) => {
        const photosWithMeta = (act.photos || []).map((ph, pIdx) => {
          let cap = (ph.caption || '').trim();
          if (!cap) {
            cap = (act.photos.length > 1)
              ? `Dokumentasi ${toTitleCase(act.name) || `Kegiatan ${idx + 1}`} (Foto ${pIdx + 1})`
              : `Dokumentasi ${toTitleCase(act.name) || `Kegiatan ${idx + 1}`}`;
          }
          const item = {
            data: ph.data || ph.src || '',
            caption: cap,
            imgNumber: `Gambar 3.${imgCounter}`
          };
          imgCounter++;
          return item;
        });

        return {
          no: idx + 1,
          nama: toTitleCase(act.name || `Kegiatan ${idx + 1}`),
          tanggal: formatDateId(act.tanggal || act.date),
          workCategory: toTitleCase(act.workCategory || act.bidangUsaha || ''),
          activityType: toTitleCase(act.activityType || act.jenisKegiatan || act.jenis || ''),
          deskripsi: toSentenceCase(act.description || 'Melaksanakan tugas operasional sesuai petunjuk pembimbing lapangan.'),
          alat: toSentenceCase([act.alat, act.bahan, act.software].filter(Boolean).join(', ')) || '',
          langkah: act.steps ? act.steps.split('\n').filter(s => s.trim()).map(s => toSentenceCase(s.trim())) : defaultLangkah,
          hasil: toSentenceCase(act.result || 'Pekerjaan berhasil diselesaikan dengan baik sesuai standar mutu industri.'),
          kendala: toSentenceCase(act.kendala || 'Tidak ditemukan kendala yang berarti.'),
          solusi: toSentenceCase(act.solusi || 'Berkoordinasi dan berkonsultasi dengan pembimbing industri.'),
          technicalAnswers: act.technicalAnswers || {},
          photos: photosWithMeta
        };
      });
    }

    let kegiatanIntro = ctx.bidangUsaha
      ? `${ctx.bidangUsaha} serta tugas operasional teknis terkait bidang ${ctx.jurusan || 'kejuruan'}`
      : 'pemeliharaan, penanganan perangkat, dan operasional teknis industri';
    let teknikItem = `Kemudian pelaksanaan tugas sesuai jobdesk. Teknik yang digunakan disesuaikan dengan kebutuhan lapangan pada bidang ${ctx.bidangUsaha || ctx.jurusan || 'kejuruan'}, meliputi penerapan SOP industri, penggunaan alat kerja yang tepat, dan penyelesaian tugas secara sistematis.`;
    let alatBahanContent = `Peralatan dan bahan yang digunakan selama pelaksanaan PKL di ${ctx.namaPerusahaan} disesuaikan dengan kebutuhan pekerjaan di bidang ${ctx.bidangUsaha || 'industri'}, meliputi peralatan teknis utama, perlengkapan pendukung kerja, serta bahan operasional yang dirawat dan digunakan sesuai ketentuan industri.`;

    if (ctx.deptCategory === 'CCTV') {
      kegiatanIntro = 'instalasi kamera CCTV, penarikan kabel, konfigurasi DVR/NVR, pengaturan sudut pandang kamera, serta pemeliharaan sistem pengawasan';
      teknikItem = `Kemudian pelaksanaan tugas instalasi dan pemeliharaan CCTV sesuai jobdesk. Teknik yang digunakan disesuaikan dengan standar kompetensi ${ctx.jurusan}, meliputi survei titik kamera, penarikan kabel koaksial/UTP, pemasangan bracket dan kamera, konfigurasi DVR/NVR, pengaturan angle kamera, serta pengujian akses remote melalui aplikasi monitoring.`;
      alatBahanContent = `Peralatan dan bahan yang digunakan selama pelaksanaan PKL di ${ctx.namaPerusahaan} terdiri atas kamera CCTV (dome dan bullet, indoor/outdoor), DVR/NVR, kabel koaksial RG59 dan kabel UTP, BNC connector, power supply adaptor, obeng set, bor listrik dengan mata bor beton, kabel ties, conduit/pipa kabel, serta software monitoring jarak jauh.`;
    } else if (ctx.deptCategory === 'KULINER') {
      kegiatanIntro = 'persiapan bahan pangan (mise en place), pengolahan aneka hidangan, sanitasi dapur, serta penyajian produk makanan dan minuman';
      teknikItem = `Kemudian pelaksanaan tugas sesuai jobdesk di dapur industri. Teknik yang digunakan disesuaikan dengan standar kompetensi ${ctx.jurusan}, meliputi teknik pemotongan bahan (cutting technique), pengolahan makanan dengan suhu terukur, kontrol higienitas, serta seni penyajian hidangan (plating) yang menarik.`;
      alatBahanContent = `Peralatan dan bahan yang digunakan selama pelaksanaan PKL di ${ctx.namaPerusahaan} terdiri atas peralatan dapur profesional (cookware & utensils), oven, mixer, kompor gas, timbangan digital, perlengkapan saji, serta bahan baku pangan segar dan bumbu berkualitas yang disimpan sesuai standar higienitas.`;
    } else if (ctx.deptCategory === 'AKL') {
      kegiatanIntro = 'verifikasi bukti transaksi, pembukuan jurnal, posting buku besar, rekonsiliasi kas/bank, serta administrasi keuangan perusahaan';
      teknikItem = `Kemudian pelaksanaan tugas administrasi dan pembukuan. Teknik yang digunakan disesuaikan dengan standar kompetensi ${ctx.jurusan}, meliputi verifikasi dokumen transaksi, pencatatan jurnal berpasangan, posting ke buku besar, serta rekonsiliasi saldo kas/bank dengan memanfaatkan software akuntansi dan spreadsheet.`;
      alatBahanContent = `Peralatan dan bahan yang digunakan selama pelaksanaan PKL di ${ctx.namaPerusahaan} terdiri atas unit komputer kerja, aplikasi spreadsheet (Microsoft Excel), software akuntansi, dokumen bukti transaksi (faktur, kuitansi, nota), formulir jurnal dan buku kas, serta alat tulis kantor (ATK) pendukung pengarsipan.`;
    } else if (ctx.deptCategory === 'RPL') {
      kegiatanIntro = 'pengembangan fitur aplikasi, penulisan kode program, perancangan basis data, serta pengujian sistem piranti lunak';
      teknikItem = `Kemudian pelaksanaan tugas pengembangan software. Teknik yang digunakan disesuaikan dengan standar ${ctx.jurusan}, meliputi analisis kebutuhan sistem, perancangan ERD dan antarmuka, penulisan kode terstruktur, debugging, dan pengujian fungsi aplikasi.`;
      alatBahanContent = `Peralatan dan bahan yang digunakan selama pelaksanaan PKL di ${ctx.namaPerusahaan} terdiri atas komputer pengembang, text editor (VS Code), basis data server lokal, browser pengujian, serta repositori kode kerja.`;
    } else if (ctx.deptCategory === 'MM') {
      kegiatanIntro = 'produksi video komersial, penyuntingan klip audio-visual, pembuatan motion graphics, fotografi, dan pengelolaan konten multimedia';
      teknikItem = `Kemudian pelaksanaan tugas produksi multimedia. Teknik yang digunakan disesuaikan dengan standar kompetensi ${ctx.jurusan}, meliputi teknik pengambilan gambar (framing & camera movement), tata pencahayaan 3-point lighting, pemotongan klip video (cutting & trimming), penyelarasan warna (color grading), serta sinkronisasi audio.`;
      alatBahanContent = `Peralatan dan bahan yang digunakan selama pelaksanaan PKL di ${ctx.namaPerusahaan} terdiri atas kamera video/foto digital, tripod, gimbal stabilizer, lampu LED studio, mikrofon wireless, PC editing dengan kartu grafis terdedikasi, headphone monitoring, serta software Adobe Creative Cloud (Premiere, After Effects, Photoshop).`;
    } else if (ctx.deptCategory === 'DKV') {
      kegiatanIntro = 'perancangan materi grafis, identitas visual brand, tata letak media promosi cetak dan digital, serta digital imaging';
      teknikItem = `Kemudian pelaksanaan tugas perancangan grafis. Teknik yang digunakan disesuaikan dengan standar kompetensi ${ctx.jurusan}, meliputi penataan hierarki tipografi, kombinasi palet warna harmonis (CMYK/RGB), pembuatan vektor presisi, penyuntingan resolusi gambar cetak minimal 300 DPI, dan penambahan bleed/crop mark.`;
      alatBahanContent = `Peralatan dan bahan yang digunakan selama pelaksanaan PKL di ${ctx.namaPerusahaan} terdiri atas unit komputer grafis, pen tablet (drawing pad), software desain grafis (Adobe Illustrator, Photoshop, InDesign / CorelDRAW), kertas proofing, scanner, dan printer cetak warna.`;
    } else if (ctx.deptCategory === 'MPLB') {
      kegiatanIntro = 'tata kelola persuratan dinas, pengarsipan berkas manual dan elektronik, pelayanan tamu instansi, serta administrasi rapat kantor';
      teknikItem = `Kemudian pelaksanaan tugas administrasi perkantoran. Teknik yang digunakan disesuaikan dengan standar kompetensi ${ctx.jurusan}, meliputi sistem kearsipan pola abjad/nomor (filing system), pengetikan korespondensi bisnis dengan format resmi, etika komunikasi telepon profesional (PABX), serta penyusunan notulen rapat secara ringkas dan akurat.`;
      alatBahanContent = `Peralatan dan bahan yang digunakan selama pelaksanaan PKL di ${ctx.namaPerusahaan} terdiri atas komputer kerja kantor, printer laser multifungsi, scanner dokumen, ordner/map arsip, pemotong dan pelubang kertas (perforator), buku agenda surat, serta ATK perkantoran lengkap.`;
    } else if (ctx.deptCategory === 'HTL') {
      kegiatanIntro = 'pembersihan kamar tamu hotel, perapian tempat tidur (making bed), pembersihan sanitasi kamar mandi, penataan amenities, dan pelayanan tamu';
      teknikItem = `Kemudian pelaksanaan tugas pelayanan tata graha (housekeeping). Teknik yang digunakan disesuaikan dengan standar kompetensi ${ctx.jurusan}, meliputi prosedur stripping linen, teknik making bed (3 sheet atau duvet), pembersihan kamar mandi searah jarum jam dengan chemical khusus (glass cleaner, bathroom cleaner), dusting perabot, vacuuming karpet, serta setup room amenities.`;
      alatBahanContent = `Peralatan dan bahan yang digunakan selama pelaksanaan PKL di ${ctx.namaPerusahaan} terdiri atas trolley housekeeping, vacuum cleaner, set linen (bed sheet, inner duvet, pillow case), chemical sanitasi, lap mikrofiber warna-terkode, set amenities tamu (sabun, shampoo, sikat gigi, sandal hotel), serta formulir room checklist.`;
    }

    const manualB3 = data?.manualEdits?.bab3;
    return {
      type: 'chapter',
      heading: 'BAB III',
      subheading: 'KEGIATAN PRAKTIK KERJA LAPANGAN',
      activities: activityItems,
      sections: [
        {
          label: 'A.',
          title: 'Deskripsi Kegiatan Harian',
          type: 'activities_block',
          intro: `Selama melaksanakan Praktik Kerja Lapangan (PKL) di ${ctx.namaPerusahaan}, saya melakukan berbagai kegiatan yang berkaitan dengan ${kegiatanIntro}. Kegiatan yang dilakukan antara lain sebagai berikut:`,
          activities: activityItems
        },
        {
          label: 'B.',
          title: 'Prosedur dan Teknik Pekerjaan',
          type: manualB3?.subSections?.['B.'] ? 'paragraph' : 'list_bullet',
          content: manualB3?.subSections?.['B.'] || undefined,
          items: manualB3?.subSections?.['B.'] ? undefined : [
            'Prosedur kerja diawali dengan briefing pagi bersama pembimbing lapangan.',
            'Memastikan tempat dan meja kerja dalam kondisi bersih dan aman (K3LH).',
            'Mempersiapkan alat, perangkat, dan bahan yang akan digunakan sesuai SOP.',
            teknikItem
          ]
        },
        {
          label: 'C.',
          title: ['AKL', 'MPLB', 'UMUM'].includes(ctx.deptCategory)
            ? 'Perangkat, Aplikasi, dan Dokumen Pendukung'
            : 'Peralatan dan Bahan yang Digunakan',
          type: manualB3?.subSections?.['C.'] ? 'paragraph' : 'table_alat',
          isOfficeMajor: ['AKL', 'MPLB', 'UMUM'].includes(ctx.deptCategory),
          content: manualB3?.subSections?.['C.'] || undefined,
          intro: manualB3?.subSections?.['C.'] ? undefined : alatBahanContent,
          table: manualB3?.subSections?.['C.'] ? undefined : (() => {
            const toolMap = new Map();
            activityItems.forEach(act => {
              const rawAlat = String(act.alat || '').trim();
              if (!rawAlat || rawAlat === '-') return;
              rawAlat.split(/[,;\n]+/).map(x => x.trim()).filter(Boolean).forEach(tool => {
                const key = tool.toLowerCase();
                if (!toolMap.has(key)) {
                  toolMap.set(key, { nama: tool, kegunaan: `Digunakan pada kegiatan ${act.nama}` });
                }
              });
            });
            return Array.from(toolMap.values()).map((t, i) => ({
              no: `${i + 1}.`,
              nama: t.nama,
              kegunaan: t.kegunaan
            }));
          })()
        },
        {
          label: 'D.',
          title: 'Hasil Kerja yang Dicapai',
          type: 'paragraph',
          content: manualB3?.subSections?.['D.'] || `Melalui tahapan kerja yang terstruktur dan bimbingan intensif, hasil kerja yang dicapai mampu memenuhi standar mutu yang ditetapkan oleh industri. Seluruh tugas operasional dapat terselesaikan tepat waktu dengan tingkat kesalahan minimal.`
        },
        {
          label: 'E.',
          title: 'Kendala dan Solusi',
          type: 'paragraph',
          content: manualB3?.subSections?.['E.'] || `Setiap kendala yang dihadapi di lapangan, baik berupa permasalahan teknis maupun penyesuaian alur kerja baru, diselesaikan secara sistematis melalui diskusi teknis dan konsultasi bersama pembimbing PKL.`
        }
      ]
    };
  }

  function genBab4(data, ctx) {
    const v = (ctx && typeof ctx.variantIndex === 'number') ? ctx.variantIndex : 0;
    const bidang = ctx.bidangUsaha || ctx.jurusan || 'bidang keahlian';
    const bidangTempat = detectBidangTempatPKL(ctx.bidangUsaha || '', ctx.namaPerusahaan || '');

    let tableKompetensi = [
      { no: '1.', elemen: 'K3LH (Keselamatan, Kesehatan Kerja dan Lingkungan Hidup)', ya: '✓', tidak: '' },
      { no: '2.', elemen: `Penggunaan Peralatan dan Perkakas Kerja di Bidang ${bidang}`, ya: '✓', tidak: '' },
      { no: '3.', elemen: `Pelaksanaan Tugas Teknis di Bidang ${bidang}`, ya: '✓', tidak: '' },
      { no: '4.', elemen: 'Pemeliharaan dan Perawatan Peralatan Kerja', ya: '✓', tidak: '' },
      { no: '5.', elemen: 'Komunikasi dan Kerjasama Tim di Tempat Kerja', ya: '✓', tidak: '' },
      { no: '6.', elemen: 'Pengujian Hasil Kerja, Dokumentasi, dan Pelaporan', ya: '✓', tidak: '' }
    ];

    let posisiLulusan = `Teknisi lapangan, staf operasional ${bidang}, serta tenaga profesional di bidang ${ctx.jurusan || 'kejuruan'}.`;

    if (ctx.deptCategory === 'TKJ') {
      if (bidangTempat === 'TEMPAT_HOTEL') {
        tableKompetensi = [
          { no: '1.', elemen: 'K3LH dan Budaya Kerja Industri Perhotelan', ya: '✓', tidak: '' },
          { no: '2.', elemen: 'Pemeliharaan Jaringan WiFi Kamar Tamu dan Area Publik Hotel', ya: '✓', tidak: '' },
          { no: '3.', elemen: 'Dukungan Teknis Komputer Front Desk dan Sistem Kasir POS Restoran Hotel', ya: '✓', tidak: '' },
          { no: '4.', elemen: 'Troubleshooting Perangkat Keras dan Jaringan Komputer Hotel', ya: '✓', tidak: '' },
          { no: '5.', elemen: 'Pemeliharaan Sistem Pengawasan Kamera CCTV Koridor dan Area Hotel', ya: '✓', tidak: '' },
          { no: '6.', elemen: 'Komunikasi Koordinatif Tim Operasional dan Pelaporan Gangguan IT', ya: '✓', tidak: '' }
        ];
        posisiLulusan = `IT Support Hotel, Network Technician Hospitality, Staf Operasional IT Perhotelan, serta Teknisi Perangkat Kasir & CCTV.`;
      } else if (bidangTempat === 'TEMPAT_CCTV') {
        tableKompetensi = [
          { no: '1.', elemen: 'K3LH, Keselamatan Kerja Ketinggian, dan Penggunaan APD', ya: '✓', tidak: '' },
          { no: '2.', elemen: 'Penarikan dan Penataan Kabel Koaksial/UTP', ya: '✓', tidak: '' },
          { no: '3.', elemen: 'Pemasangan Kamera CCTV (Dome/Bullet Indoor & Outdoor)', ya: '✓', tidak: '' },
          { no: '4.', elemen: 'Konfigurasi DVR/NVR dan Pengaturan Sudut Kamera', ya: '✓', tidak: '' },
          { no: '5.', elemen: 'Pengujian Sistem & Akses Remote via Aplikasi Monitoring', ya: '✓', tidak: '' },
          { no: '6.', elemen: 'Pemeliharaan Berkala dan Troubleshooting Sistem CCTV', ya: '✓', tidak: '' }
        ];
        posisiLulusan = `Teknisi instalasi CCTV, teknisi pemeliharaan sistem keamanan elektronik, staf IT security, serta teknisi lapangan sistem pengawasan.`;
      } else {
        tableKompetensi = [
          { no: '1.', elemen: 'K3LH dan Budaya Kerja Industri Komputer & Jaringan', ya: '✓', tidak: '' },
          { no: '2.', elemen: 'Perakitan Komputer dan Perawatan Perangkat Keras (Hardware)', ya: '✓', tidak: '' },
          { no: '3.', elemen: 'Instalasi Sistem Operasi dan Perangkat Lunak Aplikasi', ya: '✓', tidak: '' },
          { no: '4.', elemen: 'Pengkabelan Jaringan (Crimping RJ-45) dan Pengujian Koneksi LAN', ya: '✓', tidak: '' },
          { no: '5.', elemen: 'Konfigurasi Perangkat Jaringan (Routing, Switching, dan Wireless AP)', ya: '✓', tidak: '' },
          { no: '6.', elemen: 'Pemeriksaan Kerusakan (Troubleshooting) Jaringan dan Komputer', ya: '✓', tidak: '' }
        ];
        posisiLulusan = `Teknisi komputer, teknisi jaringan komputer (network technician), junior network administrator, IT support specialist, dan staf operasional IT.`;
      }
    } else if (ctx.deptCategory === 'CCTV') {
      tableKompetensi = [
        { no: '1.', elemen: 'K3LH, Keselamatan Kerja Ketinggian, dan Penggunaan APD', ya: '✓', tidak: '' },
        { no: '2.', elemen: 'Penarikan dan Penataan Kabel Koaksial/UTP', ya: '✓', tidak: '' },
        { no: '3.', elemen: 'Pemasangan Kamera CCTV (Dome/Bullet Indoor & Outdoor)', ya: '✓', tidak: '' },
        { no: '4.', elemen: 'Konfigurasi DVR/NVR dan Pengaturan Sudut Kamera', ya: '✓', tidak: '' },
        { no: '5.', elemen: 'Pengujian Sistem & Akses Remote via Aplikasi Monitoring', ya: '✓', tidak: '' },
        { no: '6.', elemen: 'Pemeliharaan Berkala dan Troubleshooting Sistem CCTV', ya: '✓', tidak: '' }
      ];
      posisiLulusan = `Teknisi instalasi CCTV, teknisi pemeliharaan sistem keamanan elektronik, staf IT security, serta teknisi lapangan sistem pengawasan.`;
    } else if (ctx.deptCategory === 'KULINER') {
      if (bidangTempat === 'TEMPAT_HOTEL') {
        tableKompetensi = [
          { no: '1.', elemen: 'K3LH, Sanitasi, dan Standar Higiene Makanan (HACCP) Perhotelan', ya: '✓', tidak: '' },
          { no: '2.', elemen: 'Pengenalan dan Penggunaan Peralatan Dapur Komersial Hotel Berbintang', ya: '✓', tidak: '' },
          { no: '3.', elemen: 'Persiapan Bahan Baku Masakan (Mise en Place) untuk Buffet dan À la Carte', ya: '✓', tidak: '' },
          { no: '4.', elemen: 'Teknik Pengolahan Menu Nusantara, Kontinental, dan Pastry Hotel', ya: '✓', tidak: '' },
          { no: '5.', elemen: 'Garnish, Seni Plating, Kontrol Mutu Rasa, dan Standar Porsi Hotel', ya: '✓', tidak: '' },
          { no: '6.', elemen: 'Kerjasama Tim Dapur (Kitchen Brigade) dan Efisiensi Operasional Restoran', ya: '✓', tidak: '' }
        ];
        posisiLulusan = `Commis Chef Hotel, Cook Helper, Demi Chef de Partie, Baker/Pastry Cook, serta Staf Operasional Kitchen Hotel.`;
      } else {
        tableKompetensi = [
          { no: '1.', elemen: 'K3LH, Sanitasi, dan Higiene Makanan (Food Hygiene)', ya: '✓', tidak: '' },
          { no: '2.', elemen: 'Pengenalan dan Penggunaan Peralatan Dapur Komersial', ya: '✓', tidak: '' },
          { no: '3.', elemen: 'Persiapan Bahan Baku Masakan (Mise en Place)', ya: '✓', tidak: '' },
          { no: '4.', elemen: 'Teknik Pengolahan dan Memasak Makanan / Pastry', ya: '✓', tidak: '' },
          { no: '5.', elemen: 'Garnish, Plating, Pengemasan, dan Standar Mutu Rasa', ya: '✓', tidak: '' },
          { no: '6.', elemen: 'Kerjasama Tim Dapur (Kitchen Team) dan Pelayanan Pelanggan', ya: '✓', tidak: '' }
        ];
        posisiLulusan = `Cook helper, commis chef, baker/pastry cook, barista, staf operasional dapur, serta staf pengolahan makanan dan pelayanan restoran.`;
      }
    } else if (ctx.deptCategory === 'AKL') {
      if (bidangTempat === 'TEMPAT_HOTEL') {
        tableKompetensi = [
          { no: '1.', elemen: 'Budaya Kerja Industri dan Etika Profesi Akuntansi Perhotelan', ya: '✓', tidak: '' },
          { no: '2.', elemen: 'Verifikasi Bukti Pembayaran Kamar, F&B, dan Dokumen Transaksi Tamu', ya: '✓', tidak: '' },
          { no: '3.', elemen: 'Rekonsiliasi Kas Harian Kasir Front Desk dan Restoran Hotel', ya: '✓', tidak: '' },
          { no: '4.', elemen: 'Pengoperasian Spreadsheet dan Sistem Informasi Akuntansi/PMS Hotel', ya: '✓', tidak: '' },
          { no: '5.', elemen: 'Penyusunan Rekapitulasi Pendapatan Harian (Daily Revenue Report)', ya: '✓', tidak: '' },
          { no: '6.', elemen: 'Pengarsipan Invoice Tamu Korporat, Voucher Kas Kecil, dan Laporan Pajak', ya: '✓', tidak: '' }
        ];
        posisiLulusan = `Night Auditor, Staf Accounting Perhotelan, Kasir Front Office/Restoran, serta Staf Verifikasi Keuangan Hospitality.`;
      } else {
        tableKompetensi = [
          { no: '1.', elemen: 'Budaya Kerja Industri dan Etika Profesi Akuntansi', ya: '✓', tidak: '' },
          { no: '2.', elemen: 'Pengelolaan dan Verifikasi Dokumen Bukti Transaksi', ya: '✓', tidak: '' },
          { no: '3.', elemen: 'Pencatatan Jurnal dan Posting Buku Besar', ya: '✓', tidak: '' },
          { no: '4.', elemen: 'Pengoperasian Spreadsheet dan Software Akuntansi', ya: '✓', tidak: '' },
          { no: '5.', elemen: 'Penyusunan Rekonsiliasi Kas/Bank dan Neraca Saldo', ya: '✓', tidak: '' },
          { no: '6.', elemen: 'Penyusunan Laporan Keuangan dan Pengarsipan Dokumen', ya: '✓', tidak: '' }
        ];
        posisiLulusan = `Staf administrasi keuangan, staf pembukuan (accounting clerk), kasir, staf verifikasi faktur/pajak, serta staf audit pembantu.`;
      }
    } else if (ctx.deptCategory === 'RPL') {
      tableKompetensi = [
        { no: '1.', elemen: 'K3LH dan Budaya Kerja Industri Perangkat Lunak', ya: '✓', tidak: '' },
        { no: '2.', elemen: 'Analisis Kebutuhan Sistem dan Perancangan Antarmuka', ya: '✓', tidak: '' },
        { no: '3.', elemen: 'Pemrograman Terstruktur dan Berorientasi Objek', ya: '✓', tidak: '' },
        { no: '4.', elemen: 'Pengelolaan Basis Data (Database Management)', ya: '✓', tidak: '' },
        { no: '5.', elemen: 'Pengujian Piranti Lunak (Software Testing) dan Debugging', ya: '✓', tidak: '' },
        { no: '6.', elemen: 'Dokumentasi Kode Program dan Version Control', ya: '✓', tidak: '' }
      ];
      posisiLulusan = `Junior software developer, web programmer, database administrator junior, UI/UX implementer, serta staf IT support software.`;
    } else if (ctx.deptCategory === 'MM') {
      tableKompetensi = [
        { no: '1.', elemen: 'K3LH dan Prosedur Keselamatan Kerja di Studio / Lapangan', ya: '✓', tidak: '' },
        { no: '2.', elemen: 'Pengoperasian Kamera Digital dan Pengaturan Tata Pencahayaan', ya: '✓', tidak: '' },
        { no: '3.', elemen: 'Perekaman dan Pengolahan Audio (Sound Recording & Mixing)', ya: '✓', tidak: '' },
        { no: '4.', elemen: 'Penyuntingan Video Non-Linear (Video Editing) dan Color Grading', ya: '✓', tidak: '' },
        { no: '5.', elemen: 'Pembuatan Efek Visual dan Motion Graphics', ya: '✓', tidak: '' },
        { no: '6.', elemen: 'Ekspor, Rendering Format Media Digital, dan Manajemen Aset', ya: '✓', tidak: '' }
      ];
      posisiLulusan = `Video editor, juru kamera (cameraman), motion graphic artist, fotografer komersial, sound recordist, serta kreator konten digital.`;
    } else if (ctx.deptCategory === 'DKV') {
      tableKompetensi = [
        { no: '1.', elemen: 'Budaya Kerja Studio Kreatif dan Etika Hak Cipta Desain', ya: '✓', tidak: '' },
        { no: '2.', elemen: 'Penerapan Prinsip Desain Grafis, Tipografi, dan Harmoni Warna', ya: '✓', tidak: '' },
        { no: '3.', elemen: 'Pembuatan Ilustrasi Vektor dan Aset Desain Digital', ya: '✓', tidak: '' },
        { no: '4.', elemen: 'Pengolahan Citra Bitmap dan Digital Imaging / Retouching', ya: '✓', tidak: '' },
        { no: '5.', elemen: 'Perancangan Identitas Visual (Branding) dan Kemasan Produk', ya: '✓', tidak: '' },
        { no: '6.', elemen: 'Final Artwork (FAW), Standarisasi Pre-Press Cetak, dan Publikasi Media', ya: '✓', tidak: '' }
      ];
      posisiLulusan = `Graphic designer, brand identity designer, digital illustrator, visual content creator, operator pre-press percetakan, dan desainer kemasan.`;
    } else if (ctx.deptCategory === 'MPLB') {
      tableKompetensi = [
        { no: '1.', elemen: 'K3LH Perkantoran, Ergonomi Kerja, dan Pelayanan Prima (Service Excellence)', ya: '✓', tidak: '' },
        { no: '2.', elemen: 'Pengelolaan Persuratan Masuk/Keluar dan Korespondensi Bisnis', ya: '✓', tidak: '' },
        { no: '3.', elemen: 'Manajemen Kearsipan Manual dan Sistem Kearsipan Digital', ya: '✓', tidak: '' },
        { no: '4.', elemen: 'Pengoperasian Aplikasi Perkantoran dan Otomasi Tata Usaha', ya: '✓', tidak: '' },
        { no: '5.', elemen: 'Pengaturan Agenda Rapat, Notulensi, dan Jadwal Kegiatan Pimpinan', ya: '✓', tidak: '' },
        { no: '6.', elemen: 'Etika Komunikasi Telepon Kantor dan Pelayanan Penerimaan Tamu', ya: '✓', tidak: '' }
      ];
      posisiLulusan = `Staf administrasi perkantoran, asisten sekretaris, resepsionis / front office staff, petugas arsip (records clerk), dan customer service officer.`;
    } else if (ctx.deptCategory === 'HTL') {
      tableKompetensi = [
        { no: '1.', elemen: 'K3LH Perhotelan, Standar Grooming Industri Bintang, dan Sanitasi Higiene', ya: '✓', tidak: '' },
        { no: '2.', elemen: 'Prosedur Pembersihan dan Penataan Tempat Tidur (Making Bed)', ya: '✓', tidak: '' },
        { no: '3.', elemen: 'Penanganan Chemical Pembersih dan Perawatan Fasilitas Kamar Tamu', ya: '✓', tidak: '' },
        { no: '4.', elemen: 'Pengelolaan Linen, Binatu (Laundry), dan Penataan Room Amenities', ya: '✓', tidak: '' },
        { no: '5.', elemen: 'Operasional Kantor Depan (Front Desk) dan Prosedur Registrasi Kamar', ya: '✓', tidak: '' },
        { no: '6.', elemen: 'Komunikasi Keramahan (Hospitality) dan Penanganan Kebutuhan Tamu', ya: '✓', tidak: '' }
      ];
      posisiLulusan = `Room attendant, front desk agent, telephone operator hotel, laundry attendant, linen runner, concierge, serta staf hospitality service.`;
    }

    const tableSinkronisasi = [
      {
        no: '1.',
        pertanyaan: 'Apakah industri tempat PKL menerima lulusan SMK?',
        jawaban: 'Ya, industri sangat terbuka menerima lulusan SMK yang memiliki etos kerja baik, kedisiplinan, dan keahlian teknis teruji.'
      },
      {
        no: '2.',
        pertanyaan: 'Posisi atau jabatan apa saja yang dapat diisi oleh lulusan SMK?',
        jawaban: posisiLulusan
      },
      {
        no: '3.',
        pertanyaan: 'Keterampilan dan kualifikasi utama apa yang diharapkan dari calon pelamar?',
        jawaban: 'Kedisiplinan, kejujuran, ketelitian kerja, kemampuan komunikasi, serta penguasaan dasar-dasar teknis yang adaptif terhadap standar industri.'
      },
      {
        no: '4.',
        pertanyaan: 'Apakah industri bersedia merekrut peserta PKL jika kinerjanya memuaskan?',
        jawaban: 'Ya, peserta PKL berprestasi diprioritaskan saat perusahaan membuka formasi rekrutmen tenaga kerja baru.'
      }
    ];

    const manualB4 = data?.manualEdits?.bab4;
    return {
      type: 'chapter',
      heading: 'BAB IV',
      subheading: 'PEMBAHASAN',
      tableKompetensi,
      tableSinkronisasi,
      sections: [
        {
          label: 'A.',
          title: 'Keterkaitan kegiatan PKL dengan Kompetensi Keahlian',
          type: 'table_kompetensi',
          intro: manualB4?.subSections?.['A.'] || `Pelaksanaan kegiatan PKL di ${ctx.namaPerusahaan} memiliki keselarasan erat dengan kompetensi keahlian yang diajarkan di sekolah. Hubungan keterkaitan tersebut dirangkum dalam tabel matriks berikut:`,
          table: tableKompetensi
        },
        {
          label: 'B.',
          title: 'Penerapan Ilmu yang Didapatkan di Sekolah',
          type: 'paragraph',
          content: manualB4?.subSections?.['B.'] || (TEXT_VARIANTS.bab4.penerapanIlmu[v] || TEXT_VARIANTS.bab4.penerapanIlmu[0])(ctx)
        },
        {
          label: 'C.',
          title: 'Sinkronisasi Kebutuhan Industri Terhadap Lulusan / Alumni',
          type: 'table_sinkronisasi',
          intro: manualB4?.subSections?.['C.'] || `Untuk mengetahui keselarasan antara kompetensi lulusan SMK dengan kebutuhan dunia usaha dan dunia industri (DU/DI), dilakukan sinkronisasi pemahaman industri sebagaimana tercantum dalam tabel berikut:`,
          table: tableSinkronisasi
        },
        {
          label: 'D.',
          title: 'Analisis Perbedaan Teori dan Praktik',
          type: 'paragraph',
          content: manualB4?.subSections?.['D.'] || ctx.aiNarratives?.analisisBab4 || (TEXT_VARIANTS.bab4.analisisTeori[v] || TEXT_VARIANTS.bab4.analisisTeori[0])(ctx)
        }
      ]
    };
  }

  function genBab5(data, ctx) {
    const ai = ctx.aiNarratives || {};
    const bidangTempat = detectBidangTempatPKL(ctx.bidangUsaha || '', ctx.namaPerusahaan || '');

    let ringkasanBidang = ctx.bidangUsaha || `teknis ${ctx.jurusan || 'kejuruan'}`;
    if (ctx.deptCategory === 'TKJ') {
      if (bidangTempat === 'TEMPAT_HOTEL') {
        ringkasanBidang = 'pengelolaan infrastruktur IT dan jaringan WiFi hotel, troubleshooting komputer kasir/PMS, serta pemeliharaan sistem CCTV';
      } else if (bidangTempat === 'TEMPAT_CCTV') {
        ringkasanBidang = 'instalasi kamera CCTV, penarikan kabel koaksial/UTP, konfigurasi DVR/NVR, dan pemeliharaan sistem pengawasan';
      } else if (bidangTempat === 'TEMPAT_KULINER') {
        ringkasanBidang = 'pemeliharaan komputer kasir POS, kestabilan jaringan WiFi pelanggan, dan troubleshooting printer kasir';
      } else if (bidangTempat === 'TEMPAT_KANTOR') {
        ringkasanBidang = 'instalasi dan konfigurasi jaringan LAN/WiFi perkantoran, maintenance komputer dinas, serta manajemen printer sharing';
      } else {
        ringkasanBidang = 'instalasi OS, perakitan komputer, pengkabelan LAN, konfigurasi routing/switching, dan troubleshooting jaringan';
      }
    } else if (ctx.deptCategory === 'CCTV') {
      ringkasanBidang = 'instalasi kamera CCTV, penarikan kabel, konfigurasi DVR/NVR, pemeliharaan sistem pengawasan, dan monitoring jarak jauh';
    } else if (ctx.deptCategory === 'KULINER') {
      if (bidangTempat === 'TEMPAT_HOTEL') {
        ringkasanBidang = 'pengolahan menu sarapan buffet dan à la carte restoran hotel, standar food safety HACCP, serta seni plating hidangan';
      } else {
        ringkasanBidang = 'pengolahan bahan makanan, teknik memasak berstandar higienis, dan manajemen dapur industri';
      }
    } else if (ctx.deptCategory === 'AKL') {
      if (bidangTempat === 'TEMPAT_HOTEL') {
        ringkasanBidang = 'pencatatan transaksi pendapatan kamar dan restoran hotel, rekonsiliasi kas front office, dan penyusunan daily revenue report';
      } else {
        ringkasanBidang = 'pencatatan transaksi keuangan, pembukuan jurnal, rekonsiliasi saldo, dan penyusunan laporan keuangan';
      }
    } else if (ctx.deptCategory === 'RPL') {
      ringkasanBidang = 'perancangan sistem aplikasi, penulisan kode program, dan pengelolaan basis data';
    } else if (ctx.deptCategory === 'MM') {
      ringkasanBidang = 'produksi video komersial, penyuntingan video non-linear, tata suara, dan pembuatan motion graphics multimedia';
    } else if (ctx.deptCategory === 'DKV') {
      ringkasanBidang = 'perancangan identitas visual, periklanan kreatif, tata letak media promosi, dan standarisasi pra-cetak';
    } else if (ctx.deptCategory === 'MPLB') {
      ringkasanBidang = 'tata kelola persuratan dinas, digitalisasi arsip, pelayanan administrasi tamu, dan operasional perkantoran terpadu';
    } else if (ctx.deptCategory === 'HTL') {
      ringkasanBidang = 'pelayanan tata graha (housekeeping), penyiapan kamar tamu, keramahan front office, dan manajemen akomodasi perhotelan';
    }

    const v = (ctx && typeof ctx.variantIndex === 'number') ? ctx.variantIndex : 0;
    const defaultKesimpulan = (TEXT_VARIANTS.bab5.kesimpulan[v] || TEXT_VARIANTS.bab5.kesimpulan[0])(ctx, ringkasanBidang);
    const defaultSaran = (TEXT_VARIANTS.bab5.saran[v] || TEXT_VARIANTS.bab5.saran[0])(ctx);

    const manualB5 = data?.manualEdits?.bab5;
    const kesimpulanText = manualB5?.subSections?.['A.'] || ctx.kesimpulan || ai.kesimpulan || defaultKesimpulan;
    const saranText = manualB5?.subSections?.['B.'] || ctx.saran || ai.saran || defaultSaran;

    return {
      type: 'chapter',
      heading: 'BAB V',
      subheading: 'PENUTUP',
      sections: [
        {
          label: 'A.',
          title: 'Kesimpulan',
          type: 'paragraph',
          content: kesimpulanText
        },
        {
          label: 'B.',
          title: 'Saran untuk Sekolah dan Industri',
          type: 'paragraph',
          content: saranText
        }
      ]
    };
  }

  function genLampiran(data, ctx) {
    const activities = data.activities || [];
    // Group photos by activity, preserving order
    const activityGroups = [];
    let counter = 1;

    activities.forEach((act, idx) => {
      const actTitle = act.name ? toTitleCase(act.name) : `Kegiatan ${idx + 1}`;
      const photos = act.photos || [];
      if (photos.length === 0) return; // skip activities with no photos
      const groupPhotos = [];
      photos.forEach((p, pIdx) => {
        let cleanCaption = (p.caption || '').trim();
        if (!cleanCaption) {
          cleanCaption = (photos.length > 1)
            ? `Dokumentasi ${actTitle} (Foto ${pIdx + 1})`
            : `Dokumentasi ${actTitle}`;
        }
        groupPhotos.push({
          num: counter++,
          actName: actTitle,
          caption: cleanCaption,
          data: p.data || p.src,
          tanggal: formatDateId(act.tanggal || act.date) || '',
          actIdx: idx,
          photoIdx: pIdx
        });
      });
      activityGroups.push({
        actName: actTitle,
        tanggal: formatDateId(act.tanggal || act.date) || '',
        photos: groupPhotos
      });
    });

    // Flatten for backward compat (DOCX / BAB III usage)
    const photoList = activityGroups.flatMap(g => g.photos);

    return {
      type: 'lampiran',
      title: 'LAMPIRAN-LAMPIRAN',
      activityGroups,   // grouped by activity for HTML preview
      photoList,        // flat list for DOCX
      sections: [
        {
          label: 'A.',
          title: 'Agenda dan Daftar Hadir',
          description: 'Rekapitulasi agenda kegiatan harian dan lembar presensi kehadiran siswa selama pelaksanaan Praktik Kerja Lapangan (PKL) di industri.'
        },
        {
          label: 'B.',
          title: 'Foto-Foto Dokumentasi Kegiatan PKL',
          description: 'Dokumentasi visual foto-foto pelaksanaan pekerjaan dan kegiatan teknis selama Praktik Kerja Lapangan (PKL) berlangsung secara berurutan sesuai kegiatan.',
          photos: photoList,         // flat – used by DOCX path
          activityGroups             // grouped – used by HTML preview path
        },
        {
          label: 'C.',
          title: 'Fotokopi Sertifikat PKL',
          description: 'Salinan sertifikat / surat keterangan selesai melaksanakan Praktik Kerja Lapangan yang diterbitkan oleh industri.'
        }
      ]
    };
  }

  // ==================== MAIN GENERATE METHOD ====================
  function generate(data) {
    try {
      const templateId = data.templateId || 'tpl_generic';
      const dynamicCfg = resolveConfig(templateId, data.guidelines);
      const ctx = buildContext(data);
      let contentTemplates = [];
      if (typeof DB !== 'undefined') {
        contentTemplates = DB.contentTemplates.getByTemplate(templateId);
      }

            const cover = genCover(data, ctx);
      const pengesahan = genPengesahan(data, ctx);
      const katapengantar = genKataPengantar(data, ctx, contentTemplates);
      const daftarisi = genDaftarIsi(data, ctx);
      const daftargambar = genDaftarGambar(data, ctx);
      // const daftartabel = genDaftarTabel(data, ctx); // removed, merged into daftargambar
      const bab1 = genBab1(data, ctx, contentTemplates);
      const bab2 = genBab2(data, ctx);
      const bab3 = genBab3(data, ctx);
      const bab4 = genBab4(data, ctx);
      const bab5 = genBab5(data, ctx);
      const lampiran = genLampiran(data, ctx);

      return {
        cover,
        pengesahan,
        katapengantar,
        daftarisi,
        daftargambar,
        // daftartabel, // omitted, merged
        bab1,
        bab2,
        bab3,
        bab4,
        bab5,
        lampiran,
        ctx,
        data,
        manualEdits: data?.manualEdits || null,
        aiNarratives: ctx.aiNarratives,
        config: dynamicCfg,
        generatedAt: new Date().toISOString()
      };
    } catch (err) {
      console.error('[GENERATOR] Error during generation:', err);
      throw err;
    }
  }

  // ==================== HTML PREVIEW RENDERER ====================
  function generateHtmlPreview(report, sectionKey) {
    if (!report) return '<p style="color:#888">Data laporan tidak ditemukan.</p>';

    // Support rendering all sections together for Full Report preview & PDF export
    if (sectionKey === 'all') {
      const fullSections = [
        { key: 'cover', label: 'Cover Depan', numFormat: 'none' },
        { key: 'pengesahan', label: 'Lembar Pengesahan', numFormat: 'roman', pageVal: 'ii' },
        { key: 'katapengantar', label: 'Kata Pengantar', numFormat: 'roman', pageVal: 'iii' },
        { key: 'daftarisi', label: 'Daftar Isi', numFormat: 'roman', pageVal: 'iv' },
        { key: 'daftargambar', label: 'Daftar Gambar', numFormat: 'roman', pageVal: 'v' }
      ];
      if (report.daftartabel && report.daftartabel.entries && report.daftartabel.entries.length > 0) {
        fullSections.push({ key: 'daftartabel', label: 'Daftar Tabel', numFormat: 'roman', pageVal: 'vi' });
      }
      fullSections.push(
        { key: 'bab1', label: 'BAB I: Pendahuluan', numFormat: 'decimal' },
        { key: 'bab2', label: 'BAB II: Profil Perusahaan', numFormat: 'decimal' },
        { key: 'bab3', label: 'BAB III: Kegiatan PKL', numFormat: 'decimal' },
        { key: 'bab4', label: 'BAB IV: Pembahasan', numFormat: 'decimal' },
        { key: 'bab5', label: 'BAB V: Penutup', numFormat: 'decimal' }
      );
      if (report.daftarpustaka && report.daftarpustaka.entries && report.daftarpustaka.entries.length > 0) {
        fullSections.push({ key: 'daftarpustaka', label: 'Daftar Pustaka', numFormat: 'decimal' });
      }
      if (report.lampiran) {
        fullSections.push({ key: 'lampiran', label: 'Lampiran', numFormat: 'decimal' });
      }
      return fullSections.map(item => ({
        ...item,
        html: generateHtmlPreview(report, item.key)
      }));
    }

    const sec = report[sectionKey];
    const ctx = report.ctx || {};

    // Standard page styling mengikuti pedoman sekolah aktif (default: A4, 3-2-2-2 cm, TNR 12pt, 1.5)
    const activeRule = (report.config && report.config.rule) ? report.config.rule : {};
    const activeFont = activeRule.font || 'Times New Roman';
    const activeSize = Number(activeRule.fontSize) || 12;
    const activeLh = Number(activeRule.lineSpacing) || 1.5;
    const pageStyle = `
      font-family:'${activeFont}',Times,serif;
      font-size:${activeSize}pt;
      line-height:${activeLh};
      color:#000;
      text-align:justify;
      box-sizing:border-box;
    `;

    // Helper: warna sampul resmi sesuai Sistematika SMKN 1 Pracimantoro
    function getCoverTint(jurusanText) {
      const j = String(jurusanText || '').toLowerCase();
      if (j.includes('perhotelan') || j.includes('hotel')) return { bg: '#fce7f3', border: '#f9a8d4', label: 'Merah Muda (Perhotelan)' };
      if (j.includes('akuntansi') || j.includes('akl') || j.includes('keuangan')) return { bg: '#fef9c3', border: '#fde047', label: 'Kuning Muda (Akuntansi)' };
      if (j.includes('kuliner') || j.includes('boga') || j.includes('tata boga')) return { bg: '#dcfce7', border: '#86efac', label: 'Hijau Muda (Kuliner)' };
      if (j.includes('komputer') || j.includes('tkj') || j.includes('jaringan') || j.includes('tjkt')) return { bg: '#e0f2fe', border: '#7dd3fc', label: 'Biru Muda (TKJ)' };
      return { bg: '#ffffff', border: 'transparent', label: '' };
    }

    // 1. COVER (Format Resmi SMKN 1 Pracimantoro — halaman tetap putih bersih untuk dicetak)
    if (sectionKey === 'cover') {
      const c = report.cover;
      return `
      <div class="report-cover-inner" style="font-family:'Times New Roman',Times,serif; width:100%; height:100%; min-height:252mm; display:flex; flex-direction:column; justify-content:space-between; align-items:center; text-align:center; box-sizing:border-box; color:#000; padding:0.2cm 0; background:#ffffff;">

        <!-- Judul Laporan -->
        <div style="margin-top:0.3cm;">
          <h1 style="font-family:'Times New Roman',Times,serif; font-size:14pt; font-weight:bold; margin:0 0 6px; letter-spacing:0.4px; line-height:1.35; color:#000; text-transform:uppercase;">${c.title1}</h1>
          <h2 style="font-family:'Times New Roman',Times,serif; font-size:14pt; font-weight:bold; margin:0 0 6px; letter-spacing:0.4px; line-height:1.35; color:#000; text-transform:uppercase;">${c.title2}</h2>
          <h3 style="font-family:'Times New Roman',Times,serif; font-size:13pt; font-weight:bold; margin:0 0 8px; letter-spacing:0.3px; line-height:1.35; color:#000; text-transform:uppercase;">${c.title3}</h3>
          <p style="font-family:'Times New Roman',Times,serif; font-size:12pt; font-weight:bold; margin:4px 0 10px; line-height:1.35; color:#000;">${c.subtitle}</p>
          <p style="font-family:'Times New Roman',Times,serif; font-size:10.5pt; font-style:italic; margin:0 auto; max-width:90%; line-height:1.4; color:#111; white-space:pre-line;">${c.maksud}</p>
        </div>

        <!-- School Logo -->
        <div style="margin:0.4cm auto; display:flex; align-items:center; justify-content:center; width:215px; height:245px;">
          <img src="${c.logo || 'assets/LOGO-SMKN-1-PRACI-822x1024.png'}" alt="Logo ${ctx.sekolah || 'Sekolah'}" style="max-width:205px; max-height:240px; width:auto; height:auto; object-fit:contain; display:block; margin:0 auto;" onerror="this.onerror=null; this.src='assets/logo-smkn1pracimantoro.png';">
        </div>

        <!-- Disusun oleh & Student Identity Block -->
        <div style="margin:0 auto 0.5cm; display:inline-block; text-align:left;">
          <p style="margin:0 0 8px; font-family:'Times New Roman',Times,serif; font-size:12pt; font-weight:bold; text-align:center; color:#000;">Disusun oleh :</p>
          <table style="border-collapse:collapse; font-family:'Times New Roman',Times,serif; font-size:12pt; line-height:1.45; border:none; margin:0 auto;">
            ${(c.studentData || []).map(s => `
              <tr>
                <td style="padding:2.5px 18px 2.5px 0; font-weight:bold; white-space:nowrap; vertical-align:top; color:#000;">${s.label}</td>
                <td style="padding:2.5px 10px 2.5px 0; font-weight:bold; text-align:center; vertical-align:top; color:#000;">:</td>
                <td style="padding:2.5px 0; font-weight:normal; letter-spacing:0.2px; vertical-align:top; color:#000;">${s.value}</td>
              </tr>
            `).join('')}
          </table>
        </div>

        <!-- Institution & Year Block -->
        <div style="margin-bottom:0.2cm;">
          <p style="font-family:'Times New Roman',Times,serif; margin:0; font-size:12pt; font-weight:bold; line-height:1.35; letter-spacing:0.4px; color:#000; text-transform:uppercase;">${c.institution.department}</p>
          <p style="font-family:'Times New Roman',Times,serif; margin:3px 0 0; font-size:14pt; font-weight:bold; line-height:1.35; letter-spacing:0.4px; color:#000; text-transform:uppercase;">${c.institution.school}</p>
          <p style="font-family:'Times New Roman',Times,serif; margin:3px 0 0; font-size:12pt; font-weight:bold; line-height:1.35; color:#000; text-transform:uppercase;">${c.institution.city}</p>
          <p style="font-family:'Times New Roman',Times,serif; margin:10px 0 0; font-size:12pt; font-weight:bold; line-height:1.35; color:#000;">${c.institution.year}</p>
        </div>

      </div>
      `;
    }
    // 2. LEMBAR PENGESAHAN (Format Resmi Lengkap SMKN 1 Pracimantoro — Pas 1 Halaman A4)
    if (sectionKey === 'pengesahan') {
      const p = report.pengesahan;
      return `
      <div class="report-pengesahan" style="${pageStyle}line-height:1.38;">
        <p style="text-align:center;font-size:12pt;margin:0 0 2px;font-weight:bold;line-height:1.3">${p.year}</p>
        <p style="text-align:center;font-size:14pt;font-weight:bold;margin:0 0 2px;letter-spacing:0.4px;line-height:1.3">${p.title}</p>
        <p style="text-align:center;font-size:12pt;font-weight:bold;margin:0 0 12px;letter-spacing:0.3px;line-height:1.3">${p.subtitle}</p>

        <table class="pengesahan-identity-table" style="width:100%;border-collapse:collapse;margin:0 0 10px;font-size:11.5pt;line-height:1.35;border:none">
          ${(p.studentData || []).map(row => `
            <tr>
              <td style="width:36%;padding:2px 6px 2px 0;vertical-align:top;font-weight:normal">${row.label}</td>
              <td style="width:4%;padding:2px 4px;text-align:center;vertical-align:top">:</td>
              <td style="width:60%;padding:2px 0;border-bottom:1px dotted #94a3b8;vertical-align:top;font-weight:normal">${row.value}</td>
            </tr>
          `).join('')}
        </table>

        <p style="margin:10px 0 4px;text-align:justify;font-size:11.5pt;line-height:1.4">${p.statement}</p>
        <p style="margin:0 0 12px;text-align:left;font-size:11.5pt;white-space:pre-line;line-height:1.38">${p.dateStatement || ''}</p>

        <!-- Signature Grid 1: 2 Columns (Ketua Jurusan & Pembimbing) -->
        <table class="pengesahan-signature-table" style="width:100%;border-collapse:collapse;margin:6px 0 12px;font-size:11.5pt;line-height:1.35;border:none;table-layout:fixed">
          <tr>
            <td style="width:50%;vertical-align:top;padding-right:16px;text-align:left">
              <p style="margin:0;line-height:1.35">&nbsp;</p>
              <p style="margin:0;font-weight:bold;line-height:1.35">${p.signatureLeft.role}</p>
              <div style="height:44px"></div>
              <p style="margin:0;font-weight:bold;text-decoration:underline;line-height:1.3">${p.signatureLeft.name || '( .................................... )'}</p>
              <p style="margin:2px 0 0;line-height:1.3">NIP. ${p.signatureLeft.nip || '................................'}</p>
            </td>
            <td style="width:50%;vertical-align:top;padding-left:16px;text-align:left">
              <p style="margin:0;line-height:1.35">${p.signatureRight.placeDate}</p>
              <p style="margin:0;font-weight:bold;line-height:1.35">${p.signatureRight.role}</p>
              <div style="height:44px"></div>
              <p style="margin:0;font-weight:bold;text-decoration:underline;line-height:1.3">${p.signatureRight.name || '( .................................... )'}</p>
              <p style="margin:2px 0 0;line-height:1.3">NIP. ${p.signatureRight.nip || '................................'}</p>
            </td>
          </tr>
        </table>

        <!-- Signature Grid 2: Centered Approval (Kepala Sekolah) -->
        <div style="text-align:center;font-size:11.5pt;line-height:1.35;margin-top:8px;width:100%">
          <p style="margin:0;text-align:center;line-height:1.35">${p.signatureCenter.approvalText}</p>
          <p style="margin:0;text-align:center;font-weight:bold;line-height:1.35">${p.signatureCenter.role}</p>
          <div style="height:46px"></div>
          <p style="margin:0;text-align:center;font-weight:bold;text-decoration:underline;line-height:1.3">${p.signatureCenter.name || '( .................................... )'}</p>
          <p style="margin:2px 0 0;text-align:center;line-height:1.3">NIP. ${p.signatureCenter.nip || '................................'}</p>
        </div>
      </div>
      `;
    }

    // 3. KATA PENGANTAR (Pas Tepat 1 Halaman Baku A4, Rapi seperti Microsoft Word)
    if (sectionKey === 'katapengantar') {
      const kp = report.katapengantar;
      return `
      <div class="report-katapengantar" style="font-family:'Times New Roman',Times,serif;font-size:11.5pt;line-height:1.38;color:#000;text-align:justify;box-sizing:border-box;">
        <h2 style="text-align:center;font-size:14pt;font-weight:bold;margin:0 0 14px;letter-spacing:0.4px;line-height:1.3;color:#000">${kp.title}</h2>
        <p style="margin:0 0 7px;text-indent:1.25cm;text-align:justify;line-height:1.38">${kp.paragraph1}</p>
        <p style="margin:0 0 7px;text-indent:1.25cm;text-align:justify;line-height:1.38">${kp.paragraph2}</p>

        <div class="report-ack-list" style="margin:4px 0 8px;line-height:1.32;font-size:10.5pt">
          ${kp.acknowledgements.map(item => `
            <p style="margin:0 0 3px;text-align:justify;padding-left:1.6rem;text-indent:-1.6rem;line-height:1.32">${item}</p>
          `).join('')}
        </div>

        <p style="margin:6px 0 12px;text-indent:1.25cm;text-align:justify;line-height:1.38">${kp.paragraphClosing}</p>

        <div style="text-align:right;padding-right:1.2cm;margin-top:10px;line-height:1.38">
          <p style="margin:0;font-size:11.5pt">${ctx.kota || 'Wonogiri'}, ${ctx.tanggalSelesai || '2026'}</p>
          <p style="margin:2px 0 42px;font-size:11.5pt">Penulis,</p>
          <p style="margin:0;font-weight:bold;text-decoration:underline;font-size:11.5pt">${kp.signature.name || ctx.namaSiswa}</p>
        </div>
      </div>
      `;
    }

    // 4. DAFTAR ISI (Format Resmi dengan Titik-titik Rapi Penuh & Nomor Halaman Sinkron)
    if (sectionKey === 'daftarisi') {
      const di = report.daftarisi;
      return `
      <div class="report-toc" style="font-family:'Times New Roman',Times,serif;font-size:11pt;line-height:1.32;color:#000;box-sizing:border-box;">
        <h2 style="text-align:center;font-size:14pt;font-weight:bold;margin:0 0 12px;letter-spacing:0.4px;line-height:1.3;color:#000">${di.title}</h2>
        <div style="text-align:right;font-size:10pt;font-weight:bold;font-style:italic;margin-bottom:6px;padding-right:2px">Halaman</div>
        <div style="width:100%;font-size:10.5pt;">
          ${di.entries.map(e => `
            <div class="toc-entry" data-toc-label="${(e.label || '').replace(/"/g, '&quot;')}" style="display:flex;align-items:baseline;width:100%;margin:${e.level === 0 && e.bold ? '4.5px 0 1.5px' : '1.5px 0'};box-sizing:border-box;">
              <span class="toc-label" style="flex-shrink:0;max-width:86%;padding-right:6px;padding-left:${e.level * 18}px;${e.bold ? 'font-weight:bold;' : ''}">
                ${e.label}
              </span>
              <span class="toc-dots" style="flex:1 1 auto;border-bottom:1.25px dotted #111;min-width:14px;margin:0 4px 3px 4px;"></span>
              <span class="toc-page" style="flex-shrink:0;white-space:nowrap;text-align:right;min-width:26px;${e.bold ? 'font-weight:bold;' : ''}">
                ${e.page}
              </span>
            </div>
          `).join('')}
        </div>
      </div>
      `;
    }

    // 5. DAFTAR GAMBAR (Titik-titik Rapi Penuh)
    if (sectionKey === 'daftargambar') {
      const dg = report.daftargambar;
      return `
      <div class="report-lof" style="font-family:'Times New Roman',Times,serif;font-size:11.5pt;line-height:1.4;color:#000;box-sizing:border-box;">
        <h2 style="text-align:center;font-size:14pt;font-weight:bold;margin:0 0 14px;letter-spacing:0.4px;line-height:1.3;color:#000">${dg.title}</h2>
        <div style="text-align:right;font-size:10.5pt;font-weight:bold;font-style:italic;margin-bottom:8px;padding-right:2px">Halaman</div>
        <div style="width:100%;font-size:11pt;">
          ${dg.entries.map(e => `
            <div class="toc-entry" data-toc-label="${(e.number || '').replace(/"/g, '&quot;')}" style="display:flex;align-items:baseline;width:100%;margin:4px 0;box-sizing:border-box;">
              <span class="toc-label" style="flex-shrink:0;max-width:86%;padding-right:6px;">
                <strong>${e.number}</strong> ${e.caption}
              </span>
              <span class="toc-dots" style="flex:1 1 auto;border-bottom:1.25px dotted #111;min-width:14px;margin:0 4px 3px 4px;"></span>
              <span class="toc-page" style="flex-shrink:0;white-space:nowrap;text-align:right;min-width:26px;">
                ${e.page}
              </span>
            </div>
          `).join('')}
        </div>
      </div>
      `;
    }

    // 5b. DAFTAR TABEL (Titik-titik Rapi Penuh)
    if (sectionKey === 'daftartabel') {
      const dt = report.daftartabel || { title: 'DAFTAR TABEL', entries: [] };
      return `
      <div class="report-lot" style="font-family:'Times New Roman',Times,serif;font-size:11.5pt;line-height:1.4;color:#000;box-sizing:border-box;">
        <h2 style="text-align:center;font-size:14pt;font-weight:bold;margin:0 0 14px;letter-spacing:0.4px;line-height:1.3;color:#000">${dt.title}</h2>
        <div style="text-align:right;font-size:10.5pt;font-weight:bold;font-style:italic;margin-bottom:8px;padding-right:2px">Halaman</div>
        <div style="width:100%;font-size:11pt;">
          ${(dt.entries || []).map(e => `
            <div class="toc-entry" data-toc-label="${(e.number || '').replace(/"/g, '&quot;')}" style="display:flex;align-items:baseline;width:100%;margin:4px 0;box-sizing:border-box;">
              <span class="toc-label" style="flex-shrink:0;max-width:86%;padding-right:6px;">
                <strong>${e.number}</strong> ${e.caption}
              </span>
              <span class="toc-dots" style="flex:1 1 auto;border-bottom:1.25px dotted #111;min-width:14px;margin:0 4px 3px 4px;"></span>
              <span class="toc-page" style="flex-shrink:0;white-space:nowrap;text-align:right;min-width:26px;">
                ${e.page}
              </span>
            </div>
          `).join('')}
        </div>
      </div>
      `;
    }

    // Helper: cetak miring istilah asing umum sesuai PUEBI (aman: tidak menyentuh tag HTML)
    const FOREIGN_TERMS_RE = /\b(hard skills|soft skills|front office|housekeeping|making bed|stripping linen|vacuum cleaner|room checklist|room amenities|color grading|motion graphics?|digital imaging|company profile|cutting technique|mise en place|fusion splicer|fiber cleaver|protection sleeve|access point|ip address|dhcp server|firewall filtering|cooling pad|power supply|bnc connector|troubleshooting|maintenance|spreadsheet|monitoring|debugging|briefing|jobdesk|software|hardware|service|setting|router|crimping|printer|scanner|flashdisk|keyboard|mouse|remote|laptop|online|offline|browser|website|backup|upload|download|update|layout|banner|brosur|poster|branding|logo|pastry|bakery|plating|laundry|banquet|amenities|trolley|buffet|check-in|check-out)\b/gi;
    function formatForeignTermsHtml(htmlText) {
      if (!htmlText || typeof htmlText !== 'string') return htmlText;
      return htmlText.split(/(<[^>]+>)/g).map(part => {
        if (part.startsWith('<')) return part;
        return part
          .replace(/\s+([,.;:!?])/g, '$1')
          .replace(FOREIGN_TERMS_RE, '<em>$1</em>');
      }).join('');
    }

    // 6. CHAPTERS (BAB I, BAB II, BAB III, BAB IV, BAB V)
    if (sec && sec.type === 'chapter') {
      let contentHtml = `
        <div class="report-chapter" style="${pageStyle}">
          <div class="chapter-header-box" style="text-align:center;margin:0 0 18px;page-break-inside:avoid;break-inside:avoid;page-break-after:avoid;break-after:avoid;">
            <p style="font-size:14pt;font-weight:bold;margin:0 0 2px;line-height:1.35;text-align:center;text-indent:0">${sec.heading}</p>
            <p style="font-size:14pt;font-weight:bold;margin:0;line-height:1.35;text-align:center;text-indent:0">${sec.subheading}</p>
          </div>
      `;

      // Render general sections
      (sec.sections || []).forEach(s => {
        contentHtml += `<p class="report-subheading" style="font-weight:bold;font-size:12pt;margin:14px 0 4px;line-height:1.5;text-align:left;text-indent:0;page-break-after:avoid;break-after:avoid"><strong>${s.label}</strong> ${s.title}</p>`;

        if (s.type === 'paragraph') {
          const paras = (s.content || '').split('\n\n');
          paras.forEach(p => {
            const trimmed = p.trim();
            if (trimmed) {
              contentHtml += `<p class="report-para" style="margin:0 0 6px;text-indent:1.25cm;text-align:justify;line-height:1.5">${formatForeignTermsHtml(trimmed)}</p>`;
            }
          });
          // Bagan Struktur Organisasi sederhana otomatis di BAB II C. (sesuai panduan SMKN 1 Pracimantoro)
          if (sec.heading === 'BAB II' && s.label === 'C.') {
            contentHtml += `
              <div class="report-org-chart" style="margin:10px auto 14px;width:92%;text-align:center;page-break-inside:avoid;break-inside:avoid;font-family:'Times New Roman',Times,serif;font-size:10.5pt;line-height:1.3;">
                <div style="display:inline-block;min-width:220px;padding:7px 14px;border:1.25px solid #000;background:#f1f5f9;font-weight:bold;">
                  Pimpinan / Manajemen<br><span style="font-weight:normal;font-size:9.5pt">${ctx.namaPerusahaan}</span>
                </div>
                <div style="width:1.25px;height:16px;background:#000;margin:0 auto;"></div>
                <div style="display:inline-block;min-width:220px;padding:7px 14px;border:1.25px solid #000;background:#ffffff;font-weight:bold;">
                  Pembimbing Lapangan / DU/DI<br><span style="font-weight:normal;font-size:9.5pt">${ctx.namaPembimbing}</span>
                </div>
                <div style="width:1.25px;height:16px;background:#000;margin:0 auto;"></div>
                <div style="display:inline-block;min-width:220px;padding:7px 14px;border:1.25px solid #000;background:#ffffff;font-weight:bold;">
                  Peserta PKL<br><span style="font-weight:normal;font-size:9.5pt">${ctx.namaSiswa || 'Siswa PKL'}</span>
                </div>
              </div>
            `;
          }
        } else if (s.type === 'table_alat') {
          if (s.intro) contentHtml += `<p class="report-para" style="margin:0 0 8px;text-indent:1.25cm;text-align:justify;line-height:1.5">${formatForeignTermsHtml(s.intro)}</p>`;
          if ((s.table || []).length > 0) {
            const tblCaption = s.isOfficeMajor ? 'Tabel 3.1. Perangkat, Aplikasi, dan Dokumen Pendukung' : 'Tabel 3.1. Peralatan dan Bahan yang Digunakan';
            const colLabel = s.isOfficeMajor ? 'PERANGKAT / DOKUMEN' : 'NAMA ALAT / BAHAN';
            contentHtml += `
              <div class="report-table-box" style="margin:10px 0 14px;page-break-inside:avoid;break-inside:avoid;width:100%;box-sizing:border-box">
                <p class="report-table-caption" style="text-align:center;font-weight:bold;font-size:11pt;margin:0 0 6px;line-height:1.35;font-family:'Times New Roman',Times,serif;text-indent:0">${tblCaption}</p>
                <table class="report-table" style="width:100%;table-layout:fixed;border-collapse:collapse;border-spacing:0;border:1.5px solid #000;font-size:10.5pt;font-family:'Times New Roman',Times,serif;line-height:1.35;box-sizing:border-box;margin:0">
                  <colgroup>
                    <col style="width:8%">
                    <col style="width:36%">
                    <col style="width:56%">
                  </colgroup>
                  <thead>
                    <tr style="background:#f1f5f9">
                      <th style="border-right:1px solid #000;border-bottom:1.25px solid #000;padding:5px 4px;text-align:center;font-weight:bold;vertical-align:middle;box-sizing:border-box">NO.</th>
                      <th style="border-right:1px solid #000;border-bottom:1.25px solid #000;padding:5px 8px;text-align:center;font-weight:bold;vertical-align:middle;box-sizing:border-box">${colLabel}</th>
                      <th style="border-right:1.25px solid #000;border-bottom:1.25px solid #000;padding:5px 8px;text-align:center;font-weight:bold;vertical-align:middle;box-sizing:border-box">KETERANGAN / PENGGUNAAN</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${s.table.map((row, rIdx, rArr) => {
                      const bBottom = rIdx === rArr.length - 1 ? '1.25px solid #000' : '1px solid #000';
                      return `
                        <tr>
                          <td style="border-right:1px solid #000;border-bottom:${bBottom};padding:5px 4px;text-align:center;vertical-align:top;box-sizing:border-box">${row.no}</td>
                          <td style="border-right:1px solid #000;border-bottom:${bBottom};padding:5px 8px;text-align:left;vertical-align:top;line-height:1.35;word-break:break-word;box-sizing:border-box">${formatForeignTermsHtml(row.nama)}</td>
                          <td style="border-right:1.25px solid #000;border-bottom:${bBottom};padding:5px 8px;text-align:justify;vertical-align:top;line-height:1.35;word-break:break-word;box-sizing:border-box">${formatForeignTermsHtml(row.kegunaan)}</td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            `;
          }
        } else if (s.type === 'list') {
          contentHtml += `<div class="report-list" style="margin:0 0 8px;">`;
          (s.content || []).forEach((item, idx) => {
            const hasNum = /^\d+[\.\)]\s*/.test(String(item).trim());
            const displayItem = hasNum ? item : `${idx + 1}. ${item}`;
            contentHtml += `<p style="margin:0 0 3px;padding-left:1.5rem;text-indent:-1.5rem;text-align:justify;line-height:1.5">${formatForeignTermsHtml(displayItem)}</p>`;
          });
          contentHtml += `</div>`;
        } else if (s.type === 'list_bullet') {
          contentHtml += `<div class="report-bullet-list" style="margin:0 0 8px;">`;
          (s.items || []).forEach(item => {
            contentHtml += `<p style="margin:0 0 3px;padding-left:1.5rem;text-indent:-1.1rem;text-align:justify;line-height:1.5">&bull;&nbsp;&nbsp;${formatForeignTermsHtml(item)}</p>`;
          });
          contentHtml += `</div>`;
        } else if (s.type === 'sub_numbered') {
          contentHtml += `<div class="report-sub-numbered" style="margin:0 0 8px;">`;
          (s.items || []).forEach(item => {
            contentHtml += `<p style="margin:0 0 3px;padding-left:1.5rem;text-indent:-1.5rem;text-align:justify;line-height:1.5"><strong>${item.no}</strong> ${item.text}</p>`;
          });
          contentHtml += `</div>`;
        } else if (s.type === 'tatatertib') {
          if (s.intro) contentHtml += `<p class="report-para" style="margin:0 0 6px;text-indent:1.25cm;text-align:justify;line-height:1.5">${s.intro}</p>`;
          if (s.rules) {
            contentHtml += `<div class="report-list" style="margin:0 0 6px;">`;
            s.rules.forEach(r => {
              contentHtml += `<p style="margin:0 0 3px;padding-left:1.5rem;text-indent:-1.5rem;text-align:justify;line-height:1.5">${r}</p>`;
            });
            contentHtml += `</div>`;
          }
          if (s.jamKerja) {
            contentHtml += `<p class="report-para" style="margin:4px 0 8px;text-indent:1.25cm;text-align:justify;line-height:1.5"><strong>Jam Kerja Operasional:</strong> ${s.jamKerja}</p>`;
          }
        } else if (s.type === 'activities_block') {
          if (s.intro) contentHtml += `<p class="report-para" style="margin:0 0 8px;text-indent:1.25cm;text-align:justify;line-height:1.5">${s.intro}</p>`;
          const activities = s.activities || [];
          if (activities.length === 0) {
            contentHtml += `<p style="color:#666;font-style:italic;text-indent:1.25cm">Data kegiatan belum diisi.</p>`;
          } else {
            activities.forEach(act => {
              contentHtml += `
                <div class="report-activity-item" style="margin:10px 0 14px;padding:12px 14px;border:1px solid #cbd5e1;border-radius:4px;background:#fafbfc;page-break-inside:avoid;break-inside:avoid;">
                  <p class="report-activity-title" style="margin:0 0 4px;font-weight:bold;font-size:12pt;line-height:1.4;text-align:left;text-indent:0">3.1.${act.no} ${act.nama}</p>
                  <p style="margin:0 0 6px;font-size:10.5pt;color:#334155;line-height:1.4;text-align:left;text-indent:0"><strong>Tanggal:</strong> ${act.tanggal}${(act.alat && String(act.alat).trim() && String(act.alat).trim() !== '-') ? ` &nbsp;|&nbsp; <strong>${['AKL', 'MPLB', 'UMUM'].includes(ctx.deptCategory) ? 'Perangkat / Dokumen' : 'Alat/Bahan'}:</strong> ${formatForeignTermsHtml(act.alat)}` : ''}</p>
                  <p style="margin:4px 0 6px;text-indent:1.25cm;text-align:justify;line-height:1.5">${act.deskripsi}</p>
                  <p style="margin:6px 0 2px;font-weight:bold;font-size:11.5pt;line-height:1.4;text-align:left;text-indent:0">Langkah Kerja:</p>
                  <ol style="margin:0 0 6px;padding-left:1.5rem;line-height:1.45">
                    ${(act.langkah || []).map(l => `<li style="margin-bottom:2px;text-align:justify">${l}</li>`).join('')}
                  </ol>
                  <p style="margin:4px 0;line-height:1.5;text-align:justify;text-indent:0"><strong>Hasil:</strong> ${act.hasil}</p>
                  <p style="margin:4px 0;line-height:1.5;text-align:justify;text-indent:0"><strong>Kendala &amp; Solusi:</strong> ${act.kendala} (Solusi: ${act.solusi})</p>
                  ${(act.technicalAnswers && Object.keys(act.technicalAnswers).length > 0) ? `
                    <div style="margin:8px 0;padding:8px 12px;background:#f1f5f9;border-left:3px solid #475569;font-size:10.5pt;line-height:1.4">
                      <strong style="color:#0f172a;display:block;margin-bottom:3px">Parameter &amp; Spesifikasi Teknis:</strong>
                      ${Object.entries(act.technicalAnswers).map(([k, v]) => `<div style="margin-bottom:2px">&bull; <strong>${k}:</strong> ${v}</div>`).join('')}
                    </div>
                  ` : ''}
                  ${(act.photos || []).length > 0 ? `
                    <p style="margin:6px 0 0;font-size:10.5pt;font-style:italic;color:#334155;text-align:left;text-indent:0;line-height:1.4">
                      (Dokumentasi foto kegiatan ini terlampir pada bagian <strong>Lampiran B — Foto Kegiatan</strong>.)
                    </p>` : ''}
                </div>
              `;
            });
          }
        } else if (s.type === 'table_kompetensi') {
          if (s.intro) contentHtml += `<p class="report-para" style="margin:0 0 8px;text-indent:1.25cm;text-align:justify;line-height:1.5">${s.intro}</p>`;
          contentHtml += `
            <div class="report-table-box" style="margin:10px 0 14px;page-break-inside:avoid;break-inside:avoid;width:100%;box-sizing:border-box">
              <p class="report-table-caption" style="text-align:center;font-weight:bold;font-size:11pt;margin:0 0 6px;line-height:1.35;font-family:'Times New Roman',Times,serif;text-indent:0">Tabel 4.1. Keterkaitan Kegiatan PKL Dengan Kompetensi Keahlian</p>
              <table class="report-table" style="width:100%;table-layout:fixed;border-collapse:collapse;border-spacing:0;border:1.5px solid #000;font-size:10.5pt;font-family:'Times New Roman',Times,serif;line-height:1.35;box-sizing:border-box;margin:0">
                <colgroup>
                  <col style="width:8%">
                  <col style="width:62%">
                  <col style="width:15%">
                  <col style="width:15%">
                </colgroup>
                <thead>
                  <tr style="background:#f1f5f9">
                    <th rowspan="2" style="border-right:1px solid #000;border-bottom:1.25px solid #000;padding:6px 4px;text-align:center;font-weight:bold;vertical-align:middle;box-sizing:border-box">NO.</th>
                    <th rowspan="2" style="border-right:1px solid #000;border-bottom:1.25px solid #000;padding:6px 8px;text-align:center;font-weight:bold;vertical-align:middle;box-sizing:border-box">ELEMEN</th>
                    <th colspan="2" style="border-right:1.25px solid #000;border-bottom:1px solid #000;padding:5px 4px;text-align:center;font-weight:bold;vertical-align:middle;box-sizing:border-box">KETERLAKSANAAN DI DU/DI</th>
                  </tr>
                  <tr style="background:#f1f5f9">
                    <th style="border-right:1px solid #000;border-bottom:1.25px solid #000;padding:4px 4px;text-align:center;font-weight:bold;vertical-align:middle;box-sizing:border-box">YA</th>
                    <th style="border-right:1.25px solid #000;border-bottom:1.25px solid #000;padding:4px 4px;text-align:center;font-weight:bold;vertical-align:middle;box-sizing:border-box">TIDAK</th>
                  </tr>
                </thead>
                <tbody>
                  ${(s.table || []).map((row, rIdx, rArr) => {
                    const isLastRow = (rIdx === rArr.length - 1);
                    const bBottom = isLastRow ? '1.25px solid #000' : '1px solid #000';
                    return `
                      <tr>
                        <td style="border-right:1px solid #000;border-bottom:${bBottom};padding:5px 4px;text-align:center;vertical-align:middle;box-sizing:border-box">${row.no}</td>
                        <td style="border-right:1px solid #000;border-bottom:${bBottom};padding:5px 8px;text-align:left;vertical-align:middle;line-height:1.35;word-break:break-word;box-sizing:border-box">${row.elemen}</td>
                        <td style="border-right:1px solid #000;border-bottom:${bBottom};padding:5px 4px;text-align:center;vertical-align:middle;font-weight:bold;box-sizing:border-box">${row.ya ? '✓' : ''}</td>
                        <td style="border-right:1.25px solid #000;border-bottom:${bBottom};padding:5px 4px;text-align:center;vertical-align:middle;box-sizing:border-box">${row.tidak || ''}</td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `;
        } else if (s.type === 'table_sinkronisasi') {
          if (s.intro) contentHtml += `<p class="report-para" style="margin:0 0 8px;text-indent:1.25cm;text-align:justify;line-height:1.5">${s.intro}</p>`;
          contentHtml += `
            <div class="report-table-box" style="margin:10px 0 14px;page-break-inside:avoid;break-inside:avoid;width:100%;box-sizing:border-box">
              <p class="report-table-caption" style="text-align:center;font-weight:bold;font-size:11pt;margin:0 0 6px;line-height:1.35;font-family:'Times New Roman',Times,serif;text-indent:0">Tabel 4.2. Sinkronisasi Kebutuhan Industri Terhadap Lulusan / Alumni</p>
              <table class="report-table" style="width:100%;table-layout:fixed;border-collapse:collapse;border-spacing:0;border:1.5px solid #000;font-size:10.5pt;font-family:'Times New Roman',Times,serif;line-height:1.35;box-sizing:border-box;margin:0">
                <colgroup>
                  <col style="width:8%">
                  <col style="width:42%">
                  <col style="width:50%">
                </colgroup>
                <thead>
                  <tr style="background:#f1f5f9">
                    <th style="border-right:1px solid #000;border-bottom:1.25px solid #000;padding:6px 4px;text-align:center;font-weight:bold;vertical-align:middle;box-sizing:border-box">NO.</th>
                    <th style="border-right:1px solid #000;border-bottom:1.25px solid #000;padding:6px 8px;text-align:center;font-weight:bold;vertical-align:middle;box-sizing:border-box">PERTANYAAN</th>
                    <th style="border-right:1.25px solid #000;border-bottom:1.25px solid #000;padding:6px 8px;text-align:center;font-weight:bold;vertical-align:middle;box-sizing:border-box">JAWABAN</th>
                  </tr>
                </thead>
                <tbody>
                  ${(s.table || []).map((row, rIdx, rArr) => {
                    const isLastRow = (rIdx === rArr.length - 1);
                    const bBottom = isLastRow ? '1.25px solid #000' : '1px solid #000';
                    return `
                      <tr>
                        <td style="border-right:1px solid #000;border-bottom:${bBottom};padding:5px 4px;text-align:center;vertical-align:top;box-sizing:border-box">${row.no}</td>
                        <td style="border-right:1px solid #000;border-bottom:${bBottom};padding:5px 8px;text-align:left;vertical-align:top;line-height:1.35;word-break:break-word;box-sizing:border-box">${row.pertanyaan}</td>
                        <td style="border-right:1.25px solid #000;border-bottom:${bBottom};padding:5px 8px;text-align:justify;vertical-align:top;line-height:1.35;word-break:break-word;box-sizing:border-box">${row.jawaban}</td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `;
        }
      });

      contentHtml += `</div>`;
      return contentHtml;
    }

    // 7. DAFTAR PUSTAKA (Fallback)
    if (sectionKey === 'daftarpustaka' && report.daftarpustaka) {
      const dp = report.daftarpustaka;
      return `
      <div style="${pageStyle}">
        <h2 style="text-align:center;font-size:14pt;font-weight:bold;margin:0 0 18px;line-height:1.35;color:#000">${dp.title}</h2>
        ${(dp.entries || []).map(e => `
          <p style="margin:0 0 8px;padding-left:1.25cm;text-indent:-1.25cm;text-align:justify;line-height:1.5">${e}</p>
        `).join('')}
      </div>
      `;
    }

    // 8. LAMPIRAN
    if (sectionKey === 'lampiran') {
      const lp = report.lampiran;

      // Build Lampiran B HTML: rapi & seragam antara foto landscape, portrait (9:16), maupun square (1:1)
      function buildLampiranBHtml(sec) {
        function photoCard(p, compact) {
          const boxH = compact ? '185px' : '255px';
          return `<div class="lampiran-foto-card" style="page-break-inside:avoid;break-inside:avoid;text-align:center;background:#fff;border:1px solid #94a3b8;border-radius:4px;padding:8px 10px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;height:100%;">
            <div style="display:flex;align-items:center;justify-content:center;height:${boxH};width:100%;background:#f8fafc;border:1px solid #e2e8f0;border-radius:2px;overflow:hidden;box-sizing:border-box;">
              <img src="${p.data}" alt="${p.caption}" style="max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;display:block;margin:0 auto">
            </div>
            <p style="font-size:9.5pt;font-family:'Times New Roman',Times,serif;font-style:italic;margin:6px 0 0;color:#000;line-height:1.3;text-align:center;text-indent:0">
              <strong>Foto Lampiran ${p.num}.</strong> ${p.caption}
            </p>
          </div>`;
        }

        function renderPhotoRows(photos) {
          if (!photos || photos.length === 0) return '';
          if (photos.length === 1) {
            return `<div class="lampiran-photo-row" style="page-break-inside:avoid;break-inside:avoid;width:78%;margin:0 auto 14px;">
              ${photoCard(photos[0], false)}
            </div>`;
          }
          const rows = [];
          for (let i = 0; i < photos.length; i += 2) {
            const pair = photos.slice(i, i + 2);
            if (pair.length === 2) {
              rows.push(`<div class="lampiran-photo-row" style="page-break-inside:avoid;break-inside:avoid;display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:0 0 14px;width:100%;box-sizing:border-box;align-items:stretch;">
                ${photoCard(pair[0], true)}
                ${photoCard(pair[1], true)}
              </div>`);
            } else {
              rows.push(`<div class="lampiran-photo-row" style="page-break-inside:avoid;break-inside:avoid;width:62%;margin:0 auto 14px;">
                ${photoCard(pair[0], true)}
              </div>`);
            }
          }
          return rows.join('');
        }

        const hasGroups = sec.activityGroups && sec.activityGroups.length > 0;
        const hasFlat = sec.photos && sec.photos.length > 0;

        if (!hasGroups && !hasFlat) {
          return `<div style="margin:6px 0 12px;padding:10px 14px;border:1px dashed #94a3b8;border-radius:4px;text-align:center;font-size:10.5pt;font-style:italic;color:#475569;text-indent:0;">
            (Belum ada foto dokumentasi kegiatan yang diunggah. Foto yang Anda unggah akan otomatis tersusun rapi di sini.)
          </div>`;
        }

        if (!hasGroups) {
          return renderPhotoRows(sec.photos);
        }

        return sec.activityGroups.map((grp, grpIdx) => {
          return `
            <div class="lampiran-group-block">
              <p style="font-size:11pt;font-weight:bold;font-family:'Times New Roman',Times,serif;color:#0f172a;margin:10px 0 8px;padding-bottom:3px;border-bottom:1px solid #64748b;text-indent:0;page-break-after:avoid;break-after:avoid;">
                ${grpIdx + 1}. ${grp.actName}${grp.tanggal ? ` &mdash; <em style="font-weight:normal">${grp.tanggal}</em>` : ''}
              </p>
              ${renderPhotoRows(grp.photos)}
            </div>`;
        }).join('');
      }

      return `
      <div style="${pageStyle}">
        <h2 style="text-align:center;font-size:14pt;font-weight:bold;margin:0 0 18px;line-height:1.35;color:#000">${lp.title}</h2>
        
        ${(lp.sections || []).map(s => `
          <div class="report-lampiran-section" style="margin-bottom:16px;">
            <p class="report-subheading" style="font-weight:bold;font-size:12pt;margin:12px 0 4px;line-height:1.5;text-align:left;text-indent:0"><strong>${s.label}</strong> ${s.title}</p>
            <p class="report-para" style="margin:0 0 10px;text-indent:1.25cm;text-align:justify;line-height:1.5">${s.description || ''}</p>
            ${s.label === 'B.' ? buildLampiranBHtml(s) : ''}
          </div>
        `).join('')}
      </div>
      `;
    }

    return '<p style="color:#888">Bagian laporan tidak dikenali.</p>';
  }

  // ==================== WATERMARK HELPER ====================
  function addWatermark(element, text = 'JokiLaporan.id — Versi Gratis') {
    if (!element) return;
    const existing = element.querySelector('.pdf-watermark');
    if (existing) existing.remove();

    const wm = document.createElement('div');
    wm.className = 'pdf-watermark';
    wm.textContent = text;
    wm.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) rotate(-45deg);
      font-size: 3rem;
      font-weight: 900;
      color: rgba(124, 58, 237, 0.08);
      white-space: nowrap;
      pointer-events: none;
      z-index: 10;
      user-select: none;
    `;
    element.style.position = 'relative';
    element.appendChild(wm);
  }

  // ==================== DOCX GENERATOR ====================
  async function generateDocx(report) {
    let docxLib = typeof docx !== 'undefined' ? docx : null;
    if (!docxLib && typeof require !== 'undefined') {
      try { docxLib = require('docx'); } catch (e) {}
    }
    if (!docxLib && typeof window !== 'undefined' && window.docx) {
      docxLib = window.docx;
    }
    if (!docxLib) {
      throw new Error('Pustaka docx.js belum dimuat. Pastikan koneksi internet stabil.');
    }

    const {
      Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
      PageBreak, ImageRun, Table, TableRow, TableCell, WidthType, BorderStyle,
      Footer, PageNumber, Tab, TabStopType, LeaderType, TabStopPosition
    } = docxLib;

    const numFormat = docxLib.NumberFormat || docxLib.PageNumberFormat || {
      LOWER_ROMAN: 'lowerRoman',
      DECIMAL: 'decimal'
    };

    const ctx = report.ctx || {};
    const cfg = report.config || resolveConfig(report.data?.templateId);

    // A4 portrait dimensions in DXA (210mm x 297mm)
    const A4_WIDTH_DXA = 11906;
    const A4_HEIGHT_DXA = 16838;
    const contentWidthDxa = A4_WIDTH_DXA - cfg.margins.left - cfg.margins.right;
    const tocTabPosition = contentWidthDxa;

    // Regex istilah asing PUEBI untuk DOCX (selaras dengan HTML preview)
    const DOCX_FOREIGN_RE = /\b(hard skills|soft skills|front office|housekeeping|making bed|stripping linen|vacuum cleaner|room checklist|room amenities|color grading|motion graphics?|digital imaging|company profile|cutting technique|mise en place|fusion splicer|fiber cleaver|protection sleeve|access point|ip address|dhcp server|firewall filtering|cooling pad|power supply|bnc connector|troubleshooting|maintenance|spreadsheet|monitoring|debugging|briefing|jobdesk|software|hardware|service|setting|router|crimping|printer|scanner|flashdisk|keyboard|mouse|remote|laptop|online|offline|browser|website|backup|upload|download|update|layout|banner|brosur|poster|branding|logo|pastry|bakery|plating|laundry|banquet|amenities|trolley|buffet|check-in|check-out)\b/gi;

    // Helper: Standard Body TextRun
    function textBody(text, opts = {}) {
      return new TextRun({
        text: text,
        font: cfg.font,
        size: opts.size || cfg.bodySize,
        bold: opts.bold || false,
        italics: opts.italics || false,
        underline: opts.underline || undefined,
        color: opts.color || '000000',
        ...opts
      });
    }

    // Helper: pecah teks menjadi array TextRun dengan istilah asing otomatis italic
    function runsWithItalics(rawText, opts = {}) {
      const cleaned = String(rawText || '').replace(/\s+([,.;:!?])/g, '$1');
      if (opts.italics) return [textBody(cleaned, opts)];
      const runs = [];
      let lastIndex = 0;
      DOCX_FOREIGN_RE.lastIndex = 0;
      let m;
      while ((m = DOCX_FOREIGN_RE.exec(cleaned)) !== null) {
        if (m.index > lastIndex) {
          runs.push(textBody(cleaned.slice(lastIndex, m.index), opts));
        }
        runs.push(textBody(m[0], { ...opts, italics: true }));
        lastIndex = m.index + m[0].length;
      }
      if (lastIndex < cleaned.length) {
        runs.push(textBody(cleaned.slice(lastIndex), opts));
      }
      return runs.length ? runs : [textBody(cleaned, opts)];
    }

    // Helper: Paragraph with dynamic line spacing & justified
    function paraBody(textOrRuns, opts = {}) {
      const children = Array.isArray(textOrRuns)
        ? textOrRuns
        : runsWithItalics(textOrRuns, opts.runOpts);

      return new Paragraph({
        children,
        alignment: opts.alignment || AlignmentType.JUSTIFIED,
        spacing: {
          line: opts.line || cfg.lineSpacing,
          lineRule: 'auto',
          before: opts.spacingBefore || 0,
          after: opts.spacingAfter !== undefined ? opts.spacingAfter : cfg.paragraphSpacingAfter
        },
        indent: opts.indent !== undefined ? opts.indent : { firstLine: cfg.firstLineIndent },
        ...opts.extra
      });
    }

    // Helper: Chapter Heading (BAB X) — selalu hitam pekat (tidak biru di Word)
    function chapterHeading(chapterTitle, subTitle) {
      return [
        new Paragraph({
          children: [new TextRun({ text: chapterTitle, bold: true, size: cfg.titleSize, font: cfg.font, color: '000000' })],
          alignment: AlignmentType.CENTER,
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 0, after: 120 },
          pageBreakBefore: true
        }),
        new Paragraph({
          children: [new TextRun({ text: subTitle, bold: true, size: cfg.titleSize, font: cfg.font, color: '000000' })],
          alignment: AlignmentType.CENTER,
          spacing: { before: 0, after: 360 }
        })
      ];
    }

    // Helper: Sub-chapter Heading (A. Title)
    function subHeading(label, title) {
      return new Paragraph({
        keepWithNext: true,
        children: [
          new TextRun({ text: `${label} `, bold: true, size: cfg.bodySize, font: cfg.font, color: '000000' }),
          new TextRun({ text: title, bold: true, size: cfg.bodySize, font: cfg.font, color: '000000' })
        ],
        spacing: { before: cfg.headingSpacingBefore, after: cfg.headingSpacingAfter }
      });
    }

    // -------------------------------------------------------------
    // SECTION 1: COVER PAGE (Full-page balanced A4 layout matching Preview/PDF)
    // -------------------------------------------------------------
    const coverChildren = [];

    // Title Block
    coverChildren.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 90, line: 300, lineRule: 'auto' },
      children: [new TextRun({ text: (report.cover.title1 || '').toUpperCase(), bold: true, size: cfg.titleSize, font: cfg.font, color: '000000' })]
    }));
    coverChildren.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 90, line: 300, lineRule: 'auto' },
      children: [new TextRun({ text: (report.cover.title2 || '').toUpperCase(), bold: true, size: cfg.titleSize, font: cfg.font, color: '000000' })]
    }));
    coverChildren.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 120, line: 300, lineRule: 'auto' },
      children: [new TextRun({ text: (report.cover.title3 || '').toUpperCase(), bold: true, size: 26, font: cfg.font, color: '000000' })]
    }));
    // Subtitle: TAHUN PELAJARAN
    if (report.cover.subtitle) {
      coverChildren.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 60, after: 140, line: 300, lineRule: 'auto' },
        children: [new TextRun({ text: report.cover.subtitle, bold: true, size: cfg.bodySize, font: cfg.font, color: '000000' })]
      }));
    }
    // Maksud: split newline explicitly so Word renders two centered lines just like Preview/PDF
    if (report.cover.maksud) {
      const maksudLines = String(report.cover.maksud).split('\n').filter(Boolean);
      maksudLines.forEach((line, idx) => {
        coverChildren.push(new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 0, after: idx === maksudLines.length - 1 ? 0 : 40, line: 280, lineRule: 'auto' },
          children: [new TextRun({ text: line.trim(), italics: true, size: 21, font: cfg.font, color: '000000' })]
        }));
      });
    }

    // Logo Resolution (fetch in browser / readFileSync in Node / base64)
    let logoUint8 = null;
    if (report.cover.logo) {
      if (typeof window !== 'undefined' && (report.cover.logo.startsWith('assets/') || report.cover.logo.startsWith('/') || report.cover.logo.startsWith('http'))) {
        try {
          const resp = await fetch(report.cover.logo);
          const buf = await resp.arrayBuffer();
          logoUint8 = new Uint8Array(buf);
        } catch (e) {
          try {
            const fallbackResp = await fetch('assets/LOGO-SMKN-1-PRACI-822x1024.png');
            const fallbackBuf = await fallbackResp.arrayBuffer();
            logoUint8 = new Uint8Array(fallbackBuf);
          } catch (e2) {
            console.warn('[GENERATOR] Failed to fetch logo via HTTP:', e);
          }
        }
      }
      if (!logoUint8 && typeof require !== 'undefined') {
        try {
          const fs = require('fs');
          const path = require('path');
          let p = path.resolve(__dirname, '..', report.cover.logo);
          if (!fs.existsSync(p)) {
            p = path.resolve(__dirname, '..', 'assets', 'LOGO-SMKN-1-PRACI-822x1024.png');
          }
          if (fs.existsSync(p)) {
            logoUint8 = fs.readFileSync(p);
          }
        } catch (e) {}
      }
      if (!logoUint8 && report.cover.logo.includes(',')) {
        logoUint8 = base64ToUint8Array(report.cover.logo);
      }
    }

    const isTightVertical = (cfg.margins.top + cfg.margins.bottom) > 2800;
    const logoGap = isTightVertical ? 650 : 1200;
    const logoW = isTightVertical ? 160 : 185;
    const logoH = isTightVertical ? 198 : 228;
    const footerGap = isTightVertical ? 950 : 1800;

    if (logoUint8) {
      coverChildren.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: logoGap, after: logoGap }, // Otomatis penuh 1 halaman A4 (3-2-2-2 maupun 4-4-3-3)
        children: [
          new ImageRun({
            data: logoUint8,
            transformation: { width: logoW, height: logoH }
          })
        ]
      }));
    } else {
      coverChildren.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: logoGap + 200, after: logoGap + 200 },
        children: [new TextRun({ text: '[LOGO SEKOLAH]', italics: true, color: '888888', size: cfg.bodySize, font: cfg.font })]
      }));
    }

    // Student Info Block — use report.cover.studentData (matches HTML preview exactly)
    const coverStudentData = (report.cover.studentData && report.cover.studentData.length > 0)
      ? report.cover.studentData
      : [
          { label: 'NAMA', value: ctx.namaSiswa ? ctx.namaSiswa.toUpperCase() : '.................................' },
          { label: 'NIS / NISN', value: ctx.nis || '.................................' },
          { label: 'KELAS', value: ctx.kelas ? ctx.kelas.toUpperCase() : '.................................' },
          { label: 'KOMPETENSI KEAHLIAN', value: (ctx.jurusan || 'PROGRAM KEAHLIAN').toUpperCase() }
        ];

    const coverTblWidth = Math.round(contentWidthDxa * 0.86);
    const cW1 = Math.round(coverTblWidth * 0.42);
    const cW2 = Math.round(coverTblWidth * 0.05);
    const cW3 = coverTblWidth - cW1 - cW2;

    const studentRows = [
      new TableRow({
        children: [
          new TableCell({
            width: { size: coverTblWidth, type: WidthType.DXA },
            columnSpan: 3,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 0, after: 180 },
                children: [new TextRun({ text: 'Disusun oleh :', bold: true, font: cfg.font, size: cfg.bodySize, color: '000000' })]
              })
            ]
          })
        ]
      }),
      ...coverStudentData.map(row => new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: cW1, type: WidthType.DXA },
            children: [
              new Paragraph({
                spacing: { before: 40, after: 70, line: 280, lineRule: 'auto' },
                children: [new TextRun({ text: row.label, bold: true, font: cfg.font, size: cfg.bodySize, color: '000000' })]
              })
            ]
          }),
          new TableCell({
            width: { size: cW2, type: WidthType.DXA },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 40, after: 70, line: 280, lineRule: 'auto' },
                children: [new TextRun({ text: ':', bold: true, font: cfg.font, size: cfg.bodySize, color: '000000' })]
              })
            ]
          }),
          new TableCell({
            width: { size: cW3, type: WidthType.DXA },
            children: [
              new Paragraph({
                spacing: { before: 40, after: 70, line: 280, lineRule: 'auto' },
                children: [new TextRun({ text: row.value, font: cfg.font, size: cfg.bodySize, color: '000000' })]
              })
            ]
          })
        ]
      }))
    ];

    const studentCoverTable = new Table({
      width: { size: coverTblWidth, type: WidthType.DXA },
      columnWidths: [cW1, cW2, cW3],
      alignment: AlignmentType.CENTER,
      borders: {
        top: { style: BorderStyle.NONE },
        bottom: { style: BorderStyle.NONE },
        left: { style: BorderStyle.NONE },
        right: { style: BorderStyle.NONE },
        insideHorizontal: { style: BorderStyle.NONE },
        insideVertical: { style: BorderStyle.NONE }
      },
      rows: studentRows
    });
    coverChildren.push(studentCoverTable);

    // Footer Block — menempel seimbang di bagian bawah A4 tanpa meluap ke halaman 2
    coverChildren.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: footerGap, after: 70, line: 280, lineRule: 'auto' },
      children: [new TextRun({ text: (report.cover.institution.department || '').toUpperCase(), bold: true, size: cfg.bodySize, font: cfg.font, color: '000000' })]
    }));
    coverChildren.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 60, line: 280, lineRule: 'auto' },
      children: [new TextRun({ text: (report.cover.institution.school || '').toUpperCase(), bold: true, size: cfg.titleSize, font: cfg.font, color: '000000' })]
    }));
    coverChildren.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 140, line: 280, lineRule: 'auto' },
      children: [new TextRun({ text: (report.cover.institution.city || '').toUpperCase(), bold: true, size: cfg.bodySize, font: cfg.font, color: '000000' })]
    }));
    coverChildren.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 0, line: 280, lineRule: 'auto' },
      children: [new TextRun({ text: `${report.cover.institution.year}`, bold: true, size: cfg.bodySize, font: cfg.font, color: '000000' })]
    }));

    // -------------------------------------------------------------
    // SECTION 2: FRONT MATTER (Lembar Pengesahan, Kata Pengantar, Daftar Isi, Daftar Gambar)
    // Page numbering: Roman lower (ii, iii, iv...), bottom center
    // -------------------------------------------------------------
    const frontChildren = [];

    // LEMBAR PENGESAHAN (selaras dengan HTML preview)
    const pData = report.pengesahan || {};
    if (pData.year) {
      frontChildren.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 60 },
        children: [new TextRun({ text: pData.year, bold: true, size: cfg.bodySize, font: cfg.font, color: '000000' })]
      }));
    }
    frontChildren.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 60 },
      children: [new TextRun({ text: pData.title || 'LEMBAR PENGESAHAN', bold: true, size: cfg.titleSize, font: cfg.font, color: '000000' })]
    }));
    frontChildren.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 280 },
      children: [new TextRun({ text: pData.subtitle || 'LAPORAN PRAKTIK KERJA LAPANGAN', bold: true, size: cfg.bodySize, font: cfg.font, color: '000000' })]
    }));

    // Student Info Table on Pengesahan (Clean 3-column table, matches Preview)
    const pengesahanData = (report.pengesahan && report.pengesahan.studentData && report.pengesahan.studentData.length > 0)
      ? report.pengesahan.studentData
      : [
          { label: 'Nama Siswa', value: ctx.namaSiswa || '' },
          { label: 'Nomor Induk Siswa (NIS)', value: ctx.nis || '' },
          { label: 'Kelas', value: ctx.kelas || '' },
          { label: 'Kompetensi Keahlian', value: ctx.jurusan || '' },
          { label: 'Tempat / Industri PKL', value: ctx.namaPerusahaan || '' },
          { label: 'Waktu Pelaksanaan', value: `${ctx.tanggalMulai || ''} s.d. ${ctx.tanggalSelesai || ''}` },
          { label: 'Judul Laporan', value: ctx.namaPerusahaan ? `Laporan Praktik Kerja Lapangan di ${ctx.namaPerusahaan}` : 'Laporan Praktik Kerja Lapangan' }
        ];

    // Student Info Table on Pengesahan (explicit DXA full width — never shrinks in Word/WPS)
    const pCol1 = Math.round(contentWidthDxa * 0.34);
    const pCol2 = Math.round(contentWidthDxa * 0.04);
    const pCol3 = contentWidthDxa - pCol1 - pCol2;
    const pengesahanStudentTable = new Table({
      width: { size: contentWidthDxa, type: WidthType.DXA },
      borders: {
        top: { style: BorderStyle.NONE },
        bottom: { style: BorderStyle.NONE },
        left: { style: BorderStyle.NONE },
        right: { style: BorderStyle.NONE },
        insideHorizontal: { style: BorderStyle.NONE },
        insideVertical: { style: BorderStyle.NONE }
      },
      rows: pengesahanData.map(item => new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: pCol1, type: WidthType.DXA },
            margins: { top: 60, bottom: 60, left: 0, right: 60 },
            children: [new Paragraph({ spacing: { before: 0, after: 0, line: 300, lineRule: 'auto' }, children: [textBody(item.label, { font: cfg.font, size: cfg.bodySize })] })]
          }),
          new TableCell({
            width: { size: pCol2, type: WidthType.DXA },
            margins: { top: 60, bottom: 60, left: 0, right: 0 },
            children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0, line: 300, lineRule: 'auto' }, children: [textBody(':', { bold: true })] })]
          }),
          new TableCell({
            width: { size: pCol3, type: WidthType.DXA },
            margins: { top: 60, bottom: 60, left: 60, right: 0 },
            borders: {
              bottom: { style: BorderStyle.DOTTED, size: 4, color: '94A3B8' }
            },
            children: [new Paragraph({ spacing: { before: 0, after: 0, line: 300, lineRule: 'auto' }, children: [textBody(item.value || '-', { font: cfg.font, size: cfg.bodySize })] })]
          })
        ]
      }))
    });
    frontChildren.push(pengesahanStudentTable);

    const pengesahanStmt = (report.pengesahan && report.pengesahan.statement)
      ? report.pengesahan.statement
      : 'Laporan Praktik Kerja Lapangan ini telah diperiksa, disetujui, dan disahkan oleh Tim Pembimbing serta Pihak Sekolah pada:';
    frontChildren.push(new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 320, after: 120, line: 340, lineRule: 'auto' },
      children: [textBody(pengesahanStmt)]
    }));

    if (report.pengesahan && report.pengesahan.dateStatement) {
      report.pengesahan.dateStatement.split('\n').filter(Boolean).forEach(line => {
        frontChildren.push(new Paragraph({
          spacing: { before: 20, after: 40, line: 320, lineRule: 'auto' },
          children: [textBody(line, { font: cfg.font, size: cfg.bodySize })]
        }));
      });
    }

    // Signatures 2 columns Table (explicit DXA full width & aligned role titles)
    const sigHalf = Math.floor(contentWidthDxa / 2);
    const signatureTable = new Table({
      width: { size: contentWidthDxa, type: WidthType.DXA },
      borders: {
        top: { style: BorderStyle.NONE },
        bottom: { style: BorderStyle.NONE },
        left: { style: BorderStyle.NONE },
        right: { style: BorderStyle.NONE },
        insideHorizontal: { style: BorderStyle.NONE },
        insideVertical: { style: BorderStyle.NONE }
      },
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: sigHalf, type: WidthType.DXA },
              margins: { top: 280, bottom: 120, left: 0, right: 160 },
              children: [
                new Paragraph({ spacing: { before: 0, after: 20, line: 280, lineRule: 'auto' }, children: [textBody(' ')] }),
                new Paragraph({ spacing: { before: 0, after: 960, line: 280, lineRule: 'auto' }, children: [textBody('Ketua Konsentrasi Keahlian,', { bold: true })] }),
                new Paragraph({
                  spacing: { before: 0, after: 40 },
                  children: [
                    textBody(ctx.ketuaJurusan || '( .................................................. )', { bold: true, underline: {} })
                  ]
                }),
                new Paragraph({ children: [textBody(`NIP. ${ctx.nipKetuaJurusan || '....................................'}`)] })
              ]
            }),
            new TableCell({
              width: { size: contentWidthDxa - sigHalf, type: WidthType.DXA },
              margins: { top: 280, bottom: 120, left: 160, right: 0 },
              children: [
                new Paragraph({ spacing: { before: 0, after: 20, line: 280, lineRule: 'auto' }, children: [textBody(`${ctx.kota || ''}, ${ctx.tanggalSelesai || ''}`)] }),
                new Paragraph({ spacing: { before: 0, after: 960, line: 280, lineRule: 'auto' }, children: [textBody('Pembimbing PKL,', { bold: true })] }),
                new Paragraph({
                  spacing: { before: 0, after: 40 },
                  children: [
                    textBody(ctx.namaPembimbing || ctx.guruPembimbing || '( .................................................. )', { bold: true, underline: {} })
                  ]
                }),
                new Paragraph({ children: [textBody(`NIP. ${ctx.nipGuruPembimbing || '....................................'}`)] })
              ]
            })
          ]
        })
      ]
    });
    frontChildren.push(signatureTable);

    // Approval Center (Kepala Sekolah) — ruang tanda tangan lega & seimbang
    frontChildren.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 420, after: 40, line: 280, lineRule: 'auto' },
      children: [textBody('Mengesahkan,')]
    }));
    frontChildren.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 980, line: 280, lineRule: 'auto' },
      children: [textBody(`Kepala ${ctx.sekolah}`, { bold: true })]
    }));
    frontChildren.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [textBody(ctx.kepalaSekolah, { bold: true, underline: {} })]
    }));
    frontChildren.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [textBody(`NIP. ${ctx.nipKepalaSekolah}`)]
    }));

    // KATA PENGANTAR (Page break before)
    frontChildren.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 200 },
      pageBreakBefore: true,
      children: [new TextRun({ text: 'KATA PENGANTAR', bold: true, size: cfg.titleSize, font: cfg.font })]
    }));
    frontChildren.push(paraBody(report.katapengantar.paragraph1, { line: 300, spacingAfter: 80 }));
    frontChildren.push(paraBody(report.katapengantar.paragraph2, { line: 300, spacingAfter: 80 }));

    report.katapengantar.acknowledgements.forEach(item => {
      frontChildren.push(new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { line: 260, lineRule: 'auto', after: 40 },
        indent: { left: 450, hanging: 300 },
        children: [textBody(item)]
      }));
    });

    frontChildren.push(paraBody(report.katapengantar.paragraphClosing, { line: 300, spacingBefore: 60, spacingAfter: 100 }));

    // Signature Right — place/date + Penulis (tanpa break: 2, pakai spacing)
    frontChildren.push(new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { before: 80, after: 20 },
      indent: { right: 720 },
      children: [textBody(`${ctx.kota || 'Wonogiri'}, ${ctx.tanggalSelesai || ''}`)]
    }));
    frontChildren.push(new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { before: 0, after: 400 },  // ~1.4cm ruang tanda tangan
      indent: { right: 720 },
      children: [textBody('Penulis,')]
    }));
    frontChildren.push(new Paragraph({
      alignment: AlignmentType.RIGHT,
      indent: { right: 720 },
      children: [textBody(ctx.namaSiswa, { bold: true, underline: {} })]
    }));

    // DAFTAR ISI (Page break before, with dot leaders)
    frontChildren.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 180 },
      pageBreakBefore: true,
      children: [new TextRun({ text: 'DAFTAR ISI', bold: true, size: cfg.titleSize, font: cfg.font })]
    }));

    // Halaman header
    frontChildren.push(new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { before: 0, after: 100 },
      children: [new TextRun({ text: 'Halaman', bold: true, italics: true, font: cfg.font, size: cfg.bodySize })]
    }));

    report.daftarisi.entries.forEach(e => {
      const isMajor = e.level === 0;
      frontChildren.push(new Paragraph({
        tabStops: [
          {
            type: TabStopType.RIGHT,
            position: tocTabPosition,
            leader: LeaderType.DOT
          }
        ],
        indent: { left: e.level * 360 },
        spacing: {
          line: 280,
          lineRule: 'auto',
          before: isMajor ? 80 : 15,
          after: 25
        },
        children: [
          new TextRun({
            text: e.label,
            bold: e.bold || false,
            font: cfg.font,
            size: cfg.bodySize
          }),
          new TextRun({
            children: [new Tab(), e.page],
            bold: e.bold || false,
            font: cfg.font,
            size: cfg.bodySize
          })
        ]
      }));
    });

    // DAFTAR GAMBAR (Page break before, with dot leaders — judul selaras dengan HTML preview)
    frontChildren.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 180 },
      pageBreakBefore: true,
      children: [new TextRun({ text: report.daftargambar.title || 'DAFTAR GAMBAR DAN TABEL', bold: true, size: cfg.titleSize, font: cfg.font, color: '000000' })]
    }));

    frontChildren.push(new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { before: 0, after: 100 },
      children: [new TextRun({ text: 'Halaman', bold: true, italics: true, font: cfg.font, size: cfg.bodySize })]
    }));

    report.daftargambar.entries.forEach(e => {
      frontChildren.push(new Paragraph({
        tabStops: [
          {
            type: TabStopType.RIGHT,
            position: tocTabPosition,
            leader: LeaderType.DOT
          }
        ],
        spacing: {
          line: 280,
          lineRule: 'auto',
          before: 30,
          after: 30
        },
        children: [
          new TextRun({ text: e.number, bold: true, font: cfg.font, size: cfg.bodySize }),
          new TextRun({ text: `  ${e.caption}`, font: cfg.font, size: cfg.bodySize }),
          new TextRun({
            children: [new Tab(), `${e.page}`],
            font: cfg.font,
            size: cfg.bodySize
          })
        ]
      }));
    });

    // DAFTAR TABEL (Page break before, with dot leaders)
    if (report.daftartabel && (report.daftartabel.entries || []).length > 0) {
      frontChildren.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 180 },
        pageBreakBefore: true,
        children: [new TextRun({ text: 'DAFTAR TABEL', bold: true, size: cfg.titleSize, font: cfg.font })]
      }));

      frontChildren.push(new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { before: 0, after: 100 },
        children: [new TextRun({ text: 'Halaman', bold: true, italics: true, font: cfg.font, size: cfg.bodySize })]
      }));

      report.daftartabel.entries.forEach(e => {
        frontChildren.push(new Paragraph({
          tabStops: [
            {
              type: TabStopType.RIGHT,
              position: tocTabPosition,
              leader: LeaderType.DOT
            }
          ],
          spacing: {
            line: 280,
            lineRule: 'auto',
            before: 30,
            after: 30
          },
          children: [
            new TextRun({ text: e.number, bold: true, font: cfg.font, size: cfg.bodySize }),
            new TextRun({ text: `  ${e.caption}`, font: cfg.font, size: cfg.bodySize }),
            new TextRun({
              children: [new Tab(), `${e.page}`],
              font: cfg.font,
              size: cfg.bodySize
            })
          ]
        }));
      });
    }

    // -------------------------------------------------------------
    // SECTION 3: BODY MATTER (BAB I to BAB V, LAMPIRAN)
    // Page numbering: Decimal (1, 2, 3...), bottom center
    // -------------------------------------------------------------
    const bodyChildren = [];

    // Comprehensive Chapter Renderer for Docx
    function renderDocxChapter(chapter) {
      if (!chapter) return;
      bodyChildren.push(...chapterHeading(chapter.heading, chapter.subheading));

      (chapter.sections || []).forEach(s => {
        bodyChildren.push(subHeading(s.label, s.title));

        if (s.type === 'paragraph') {
          (s.content || '').split('\n\n').forEach(p => {
            const trimmed = p.trim();
            if (trimmed) bodyChildren.push(paraBody(trimmed));
          });
          // Bagan Struktur Organisasi sederhana otomatis di BAB II C. (selaras dengan HTML preview)
          if (chapter.heading === 'BAB II' && s.label === 'C.') {
            const boxBorder = { style: BorderStyle.SINGLE, size: 8, color: '000000' };
            const makeOrgBox = (titleText, subText, fillHex) => new Table({
              width: { size: Math.round(contentWidthDxa * 0.56), type: WidthType.DXA },
              alignment: AlignmentType.CENTER,
              borders: {
                top: boxBorder, bottom: boxBorder, left: boxBorder, right: boxBorder,
                insideHorizontal: { style: BorderStyle.NONE }, insideVertical: { style: BorderStyle.NONE }
              },
              rows: [new TableRow({
                cantSplit: true,
                children: [new TableCell({
                  width: { size: Math.round(contentWidthDxa * 0.56), type: WidthType.DXA },
                  shading: fillHex ? { fill: fillHex } : undefined,
                  margins: { top: 90, bottom: 90, left: 160, right: 160 },
                  children: [
                    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 20 }, children: [textBody(titleText, { bold: true, size: 21 })] }),
                    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0 }, children: [textBody(subText, { size: 19 })] })
                  ]
                })]
              })]
            });
            const makeConnector = () => new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 0, after: 0, line: 220, lineRule: 'auto' },
              children: [textBody('│', { bold: true, size: 22 })]
            });
            bodyChildren.push(new Paragraph({ spacing: { before: 120, after: 0 }, children: [] }));
            bodyChildren.push(makeOrgBox('Pimpinan / Manajemen', ctx.namaPerusahaan || '-', 'F1F5F9'));
            bodyChildren.push(makeConnector());
            bodyChildren.push(makeOrgBox('Pembimbing Lapangan / DU/DI', ctx.namaPembimbing || '-', null));
            bodyChildren.push(makeConnector());
            bodyChildren.push(makeOrgBox('Peserta PKL', ctx.namaSiswa || 'Siswa PKL', null));
            bodyChildren.push(new Paragraph({ spacing: { before: 0, after: 140 }, children: [] }));
          }
        } else if (s.type === 'list') {
          (s.content || []).forEach((item, idx) => {
            const hasNum = /^\d+[\.\)]\s*/.test(String(item).trim());
            const displayText = hasNum ? item : `${idx + 1}. ${item}`;
            bodyChildren.push(new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              spacing: { line: cfg.lineSpacing, lineRule: 'auto', after: 60 },
              indent: { left: 540, hanging: 360 },
              children: runsWithItalics(displayText)
            }));
          });
        } else if (s.type === 'list_bullet') {
          (s.items || []).forEach(item => {
            bodyChildren.push(new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              spacing: { line: cfg.lineSpacing, lineRule: 'auto', after: 60 },
              indent: { left: 540, hanging: 360 },
              children: runsWithItalics(`•  ${item}`)
            }));
          });
        } else if (s.type === 'tatatertib') {
          if (s.intro) bodyChildren.push(paraBody(s.intro));
          (s.rules || []).forEach(r => {
            bodyChildren.push(new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              spacing: { line: cfg.lineSpacing, lineRule: 'auto', after: 50 },
              indent: { left: 540, hanging: 360 },
              children: [textBody(r)]
            }));
          });
          if (s.jamKerja) {
            bodyChildren.push(paraBody(`Jam Kerja Operasional: ${s.jamKerja}`, { runOpts: { bold: true } }));
          }
        } else if (s.type === 'activities_block') {
          if (s.intro) bodyChildren.push(paraBody(s.intro));
          const acts = s.activities || [];
          if (acts.length === 0) {
            bodyChildren.push(paraBody('Data kegiatan harian belum diisi oleh siswa.'));
          } else {
            acts.forEach(act => {
              bodyChildren.push(new Paragraph({
                spacing: { before: 180, after: 60 },
                children: [new TextRun({ text: `3.1.${act.no} ${act.nama}`, bold: true, size: cfg.bodySize, font: cfg.font })]
              }));
              const hasAlat = act.alat && String(act.alat).trim() && String(act.alat).trim() !== '-';
              const alatLabel = ['AKL', 'MPLB', 'UMUM'].includes(ctx.deptCategory) ? 'Perangkat / Dokumen' : 'Alat/Bahan';
              bodyChildren.push(new Paragraph({
                spacing: { after: 80 },
                children: [
                  textBody(hasAlat ? `Tanggal: ${act.tanggal} | ${alatLabel}: ${act.alat}` : `Tanggal: ${act.tanggal}`, { italics: true, color: '444444' })
                ]
              }));
              bodyChildren.push(paraBody(act.deskripsi));

              // Langkah kerja
              bodyChildren.push(new Paragraph({
                spacing: { before: 60, after: 40 },
                children: [textBody('Langkah Kerja:', { bold: true })]
              }));
              (act.langkah || []).forEach((step, sIdx) => {
                bodyChildren.push(new Paragraph({
                  alignment: AlignmentType.JUSTIFIED,
                  spacing: { line: cfg.lineSpacing, lineRule: 'auto', after: 40 },
                  indent: { left: 540, hanging: 360 },
                  children: [textBody(`${sIdx + 1}. ${step}`)]
                }));
              });

                    // Hasil & Kendala dengan label bold
              bodyChildren.push(new Paragraph({
                alignment: AlignmentType.JUSTIFIED,
                spacing: { line: cfg.lineSpacing, lineRule: 'auto', before: 40, after: cfg.paragraphSpacingAfter },
                indent: { firstLine: cfg.firstLineIndent },
                children: [
                  textBody('Hasil: ', { bold: true }),
                  textBody(act.hasil)
                ]
              }));
              bodyChildren.push(new Paragraph({
                alignment: AlignmentType.JUSTIFIED,
                spacing: { line: cfg.lineSpacing, lineRule: 'auto', before: 40, after: cfg.paragraphSpacingAfter },
                indent: { firstLine: cfg.firstLineIndent },
                children: [
                  textBody('Kendala & Solusi: ', { bold: true }),
                  textBody(`${act.kendala} (Solusi: ${act.solusi})`)
                ]
              }));

              // Technical Answers (dynamic questionnaire results)
              if (act.technicalAnswers && Object.keys(act.technicalAnswers).length > 0) {
                bodyChildren.push(new Paragraph({
                  alignment: AlignmentType.LEFT,
                  spacing: { before: 80, after: 40 },
                  children: [textBody('Parameter & Spesifikasi Teknis:', { bold: true, italics: true })]
                }));
                Object.entries(act.technicalAnswers).forEach(([tk, tv]) => {
                  bodyChildren.push(new Paragraph({
                    alignment: AlignmentType.LEFT,
                    indent: { left: 360 },
                    spacing: { before: 20, after: 20 },
                    children: [
                      textBody(`• ${tk}: `, { bold: true }),
                      textBody(`${tv}`)
                    ]
                  }));
                });
              }

              // Foto dokumentasi dipusatkan di Lampiran B agar tidak ganda di BAB III
              if ((act.photos || []).length > 0) {
                bodyChildren.push(new Paragraph({
                  alignment: AlignmentType.LEFT,
                  spacing: { before: 60, after: 100 },
                  children: [
                    textBody('(Dokumentasi foto kegiatan ini terlampir pada bagian ', { italics: true, size: 21, color: '334155' }),
                    textBody('Lampiran B — Foto Kegiatan', { bold: true, italics: true, size: 21, color: '334155' }),
                    textBody('.)', { italics: true, size: 21, color: '334155' })
                  ]
                }));
              }
            });
          }
        } else if (s.type === 'sub_numbered') {
          // BAB I Section C: Waktu dan Tempat Pelaksanaan PKL
          (s.items || []).forEach(item => {
            bodyChildren.push(new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              spacing: { line: cfg.lineSpacing, lineRule: 'auto', after: 60 },
              indent: { left: 540, hanging: 360 },
              children: [
                textBody(`${item.no} `, { bold: true }),
                textBody(item.text)
              ]
            }));
          });
        } else if (s.type === 'table_alat') {
          if (s.intro) bodyChildren.push(paraBody(s.intro));
          if ((s.table || []).length > 0) {
            const docxTblCaption = s.isOfficeMajor ? 'Tabel 3.1. Perangkat, Aplikasi, dan Dokumen Pendukung' : 'Tabel 3.1. Peralatan dan Bahan yang Digunakan';
            const docxColLabel = s.isOfficeMajor ? 'PERANGKAT / DOKUMEN' : 'NAMA ALAT / BAHAN';
            bodyChildren.push(new Paragraph({
              alignment: AlignmentType.CENTER,
              keepWithNext: true,
              spacing: { before: 140, after: 80 },
              children: [textBody(docxTblCaption, { bold: true, size: 22 })]
            }));
            const cellPadAlat = { top: 70, bottom: 70, left: 100, right: 100 };
            const wAlat1 = Math.round(contentWidthDxa * 0.08);
            const wAlat2 = Math.round(contentWidthDxa * 0.36);
            const wAlat3 = contentWidthDxa - wAlat1 - wAlat2;
            bodyChildren.push(new Table({
              width: { size: contentWidthDxa, type: WidthType.DXA },
              borders: {
                top: { style: BorderStyle.SINGLE, size: 8, color: '000000' },
                bottom: { style: BorderStyle.SINGLE, size: 8, color: '000000' },
                left: { style: BorderStyle.SINGLE, size: 8, color: '000000' },
                right: { style: BorderStyle.SINGLE, size: 8, color: '000000' },
                insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
                insideVertical: { style: BorderStyle.SINGLE, size: 4, color: '000000' }
              },
              rows: [
                new TableRow({
                  tableHeader: true,
                  children: [
                    new TableCell({ width: { size: wAlat1, type: WidthType.DXA }, shading: { fill: 'F1F5F9' }, margins: cellPadAlat, verticalAlign: 'center', children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [textBody('NO.', { bold: true, size: 21 })] })] }),
                    new TableCell({ width: { size: wAlat2, type: WidthType.DXA }, shading: { fill: 'F1F5F9' }, margins: cellPadAlat, verticalAlign: 'center', children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [textBody(docxColLabel, { bold: true, size: 21 })] })] }),
                    new TableCell({ width: { size: wAlat3, type: WidthType.DXA }, shading: { fill: 'F1F5F9' }, margins: cellPadAlat, verticalAlign: 'center', children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [textBody('KETERANGAN / PENGGUNAAN', { bold: true, size: 21 })] })] })
                  ]
                }),
                ...s.table.map(r => new TableRow({
                  cantSplit: true,
                  children: [
                    new TableCell({ width: { size: wAlat1, type: WidthType.DXA }, margins: cellPadAlat, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [textBody(r.no, { size: 21 })] })] }),
                    new TableCell({ width: { size: wAlat2, type: WidthType.DXA }, margins: cellPadAlat, children: [new Paragraph({ children: runsWithItalics(r.nama, { size: 21 }) })] }),
                    new TableCell({ width: { size: wAlat3, type: WidthType.DXA }, margins: cellPadAlat, children: [new Paragraph({ alignment: AlignmentType.JUSTIFIED, children: runsWithItalics(r.kegunaan, { size: 21 }) })] })
                  ]
                }))
              ]
            }));
          }
        } else if (s.type === 'table_kompetensi') {
          if (s.intro) bodyChildren.push(paraBody(s.intro));
          bodyChildren.push(new Paragraph({
            alignment: AlignmentType.CENTER,
            keepWithNext: true,
            spacing: { before: 140, after: 80 },
            children: [textBody('Tabel 4.1. Keterkaitan Kegiatan PKL Dengan Kompetensi Keahlian', { bold: true, size: 22 })]
          }));

          // Dynamic DXA widths matching active page margins (default 9070 dxa usable)
          const w41No = Math.round(contentWidthDxa * 0.08);
          const w41El = Math.round(contentWidthDxa * 0.62);
          const w41Ya = Math.round(contentWidthDxa * 0.15);
          const w41Tidak = contentWidthDxa - w41No - w41El - w41Ya;
          const cellPad = { top: 80, bottom: 80, left: 100, right: 100 };
          const tbl41Rows = [
            new TableRow({
              tableHeader: true,
              cantSplit: true,
              children: [
                new TableCell({ rowSpan: 2, width: { size: w41No, type: WidthType.DXA }, shading: { fill: 'F1F5F9' }, margins: cellPad, verticalAlign: 'center', children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [textBody('NO.', { bold: true, size: 21 })] })] }),
                new TableCell({ rowSpan: 2, width: { size: w41El, type: WidthType.DXA }, shading: { fill: 'F1F5F9' }, margins: cellPad, verticalAlign: 'center', children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [textBody('ELEMEN', { bold: true, size: 21 })] })] }),
                new TableCell({ columnSpan: 2, width: { size: w41Ya + w41Tidak, type: WidthType.DXA }, shading: { fill: 'F1F5F9' }, margins: cellPad, verticalAlign: 'center', children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [textBody('KETERLAKSANAAN DI DU/DI', { bold: true, size: 21 })] })] })
              ]
            }),
            new TableRow({
              tableHeader: true,
              cantSplit: true,
              children: [
                new TableCell({ width: { size: w41Ya, type: WidthType.DXA }, shading: { fill: 'F1F5F9' }, margins: cellPad, verticalAlign: 'center', children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [textBody('YA', { bold: true, size: 21 })] })] }),
                new TableCell({ width: { size: w41Tidak, type: WidthType.DXA }, shading: { fill: 'F1F5F9' }, margins: cellPad, verticalAlign: 'center', children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [textBody('TIDAK', { bold: true, size: 21 })] })] })
              ]
            }),
            ...(s.table || []).map(r => new TableRow({
              cantSplit: true,
              children: [
                new TableCell({ width: { size: w41No, type: WidthType.DXA }, margins: cellPad, verticalAlign: 'center', children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [textBody(r.no, { size: 21 })] })] }),
                new TableCell({ width: { size: w41El, type: WidthType.DXA }, margins: cellPad, verticalAlign: 'center', children: [new Paragraph({ children: runsWithItalics(r.elemen, { size: 21 }) })] }),
                new TableCell({ width: { size: w41Ya, type: WidthType.DXA }, margins: cellPad, verticalAlign: 'center', children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [textBody(r.ya ? '✓' : '', { bold: true, size: 21 })] })] }),
                new TableCell({ width: { size: w41Tidak, type: WidthType.DXA }, margins: cellPad, verticalAlign: 'center', children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [textBody(r.tidak || '', { size: 21 })] })] })
              ]
            }))
          ];

          bodyChildren.push(new Table({
            width: { size: contentWidthDxa, type: WidthType.DXA },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 8, color: '000000' },
              bottom: { style: BorderStyle.SINGLE, size: 8, color: '000000' },
              left: { style: BorderStyle.SINGLE, size: 8, color: '000000' },
              right: { style: BorderStyle.SINGLE, size: 8, color: '000000' },
              insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
              insideVertical: { style: BorderStyle.SINGLE, size: 4, color: '000000' }
            },
            rows: tbl41Rows
          }));
        } else if (s.type === 'table_sinkronisasi') {
          if (s.intro) bodyChildren.push(paraBody(s.intro));
          bodyChildren.push(new Paragraph({
            alignment: AlignmentType.CENTER,
            keepWithNext: true,
            spacing: { before: 140, after: 80 },
            children: [textBody('Tabel 4.2. Sinkronisasi Kebutuhan Industri Terhadap Lulusan / Alumni', { bold: true, size: 22 })]
          }));

          const w42No = Math.round(contentWidthDxa * 0.08);
          const w42Q = Math.round(contentWidthDxa * 0.42);
          const w42A = contentWidthDxa - w42No - w42Q;
          const cellPad42 = { top: 80, bottom: 80, left: 100, right: 100 };
          const tbl42Rows = [
            new TableRow({
              tableHeader: true,
              cantSplit: true,
              children: [
                new TableCell({ width: { size: w42No, type: WidthType.DXA }, shading: { fill: 'F1F5F9' }, margins: cellPad42, verticalAlign: 'center', children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [textBody('NO.', { bold: true, size: 21 })] })] }),
                new TableCell({ width: { size: w42Q, type: WidthType.DXA }, shading: { fill: 'F1F5F9' }, margins: cellPad42, verticalAlign: 'center', children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [textBody('PERTANYAAN', { bold: true, size: 21 })] })] }),
                new TableCell({ width: { size: w42A, type: WidthType.DXA }, shading: { fill: 'F1F5F9' }, margins: cellPad42, verticalAlign: 'center', children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [textBody('JAWABAN', { bold: true, size: 21 })] })] })
              ]
            }),
            ...(s.table || []).map(r => new TableRow({
              cantSplit: true,
              children: [
                new TableCell({ width: { size: w42No, type: WidthType.DXA }, margins: cellPad42, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [textBody(r.no, { size: 21 })] })] }),
                new TableCell({ width: { size: w42Q, type: WidthType.DXA }, margins: cellPad42, children: [new Paragraph({ children: runsWithItalics(r.pertanyaan, { size: 21 }) })] }),
                new TableCell({ width: { size: w42A, type: WidthType.DXA }, margins: cellPad42, children: [new Paragraph({ alignment: AlignmentType.JUSTIFIED, children: runsWithItalics(r.jawaban, { size: 21 }) })] })
              ]
            }))
          ];

          bodyChildren.push(new Table({
            width: { size: contentWidthDxa, type: WidthType.DXA },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 8, color: '000000' },
              bottom: { style: BorderStyle.SINGLE, size: 8, color: '000000' },
              left: { style: BorderStyle.SINGLE, size: 8, color: '000000' },
              right: { style: BorderStyle.SINGLE, size: 8, color: '000000' },
              insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
              insideVertical: { style: BorderStyle.SINGLE, size: 4, color: '000000' }
            },
            rows: tbl42Rows
          }));
        }
      });
    }

    // BAB I: Pendahuluan
    renderDocxChapter(report.bab1);

    // BAB II: Gambaran Perusahaan
    renderDocxChapter(report.bab2);

    // BAB III: Kegiatan Praktik Kerja Lapangan
    renderDocxChapter(report.bab3);

    // BAB IV: Pembahasan
    renderDocxChapter(report.bab4);

    // BAB V: Penutup
    renderDocxChapter(report.bab5);

    // DAFTAR PUSTAKA (If present)
    if (report.daftarpustaka && (report.daftarpustaka.entries || []).length > 0) {
      bodyChildren.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 360 },
        pageBreakBefore: true,
        children: [new TextRun({ text: 'DAFTAR PUSTAKA', bold: true, size: cfg.titleSize, font: cfg.font })]
      }));

      report.daftarpustaka.entries.forEach(item => {
        bodyChildren.push(new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing: { line: cfg.lineSpacing, lineRule: 'auto', after: 120 },
          indent: { left: 709, hanging: 709 },
          children: [textBody(item)]
        }));
      });
    }

    // LAMPIRAN-LAMPIRAN (Page break before)
    if (report.lampiran) {
      bodyChildren.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 360 },
        pageBreakBefore: true,
        children: [new TextRun({ text: 'LAMPIRAN-LAMPIRAN', bold: true, size: cfg.titleSize, font: cfg.font })]
      }));

      // Helper: baca dimensi asli gambar (PNG / JPEG / GIF / WEBP) dari Uint8Array agar rasio foto tidak gepeng di DOCX
      function getImageDimensionsFromBytes(bytes) {
        if (!bytes || bytes.length < 24) return null;
        try {
          // PNG: signature 89 50 4E 47, IHDR width/height at offset 16..23
          if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) {
            const w = ((bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19]) >>> 0;
            const h = ((bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23]) >>> 0;
            if (w > 0 && h > 0) return { width: w, height: h };
          }
          // GIF: signature "GIF8"
          if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
            const w = bytes[6] | (bytes[7] << 8);
            const h = bytes[8] | (bytes[9] << 8);
            if (w > 0 && h > 0) return { width: w, height: h };
          }
          // JPEG: scan SOF0..SOF3 / SOF5..SOF7 / SOF9..SOF11 / SOF13..SOF15 markers
          if (bytes[0] === 0xFF && bytes[1] === 0xD8) {
            let i = 2;
            while (i + 9 < bytes.length) {
              if (bytes[i] !== 0xFF) { i++; continue; }
              const marker = bytes[i + 1];
              if (marker === 0xD8 || marker === 0xD9 || (marker >= 0xD0 && marker <= 0xD7) || marker === 0x01) {
                i += 2;
                continue;
              }
              const segLen = (bytes[i + 2] << 8) | bytes[i + 3];
              if (segLen < 2) break;
              if ((marker >= 0xC0 && marker <= 0xC3) || (marker >= 0xC5 && marker <= 0xC7) || (marker >= 0xC9 && marker <= 0xCB) || (marker >= 0xCD && marker <= 0xCF)) {
                const h = (bytes[i + 5] << 8) | bytes[i + 6];
                const w = (bytes[i + 7] << 8) | bytes[i + 8];
                if (w > 0 && h > 0) return { width: w, height: h };
              }
              i += 2 + segLen;
            }
          }
          // WEBP: RIFF....WEBP
          if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
              bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
            const chunk = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);
            if (chunk === 'VP8X' && bytes.length >= 30) {
              const w = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
              const h = 1 + (bytes[27] | (bytes[28] << 8) | bytes[29] << 16);
              if (w > 0 && h > 0) return { width: w, height: h };
            }
          }
        } catch (_) {}
        return null;
      }

      // Hitung ukuran proporsional (contain) tanpa distorsi untuk portrait 9:16, square 1:1, atau landscape 16:9
      function fitImageBox(bytes, maxW, maxH) {
        const dim = getImageDimensionsFromBytes(bytes);
        if (!dim || !dim.width || !dim.height) {
          return { width: maxW, height: Math.round(maxW * 0.65) };
        }
        const scale = Math.min(maxW / dim.width, maxH / dim.height);
        return {
          width: Math.max(40, Math.round(dim.width * scale)),
          height: Math.max(40, Math.round(dim.height * scale))
        };
      }

      // Helper: susun foto Lampiran B adaptif di DOCX — pisahkan pairing landscape & portrait agar setiap baris seragam & tidak gepeng
      function appendDocxLampiranPhotos(photos) {
        const validPhotos = (photos || []).map(p => {
          const bytes = base64ToUint8Array(p.data);
          if (!bytes) return null;
          const dim = getImageDimensionsFromBytes(bytes);
          const isPortrait = dim ? dim.height > dim.width * 1.08 : false;
          return { p, bytes, isPortrait };
        }).filter(Boolean);

        if (!validPhotos.length) {
          bodyChildren.push(new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 80, after: 140 },
            children: [textBody('(Belum ada foto dokumentasi kegiatan yang diunggah.)', { italics: true, size: cfg.captionSize, color: '475569' })]
          }));
          return;
        }

        const renderPairRow = (pair) => {
          const halfW = Math.floor(contentWidthDxa / 2);
          const cardBorder = { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' };
          bodyChildren.push(new Table({
            width: { size: contentWidthDxa, type: WidthType.DXA },
            columnWidths: [halfW, contentWidthDxa - halfW],
            borders: {
              top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE },
              left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE },
              insideHorizontal: { style: BorderStyle.NONE }, insideVertical: { style: BorderStyle.NONE }
            },
            rows: [new TableRow({
              cantSplit: true,
              children: pair.map(({ p, bytes, isPortrait }) => {
                const box = isPortrait ? fitImageBox(bytes, 165, 225) : fitImageBox(bytes, 240, 160);
                return new TableCell({
                  width: { size: halfW, type: WidthType.DXA },
                  verticalAlign: 'center',
                  borders: { top: cardBorder, bottom: cardBorder, left: cardBorder, right: cardBorder },
                  margins: { top: 100, bottom: 100, left: 100, right: 100 },
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: { before: 0, after: 60 },
                      children: [new ImageRun({ data: bytes, transformation: box })]
                    }),
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: { before: 0, after: 0 },
                      children: [
                        new TextRun({ text: `Foto Lampiran ${p.num}. `, bold: true, italics: true, size: 18, font: cfg.font, color: '000000' }),
                        new TextRun({ text: p.caption, italics: true, size: 18, font: cfg.font, color: '000000' })
                      ]
                    })
                  ]
                });
              })
            })]
          }));
          bodyChildren.push(new Paragraph({ spacing: { before: 0, after: 120 }, children: [] }));
        };

        const renderSingle = ({ p, bytes, isPortrait }) => {
          const box = isPortrait ? fitImageBox(bytes, 230, 310) : fitImageBox(bytes, 380, 245);
          bodyChildren.push(new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 100, after: 50 },
            keepWithNext: true,
            children: [new ImageRun({ data: bytes, transformation: box })]
          }));
          bodyChildren.push(new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 0, after: 180 },
            children: [
              new TextRun({ text: `Foto Lampiran ${p.num}. `, bold: true, italics: true, size: cfg.captionSize, font: cfg.font, color: '000000' }),
              new TextRun({ text: p.caption, italics: true, size: cfg.captionSize, font: cfg.font, color: '000000' })
            ]
          }));
        };

        if (validPhotos.length === 1) {
          renderSingle(validPhotos[0]);
          return;
        }

        // Kelompokkan landscape dengan landscape, portrait dengan portrait agar setiap baris rapi & simetris
        const landscapes = validPhotos.filter(item => !item.isPortrait);
        const portraits = validPhotos.filter(item => item.isPortrait);

        const renderGroupList = (list) => {
          for (let i = 0; i < list.length; i += 2) {
            const pair = list.slice(i, i + 2);
            if (pair.length === 2) renderPairRow(pair);
            else renderSingle(pair[0]);
          }
        };

        renderGroupList(landscapes);
        renderGroupList(portraits);
      }

      (report.lampiran.sections || []).forEach(sec => {
        bodyChildren.push(subHeading(sec.label, sec.title));
        if (sec.description) bodyChildren.push(paraBody(sec.description));

        if (sec.label === 'B.') {
          const groups = sec.activityGroups;
          if (groups && groups.length > 0) {
            groups.forEach((grp, grpIdx) => {
              bodyChildren.push(new Paragraph({
                keepWithNext: true,
                spacing: { before: 180, after: 80 },
                children: [
                  new TextRun({ text: `${grpIdx + 1}. ${grp.actName}`, bold: true, size: cfg.captionSize + 2, font: cfg.font }),
                  grp.tanggal ? new TextRun({ text: ` — ${grp.tanggal}`, italics: true, size: cfg.captionSize, font: cfg.font }) : new TextRun({ text: '' })
                ]
              }));
              appendDocxLampiranPhotos(grp.photos);
            });
          } else {
            appendDocxLampiranPhotos(sec.photos);
          }
        }
      });
    }

    // -------------------------------------------------------------
    // BUILD MULTI-SECTION DOCUMENT
    // -------------------------------------------------------------
    const doc = new Document({
      sections: [
        // 1. Cover: A4, No header, no footer, no page number
        {
          properties: {
            page: {
              size: { width: A4_WIDTH_DXA, height: A4_HEIGHT_DXA },
              margin: cfg.margins
            }
          },
          children: coverChildren
        },
        // 2. Front Matter: A4, Roman lower (ii, iii...), bottom center
        {
          properties: {
            page: {
              size: { width: A4_WIDTH_DXA, height: A4_HEIGHT_DXA },
              margin: cfg.margins,
              pageNumbers: {
                start: 2,
                formatType: numFormat.LOWER_ROMAN
              }
            }
          },
          footers: {
            default: new Footer({
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      children: [PageNumber.CURRENT],
                      font: cfg.font,
                      size: cfg.bodySize
                    })
                  ]
                })
              ]
            })
          },
          children: frontChildren
        },
        // 3. Body Matter: A4, Decimal (1, 2, 3...), bottom center
        {
          properties: {
            page: {
              size: { width: A4_WIDTH_DXA, height: A4_HEIGHT_DXA },
              margin: cfg.margins,
              pageNumbers: {
                start: 1,
                formatType: numFormat.DECIMAL
              }
            }
          },
          footers: {
            default: new Footer({
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      children: [PageNumber.CURRENT],
                      font: cfg.font,
                      size: cfg.bodySize
                    })
                  ]
                })
              ]
            })
          },
          children: bodyChildren
        }
      ],
      styles: {
        default: {
          document: {
            run: {
              font: cfg.font,
              size: cfg.bodySize,
              color: '000000'
            },
            paragraph: {
              spacing: {
                before: 0,
                after: 0,
                line: 240,
                lineRule: 'auto'
              }
            }
          }
        },
        paragraphStyles: [
          {
            id: 'Heading1',
            name: 'Heading 1',
            basedOn: 'Normal',
            next: 'Normal',
            quickFormat: true,
            run: {
              font: cfg.font,
              size: cfg.titleSize,
              bold: true,
              color: '000000'
            },
            paragraph: {
              alignment: AlignmentType.CENTER,
              spacing: { before: 0, after: 120 }
            }
          },
          {
            id: 'Heading2',
            name: 'Heading 2',
            basedOn: 'Normal',
            next: 'Normal',
            quickFormat: true,
            run: {
              font: cfg.font,
              size: cfg.bodySize,
              bold: true,
              color: '000000'
            }
          }
        ]
      }
    });

    return await Packer.toBlob(doc);
  }

  // PUBLIC API
  return {
    CONFIG,
    generate,
    generateHtmlPreview,
    generateDocx,
    addWatermark,
    renderTemplate,
    buildContext,
    formatDateId,
    base64ToUint8Array
  };
})();

// Universal Exports
if (typeof window !== 'undefined') window.GENERATOR = GENERATOR;
if (typeof module !== 'undefined' && module.exports) module.exports = GENERATOR;
if (typeof globalThis !== 'undefined') globalThis.GENERATOR = GENERATOR;

