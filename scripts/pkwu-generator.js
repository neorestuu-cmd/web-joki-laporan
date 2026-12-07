/**
 * JokiLaporan.id — PKWU (Prakarya & Kewirausahaan) Report Generator
 * Generates structured PKWU business/product practice reports for SMK / SMA students
 * Supports: Makanan & Minuman, Kerajinan, Fashion, Agrobisnis, Teknologi, Jasa
 */

const PKWU_GENERATOR = (() => {

  // ==================== PRODUCT CATEGORIES ====================
  const PRODUCT_CATEGORIES = {
    MAKANAN: {
      label: 'Makanan & Minuman',
      icon: '🍽️',
      alatBahan: ['Peralatan masak (wajan, panci, kompor)', 'Bahan baku segar pilihan', 'Bumbu dan rempah perasa', 'Kemasan food-grade higienis', 'Alat ukur takaran (timbangan, gelas ukur)'],
      swot: {
        strengths: ['Bahan baku mudah didapat di lingkungan sekitar', 'Produk memiliki cita rasa khas yang lezat dan otentik', 'Proses produksi terstandarisasi dan tidak rumit', 'Modal awal terjangkau dengan perputaran kas cepat'],
        weaknesses: ['Masa simpan produk relatif terbatas (mudah basi tanpa pengawet)', 'Ketergantungan pada ketersediaan bahan baku segar', 'Kapasitas produksi masih terbatas skala kelompok/rumahan', 'Belum memiliki izin edar/P-IRT resmi'],
        opportunities: ['Tren kuliner kekinian dan gaya hidup praktis diminati pelajar', 'Pemasaran digital (Instagram & WhatsApp Story) sangat efektif', 'Potensi pesanan untuk acara sekolah dan arisan/komunitas', 'Dapat dititipkan di kantin sekolah atau toko oleh-oleh sekitar'],
        threats: ['Persaingan ketat dari produk makanan sejenis di sekitar sekolah', 'Kenaikan fluktuatif harga bahan pokok di pasar', 'Perubahan selera konsumen yang cepat bosan', 'Cuaca yang dapat mempengaruhi daya beli konsumen']
      }
    },
    KERAJINAN: {
      label: 'Kerajinan Tangan (Kriya)',
      icon: '🎨',
      alatBahan: ['Bahan baku alam/sintetis (rotan, kayu, kain perca, clay)', 'Alat potong, gunting, dan cutter', 'Lem tembak dan perekat industri', 'Pewarna/cat dan pernis finishing', 'Peralatan keselamatan kerja (sarung tangan, masker)'],
      swot: {
        strengths: ['Produk bernilai estetika tinggi, unik, dan handmade', 'Mampu memanfaatkan limbah/bahan ramah lingkungan', 'Nilai tambah ekonomis tinggi dari bahan mentah ke produk jadi', 'Daya tahan produk sangat awet dan tahan lama'],
        weaknesses: ['Waktu pembuatan per unit membutuhkan ketelitian dan ketelatenan', 'Keseragaman bentuk bergantung pada keahlian tangan anggota', 'Kapasitas produksi terbatas per harinya', 'Segmentasi pasar lebih spesifik'],
        opportunities: ['Tingginya minat masyarakat pada produk ramah lingkungan & cenderamata', 'Pasar e-commerce dan pameran sekolah/expo UMKM', 'Peluang kustomisasi pesanan (custom merchandise/hampers)', 'Dukungan kampanye bangga buatan lokal'],
        threats: ['Masuknya produk kerajinan pabrikan dengan harga lebih murah', 'Kurangnya apresiasi sebagian konsumen terhadap produk handmade', 'Ketersediaan bahan baku daur ulang berkualitas yang fluktuatif', 'Tren dekorasi yang cepat berganti']
      }
    },
    FASHION: {
      label: 'Fashion, Busana & Aksesoris',
      icon: '👗',
      alatBahan: ['Kain/tekstil berkualitas (katun, denim, kanvas)', 'Benang jahit, kancing, resleting', 'Mesin jahit dan jarum', 'Gunting kain dan meteran jahit', 'Pola busana dan kapur jahit'],
      swot: {
        strengths: ['Desain trendi disesuaikan dengan selera generasi muda', 'Kualitas jahitan rapi dengan bahan nyaman digunakan', 'Produk memiliki nilai fashion dan gaya hidup', 'Bisa melayani pesanan ukuran khusus (custom fitting)'],
        weaknesses: ['Biaya bahan baku kain berkualitas relatif tinggi', 'Dibutuhkan keahlian menjahit dan mendesain yang matang', 'Pilihan ukuran terbatas untuk produksi awal', 'Siklus tren pakaian berganti sangat cepat'],
        opportunities: ['Kebutuhan seragam kelas, totebag acara, dan apparel harian', 'Pemasaran viral melalui platform TikTok dan OOTD Instagram', 'Kolaborasi dengan ekstrakurikuler sekolah dan komunitas', 'Peluang menjadi brand lokal clothing yang berkelanjutan'],
        threats: ['Serbuan produk fast-fashion impor berharga sangat miring', 'Tingginya persaingan dari brand pakaian lokal lain', 'Kenaikan harga kain dan bahan konveksi', 'Konsumen sensitif terhadap perbedaan harga']
      }
    },
    AGROBISNIS: {
      label: 'Tanaman, Budidaya & Agrobisnis',
      icon: '🌱',
      alatBahan: ['Bibit unggul tanaman / benih terpilih', 'Media tanam organik (tanah, sekam, kompos)', 'Pot / polybag / instalasi hidroponik', 'Peralatan berkebun (sekop, sprayer)', 'Pupuk nutrisi dan air bersih'],
      swot: {
        strengths: ['Produk segar, sehat, dan bebas pestisida berbahaya', 'Mendukung gerakan hijau (green living) di lingkungan sekolah', 'Biaya bibit dan media tanam awal cukup ekonomis', 'Memberikan edukasi lingkungan secara langsung'],
        weaknesses: ['Sangat dipengaruhi faktor alam, cuaca, dan hama', 'Siklus panen membutuhkan waktu beberapa minggu/bulan', 'Produk tanaman hidup membutuhkan perawatan harian yang disiplin', 'Risiko gagal tumbuh atau layu sebelum terjual'],
        opportunities: ['Meningkatnya tren tanaman hias dan sayur hidroponik rumahan', 'Peluang supply sayur segar ke kantin atau guru dan wali murid', 'Program urban farming sekolah berbasis ramah lingkungan', 'Kemasan hampers tanaman mini untuk kado/souvenir'],
        threats: ['Serangan hama tanaman tak terduga', 'Perubahan cuaca ekstrem (kemarau panjang atau hujan deras terus menerus)', 'Harga komoditas hasil panen di pasar tradisional yang murah', 'Ketidaktelatenan saat fase persemaian']
      }
    },
    TEKNOLOGI: {
      label: 'Produk Teknologi & Kreatif Digital',
      icon: '💻',
      alatBahan: ['Laptop / Komputer dengan spesifikasi memadai', 'Software desain/coding (Canva, Photoshop, VS Code, Figma)', 'Koneksi internet cepat & stabil', 'Penyimpanan awan (Google Drive / Cloud)', 'Platform distribusi digital / media hosting'],
      swot: {
        strengths: ['Biaya variabel produksi fisik mendekati nol (zero COGS fisik)', 'Distribusi produk instan tanpa ongkos kirim', 'Skalabilitas tinggi (bisa digunakan berkali-kali tanpa susut)', 'Relevan dengan tuntutan era digital dan kompetensi SMK'],
        weaknesses: ['Membutuhkan keahlian teknis dan logika yang mendalam', 'Rentan terhadap pembajakan atau penyalinan tanpa izin', 'Proses revisi dari klien sering memakan waktu lama', 'Ketergantungan penuh pada perangkat keras dan listrik/internet'],
        opportunities: ['Banyak UMKM dan teman sebaya butuh jasa desain/website/konten', 'Peluang monetisasi digital via template, aset mikro, atau aplikasi', 'Pasar tanpa batas geografis bisa menjangkau luar kota', 'Portofolio langsung bisa digunakan untuk melamar kerja/freelance'],
        threats: ['Munculnya AI generator instan yang mengancam jasa sederhana', 'Persaingan dengan kreator digital global di situs freelance', 'Pelanggan sering menawar harga terlalu murah untuk produk digital', 'Perkembangan software teknologi yang menuntut upgrade terus']
      }
    },
    JASA: {
      label: 'Layanan Jasa & Servis',
      icon: '🤝',
      alatBahan: ['Peralatan teknis penunjang jasa (tools kit, alat perbaikan, dsb)', 'Formulir order dan nota transaksi kerja', 'Perlengkapan keselamatan & kebersihan kerja', 'Materi promosi dan kartu nama usaha'],
      swot: {
        strengths: ['Tidak memerlukan gudang penyimpanan barang', 'Didasarkan pada keahlian khusus anggota kelompok', 'Pendapatan langsung cair setelah pekerjaan selesai', 'Dapat membangun kepercayaan hubungan erat dengan pelanggan'],
        weaknesses: ['Pendapatan dibatasi oleh waktu dan tenaga anggota kelompok', 'Standar kepuasan pelanggan bersifat sangat subjektif', 'Ketergantungan pada kehadiran fisik tenaga pelaksana', 'Belum memiliki portofolio rekam jejak yang panjang'],
        opportunities: ['Kebutuhan servis teknis/reparasi/perawatan di lingkungan sekolah & guru', 'Pemberian paket servis hemat khusus pelajar', 'Rekomendasi dari mulut ke mulut jika hasil kerja memuaskan', 'Ekspansi membuka layanan panggilan ke rumah (home service)'],
        threats: ['Bengkel/penyedia jasa profesional yang sudah memiliki reputasi', 'Kekecewaan pelanggan jika terjadi keterlambatan pengerjaan', 'Harga suku cadang penunjang yang naik tiba-tiba', 'Kurangnya kepercayaan konsumen pada tenaga pemula/pelajar']
      }
    }
  };

  // ==================== VARIANT INDEX ====================
  function getVariantIndex(data) {
    if (data && typeof data.variantIndex === 'number' && data.variantIndex >= 0) {
      return Math.floor(data.variantIndex) % 20;
    }
    const seed = `${data?.namaKelompok || ''}_${data?.ketuaKelompok || ''}_${data?.namaProduk || ''}_${data?.kelas || ''}`.trim();
    if (!seed) return 0;
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash << 5) - hash + seed.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash) % 20;
  }

  function formatRupiah(num) {
    const n = parseInt(num) || 0;
    return 'Rp ' + n.toLocaleString('id-ID');
  }

  function formatTanggal(value) {
    const dateValue = String(value || '').trim();
    if (!dateValue) return 'Belum dicantumkan';
    const date = /^\d{4}-\d{2}-\d{2}$/.test(dateValue)
      ? new Date(`${dateValue}T00:00:00`)
      : new Date(dateValue);
    if (Number.isNaN(date.getTime())) return dateValue;
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(date);
  }

  function splitLines(value) {
    return String(value || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[character]);
  }

  function detectCategory(data) {
    const cat = (data.kategoriProduk || data.kategori || '').toUpperCase();
    if (PRODUCT_CATEGORIES[cat]) return cat;
    const name = (data.namaProduk || '').toLowerCase();
    if (/makan|minum|kue|roti|snack|jus|kuliner|boba|es|susu|goreng|keripik|nasi|dimsum|kopi|jamur|crispy/.test(name)) return 'MAKANAN';
    if (/jahit|baju|kaos|dress|pakaian|fashion|kain|busana|celana|totebag|hoodie/.test(name)) return 'FASHION';
    if (/tanaman|sayur|buah|kebun|toga|pertanian|agro|benih|bibit|pupuk|hidroponik/.test(name)) return 'AGROBISNIS';
    if (/app|aplikasi|website|digital|konten|desain|software|video|foto|game|editing/.test(name)) return 'TEKNOLOGI';
    if (/jasa|servis|cuci|potong|salon|laundry|les|bimbel|reparasi|instalasi/.test(name)) return 'JASA';
    return 'KERAJINAN';
  }

  // ==================== 20 LATAR BELAKANG VARIANTS ====================
  const LB_VARIANTS = [
    (d) => `Pelajaran Prakarya dan Kewirausahaan (PKWU) mengharuskan kami untuk tidak hanya belajar teori saja, tapi juga langsung praktek berjualan. Dari situlah kami mulai memikirkan produk apa yang bisa kami buat dan jual di lingkungan sekolah.\n\nKelompok ${d.namaKelompok || '[Nama Kelompok]'} akhirnya memilih membuat ${d.namaProduk || '[Nama Produk]'}. Alasannya sederhana: bahan-bahannya mudah dicari, proses pembuatannya bisa kami kerjakan sendiri, dan kami yakin ada yang mau beli di sekitar sekolah.`,
    (d) => `Kegiatan praktik wirausaha dalam pelajaran PKWU ini awalnya membuat kami bingung harus jual apa. Setelah berdiskusi bareng, kami sepakat memilih ${d.namaProduk || '[Nama Produk]'} karena produk ini cukup disukai teman-teman dan cara membuatnya tidak terlalu rumit.\n\nKelompok ${d.namaKelompok || '[Nama Kelompok]'} pun mulai belajar dari nol: menghitung modal, mencari bahan, mencoba membuat, sampai akhirnya berani menawarkan ke orang lain. Proses ini jadi pengalaman yang tidak akan kami lupakan.`,
    (d) => `Kami sadar bahwa belajar wirausaha tidak cukup hanya membaca buku. Makanya ketika ada kesempatan praktek langsung lewat pelajaran PKWU ini, kami coba manfaatkan sebaik mungkin untuk mencoba jualan sungguhan.\n\nProduk yang kami pilih adalah ${d.namaProduk || '[Nama Produk]'}. Ini bukan pilihan asal-asalan, tapi hasil dari diskusi kelompok yang cukup panjang soal apa yang bisa kami buat dengan modal yang tidak terlalu besar dan tetap bisa laku di sekolah.`,
    (d) => `Salah satu hal yang kami pelajari dari pelajaran PKWU adalah bahwa usaha sekecil apapun tetap butuh perencanaan yang jelas. Dari sana kami mulai berpikir lebih serius soal produk apa yang akan kami buat dan bagaimana cara jualnya.\n\nKelompok ${d.namaKelompok || '[Nama Kelompok]'} memutuskan untuk membuat ${d.namaProduk || '[Nama Produk]'}. Kami pilih produk ini karena menurut kami ada peluang yang cukup bagus, terutama di kalangan teman-teman sekolah yang jadi target utama kami.`,
    (d) => `Tugas praktik wirausaha dari pelajaran PKWU ini membuat kami harus berpikir layaknya orang yang mau berbisnis. Kami harus cari tahu apa yang dibutuhkan orang, berapa modal yang diperlukan, dan bagaimana cara supaya tidak rugi.\n\nSetelah memikirkannya bersama, Kelompok ${d.namaKelompok || '[Nama Kelompok]'} memilih ${d.namaProduk || '[Nama Produk]'} sebagai produk yang akan kami buat dan jual. Produk ini kami pilih karena sesuai dengan kemampuan dan modal yang kami punya.`,
    (d) => `Di lingkungan sekolah sebetulnya banyak peluang jualan yang belum dimanfaatkan. Kami melihat teman-teman sering cari jajanan atau produk tertentu yang susah ditemukan di kantin. Dari sana muncul ide untuk membuat ${d.namaProduk || '[Nama Produk]'}.\n\nKelompok ${d.namaKelompok || '[Nama Kelompok]'} memberanikan diri untuk mencoba. Modal kami memang tidak besar, tapi kami coba kelola sebaik mungkin agar kegiatan ini bisa berjalan lancar dan tidak merugi.`,
    (d) => `Sekarang ini berjualan sudah lebih mudah karena ada WhatsApp dan Instagram. Kami pikir ini adalah kesempatan bagus untuk mencoba jualan secara online sambil tetap jual langsung di sekolah juga.\n\nMakanya Kelompok ${d.namaKelompok || '[Nama Kelompok]'} memilih ${d.namaProduk || '[Nama Produk]'} sebagai produk wirausaha kami. Selain bisa dijual offline di sekolah, kami juga coba promosi lewat status WhatsApp supaya jangkauannya lebih luas.`,
    (d) => `Kami mulai kegiatan ini dengan satu pertanyaan sederhana: produk apa yang bisa kami buat sendiri dan punya kemungkinan laku di sekolah? Setelah diskusi, kami sepakat memilih ${d.namaProduk || '[Nama Produk]'}.\n\nKelompok ${d.namaKelompok || '[Nama Kelompok]'} lalu mulai dari hal-hal dasar: cari bahan, coba-coba proses pembuatannya, hitung biaya, dan akhirnya berani mulai menawarkan ke teman-teman. Ternyata banyak yang tertarik dan itu membuat kami makin semangat.`,
    (d) => `Pelajaran PKWU mengajarkan kami bahwa membuat usaha itu perlu hitungan yang matang. Tidak bisa asal bikin produk lalu jualan, tapi harus tau dulu berapa modal, berapa harga jualnya, dan kapan bisa balik modal.\n\nDari pelajaran itulah kami mulai merancang usaha ${d.namaProduk || '[Nama Produk]'} bersama Kelompok ${d.namaKelompok || '[Nama Kelompok]'}. Kami berusaha agar laporan ini mencerminkan semua proses yang sudah kami jalani dengan jujur dan sesuai kenyataan.`,
    (d) => `Ide membuat ${d.namaProduk || '[Nama Produk]'} muncul karena kami melihat ada kebutuhan yang belum terpenuhi di sekitar sekolah. Kami pikir kalau ada yang mau beli, kenapa tidak kami yang coba membuatnya dan jual sendiri.\n\nKelompok ${d.namaKelompok || '[Nama Kelompok]'} pun mulai menyiapkan segalanya dari awal. Kami patungan untuk modal, bagi tugas sesuai kemampuan masing-masing, dan berusaha menghasilkan produk yang kualitasnya bisa dibanggakan.`,
    (d) => `Jujur saja, awalnya kami ragu bisa menjalankan usaha sendiri. Tapi setelah coba-coba dan terus belajar, ternyata tidak sesulit yang kami bayangkan. Produk ${d.namaProduk || '[Nama Produk]'} ini jadi bukti bahwa kami bisa melakukannya.\n\nKelompok ${d.namaKelompok || '[Nama Kelompok]'} belajar banyak dari proses ini — mulai dari cara membuat produk yang layak jual, cara menawarkan ke pembeli, sampai cara mencatat keuangan agar tidak bingung di akhir.`,
    (d) => `Waktu pertama kali dengar harus bikin dan jual produk sendiri, kami sempat bingung harus mulai dari mana. Tapi setelah kami duduk bareng dan diskusi, akhirnya kami nemu ide untuk bikin ${d.namaProduk || '[Nama Produk]'}.\n\nKami memilih produk ini karena kami yakin bisa membuatnya dengan baik, bahannya tidak terlalu susah dicari, dan harganya terjangkau untuk teman-teman di sekolah. Dari situ kami mulai bergerak dan mencoba sungguhan.`,
    (d) => `Pelajaran wirausaha ini membuat kami sadar bahwa menjadi pengusaha itu tidak harus tunggu besar dulu. Mulai dari skala kecil di lingkungan sekolah pun sudah merupakan langkah yang berarti.\n\nItulah kenapa Kelompok ${d.namaKelompok || '[Nama Kelompok]'} memilih membuat dan menjual ${d.namaProduk || '[Nama Produk]'}. Kami ingin membuktikan bahwa siswa SMK juga bisa menghasilkan produk yang layak dan punya nilai jual.`,
    (d) => `Salah satu pelajaran paling berharga dari kegiatan PKWU ini adalah soal menghitung. Kami belajar bahwa biaya produksi, harga jual, dan jumlah yang terjual harus benar-benar diperhitungkan agar tidak rugi.\n\nDengan semangat itu, kami membuat produk ${d.namaProduk || '[Nama Produk]'} dan mencatat semua pengeluaran serta pemasukan dari awal. Laporan ini adalah hasil dari proses tersebut yang kami susun sesuai dengan data yang kami kumpulkan selama kegiatan.`,
    (d) => `Kami melihat banyak teman yang suka beli jajan atau produk tertentu dari luar sekolah. Dari sana kami berpikir, kenapa tidak coba bikin sendiri saja dan tawarkan ke teman-teman di sekolah.\n\nAkhirnya Kelompok ${d.namaKelompok || '[Nama Kelompok]'} memutuskan untuk membuat ${d.namaProduk || '[Nama Produk]'}. Prosesnya tidak selalu mulus, ada yang kurang tepat di awal, tapi kami terus memperbaiki sampai hasilnya cukup memuaskan.`,
    (d) => `Berjualan langsung ternyata mengajarkan kami hal-hal yang tidak bisa kami pelajari hanya dari buku. Kami jadi tahu rasanya ditolak pembeli, harus sabar promosi, dan bagaimana cara meyakinkan orang untuk mau membeli produk kami.\n\nPengalaman itulah yang mendorong kami untuk terus berusaha selama menjalankan usaha ${d.namaProduk || '[Nama Produk]'} ini. Kelompok ${d.namaKelompok || '[Nama Kelompok]'} banyak belajar dari setiap proses yang kami jalani bersama.`,
    (d) => `Kegiatan praktik PKWU ini kami jadikan kesempatan untuk belajar jujur soal uang. Setiap rupiah yang kami keluarkan kami catat, setiap penjualan pun kami rekap dengan benar agar bisa dilihat hasilnya.\n\nProduk yang kami pilih adalah ${d.namaProduk || '[Nama Produk]'}. Kami percaya produk ini punya tempat di pasaran sekolah, dan laporan ini adalah bukti bahwa kami sudah berusaha menjalankan usaha ini dengan serius dan bertanggung jawab.`,
    (d) => `Kemasan yang bagus dan harga yang pas ternyata sangat berpengaruh pada penjualan. Kami belajar hal itu langsung ketika mencoba menjual ${d.namaProduk || '[Nama Produk]'} di sekolah.\n\nKelompok ${d.namaKelompok || '[Nama Kelompok]'} berusaha membuat kemasan yang rapi dan label yang menarik agar produk kami terlihat lebih profesional. Hasilnya lumayan — banyak teman yang lebih tertarik setelah melihat tampilannya.`,
    (d) => `Pelajaran PKWU memberi kami ruang untuk mencoba hal baru tanpa takut salah. Kami diperbolehkan gagal, asal mau belajar dari kegagalan itu dan terus mencoba.\n\nSemangat itu yang mendorong Kelompok ${d.namaKelompok || '[Nama Kelompok]'} untuk membuat dan menjual ${d.namaProduk || '[Nama Produk]'}. Kami tidak langsung berhasil sempurna, tapi kami terus memperbaiki diri di setiap tahapan kegiatan yang kami jalani.`,
    (d) => `Sebagai pelajar SMK, kami ingin membuktikan bahwa kami tidak hanya bisa belajar teori, tapi juga bisa menghasilkan produk nyata yang bisa dijual dan diterima orang lain.\n\nLaporan wirausaha ${d.namaProduk || '[Nama Produk]'} oleh Kelompok ${d.namaKelompok || '[Nama Kelompok]'} ini adalah hasil dari usaha kami yang sungguh-sungguh. Semoga apa yang kami kerjakan selama kegiatan ini bisa jadi bukti bahwa kami bisa dan mau belajar dari pengalaman nyata.`
  ];

  // ==================== GENERATE FUNCTION ====================
  function generate(data) {
    data = data || {};
    const v = getVariantIndex(data);
    const catKey = detectCategory(data);
    const cat = PRODUCT_CATEGORIES[catKey];
    const isMushroomCrispy = /jamur(?:\s+tiram)?\s+crispy|crispy\s+jamur/i.test(data.namaProduk || '');

    // Finansial
    const biayaBahan = parseFloat(data.biayaBahan) || 0;
    const biayaOperasional = parseFloat(data.biayaOperasional) || 0;
    const biayaLainnya = parseFloat(data.biayaLainnya) || 0;
    const hasTotalModalInput = data.totalModal !== undefined && data.totalModal !== null && String(data.totalModal).trim() !== '';
    const totalModal = hasTotalModalInput ? Math.max(0, parseFloat(data.totalModal) || 0) : biayaBahan + biayaOperasional + biayaLainnya;
    const unitProduksi = Math.max(0, parseInt(data.unitProduksi || data.jumlahProduksi, 10) || 0);
    const hargaJual = parseFloat(data.hargaJual) || 0;
    const unitTerjual = Math.max(0, parseInt(data.unitTerjual || data.jumlahTerjual, 10) || 0);
    const hpp = unitProduksi > 0 ? Math.round(totalModal / unitProduksi) : 0;
    const totalPendapatan = hargaJual * unitTerjual;
    const totalHPP = hpp * unitTerjual;
    const labaKotor = hasTotalModalInput ? totalPendapatan - totalModal : totalPendapatan - totalHPP;
    const marginLaba = totalPendapatan > 0 ? Math.round((labaKotor / totalPendapatan) * 100) : 0;
    const biayaVariabelPerUnit = unitProduksi > 0 ? Math.round((biayaBahan + biayaLainnya) / unitProduksi) : 0;
    const marginKontribusiPerUnit = hargaJual - biayaVariabelPerUnit;
    const bep = hasTotalModalInput
      ? (hargaJual > 0 ? Math.ceil(totalModal / hargaJual) : null)
      : (marginKontribusiPerUnit > 0 ? Math.ceil(biayaOperasional / marginKontribusiPerUnit) : null);
    const ingredientDetails = Array.isArray(data.rincianBahan)
      ? data.rincianBahan.filter(item => item && item.nama).map(item => ({
        nama: String(item.nama),
        jumlah: Number(item.jumlah) || 0,
        satuan: String(item.satuan || ''),
        hargaSatuan: Number(item.hargaSatuan) || 0,
        subtotal: Number(item.subtotal) || 0,
        quantityLabel: String(item.quantityLabel || `${Number(item.jumlah) || 0} ${item.satuan || ''}`.trim()),
        unitPriceLabel: String(item.unitPriceLabel || `${formatRupiah(Number(item.hargaSatuan) || 0)} / ${item.satuan || 'unit'}`),
        manual: Boolean(item.manual)
      }))
      : [];

    // Anggota Parsing
    // Anggota Parsing & Konsolidasi Seluruh Personil
    let anggotaArr = [];
    if (Array.isArray(data.anggota)) {
      anggotaArr = data.anggota;
    } else if (typeof data.anggota === 'string') {
      anggotaArr = data.anggota.split(/\r?\n|,/).map(s => s.trim()).filter(Boolean);
    }
    if (anggotaArr.length === 0) {
      anggotaArr = ['Belum diisi'];
    }

    // Helper untuk mengekstrak nama anggota baik berupa string maupun object ({ nama, nis })
    function extractMemberName(m) {
      if (!m) return '';
      if (typeof m === 'string') return m.trim();
      if (typeof m === 'object') {
        const n = (m.nama || m.name || m.namaLengkap || '').trim();
        const nis = (m.nis || m.nisn || '').trim();
        return (n && nis) ? `${n} (${nis})` : (n || nis || '');
      }
      return String(m).trim();
    }

    // Bangun daftar murni seluruh personil kelompok (tanpa embel-embel jabatan untuk cover)
    const rawAllMembers = [];
    const ketuaRaw = (data.ketuaKelompok || '').trim();
    if (ketuaRaw && ketuaRaw.toLowerCase() !== 'belum diisi') {
      rawAllMembers.push(ketuaRaw);
    }
    anggotaArr.forEach(m => {
      const trimmed = extractMemberName(m);
      if (trimmed && trimmed.toLowerCase() !== 'belum diisi' && !rawAllMembers.some(x => x.toLowerCase() === trimmed.toLowerCase())) {
        rawAllMembers.push(trimmed);
      }
    });
    if (rawAllMembers.length === 0) {
      rawAllMembers.push('Nama Anggota 1', 'Nama Anggota 2', 'Nama Anggota 3');
    }

    // Seksi-seksi Pembagian Tugas Kerja (Job Description) untuk BAB II
    // Seksi: Ketua, Seksi Produksi, Seksi Promosi/Pemasaran, Seksi Keuangan, Seksi Logistik & Dokumentasi
    const roleDefinitions = [
      {
        seksi: 'Ketua Kelompok (Koordinator Utama)',
        singkat: 'Ketua Kelompok',
        tugas: 'Mengkoordinasikan seluruh divisi kerja tim, memimpin rapat perencanaan dan evaluasi, mengontrol kualitas (QC) produk akhir, serta menjadi narahubung utama dengan guru pembimbing.'
      },
      {
        seksi: 'Seksi Produksi & Operasional',
        singkat: 'Seksi Produksi',
        tugas: 'Bertanggung jawab atas ketersediaan bahan baku, mengawasi alur pengolahan dan penakaran bumbu sesuai SOP, menjaga kebersihan area kerja, dan memastikan konsistensi cita rasa.'
      },
      {
        seksi: 'Seksi Pemasaran & Promosi',
        singkat: 'Seksi Promosi',
        tugas: 'Merancang strategi promosi visual (desain label, WhatsApp Story & Instagram), melakukan penjualan langsung (direct selling), mencatat pesanan pelanggan, dan pelayanan pembeli.'
      },
      {
        seksi: 'Seksi Keuangan & Administrasi',
        singkat: 'Seksi Keuangan',
        tugas: 'Mengelola modal usaha, mencatat pembukuan arus kas belanja bahan dan penerimaan penjualan, menghitung HPP per unit, dan menyusun laporan laba/rugi.'
      },
      {
        seksi: 'Seksi Logistik, Peralatan & Dokumentasi',
        singkat: 'Seksi Logistik & Dok.',
        tugas: 'Menyiapkan dan merawat inventaris peralatan kerja, mengelola stok kemasan dan stiker segel, menjaga sanitasi pascaproduksi, serta mendokumentasikan setiap kegiatan dalam foto/video.'
      }
    ];

    const teamStructure = [];
    if (rawAllMembers.length === 1) {
      teamStructure.push({
        no: 1,
        nama: rawAllMembers[0],
        seksi: 'Ketua & Penanggung Jawab Menyeluruh',
        singkat: 'Ketua Umum',
        tugas: 'Menjalankan fungsi kepemimpinan, perencanaan produksi, promosi pemasaran, pembukuan kas, serta logistik usaha secara mandiri.'
      });
    } else if (rawAllMembers.length === 2) {
      teamStructure.push({
        no: 1,
        nama: rawAllMembers[0],
        seksi: 'Ketua Kelompok & Seksi Produksi',
        singkat: 'Ketua & Produksi',
        tugas: 'Memimpin koordinasi kelompok, mengawasi alur kerja tim, dan bertanggung jawab langsung atas pengolahan serta mutu produk.'
      });
      teamStructure.push({
        no: 2,
        nama: rawAllMembers[1],
        seksi: 'Seksi Pemasaran, Keuangan & Logistik',
        singkat: 'Promosi, Keuangan & Logistik',
        tugas: 'Mengelola promosi penjualan, pembukuan kas transaksi keuangan, penyiapan kemasan, dan dokumentasi foto kegiatan.'
      });
    } else if (rawAllMembers.length === 3) {
      teamStructure.push({
        no: 1,
        nama: rawAllMembers[0],
        seksi: 'Ketua Kelompok & Seksi Keuangan',
        singkat: 'Ketua & Keuangan',
        tugas: 'Memimpin tim wirausaha, mengarahkan pembagian tugas, mengelola kas modal kerja, dan menyusun laporan pembukuan laba/rugi.'
      });
      teamStructure.push({
        no: 2,
        nama: rawAllMembers[1],
        seksi: 'Seksi Produksi & Logistik',
        singkat: 'Produksi & Logistik',
        tugas: 'Menyiapkan bahan baku, mengeksekusi tahapan pembuatan produk, merawat peralatan kerja, dan memastikan kemasan siap pakai.'
      });
      teamStructure.push({
        no: 3,
        nama: rawAllMembers[2],
        seksi: 'Seksi Pemasaran & Dokumentasi',
        singkat: 'Promosi & Dokumentasi',
        tugas: 'Menjalankan promosi offline dan online (WhatsApp/Instagram), melayani pembeli, serta mendokumentasikan setiap proses wirausaha.'
      });
    } else if (rawAllMembers.length === 4) {
      teamStructure.push({
        no: 1,
        nama: rawAllMembers[0],
        seksi: roleDefinitions[0].seksi,
        singkat: roleDefinitions[0].singkat,
        tugas: roleDefinitions[0].tugas
      });
      teamStructure.push({
        no: 2,
        nama: rawAllMembers[1],
        seksi: roleDefinitions[1].seksi,
        singkat: roleDefinitions[1].singkat,
        tugas: roleDefinitions[1].tugas
      });
      teamStructure.push({
        no: 3,
        nama: rawAllMembers[2],
        seksi: roleDefinitions[2].seksi,
        singkat: roleDefinitions[2].singkat,
        tugas: roleDefinitions[2].tugas
      });
      teamStructure.push({
        no: 4,
        nama: rawAllMembers[3],
        seksi: 'Seksi Keuangan, Logistik & Dokumentasi',
        singkat: 'Keuangan & Logistik',
        tugas: 'Mengelola pencatatan kas modal/pendapatan, pengadaan peralatan kerja, pengemasan produk, dan dokumentasi foto kegiatan.'
      });
    } else {
      rawAllMembers.forEach((member, idx) => {
        if (idx === 0) {
          teamStructure.push({
            no: 1,
            nama: member,
            seksi: roleDefinitions[0].seksi,
            singkat: roleDefinitions[0].singkat,
            tugas: roleDefinitions[0].tugas
          });
        } else if (idx === 1) {
          teamStructure.push({
            no: 2,
            nama: member,
            seksi: roleDefinitions[1].seksi,
            singkat: roleDefinitions[1].singkat,
            tugas: roleDefinitions[1].tugas
          });
        } else if (idx === 2) {
          teamStructure.push({
            no: 3,
            nama: member,
            seksi: roleDefinitions[2].seksi,
            singkat: roleDefinitions[2].singkat,
            tugas: roleDefinitions[2].tugas
          });
        } else if (idx === 3) {
          teamStructure.push({
            no: 4,
            nama: member,
            seksi: roleDefinitions[3].seksi,
            singkat: roleDefinitions[3].singkat,
            tugas: roleDefinitions[3].tugas
          });
        } else if (idx === 4) {
          teamStructure.push({
            no: 5,
            nama: member,
            seksi: roleDefinitions[4].seksi,
            singkat: roleDefinitions[4].singkat,
            tugas: roleDefinitions[4].tugas
          });
        } else {
          const extraRoleIdx = ((idx - 5) % 2 === 0) ? 1 : 2;
          const roleBase = roleDefinitions[extraRoleIdx];
          teamStructure.push({
            no: idx + 1,
            nama: member,
            seksi: `${roleBase.singkat} (Anggota Pelaksana)`,
            singkat: `${roleBase.singkat} (Pelaksana)`,
            tugas: `Mendukung pelaksanaan teknis pada ${roleBase.seksi.toLowerCase()} guna mempercepat alur kerja dan kelancaran usaha.`
          });
        }
      });
    }

    const finalEquipmentList = splitLines(data.alatProduksi || data.alat)
      .map(line => line.replace(/^[-*•\d+.]\s*/, ''))
      .filter(Boolean);
    const packagingList = splitLines(data.kemasanProduk)
      .map(line => line.replace(/^[-*•\d+.]\s*/, ''))
      .filter(Boolean);
    const referenceList = splitLines(data.sumberReferensi)
      .map(line => line.replace(/^[-*•\d+.]\s*/, ''))
      .filter(Boolean);

    const ctx = {
      namaKelompok: data.namaKelompok || 'Belum diisi',
      ketuaKelompok: data.ketuaKelompok || (rawAllMembers[0] || 'Belum diisi'),
      allMembers: rawAllMembers,
      teamStructure,
      finalEquipmentList,
      packagingList,
      referenceList,
      anggota: anggotaArr,
      namaProduk: data.namaProduk || 'Produk Unggulan PKWU',
      deskripsiProduk: data.deskripsiProduk || '',
      keunggulanProduk: data.keunggulanProduk || '',
      strategiPemasaran: data.strategiPemasaran || '',
      tempatPraktik: data.tempatPraktik || '',
      alatProduksi: data.alatProduksi || (data.alat ? data.alat : ''),
      bahanBaku: data.bahanBaku || (data.bahan ? data.bahan : ''),
      alat: data.alatProduksi || data.alat || '',
      bahan: data.bahan || data.bahanBaku || '',
      rincianBahan: ingredientDetails,
      prosesProduksi: data.prosesProduksi || '',
      langkahProduksi: data.langkahProduksi || '',
      photos: Array.isArray(data.photos) ? data.photos.map(photo => {
        if (typeof photo === 'string') return { dataUrl: photo, width: 0, height: 0 };
        if (photo && typeof photo.dataUrl === 'string') {
          return {
            dataUrl: photo.dataUrl,
            width: Number(photo.width) || 0,
            height: Number(photo.height) || 0
          };
        }
        return null;
      }) : [],
      targetPasar: data.targetPasar || 'Belum ditentukan',
      strategiPemasaran: data.strategiPemasaran || '',
      hargaJual, biayaBahan, biayaOperasional, biayaLainnya,
      totalModal, unitProduksi, unitTerjual,
      jumlahProduksi: unitProduksi,
      jumlahTerjual: unitTerjual,
      hpp, totalPendapatan, totalHPP, labaKotor, marginLaba,
      biayaVariabelPerUnit, marginKontribusiPerUnit, bep, bepUnit: bep, hasTotalModalInput,
      isMushroomCrispy,
      formattedHargaJual: formatRupiah(hargaJual),
      formattedBiayaBahan: formatRupiah(biayaBahan),
      formattedBiayaOperasional: formatRupiah(biayaOperasional),
      formattedBiayaLainnya: formatRupiah(biayaLainnya),
      formattedTotalModal: formatRupiah(totalModal),
      formattedHpp: formatRupiah(hpp),
      formattedTotalOmset: formatRupiah(totalPendapatan),
      formattedLaba: formatRupiah(labaKotor),
      unitLabel: isMushroomCrispy ? 'pcs' : 'unit',
      mataPelajaran: data.mataPelajaran || 'Prakarya dan Kewirausahaan (PKWU)',
      kelas: data.kelas || 'Belum diisi',
      sekolah: data.sekolah || 'Belum diisi',
      kategori: cat.label,
      kota: data.kota || 'Belum diisi',
      guru: data.guru || 'Belum diisi',
      tahunAjaran: data.tahunAjaran || 'Belum diisi',
      tanggalPraktik: formatTanggal(data.tanggalPraktik || data.tanggal),
      tanggal: formatTanggal(data.tanggal || data.tanggalPraktik),
      catKey, cat, v,
      swot: isMushroomCrispy ? {
        strengths: ['Jamur tiram mudah diolah menjadi camilan dengan tekstur renyah.', 'Bumbu dapat disesuaikan dengan selera calon pembeli.', 'Produk dapat dijual dalam kemasan porsi kecil yang praktis.', 'Proses produksi dapat dilakukan dengan peralatan dapur sederhana.'],
        weaknesses: ['Kadar air jamur tinggi sehingga perlu ditiriskan dengan baik sebelum digoreng.', 'Kerenyahan dapat berkurang jika produk atau kemasan terkena udara.', 'Hasil produksi bergantung pada ketepatan suhu dan lama penggorengan.', 'Kapasitas produksi awal masih terbatas oleh alat dan waktu kerja kelompok.'],
        opportunities: ['Camilan dapat ditawarkan kepada siswa dan guru di lingkungan sekolah.', 'Varian rasa dapat dikembangkan setelah mendapat masukan konsumen.', 'Penjualan dapat dilakukan melalui pesanan langsung dan bazar sekolah.', 'Bahan baku dapat diperoleh dari pemasok jamur di sekitar wilayah usaha.'],
        threats: ['Harga minyak goreng dan jamur tiram dapat berubah.', 'Produk sejenis mudah ditemukan dan memiliki banyak pilihan rasa.', 'Camilan mudah melempem apabila kemasan tidak tertutup rapat.', 'Minat beli dapat berubah sesuai harga dan selera konsumen.']
      } : cat.swot
    };

    const kpText = [
      `Puji syukur kami panjatkan kepada Tuhan Yang Maha Esa karena atas rahmat dan karunia-Nya, laporan praktik kewirausahaan ini dapat disusun dengan baik. Laporan ini dibuat sebagai bagian dari pembelajaran ${ctx.mataPelajaran} dengan mengangkat ${ctx.namaProduk} sebagai produk praktik kewirausahaan kami.`,
      `Melalui laporan ini, kami mendokumentasikan perencanaan kegiatan, gambaran produk, proses produksi, strategi pemasaran, serta perhitungan biaya dan hasil usaha berdasarkan informasi yang dihimpun kelompok. Penyusunan laporan ini juga menjadi kesempatan bagi kami untuk memahami bahwa kegiatan wirausaha memerlukan kerja sama, ketelitian, tanggung jawab, dan evaluasi pada setiap tahapnya.`,
      `Kami menyampaikan terima kasih kepada pihak sekolah, Bapak/Ibu ${ctx.guru} selaku pembimbing, serta seluruh anggota kelompok yang telah memberikan arahan, dukungan, dan kontribusi dalam penyusunan laporan ini. Kami berharap pengalaman dan catatan yang disajikan dapat menjadi bahan pembelajaran bagi kami.`,
      `Kami menyadari bahwa laporan ini masih memiliki kekurangan, baik dalam penyajian maupun kelengkapan informasi. Oleh karena itu, kami mengharapkan kritik dan saran yang membangun agar laporan dan pelaksanaan kegiatan kewirausahaan berikutnya dapat menjadi lebih baik. Semoga laporan ini bermanfaat bagi pembaca.`
    ].join('\n\n');
    const kpParagraphs = kpText.split(/\n\s*\n/).filter(Boolean);
    const lbText = (data.manualEdits?.latarBelakang?.fullText) || (data.aiNarratives?.latarBelakang) || (isMushroomCrispy
      ? `Jamur tiram dapat diolah menjadi berbagai jenis makanan, salah satunya camilan jamur crispy. Kelompok kami memilih produk ini untuk praktik kewirausahaan karena proses pembuatannya dapat dipelajari melalui tahapan persiapan bahan, pengolahan, dan pengemasan.\n\nDalam proses tersebut, beberapa hal perlu diperhatikan, seperti kadar air jamur sebelum digoreng, ketebalan lapisan tepung, serta kondisi kemasan. Catatan mengenai tahapan ini menjadi bagian dari evaluasi agar mutu produk dapat dijaga pada kegiatan berikutnya.`
      : (LB_VARIANTS[v] ? LB_VARIANTS[v](ctx) : LB_VARIANTS[0](ctx)));
    const lbParts = lbText.split('\n\n');
    ctx.kpText = kpText;
    ctx.lbText = lbText;

    const ingredientRows = ctx.rincianBahan.map((item, index) => `
      <tr>
        <td style="padding:.4rem;border-bottom:1px solid #cbd5e1;text-align:center;">${index + 1}</td>
        <td style="padding:.4rem;border-bottom:1px solid #cbd5e1;">${escapeHtml(item.nama)}</td>
        <td style="padding:.4rem;border-bottom:1px solid #cbd5e1;text-align:right;">${escapeHtml(item.quantityLabel)}</td>
        <td style="padding:.4rem;border-bottom:1px solid #cbd5e1;text-align:right;">${escapeHtml(item.unitPriceLabel)}</td>
        <td style="padding:.4rem;border-bottom:1px solid #cbd5e1;text-align:right;">${formatRupiah(item.subtotal)}</td>
      </tr>
    `).join('');
    const langkahList = splitLines(ctx.langkahProduksi).map(step => step.replace(/^\s*\d+[\.\)]\s*/, ''));
    const langkahDefault = ctx.isMushroomCrispy
      ? [
        'Pilih dan bersihkan jamur tiram, lalu tiriskan. Siapkan bahan dan alat yang digunakan.',
        'Bumbui jamur dan lapisi dengan tepung sesuai resep kelompok.',
        'Goreng hingga matang dan renyah, lalu tiriskan. Waktu dan suhu mengikuti cara yang digunakan saat praktik.',
        'Dinginkan produk sebelum dikemas. Sesuaikan porsi, jenis kemasan, dan cara penutupan dengan praktik kelompok.'
      ]
      : ['Rincian tahapan produksi belum dicantumkan. Lengkapi dengan urutan kerja yang benar-benar dilakukan.'];
    const photoCaptions = [
      ['Persiapan bahan dan peralatan', 'Foto bahan baku dan peralatan sebelum produksi.'],
      ['Proses pengolahan', `Foto proses pembuatan ${ctx.namaProduk} oleh anggota kelompok.`],
      ['Produk dan kemasan', 'Foto produk yang telah selesai dikemas.'],
      ['Pemasaran atau penjualan', 'Foto kegiatan pemasaran atau penjualan produk.']
    ];
    const photoCards = photoCaptions.map(([title, caption], index) => `
      <figure style="margin:0;border:1px solid #94a3b8;padding:0.5rem;text-align:center;page-break-inside:avoid;break-inside:avoid;background:#fff;box-sizing:border-box;">
        ${ctx.photos[index]
          ? `<div style="width:100%;height:125px;display:flex;align-items:center;justify-content:center;overflow:hidden;margin:0 auto 0.35rem;background:#f8fafc;"><img src="${ctx.photos[index].dataUrl}" alt="${title}" style="display:block;max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;"></div>`
          : '<div style="height:125px;border:1px dashed #94a3b8;display:flex;align-items:center;justify-content:center;color:#475569;font-size:0.85rem;margin-bottom:0.35rem;">Foto belum diunggah</div>'}
        <figcaption style="font-size:0.88rem;line-height:1.35;"><strong>${index + 1}. ${title}</strong><br>${caption}</figcaption>
      </figure>
    `).join('');

    const sections = [
        // COVER (Format Baku Resmi Selaras dengan Laporan PKL)
        {
          id: 'cover', key: 'cover',
          label: 'Halaman Judul',
          html: `
            <div style="font-family:'Times New Roman',Times,serif; width:100%; height:100%; min-height:245mm; display:flex; flex-direction:column; justify-content:space-between; align-items:center; text-align:center; box-sizing:border-box; color:#000;">
              
              <!-- Judul Laporan -->
              <div style="margin-top:0.2cm;">
                <h1 style="font-family:'Times New Roman',Times,serif; font-size:14pt; font-weight:bold; margin:0 0 4px; letter-spacing:0.5px; line-height:1.25; color:#000;">LAPORAN HASIL PRAKTIK KEWIRAUSAHAAN</h1>
                <h2 style="font-family:'Times New Roman',Times,serif; font-size:14pt; font-weight:bold; margin:0 0 4px; letter-spacing:0.5px; line-height:1.25; color:#000;">PRODUK: ${ctx.namaProduk.toUpperCase()}</h2>
                <h3 style="font-family:'Times New Roman',Times,serif; font-size:12.5pt; font-weight:bold; margin:0 0 6px; letter-spacing:0.5px; line-height:1.25; color:#000;">BIDANG USAHA: ${(ctx.cat.label || ctx.kategori).toUpperCase()}</h3>
                <p style="font-family:'Times New Roman',Times,serif; font-size:11pt; font-weight:bold; margin:4px 0 8px; color:#111;">MATA PELAJARAN PRAKARYA DAN KEWIRAUSAHAAN (PKWU)</p>
                <p style="font-family:'Times New Roman',Times,serif; font-size:9.5pt; font-style:italic; margin:0 auto; max-width:88%; line-height:1.3; color:#333;">Diajukan sebagai Laporan Penilaian Praktik Kewirausahaan Berkelompok</p>
              </div>

              <!-- School Logo (Selaras dengan format PKL) -->
              <div style="margin:0.5cm auto 0.6cm; display:flex; align-items:center; justify-content:center; width:220px; height:240px;">
                <img src="${ctx.coverPhoto || 'assets/LOGO-SMKN-1-PRACI-822x1024.png'}" alt="Logo Sekolah" style="max-width:205px; max-height:235px; width:auto; height:auto; object-fit:contain; display:block; margin:0 auto;" onerror="this.onerror=null; this.src='assets/logo-smkn1pracimantoro.png';">
              </div>

              <!-- Disusun oleh & Student Identity Block (Murni Nama Anggota Kelompok Saja Tanpa Seksi/Jabatan) -->
              <div style="margin:0 auto 0.6cm;display:inline-block;text-align:left;font-family:'Times New Roman',Times,serif;font-size:11pt;width:100%;max-width:440px;">
                <p style="margin:0 0 6px; font-family:'Times New Roman',Times,serif; font-size:11.5pt; font-weight:bold; text-align:center;">Disusun oleh :</p>
                <table style="width:100%;border-collapse:collapse;border:none;margin:0 auto;font-family:'Times New Roman',Times,serif;font-size:11pt;">
                  <tr>
                    <td style="padding:2px 4px;font-weight:bold;width:38%;vertical-align:top;">NAMA KELOMPOK</td>
                    <td style="padding:2px 2px;font-weight:bold;width:4%;text-align:center;vertical-align:top;">:</td>
                    <td style="padding:2px 4px;font-weight:bold;vertical-align:top;">${(ctx.namaKelompok || '-').toUpperCase()}</td>
                  </tr>
                  <tr>
                    <td style="padding:2px 4px;font-weight:bold;vertical-align:top;">ANGGOTA KELOMPOK</td>
                    <td style="padding:2px 2px;font-weight:bold;text-align:center;vertical-align:top;">:</td>
                    <td style="padding:2px 4px;vertical-align:top;">
                      ${ctx.allMembers.map((m, i) => `<div style="margin-bottom:2px;">${i + 1}. ${m.toUpperCase()}</div>`).join('')}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:2px 4px;font-weight:bold;vertical-align:top;">KELAS</td>
                    <td style="padding:2px 2px;font-weight:bold;text-align:center;vertical-align:top;">:</td>
                    <td style="padding:2px 4px;vertical-align:top;">${(ctx.kelas || '-').toUpperCase()}</td>
                  </tr>
                  <tr>
                    <td style="padding:2px 4px;font-weight:bold;vertical-align:top;">GURU PEMBIMBING</td>
                    <td style="padding:2px 2px;font-weight:bold;text-align:center;vertical-align:top;">:</td>
                    <td style="padding:2px 4px;vertical-align:top;">${ctx.guru || '-'}</td>
                  </tr>
                </table>
              </div>

              <!-- Institution & Year Block -->
              <div style="margin-bottom:0.2cm;">
                <p style="font-family:'Times New Roman',Times,serif; margin:0; font-size:11pt; font-weight:bold; line-height:1.25; letter-spacing:0.5px; color:#000;">KELOMPOK PRAKTIK KEWIRAUSAHAAN</p>
                <p style="font-family:'Times New Roman',Times,serif; margin:3px 0 0; font-size:13pt; font-weight:bold; line-height:1.25; letter-spacing:0.5px; color:#000;">${ctx.sekolah.toUpperCase()}</p>
                <p style="font-family:'Times New Roman',Times,serif; margin:3px 0 0; font-size:11pt; font-weight:bold; line-height:1.25; color:#000;">${ctx.kota.toUpperCase()}</p>
                <p style="font-family:'Times New Roman',Times,serif; margin:10px 0 0; font-size:12pt; font-weight:bold; line-height:1.25; color:#000;">TAHUN AJARAN ${ctx.tahunAjaran}</p>
              </div>

            </div>
          `
        },

        // KATA PENGANTAR
        {
          id: 'katapengantar', key: 'katapengantar',
          label: 'Kata Pengantar',
          html: `
            <h2 class="section-doc-title" style="text-align:center;font-size:1.4rem;font-weight:700;margin-bottom:1.5rem;">KATA PENGANTAR</h2>
            ${kpParagraphs.map(paragraph => `<p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:1rem;">${escapeHtml(paragraph)}</p>`).join('')}
            
            <div style="float:right;text-align:right;margin-top:1.5rem;line-height:1.5;">
              <p>${escapeHtml(ctx.kota)}, ${escapeHtml(ctx.tanggalPraktik)}</p>
              <p style="margin-top:2.5rem;font-weight:700;">Kelompok ${ctx.namaKelompok}</p>
            </div>
            <div style="clear:both;"></div>
          `
        },

        // DAFTAR ISI (Dengan Titik-Titik Rapi & Sub-Bab Lengkap)
        {
          id: 'daftarisi', key: 'daftarisi',
          label: 'Daftar Isi',
          html: `
            <div style="font-family:'Times New Roman',serif;font-size:10.5pt;line-height:1.25;color:#111;box-sizing:border-box;">
              <h2 class="section-doc-title" style="text-align:center;font-size:14pt;font-weight:700;margin:0 0 10px;letter-spacing:0.5px">DAFTAR ISI</h2>
              <div style="text-align:right;font-size:9.5pt;font-weight:700;font-style:italic;margin-bottom:6px;padding-right:2px">Halaman</div>
              <div style="width:100%;font-size:10pt;">
                ${[
                  { label: 'HALAMAN JUDUL', page: 'i', level: 0, bold: true, isBab: true },
                  { label: 'KATA PENGANTAR', page: 'ii', level: 0, bold: true, isBab: true },
                  { label: 'DAFTAR ISI', page: 'iii', level: 0, bold: true, isBab: true },
                  { label: 'BAB I PENDAHULUAN', page: '1', level: 0, bold: true, isBab: true },
                  { label: 'A. Waktu dan Tempat Pelaksanaan', page: '1', level: 1, bold: false },
                  { label: 'B. Latar Belakang Usaha', page: '1', level: 1, bold: false },
                  { label: 'C. Visi, Misi, dan Tujuan Usaha', page: '2', level: 1, bold: false },
                  { label: 'D. Manfaat Kegiatan Usaha', page: '2', level: 1, bold: false },
                  { label: 'BAB II PROFIL PRODUK & ANALISIS BISNIS', page: '3', level: 0, bold: true, isBab: true },
                  { label: 'A. Identitas dan Deskripsi Produk', page: '3', level: 1, bold: false },
                  { label: 'B. Keunggulan Produk (Unique Selling Point)', page: '4', level: 1, bold: false },
                  { label: 'C. Struktur Organisasi Tim & Pembagian Tugas Kerja', page: '4', level: 1, bold: false },
                  { label: 'D. Analisis SWOT (Kekuatan, Kelemahan, Peluang, Ancaman)', page: '5', level: 1, bold: false },
                  { label: 'BAB III METODE PRODUKSI & OPERASIONAL', page: '6', level: 0, bold: true, isBab: true },
                  { label: 'A. Peralatan Kerja dan Bahan Baku Produksi', page: '6', level: 1, bold: false },
                  { label: 'B. Alur dan Langkah-Langkah Produksi', page: '7', level: 1, bold: false },
                  { label: 'C. Standar Higienitas, Sanitasi, dan Keselamatan Kerja (K3)', page: '8', level: 1, bold: false },
                  { label: 'D. Pengendalian Kualitas (Quality Control) & Kemasan', page: '8', level: 1, bold: false },
                  { label: 'BAB IV RENCANA PEMASARAN & STRATEGI PENJUALAN', page: '9', level: 0, bold: true, isBab: true },
                  { label: 'A. Analisis Pasar (Segmenting, Targeting, Positioning)', page: '9', level: 1, bold: false },
                  { label: 'B. Bauran Pemasaran (Marketing Mix 4P)', page: '10', level: 1, bold: false },
                  { label: 'C. Saluran dan Media Promosi yang Digunakan', page: '11', level: 1, bold: false },
                  { label: 'BAB V LAPORAN KEUANGAN & ANALISIS PROFITABILITAS', page: '12', level: 0, bold: true, isBab: true },
                  { label: 'A. Rincian Modal Awal dan Biaya Produksi', page: '12', level: 1, bold: false },
                  { label: 'B. Perhitungan Harga Pokok Produksi (HPP)', page: '13', level: 1, bold: false },
                  { label: 'C. Laporan Laba/Rugi Penjualan Riil', page: '13', level: 1, bold: false },
                  { label: 'D. Perkiraan Target Pengembalian Modal', page: '14', level: 1, bold: false },
                  { label: 'E. Evaluasi Hasil Produksi dan Penjualan', page: '15', level: 1, bold: false },
                  { label: 'BAB VI KESIMPULAN & SARAN', page: '16', level: 0, bold: true, isBab: true },
                  { label: 'A. Kesimpulan Hasil Praktik', page: '16', level: 1, bold: false },
                  { label: 'B. Saran Pengembangan Usaha', page: '17', level: 1, bold: false },
                  { label: 'LAMPIRAN DOKUMENTASI KEGIATAN', page: '18', level: 0, bold: true, isBab: true },
                  ...(ctx.referenceList.length ? [{ label: 'DAFTAR PUSTAKA', page: '19', level: 0, bold: true, isBab: true }] : [])
                ].map(e => `
                  <div class="toc-entry" style="display:flex;align-items:baseline;width:100%;margin:${e.isBab ? '4px 0 2px' : '2px 0'};box-sizing:border-box;">
                    <span class="toc-label" style="flex-shrink:0;max-width:88%;padding-right:6px;padding-left:${e.level * 18}px;${e.bold ? 'font-weight:700;' : ''}">
                      ${e.label}
                    </span>
                    <span class="toc-dots" style="flex:1 1 auto;border-bottom:1.5px dotted #333;min-width:15px;margin:0 4px 3px 4px;"></span>
                    <span class="toc-page" style="flex-shrink:0;white-space:nowrap;text-align:right;min-width:24px;${e.bold ? 'font-weight:700;' : ''}">
                      ${e.page}
                    </span>
                  </div>
                `).join('')}
              </div>
            </div>
          `
        },

        // BAB I
        {
          id: 'bab1', key: 'bab1',
          label: 'BAB I — Pendahuluan',
          html: `
            <h2 class="section-doc-title" style="text-align:center;font-size:1.35rem;font-weight:800;margin-bottom:0.25rem;">BAB I</h2>
            <h3 style="text-align:center;font-size:1.15rem;font-weight:700;margin-bottom:1.5rem;">PENDAHULUAN</h3>

            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">A. Waktu dan Tempat Pelaksanaan</h4>
            <p style="text-align:justify;line-height:1.75;margin-bottom:0.75rem;">Praktik kewirausahaan ini dilaksanakan pada ${escapeHtml(ctx.tanggalPraktik)} di ${escapeHtml(ctx.tempatPraktik || 'tempat belum dicantumkan')}.</p>

            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">B. Latar Belakang Usaha</h4>
            ${lbParts.map(p => `<p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:0.75rem;">${p}</p>`).join('')}

            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">C. Visi, Misi, dan Tujuan Usaha</h4>
            <p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:0.5rem;">Dalam menjalankan usaha <em>${ctx.namaProduk}</em>, kelompok kami merumuskan visi dan misi sebagai pemandu operasional:</p>
            <div style="background:#f8fafc;border-left:4px solid #0284c7;padding:0.75rem 1.25rem;margin-bottom:1rem;border-radius:4px;">
              <p style="margin:0 0 0.4rem;font-weight:700;color:#0f172a;">Visi Usaha:</p>
              <p style="margin:0;font-style:italic;color:#334155;">"${ctx.isMushroomCrispy ? 'Mengembangkan produk Jamur Crispy yang dibuat dengan proses bersih dan memperhatikan mutu.' : `Mengembangkan usaha ${ctx.cat.label.toLowerCase()} dengan memperhatikan mutu produk dan pelayanan.`}"</p>
            </div>
            <p style="font-weight:700;margin:0.5rem 0 0.25rem;">Misi Usaha:</p>
            <ol style="margin-left:2rem;line-height:1.75;margin-bottom:0.75rem;">
              ${ctx.isMushroomCrispy
                ? '<li>Memilih jamur tiram yang layak olah dan menyiapkan bahan sesuai kebutuhan produksi.</li><li>Mencatat takaran, biaya, jumlah produk, dan hasil penjualan secara teratur.</li><li>Menjaga kerenyahan produk melalui proses penirisan dan pengemasan yang sesuai.</li><li>Meminta tanggapan pembeli sebagai bahan evaluasi rasa, ukuran porsi, dan harga.</li>'
                : `<li>Menggunakan bahan baku yang sesuai dengan kebutuhan produk ${ctx.namaProduk}.</li><li>Menetapkan harga jual dengan mempertimbangkan biaya produksi dan kemampuan pasar.</li><li>Mencatat pesanan serta transaksi agar kegiatan usaha dapat dievaluasi.</li><li>Menjaga mutu produk dan menindaklanjuti masukan pelanggan.</li>`}
            </ol>
            <p style="font-weight:700;margin:0.5rem 0 0.25rem;">Tujuan Kegiatan Wirausaha:</p>
            <ol style="margin-left:2rem;line-height:1.75;margin-bottom:1rem;">
              <li>Menerapkan materi mata pelajaran ${ctx.mataPelajaran} melalui praktik kewirausahaan.</li>
              <li>Melatih pembagian tugas dan kerja sama kelompok dalam menjalankan kegiatan usaha.</li>
              <li>Berlatih menghitung modal, harga pokok produksi, dan titik impas berdasarkan data kegiatan.</li>
              <li>Mengevaluasi proses produksi, pemasaran, serta pencatatan keuangan.</li>
            </ol>

            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">D. Manfaat Kegiatan</h4>
            <ul style="margin-left:2rem;line-height:1.75;margin-bottom:1rem;">
              <li><strong>Bagi siswa:</strong> Mendapat kesempatan berlatih merencanakan usaha, membagi tugas, dan mencatat hasil kegiatan.</li>
              <li><strong>Bagi sekolah:</strong> Menjadi bahan pembelajaran praktik kewirausahaan sesuai tujuan mata pelajaran.</li>
              <li><strong>Bagi konsumen:</strong> Mendapat pilihan produk yang dibuat kelompok dan dapat memberi masukan terhadap produk tersebut.</li>
            </ul>
          `
        },

        // BAB II
        {
          id: 'bab2', key: 'bab2',
          label: 'BAB II — Profil Produk & Analisis Bisnis',
          html: `
            <h2 class="section-doc-title" style="text-align:center;font-size:1.35rem;font-weight:800;margin-bottom:0.25rem;">BAB II</h2>
            <h3 style="text-align:center;font-size:1.15rem;font-weight:700;margin-bottom:1.5rem;">PROFIL PRODUK &amp; ANALISIS BISNIS</h3>

            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">A. Identitas dan Deskripsi Produk</h4>
            <table class="pkwu-data-table" style="width:100%;border-collapse:collapse;margin:0.5rem 0 1rem;font-size:10pt;border:1px solid #94a3b8;">
              <tbody>
                <tr style="border-bottom:1px solid #cbd5e1;"><td style="padding:0.45rem 0.6rem;font-weight:700;width:35%;background:#f8fafc;">Nama Produk</td><td style="padding:0.45rem 0.6rem;">${escapeHtml(ctx.namaProduk)}</td></tr>
                <tr style="border-bottom:1px solid #cbd5e1;"><td style="padding:0.45rem 0.6rem;font-weight:700;background:#f8fafc;">Kategori</td><td style="padding:0.45rem 0.6rem;">${escapeHtml(ctx.cat.label)}</td></tr>
                <tr style="border-bottom:1px solid #cbd5e1;"><td style="padding:0.45rem 0.6rem;font-weight:700;background:#f8fafc;">Kelompok Usaha</td><td style="padding:0.45rem 0.6rem;">${escapeHtml(ctx.namaKelompok)}</td></tr>
                <tr style="border-bottom:1px solid #cbd5e1;"><td style="padding:0.45rem 0.6rem;font-weight:700;background:#f8fafc;">Harga Jual</td><td style="padding:0.45rem 0.6rem;font-weight:700;color:#0f172a;">${formatRupiah(ctx.hargaJual)} per ${ctx.unitLabel}</td></tr>
                <tr><td style="padding:0.45rem 0.6rem;font-weight:700;background:#f8fafc;">Target Konsumen</td><td style="padding:0.45rem 0.6rem;">${escapeHtml(ctx.targetPasar)}</td></tr>
              </tbody>
            </table>

            <p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:1rem;">${escapeHtml(ctx.deskripsiProduk || (ctx.isMushroomCrispy
              ? `${ctx.namaProduk} adalah camilan berbahan jamur tiram yang diolah dengan lapisan tepung berbumbu. Rasa, takaran, dan jenis kemasan mengikuti hasil praktik kelompok.`
              : `Deskripsi bahan, bentuk, dan fungsi ${ctx.namaProduk} belum diisi.`))}</p>

            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">B. Keunggulan Produk (Unique Selling Point)</h4>
            <p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:0.75rem;">${ctx.keunggulanProduk
              ? escapeHtml(ctx.keunggulanProduk)
              : 'Keunggulan produk belum dicatat. Bagian ini dapat dilengkapi berdasarkan rasa, ukuran, harga, atau ciri lain yang benar-benar dimiliki produk.'}</p>
            <ul style="margin-left:2rem;line-height:1.75;margin-bottom:1.25rem;">
              ${ctx.isMushroomCrispy
                ? '<li>Jamur tiram digunakan sebagai bahan utama produk.</li><li>Tekstur, bumbu, ukuran porsi, dan kemasan dapat dijelaskan lebih rinci sesuai hasil praktik.</li>'
                : '<li>Lengkapi ciri pembeda produk berdasarkan bahan, bentuk, fungsi, harga, atau tanggapan konsumen yang benar-benar diperoleh.</li>'}
            </ul>

            <!-- SUB-BAB C: STRUKTUR ORGANISASI TIM & PEMBAGIAN TUGAS (SEKSI-SEKSI) -->
            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">C. Struktur Organisasi Tim &amp; Pembagian Tugas Kerja (Job Description)</h4>
            <p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:0.75rem;">Pembagian tugas kerja kelompok disusun agar setiap tahapan operasional usaha dapat terlaksana secara teratur dan bertanggung jawab:</p>
            <table class="pkwu-data-table" style="width:100%;border-collapse:collapse;margin:0.5rem 0 1.25rem;font-size:9.5pt;border:1px solid #94a3b8;">
              <thead>
                <tr style="background:#f1f5f9;border-bottom:2px solid #94a3b8;">
                  <th style="padding:0.45rem 0.4rem;text-align:center;width:6%;">No.</th>
                  <th style="padding:0.45rem 0.6rem;text-align:left;width:24%;">Nama Personel</th>
                  <th style="padding:0.45rem 0.6rem;text-align:left;width:26%;">Seksi / Jabatan</th>
                  <th style="padding:0.45rem 0.6rem;text-align:left;">Uraian Tugas Pokok</th>
                </tr>
              </thead>
              <tbody>
                ${ctx.teamStructure.map(member => `
                  <tr style="border-bottom:1px solid #cbd5e1;">
                    <td style="padding:0.45rem 0.4rem;text-align:center;vertical-align:top;">${member.no}</td>
                    <td style="padding:0.45rem 0.6rem;font-weight:700;vertical-align:top;">${escapeHtml(member.nama)}</td>
                    <td style="padding:0.45rem 0.6rem;vertical-align:top;">${escapeHtml(member.seksi)}</td>
                    <td style="padding:0.45rem 0.6rem;vertical-align:top;line-height:1.4;">${escapeHtml(member.tugas)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>

            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">D. Analisis SWOT (Strengths, Weaknesses, Opportunities, Threats)</h4>
            <p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:0.75rem;">Pemetaan SWOT berikut merangkum faktor yang dapat dipertimbangkan kelompok. Periksa kembali setiap poin agar sesuai dengan kondisi usaha yang sebenarnya.</p>
            
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin:1rem 0 1.5rem;">
              <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:4px;padding:0.75rem;">
                <p style="font-weight:800;color:#166534;margin:0 0 0.5rem;font-size:0.95rem;">STRENGTHS (Kekuatan Internal)</p>
                <ul style="margin:0;padding-left:1.25rem;font-size:0.88rem;line-height:1.6;color:#111827;">
                  ${ctx.swot.strengths.map(s => `<li>${s}</li>`).join('')}
                </ul>
              </div>

              <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:4px;padding:0.75rem;">
                <p style="font-weight:800;color:#92400e;margin:0 0 0.5rem;font-size:0.95rem;">WEAKNESSES (Kelemahan Internal)</p>
                <ul style="margin:0;padding-left:1.25rem;font-size:0.88rem;line-height:1.6;color:#111827;">
                  ${ctx.swot.weaknesses.map(w => `<li>${w}</li>`).join('')}
                </ul>
              </div>

              <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:4px;padding:0.75rem;">
                <p style="font-weight:800;color:#1e40af;margin:0 0 0.5rem;font-size:0.95rem;">OPPORTUNITIES (Peluang Eksternal)</p>
                <ul style="margin:0;padding-left:1.25rem;font-size:0.88rem;line-height:1.6;color:#111827;">
                  ${ctx.swot.opportunities.map(o => `<li>${o}</li>`).join('')}
                </ul>
              </div>

              <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:4px;padding:0.75rem;">
                <p style="font-weight:800;color:#991b1b;margin:0 0 0.5rem;font-size:0.95rem;">THREATS (Ancaman Eksternal)</p>
                <ul style="margin:0;padding-left:1.25rem;font-size:0.88rem;line-height:1.6;color:#111827;">
                  ${ctx.swot.threats.map(t => `<li>${t}</li>`).join('')}
                </ul>
              </div>
            </div>
          `
        },

        // BAB III
        {
          id: 'bab3', key: 'bab3',
          label: 'BAB III — Metode Produksi & Operasional',
          html: `
            <h2 class="section-doc-title" style="text-align:center;font-size:1.35rem;font-weight:800;margin-bottom:0.25rem;">BAB III</h2>
            <h3 style="text-align:center;font-size:1.15rem;font-weight:700;margin-bottom:1.5rem;">METODE PRODUKSI &amp; OPERASIONAL</h3>

            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">A. Peralatan Kerja dan Bahan Baku Produksi</h4>
            <p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:0.75rem;">Sebelum mulai produksi, kami menyiapkan semua peralatan dan bahan yang dibutuhkan. Berikut adalah daftar peralatan dan bahan yang kami gunakan selama membuat ${ctx.namaProduk}:</p>
            
            <p style="font-weight:700;color:#0f172a;margin:0.9rem 0 0.35rem;font-size:0.95rem;">Peralatan yang Digunakan</p>
            ${ctx.finalEquipmentList.length
              ? `<ul style="margin:0 0 1rem 1.5rem;padding-left:1rem;line-height:1.65;">${ctx.finalEquipmentList.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
              : '<p style="margin:0 0 1rem;color:#475569;">Rincian peralatan belum dicantumkan.</p>'}

            <p style="font-weight:700;color:#0f172a;margin:0.9rem 0 0.35rem;font-size:0.95rem;">Bahan Baku dan Biaya</p>
            ${ctx.rincianBahan && ctx.rincianBahan.length ? `
              <table class="pkwu-data-table" style="width:100%;border-collapse:collapse;margin-bottom:1.25rem;font-size:0.88rem;border:1px solid #cbd5e1;">
                <thead>
                  <tr style="background:#f1f5f9;border-bottom:2px solid #94a3b8;">
                    <th style="padding:.45rem;text-align:center;width:6%;">No.</th>
                    <th style="padding:.45rem;text-align:left;">Nama Bahan</th>
                    <th style="padding:.45rem;text-align:right;width:18%;">Takaran / Jumlah</th>
                    <th style="padding:.45rem;text-align:right;width:22%;">Harga per Satuan</th>
                    <th style="padding:.45rem;text-align:right;width:20%;">Subtotal Biaya</th>
                  </tr>
                </thead>
                <tbody>${ingredientRows}</tbody>
                <tfoot>
                  <tr style="font-weight:700;border-top:2px solid #94a3b8;background:#f8fafc;">
                    <td colspan="4" style="padding:.5rem;text-align:right;">Total Pengeluaran Bahan Baku:</td>
                    <td style="padding:.5rem;text-align:right;color:#0f172a;font-weight:800;">${formatRupiah(ctx.rincianBahan.reduce((sum, item) => sum + item.subtotal, 0))}</td>
                  </tr>
                </tfoot>
              </table>
            ` : '<p style="margin:0 0 1rem;color:#475569;">Rincian bahan dan biayanya belum dicantumkan.</p>'}

            <p style="font-weight:700;color:#0f172a;margin:0.9rem 0 0.35rem;font-size:0.95rem;">Kemasan Produk</p>
            ${ctx.packagingList.length
              ? `<ul style="margin:0 0 1rem 1.5rem;padding-left:1rem;line-height:1.65;">${ctx.packagingList.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
              : '<p style="margin:0 0 1rem;color:#475569;">Jenis kemasan belum dicantumkan.</p>'}

            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">B. Alur dan Langkah-Langkah Produksi</h4>
            <p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:0.75rem;">${langkahList.length
              ? 'Tahapan produksi yang dicatat kelompok adalah sebagai berikut:'
              : `Berikut contoh alur pembuatan ${escapeHtml(ctx.namaProduk)}. Sesuaikan dengan proses yang benar-benar dilakukan kelompok.`}</p>
            <ol style="margin:0 0 1.5rem 1.5rem;padding-left:1rem;line-height:1.75;">
              ${(langkahList.length ? langkahList : langkahDefault).map(step => `<li style="margin-bottom:0.45rem;">${escapeHtml(step)}</li>`).join('')}
            </ol>

            <!-- SUB-BAB C: STANDAR HIGIENITAS & K3 -->
            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">C. Standar Higienitas, Sanitasi, dan Keselamatan Kerja (K3)</h4>
            <p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:0.75rem;">Kebersihan dan keselamatan kerja perlu diperhatikan selama produksi. Langkah berikut dapat disesuaikan dengan praktik kelompok:</p>
            <ol style="margin-left:2rem;line-height:1.75;margin-bottom:1rem;">
              <li><strong>Kebersihan diri:</strong> Cuci tangan sebelum mengolah bahan dan gunakan perlengkapan pelindung yang sesuai.</li>
              <li><strong>Kebersihan alat dan tempat kerja:</strong> Bersihkan alat serta area kerja sebelum dan sesudah digunakan.</li>
              <li><strong>Keselamatan kerja:</strong> Berhati-hati saat menggunakan kompor, minyak panas, atau alat tajam.</li>
            </ol>

            <!-- SUB-BAB D: PENGENDALIAN MUTU & KEMASAN -->
            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">D. Pengendalian Kualitas (Quality Control) &amp; Kemasan</h4>
            <p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:0.75rem;">Pengecekan mutu dapat dilakukan pada bahan, proses pengolahan, dan produk sebelum dikemas:</p>
            <ol style="margin-left:2rem;line-height:1.75;margin-bottom:1rem;">
              <li><strong>Bahan:</strong> Gunakan jamur yang masih layak olah dan singkirkan bagian yang rusak.</li>
              <li><strong>Proses:</strong> Periksa kematangan dan kerenyahan produk sebelum diangkat.</li>
              <li><strong>Sebelum dikemas:</strong> Pastikan produk sudah cukup dingin, porsi sesuai rencana, dan kemasan tertutup dengan baik.</li>
            </ol>
          `
        },

        // BAB IV
        {
          id: 'bab4', key: 'bab4',
          label: 'BAB IV — Rencana Pemasaran & Strategi Penjualan',
          html: `
            <h2 class="section-doc-title" style="text-align:center;font-size:1.35rem;font-weight:800;margin-bottom:0.25rem;">BAB IV</h2>
            <h3 style="text-align:center;font-size:1.15rem;font-weight:700;margin-bottom:1.5rem;">RENCANA PEMASARAN &amp; STRATEGI PENJUALAN</h3>

            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">A. Analisis Pasar (STP: Segmenting, Targeting, Positioning)</h4>
            <p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:0.75rem;">Bagian ini menjelaskan calon konsumen dan cara pemasaran yang direncanakan atau benar-benar dilakukan kelompok.</p>
            
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:1rem;margin-bottom:1.25rem;">
              <p style="margin:0 0 0.5rem;line-height:1.7;"><strong>1. Segmenting (Segmentasi Pasar):</strong><br>
              Calon konsumen ditentukan berdasarkan lingkungan penjualan dan kebutuhan produk. Rincian segmen yang dicatat kelompok: <em>${escapeHtml(ctx.targetPasar)}</em>.</p>
              
              <p style="margin:0 0 0.5rem;line-height:1.7;"><strong>2. Targeting (Sasaran Pasar):</strong><br>
              Sasaran utama yang dipilih kelompok adalah <em>${escapeHtml(ctx.targetPasar)}</em>.</p>

              <p style="margin:0;line-height:1.7;"><strong>3. Positioning (Citra Produk):</strong><br>
              ${ctx.isMushroomCrispy
                ? `<em>${escapeHtml(ctx.namaProduk)}</em> direncanakan sebagai camilan berbahan jamur tiram dengan harga ${formatRupiah(ctx.hargaJual)} per kemasan.`
                : `<em>${escapeHtml(ctx.namaProduk)}</em> merupakan produk kategori ${escapeHtml(ctx.cat.label.toLowerCase())} dengan harga ${formatRupiah(ctx.hargaJual)} per ${ctx.unitLabel}.`}</p>
            </div>

            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">B. Bauran Pemasaran (Marketing Mix 4P)</h4>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-bottom:1.25rem;">
              <div style="background:#f1f5f9;padding:1rem;border-radius:6px;border-left:4px solid #0284c7;">
                <p style="margin:0 0 0.25rem;font-weight:800;color:#0f172a;">1. PRODUCT (Produk)</p>
                <p style="margin:0;font-size:0.9rem;line-height:1.6;color:#334155;">${ctx.isMushroomCrispy ? `${escapeHtml(ctx.namaProduk)} menggunakan jamur tiram sebagai bahan utama. Rincian resep dan tahap pengolahan mengikuti catatan kelompok.` : `${escapeHtml(ctx.namaProduk)} dibuat dengan bahan dan tahapan produksi yang dicatat kelompok.`}</p>
              </div>
              <div style="background:#f1f5f9;padding:1rem;border-radius:6px;border-left:4px solid #16a34a;">
                <p style="margin:0 0 0.25rem;font-weight:800;color:#0f172a;">2. PRICE (Harga)</p>
                <p style="margin:0;font-size:0.9rem;line-height:1.6;color:#334155;">Harga jual ditetapkan sebesar <strong>${formatRupiah(ctx.hargaJual)} per pcs</strong>. Kesesuaian harga dengan biaya produksi perlu dievaluasi melalui perhitungan HPP dan hasil penjualan.</p>
              </div>
              <div style="background:#f1f5f9;padding:1rem;border-radius:6px;border-left:4px solid #ca8a04;">
                <p style="margin:0 0 0.25rem;font-weight:800;color:#0f172a;">3. PLACE (Tempat / Distribusi)</p>
                <p style="margin:0;font-size:0.9rem;line-height:1.6;color:#334155;">Tempat atau cara penyerahan produk mengikuti saluran yang dipilih kelompok dan dapat dilengkapi pada catatan kegiatan.</p>
              </div>
              <div style="background:#f1f5f9;padding:1rem;border-radius:6px;border-left:4px solid #9333ea;">
                <p style="margin:0 0 0.25rem;font-weight:800;color:#0f172a;">4. PROMOTION (Promosi)</p>
                <p style="margin:0;font-size:0.9rem;line-height:1.6;color:#334155;">${escapeHtml(ctx.strategiPemasaran || 'Cara promosi belum dicantumkan.')}</p>
              </div>
            </div>

            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">C. Saluran dan Media Promosi yang Digunakan</h4>
            <p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:0.75rem;">Saluran pemasaran yang dicatat kelompok:</p>
            ${ctx.strategiPemasaran
              ? `<p style="text-align:justify;line-height:1.75;margin-bottom:1rem;">${escapeHtml(ctx.strategiPemasaran)}</p>`
              : '<p style="margin-bottom:1rem;color:#475569;">Belum ada saluran pemasaran yang dicantumkan.</p>'}
          `
        },

        // BAB V
        {
          id: 'bab5', key: 'bab5',
          label: 'BAB V — Laporan Keuangan & Analisis Profitabilitas',
          html: `
            <h2 class="section-doc-title" style="text-align:center;font-size:1.35rem;font-weight:800;margin-bottom:0.25rem;">BAB V</h2>
            <h3 style="text-align:center;font-size:1.15rem;font-weight:700;margin-bottom:1.5rem;">LAPORAN KEUANGAN &amp; ANALISIS PROFITABILITAS</h3>

            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">A. Total Modal dan Biaya Produksi</h4>
            <p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:0.75rem;">Total pengeluaran produksi yang dimasukkan kelompok adalah <strong>${formatRupiah(ctx.totalModal)}</strong>. Angka ini seharusnya mencakup biaya bahan, kemasan, dan operasional. Rincian bahan ditampilkan pada BAB III dan sudah termasuk dalam total modal, bukan biaya tambahan.</p>

            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">B. Perhitungan Harga Pokok Produksi (HPP)</h4>
            <table class="pkwu-data-table" style="width:100%;border-collapse:collapse;margin:0.5rem 0 1.25rem;font-size:10pt;border:1px solid #94a3b8;">
              <thead>
                <tr style="background:#f1f5f9;border-bottom:2px solid #94a3b8;">
                  <th style="padding:0.5rem 0.6rem;text-align:left;">Komponen Perhitungan</th>
                  <th style="padding:0.5rem 0.6rem;text-align:right;width:35%;">Nilai / Rincian</th>
                </tr>
              </thead>
              <tbody>
                <tr style="border-bottom:1px solid #cbd5e1;"><td style="padding:0.45rem 0.6rem;">Total Biaya Produksi (TC)</td><td style="padding:0.45rem 0.6rem;text-align:right;font-weight:700;">${formatRupiah(ctx.totalModal)}</td></tr>
                <tr style="border-bottom:1px solid #cbd5e1;"><td style="padding:0.45rem 0.6rem;">Jumlah Produk yang Dihasilkan (Q)</td><td style="padding:0.45rem 0.6rem;text-align:right;font-weight:700;">${ctx.unitProduksi} ${ctx.unitLabel}</td></tr>
                <tr style="border-bottom:1px solid #cbd5e1;background:#f8fafc;"><td style="padding:0.45rem 0.6rem;font-weight:700;">Harga Pokok Produksi (HPP = TC / Q)</td><td style="padding:0.45rem 0.6rem;text-align:right;font-weight:700;color:#0f172a;">${formatRupiah(ctx.hpp)} / ${ctx.unitLabel}</td></tr>
                <tr style="border-bottom:1px solid #cbd5e1;"><td style="padding:0.45rem 0.6rem;">Harga Jual yang Ditetapkan</td><td style="padding:0.45rem 0.6rem;text-align:right;font-weight:700;">${formatRupiah(ctx.hargaJual)} / ${ctx.unitLabel}</td></tr>
                <tr><td style="padding:0.45rem 0.6rem;">Selisih Margin Kotor per Unit</td><td style="padding:0.45rem 0.6rem;text-align:right;font-weight:700;">${formatRupiah(ctx.hargaJual - ctx.hpp)} (${ctx.hargaJual > 0 ? Math.round(((ctx.hargaJual - ctx.hpp) / ctx.hargaJual) * 100) : 0}%)</td></tr>
              </tbody>
            </table>

            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">C. Laporan Laba/Rugi Penjualan Riil</h4>
            <p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:0.75rem;">Catatan kelompok menunjukkan produksi sebanyak ${ctx.unitProduksi} ${ctx.unitLabel} dan penjualan sebanyak <strong>${ctx.unitTerjual} ${ctx.unitLabel}</strong>. Berikut rekapitulasi berdasarkan angka yang dimasukkan:</p>
            
            <table class="pkwu-data-table" style="width:100%;border-collapse:collapse;margin-bottom:1.25rem;font-size:0.92rem;border:1px solid #cbd5e1;">
              <thead>
                <tr style="background:#f1f5f9;border-bottom:2px solid #94a3b8;">
                  <th style="padding:0.6rem;text-align:left;">Uraian Finansial</th>
                  <th style="padding:0.6rem;text-align:right;width:35%;">Jumlah</th>
                </tr>
              </thead>
              <tbody>
                <tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:0.5rem;">Total Pendapatan Kotor (Total Revenue = ${ctx.unitTerjual} ${ctx.unitLabel} × ${formatRupiah(ctx.hargaJual)})</td><td style="text-align:right;padding:0.5rem;font-weight:700;color:#16a34a;">${formatRupiah(ctx.totalPendapatan)}</td></tr>
                <tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:0.5rem;">Total Modal Produksi</td><td style="text-align:right;padding:0.5rem;color:#b91c1c;">(${formatRupiah(ctx.totalModal)})</td></tr>
                <tr style="background:${ctx.labaKotor >= 0 ? '#f0fdf4' : '#fef2f2'};font-weight:800;border-top:2px solid #0f172a;">
                  <td style="padding:0.6rem 0.5rem;font-size:1rem;color:${ctx.labaKotor >= 0 ? '#166534' : '#991b1b'};">${ctx.labaKotor >= 0 ? 'SURPLUS PENDAPATAN ATAS MODAL' : 'KEKURANGAN PENDAPATAN TERHADAP MODAL'}:</td>
                  <td style="padding:0.6rem 0.5rem;text-align:right;font-size:1.15rem;color:${ctx.labaKotor >= 0 ? '#166534' : '#991b1b'};">${formatRupiah(Math.abs(ctx.labaKotor))}</td>
                </tr>
                <tr><td style="padding:0.4rem 0.5rem;font-size:0.85rem;color:#64748b;">Rasio surplus/defisit terhadap omzet (metode sederhana)</td><td style="text-align:right;padding:0.4rem 0.5rem;font-size:0.85rem;font-weight:700;">${ctx.marginLaba}%</td></tr>
              </tbody>
            </table>

            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">D. Perkiraan Target Pengembalian Modal</h4>
            <p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:0.75rem;">Perhitungan sederhana berikut memperkirakan jumlah produk yang perlu terjual agar omzet setara dengan total modal produksi:</p>
            
            <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:1.25rem;margin-bottom:1rem;">
              <p style="margin:0 0 0.5rem;font-weight:700;color:#1e3a8a;">1. Target Pengembalian Modal (Unit):</p>
              <p style="margin:0 0 0.25rem;font-family:monospace;background:#fff;padding:0.4rem 0.75rem;border-radius:4px;display:inline-block;">Target pengembalian modal (unit) = Total Modal Produksi / Harga Jual per ${ctx.unitLabel}</p>
              <p style="margin:0.4rem 0 0.75rem;font-size:0.92rem;">${ctx.bep === null ? 'Target tidak dapat dihitung karena harga jual belum diisi.' : `Target unit = ${formatRupiah(ctx.totalModal)} / ${formatRupiah(ctx.hargaJual)} = ${ctx.bep} ${ctx.unitLabel}.`}</p>

              <p style="margin:0 0 0.5rem;font-weight:700;color:#1e3a8a;">2. Target Pengembalian Modal (Rupiah):</p>
              <p style="margin:0 0 0.25rem;font-family:monospace;background:#fff;padding:0.4rem 0.75rem;border-radius:4px;display:inline-block;">Target omzet = Target unit × Harga Jual</p>
              <p style="margin:0.4rem 0 0.75rem;font-size:0.92rem;">${ctx.bep === null ? 'Target omzet belum dapat dihitung karena harga jual belum diisi.' : `Target omzet = ${ctx.bep} pcs × ${formatRupiah(ctx.hargaJual)} = ${formatRupiah(ctx.bep * ctx.hargaJual)}`}</p>

              <hr style="border:0;border-top:1px solid #bfdbfe;margin:0.75rem 0;">
              <p style="margin:0;font-size:0.92rem;line-height:1.6;color:#1e40af;">
                ${ctx.bep === null
                  ? `Harga jual perlu diisi agar target pengembalian modal dapat dihitung.`
                  : ctx.unitTerjual >= ctx.bep
                    ? `Pada data penjualan yang dimasukkan, ${ctx.unitTerjual} pcs telah terjual. Jumlah ini ${ctx.unitTerjual > ctx.bep ? 'melampaui' : 'mencapai'} target ${ctx.bep} pcs.`
                    : `Pada data penjualan yang dimasukkan, ${ctx.unitTerjual} pcs telah terjual. Penjualan perlu mencapai ${ctx.bep} pcs agar omzet menyamai total modal, atau bertambah ${ctx.bep - ctx.unitTerjual} pcs dari jumlah saat ini.`
                }
              </p>
              <p style="margin:0.5rem 0 0;font-size:0.82rem;color:#475569;">Ini adalah perhitungan sederhana untuk memperkirakan jumlah penjualan agar omzet menyamai total modal, dengan asumsi harga jual setiap produk sama. Perhitungan belum memisahkan biaya tetap dan biaya variabel.</p>
            </div>

            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">E. Evaluasi Hasil Produksi dan Penjualan</h4>
            <p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:0.75rem;">Evaluasi dilakukan dengan membandingkan jumlah produk yang dibuat dengan jumlah yang terjual. Berdasarkan data yang dimasukkan, kelompok memproduksi ${ctx.unitProduksi} pcs dan mencatat penjualan sebanyak ${ctx.unitTerjual} pcs. ${ctx.unitProduksi >= ctx.unitTerjual ? `Dengan demikian, terdapat ${ctx.unitProduksi - ctx.unitTerjual} pcs yang belum terjual.` : `Jumlah penjualan melebihi jumlah produksi yang dicatat; data perlu diperiksa kembali.`} Pada harga ${formatRupiah(ctx.hargaJual)} per pcs, pendapatan dari penjualan yang dicatat adalah ${formatRupiah(ctx.totalPendapatan)}.</p>
            <p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:0.75rem;">HPP rata-rata tercatat sebesar ${formatRupiah(ctx.hpp)} per pcs. Selisih omzet dengan seluruh modal produksi adalah ${ctx.labaKotor >= 0 ? `surplus ${formatRupiah(ctx.labaKotor)}.` : `defisit ${formatRupiah(Math.abs(ctx.labaKotor))}.`} Angka ini merupakan perbandingan sederhana antara omzet dan modal yang dikeluarkan, bukan laba akuntansi yang memperhitungkan nilai stok belum terjual.</p>
            <p style="margin:0.5rem 0 0;font-size:0.88rem;">Catatan: jumlah produksi, penjualan, dan biaya pada bagian ini perlu disesuaikan dengan hasil kegiatan serta catatan kelompok yang sebenarnya.</p>
          `
        },

        // BAB VI
        {
          id: 'bab6', key: 'bab6',
          label: 'BAB VI — Kesimpulan & Saran',
          html: `
            <h2 class="section-doc-title" style="text-align:center;font-size:1.35rem;font-weight:800;margin-bottom:0.25rem;">BAB VI</h2>
            <h3 style="text-align:center;font-size:1.15rem;font-weight:700;margin-bottom:1.5rem;">KESIMPULAN &amp; SARAN</h3>

            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">A. Kesimpulan Hasil Praktik</h4>
            <p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:0.75rem;">Berdasarkan catatan kegiatan wirausaha ${ctx.namaProduk}, hal-hal yang dapat disimpulkan adalah sebagai berikut:</p>
            <ol style="margin-left:2rem;line-height:1.75;margin-bottom:1.25rem;">
              <li>Jumlah produk yang dicatat dalam kegiatan ini adalah ${ctx.unitProduksi} ${ctx.unitLabel}. Proses produksi perlu memperhatikan kualitas bahan dan tahapan pengolahan agar hasilnya tetap terjaga.</li>
              <li>Catatan penjualan menunjukkan ${ctx.unitTerjual} ${ctx.unitLabel} terjual dengan pendapatan sebesar <strong>${formatRupiah(ctx.totalPendapatan)}</strong>.</li>
              <li>HPP rata-rata per ${ctx.unitLabel} adalah <strong>${formatRupiah(ctx.hpp)}</strong>. Selisih omzet dengan total modal produksi adalah ${ctx.labaKotor >= 0 ? `surplus <strong>${formatRupiah(ctx.labaKotor)}</strong>` : `defisit <strong>${formatRupiah(Math.abs(ctx.labaKotor))}</strong>`}.</li>
              <li>Pencatatan biaya, jumlah produksi, dan penjualan membantu kelompok mengevaluasi hasil usaha serta menentukan hal yang perlu diperbaiki.</li>
            </ol>

            <h4 style="font-size:1.05rem;font-weight:700;margin:1.25rem 0 0.5rem;">B. Saran Pengembangan Usaha</h4>
            <p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:0.75rem;">Untuk kegiatan berikutnya, beberapa hal berikut dapat menjadi bahan evaluasi:</p>
            <ol style="margin-left:2rem;line-height:1.75;margin-bottom:1.5rem;">
              ${ctx.isMushroomCrispy
                ? '<li>Sebaiknya takaran bumbu dan tepung dicatat dengan detail dari awal supaya setiap kali produksi hasilnya bisa sama dan konsisten.</li><li>Coba beberapa variasi rasa dulu dalam skala kecil, minta pendapat teman-teman, baru kalau ada yang paling banyak disukai bisa dijadikan varian tetap.</li><li>Pastikan jamur sudah benar-benar tiris dan dingin sebelum dimasukkan ke kemasan, karena ini yang paling berpengaruh pada kerenyahan produk.</li><li>Biasakan catat berapa yang diproduksi, berapa yang terjual, dan berapa sisa setiap hari supaya keuangan lebih mudah dievaluasi.</li>'
                : '<li>Catat semua takaran dan langkah produksi supaya hasilnya bisa konsisten dari satu produksi ke produksi berikutnya.</li><li>Coba minta masukan dari pembeli secara langsung dan gunakan masukan itu untuk terus memperbaiki produk.</li><li>Sesuaikan jadwal produksi dengan waktu kosong anggota kelompok agar tidak ada yang terlalu kewalahan.</li><li>Buat catatan stok, penjualan harian, dan pengeluaran yang lebih rapi supaya laporan keuangan berikutnya lebih akurat.</li>'}
            </ol>

            <p style="text-align:justify;text-indent:2rem;line-height:1.75;margin-bottom:2rem;">Demikian laporan praktik kewirausahaan ini kami susun berdasarkan kegiatan dan catatan kelompok. Semoga laporan ini dapat menjadi bahan evaluasi bagi kelompok kami dalam merencanakan kegiatan usaha selanjutnya.</p>

            <div style="float:right;text-align:right;margin-top:1rem;line-height:1.5;">
              <p>${escapeHtml(ctx.kota)}, ${escapeHtml(ctx.tanggalPraktik)}</p>
              <p style="margin-top:2.5rem;font-weight:700;">Kelompok ${ctx.namaKelompok}</p>
            </div>
            <div style="clear:both;"></div>
          `
        },

        // LAMPIRAN
        {
          id: 'lampiran', key: 'lampiran',
          label: 'Lampiran Dokumentasi',
          html: `
            <h2 class="section-doc-title" style="text-align:center;font-size:1.35rem;font-weight:800;margin-bottom:0.25rem;">LAMPIRAN</h2>
            <h3 style="text-align:center;font-size:1.15rem;font-weight:700;margin-bottom:1.5rem;">DOKUMENTASI FOTO KEGIATAN WIRAUSAHA</h3>

            <p style="text-align:justify;line-height:1.6;margin:0 0 0.75rem;">Dokumentasi kegiatan produksi, pengemasan, dan pemasaran ${ctx.namaProduk}. Ganti setiap tempat foto dengan dokumentasi kegiatan kelompok yang sebenarnya.</p>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.6rem;align-items:start;">
              ${photoCards}
            </div>
          `
        }
      ];

    if (ctx.referenceList.length) {
      sections.push({
        id: 'daftarpustaka',
        key: 'daftarpustaka',
        label: 'Daftar Pustaka',
        html: `
          <h2 class="section-doc-title" style="text-align:center;font-size:1.35rem;font-weight:800;margin-bottom:1rem;">DAFTAR PUSTAKA</h2>
          <ol style="margin:0 0 1rem 1.5rem;padding-left:1rem;line-height:1.75;">
            ${ctx.referenceList.map(item => `<li style="margin-bottom:0.5rem;">${escapeHtml(item)}</li>`).join('')}
          </ol>
        `
      });
    }

    const report = {
      type: 'pkwu',
      ctx,
      meta: { ctx, v },
      sections
    };

    sections.forEach(s => {
      s.key = s.key || s.id;
      if (s.key === 'cover') s.numFormat = 'none';
      else if (s.key === 'katapengantar' || s.key === 'daftarisi') s.numFormat = 'roman';
      else s.numFormat = 'decimal';
      report[s.key] = s;
    });

    return report;
  }

  function generateHtmlPreview(report, sectionKey) {
    if (!report) return '<p style="color:#888">Data laporan tidak ditemukan.</p>';
    if (sectionKey === 'all') {
      return (report.sections || []).map(item => ({
        key: item.key,
        label: item.label,
        numFormat: item.numFormat,
        html: item.html
      }));
    }
    const sec = report[sectionKey] || (report.sections || []).find(s => s.key === sectionKey);
    return sec ? sec.html : '<p style="color:#888">Bagian tidak ditemukan.</p>';
  }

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
      PageBreak, Table, TableRow, TableCell, WidthType, BorderStyle, ImageRun,
      TabStopType, Tab, LeaderType
    } = docxLib;

    const ctx = report.ctx || {};
    const font = 'Times New Roman';
    const bodySize = 24; // 12pt (half-points)
    const titleSize = 28; // 14pt
    const subTitleSize = 24; // 12pt
    const tocTabPosition = 7937; // Standard A4 right margin with 4cm left and 3cm right

    function textBody(text, opts = {}) {
      return new TextRun({
        text: String(text || ''),
        font,
        size: opts.size || bodySize,
        bold: opts.bold || false,
        italics: opts.italics || false,
        color: opts.color || '000000',
        ...opts
      });
    }

    function pTitle(text) {
      return new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 240, after: 120 },
        children: [new TextRun({ text, bold: true, font, size: titleSize })]
      });
    }

    function pChapterHeading(chapterNum, chapterTitle) {
      return [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 0, after: 80 },
          children: [new TextRun({ text: chapterNum, bold: true, font, size: titleSize })]
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 0, after: 320 },
          children: [new TextRun({ text: chapterTitle, bold: true, font, size: titleSize })]
        })
      ];
    }

    function pSubHeading(label, title) {
      return new Paragraph({
        keepWithNext: true,
        spacing: { before: 200, after: 80 },
        children: [
          new TextRun({ text: `${label} `, bold: true, font, size: subTitleSize }),
          new TextRun({ text: title, bold: true, font, size: subTitleSize })
        ]
      });
    }

    function pHeading(text) {
      return new Paragraph({
        keepWithNext: true,
        spacing: { before: 180, after: 60 },
        children: [new TextRun({ text, bold: true, font, size: bodySize })]
      });
    }

    function pBody(text, opts = {}) {
      return new Paragraph({
        alignment: opts.alignment || AlignmentType.JUSTIFIED,
        spacing: { before: 40, after: 80, line: 360 }, // 1.5 line spacing
        indent: opts.noIndent ? undefined : { firstLine: 720 }, // 1.25 cm
        children: [new TextRun({ text: String(text || ''), font, size: bodySize, ...opts.runOpts })]
      });
    }

    function pBullet(text, prefix = '•  ') {
      return new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 20, after: 40, line: 320 },
        indent: { left: 540, hanging: 360 },
        children: [
          new TextRun({ text: prefix, bold: true, font, size: bodySize }),
          new TextRun({ text: String(text || ''), font, size: bodySize })
        ]
      });
    }

    function pNumbered(num, text) {
      return new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 20, after: 40, line: 320 },
        indent: { left: 540, hanging: 360 },
        children: [
          new TextRun({ text: `${num}. `, bold: true, font, size: bodySize }),
          new TextRun({ text: String(text || ''), font, size: bodySize })
        ]
      });
    }

    async function getLogoBytes(src) {
      if (!src) return null;
      if (src.includes(',')) {
        try {
          const b64 = src.split(',')[1];
          const bin = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary');
          return Uint8Array.from(bin, c => c.charCodeAt(0));
        } catch (e) {}
      }
      if (typeof window !== 'undefined' && (src.startsWith('assets/') || src.startsWith('/') || src.startsWith('http'))) {
        try {
          const resp = await fetch(src);
          if (resp.ok) {
            const buf = await resp.arrayBuffer();
            return new Uint8Array(buf);
          }
        } catch (e) {}
      }
      if (typeof require !== 'undefined') {
        try {
          const fs = require('fs');
          const path = require('path');
          let p = path.resolve(__dirname, '..', src);
          if (!fs.existsSync(p)) p = path.resolve(__dirname, '..', 'assets', 'LOGO-SMKN-1-PRACI-822x1024.png');
          if (fs.existsSync(p)) return fs.readFileSync(p);
        } catch (e) {}
      }
      return null;
    }

    const children = [];

    // ==========================================
    // 1. COVER / HALAMAN JUDUL (Selaras format resmi SMKN 1 Pracimantoro)
    // ==========================================
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 120 },
        children: [new TextRun({ text: 'LAPORAN HASIL PRAKTIK KEWIRAUSAHAAN', bold: true, font, size: 28 })]
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 120 },
        children: [new TextRun({ text: 'PRODUK: ' + (ctx.namaProduk || 'PRODUK WIRAUSAHA').toUpperCase(), bold: true, font, size: 28 })]
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 140 },
        children: [new TextRun({ text: 'BIDANG USAHA: ' + ((ctx.cat && ctx.cat.label) || ctx.kategori || 'KREATIF').toUpperCase(), bold: true, font, size: 25 })]
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 100 },
        children: [new TextRun({ text: 'MATA PELAJARAN PRAKARYA DAN KEWIRAUSAHAAN (PKWU)', bold: true, font, size: 22 })]
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 360 },
        children: [new TextRun({ text: 'Diajukan sebagai Laporan Penilaian Praktik Kewirausahaan Berkelompok', italics: true, font, size: 20, color: '333333' })]
      })
    );

    // Cover Logo
    let logoBytes = await getLogoBytes(ctx.coverPhoto || 'assets/LOGO-SMKN-1-PRACI-822x1024.png');
    if (logoBytes) {
      children.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 100, after: 360 },
        children: [new ImageRun({ data: logoBytes, transformation: { width: 175, height: 215 } })]
      }));
    } else {
      children.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 200, after: 360 },
        children: [new TextRun({ text: '[LOGO SEKOLAH]', italics: true, color: '888888', font, size: 24 })]
      }));
    }

    // Cover Disusun Oleh Table (3 columns, borderless, matching preview)
    const membersList = (ctx.allMembers && ctx.allMembers.length > 0)
      ? ctx.allMembers
      : [ctx.namaKelompok || 'Anggota Kelompok'];

    const studentCoverTable = new Table({
      width: { size: 85, type: WidthType.PERCENTAGE },
      alignment: AlignmentType.CENTER,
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
          children: [
            new TableCell({
              width: { size: 100, type: WidthType.PERCENTAGE },
              columnSpan: 3,
              children: [new Paragraph({
                spacing: { before: 0, after: 120 },
                children: [new TextRun({ text: 'Disusun oleh :', bold: true, font, size: bodySize })]
              })]
            })
          ]
        }),
        new TableRow({
          children: [
            new TableCell({ width: { size: 36, type: WidthType.PERCENTAGE }, children: [new Paragraph({ spacing: { before: 20, after: 20 }, children: [textBody('NAMA KELOMPOK', { bold: true })] })] }),
            new TableCell({ width: { size: 4, type: WidthType.PERCENTAGE }, children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 20, after: 20 }, children: [textBody(':', { bold: true })] })] }),
            new TableCell({ width: { size: 60, type: WidthType.PERCENTAGE }, children: [new Paragraph({ spacing: { before: 20, after: 20 }, children: [textBody((ctx.namaKelompok || '-').toUpperCase(), { bold: true })] })] })
          ]
        }),
        new TableRow({
          children: [
            new TableCell({ width: { size: 36, type: WidthType.PERCENTAGE }, children: [new Paragraph({ spacing: { before: 20, after: 20 }, children: [textBody('ANGGOTA KELOMPOK', { bold: true })] })] }),
            new TableCell({ width: { size: 4, type: WidthType.PERCENTAGE }, children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 20, after: 20 }, children: [textBody(':', { bold: true })] })] }),
            new TableCell({
              width: { size: 60, type: WidthType.PERCENTAGE },
              children: membersList.map((m, i) => new Paragraph({
                spacing: { before: 10, after: 10 },
                children: [textBody(`${i + 1}. ${m.toUpperCase()}`)]
              }))
            })
          ]
        }),
        new TableRow({
          children: [
            new TableCell({ width: { size: 36, type: WidthType.PERCENTAGE }, children: [new Paragraph({ spacing: { before: 20, after: 20 }, children: [textBody('KELAS', { bold: true })] })] }),
            new TableCell({ width: { size: 4, type: WidthType.PERCENTAGE }, children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 20, after: 20 }, children: [textBody(':', { bold: true })] })] }),
            new TableCell({ width: { size: 60, type: WidthType.PERCENTAGE }, children: [new Paragraph({ spacing: { before: 20, after: 20 }, children: [textBody((ctx.kelas || '-').toUpperCase())] })] })
          ]
        }),
        new TableRow({
          children: [
            new TableCell({ width: { size: 36, type: WidthType.PERCENTAGE }, children: [new Paragraph({ spacing: { before: 20, after: 20 }, children: [textBody('GURU PEMBIMBING', { bold: true })] })] }),
            new TableCell({ width: { size: 4, type: WidthType.PERCENTAGE }, children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 20, after: 20 }, children: [textBody(':', { bold: true })] })] }),
            new TableCell({ width: { size: 60, type: WidthType.PERCENTAGE }, children: [new Paragraph({ spacing: { before: 20, after: 20 }, children: [textBody(ctx.guru || '-')] })] })
          ]
        })
      ]
    });
    children.push(studentCoverTable);

    // Cover Institution Block
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 400, after: 60 },
        children: [new TextRun({ text: 'KELOMPOK PRAKTIK KEWIRAUSAHAAN', bold: true, font, size: 22 })]
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 60 },
        children: [new TextRun({ text: (ctx.sekolah || 'SMK NEGERI 1 PRACIMANTORO').toUpperCase(), bold: true, font, size: 26 })]
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 80 },
        children: [new TextRun({ text: (ctx.kota || 'WONOGIRI').toUpperCase(), bold: true, font, size: 22 })]
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 0 },
        children: [new TextRun({ text: 'TAHUN AJARAN ' + (ctx.tahunAjaran || '2025/2026'), bold: true, font, size: 24 })]
      }),
      new Paragraph({ children: [new PageBreak()] })
    );

    // ==========================================
    // 2. KATA PENGANTAR
    // ==========================================
    children.push(pTitle('KATA PENGANTAR'));
    (ctx.kpText || 'Puji syukur kami panjatkan kepada Tuhan Yang Maha Esa atas rahmat-Nya sehingga laporan praktik kewirausahaan ini dapat kami susun dengan baik.')
      .split(/\n\s*\n/)
      .filter(Boolean)
      .forEach(p => children.push(pBody(p)));

    children.push(
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { before: 240, after: 20 },
        indent: { right: 720 },
        children: [textBody(`${ctx.kota || 'Wonogiri'}, ${ctx.tanggalPraktik || '2026'}`)]
      }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { before: 0, after: 20 },
        indent: { right: 720 },
        children: [textBody(`Kelompok ${ctx.namaKelompok || ''}`, { bold: true })]
      }),
      new Paragraph({ children: [new PageBreak()] })
    );

    // ==========================================
    // 3. DAFTAR ISI (with dot leaders)
    // ==========================================
    children.push(
      pTitle('DAFTAR ISI'),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { before: 0, after: 120 },
        children: [new TextRun({ text: 'Halaman', bold: true, italics: true, font, size: 20 })]
      })
    );

    const docxTocEntries = [
      { label: 'HALAMAN JUDUL', page: 'i', level: 0, bold: true },
      { label: 'KATA PENGANTAR', page: 'ii', level: 0, bold: true },
      { label: 'DAFTAR ISI', page: 'iii', level: 0, bold: true },
      { label: 'BAB I PENDAHULUAN', page: '1', level: 0, bold: true },
      { label: 'A. Waktu dan Tempat Pelaksanaan', page: '1', level: 1, bold: false },
      { label: 'B. Latar Belakang Usaha', page: '1', level: 1, bold: false },
      { label: 'C. Visi, Misi, dan Tujuan Usaha', page: '2', level: 1, bold: false },
      { label: 'D. Manfaat Kegiatan Usaha', page: '2', level: 1, bold: false },
      { label: 'BAB II PROFIL PRODUK & ANALISIS BISNIS', page: '3', level: 0, bold: true },
      { label: 'A. Identitas dan Deskripsi Produk', page: '3', level: 1, bold: false },
      { label: 'B. Keunggulan Produk (Unique Selling Point)', page: '4', level: 1, bold: false },
      { label: 'C. Struktur Organisasi Tim & Pembagian Tugas Kerja', page: '4', level: 1, bold: false },
      { label: 'D. Analisis SWOT (Kekuatan, Kelemahan, Peluang, Ancaman)', page: '5', level: 1, bold: false },
      { label: 'BAB III METODE PRODUKSI & OPERASIONAL', page: '6', level: 0, bold: true },
      { label: 'A. Peralatan Kerja dan Bahan Baku Produksi', page: '6', level: 1, bold: false },
      { label: 'B. Alur dan Langkah-Langkah Produksi', page: '7', level: 1, bold: false },
      { label: 'C. Standar Higienitas, Sanitasi, dan Keselamatan Kerja (K3)', page: '8', level: 1, bold: false },
      { label: 'D. Pengendalian Kualitas (Quality Control) & Kemasan', page: '8', level: 1, bold: false },
      { label: 'BAB IV RENCANA PEMASARAN & STRATEGI PENJUALAN', page: '9', level: 0, bold: true },
      { label: 'A. Analisis Pasar (Segmenting, Targeting, Positioning)', page: '9', level: 1, bold: false },
      { label: 'B. Bauran Pemasaran (Marketing Mix 4P)', page: '10', level: 1, bold: false },
      { label: 'C. Saluran dan Media Promosi yang Digunakan', page: '11', level: 1, bold: false },
      { label: 'BAB V LAPORAN KEUANGAN & ANALISIS PROFITABILITAS', page: '12', level: 0, bold: true },
      { label: 'A. Rincian Modal Awal dan Biaya Produksi', page: '12', level: 1, bold: false },
      { label: 'B. Perhitungan Harga Pokok Produksi (HPP)', page: '13', level: 1, bold: false },
      { label: 'C. Laporan Laba/Rugi Penjualan Riil', page: '13', level: 1, bold: false },
      { label: 'D. Perkiraan Target Pengembalian Modal', page: '14', level: 1, bold: false },
      { label: 'E. Evaluasi Hasil Produksi dan Penjualan', page: '15', level: 1, bold: false },
      { label: 'BAB VI KESIMPULAN & SARAN', page: '16', level: 0, bold: true },
      { label: 'A. Kesimpulan Hasil Praktik', page: '16', level: 1, bold: false },
      { label: 'B. Saran Pengembangan Usaha', page: '17', level: 1, bold: false },
      { label: 'LAMPIRAN DOKUMENTASI KEGIATAN', page: '18', level: 0, bold: true },
      ...(ctx.referenceList && ctx.referenceList.length ? [{ label: 'DAFTAR PUSTAKA', page: '19', level: 0, bold: true }] : [])
    ];

    docxTocEntries.forEach(e => {
      const isMajor = e.level === 0;
      children.push(new Paragraph({
        tabStops: [
          {
            type: TabStopType ? TabStopType.RIGHT : 'right',
            position: tocTabPosition,
            leader: LeaderType ? LeaderType.DOT : 'dot'
          }
        ],
        indent: { left: e.level * 360 },
        spacing: {
          line: 280,
          lineRule: 'auto',
          before: isMajor ? 80 : 20,
          after: 25
        },
        children: [
          new TextRun({ text: e.label, bold: e.bold || false, font, size: bodySize }),
          new TextRun({ children: [new Tab(), e.page], bold: e.bold || false, font, size: bodySize })
        ]
      }));
    });
    children.push(new Paragraph({ children: [new PageBreak()] }));

    // ==========================================
    // 4. BAB I: PENDAHULUAN
    // ==========================================
    children.push(...pChapterHeading('BAB I', 'PENDAHULUAN'));

    children.push(pSubHeading('A.', 'Waktu dan Tempat Pelaksanaan'));
    children.push(pBody(`Praktik kewirausahaan ini dilaksanakan pada ${ctx.tanggalPraktik} di ${ctx.tempatPraktik || 'tempat belum dicantumkan'}.`));

    children.push(pSubHeading('B.', 'Latar Belakang Usaha'));
    (ctx.lbText || '').split(/\n\s*\n/).filter(Boolean).forEach(p => children.push(pBody(p)));

    children.push(pSubHeading('C.', 'Visi, Misi, dan Tujuan Usaha'));
    children.push(pBody(`Dalam menjalankan usaha ${ctx.namaProduk}, kelompok kami merumuskan visi dan misi sebagai pemandu operasional:`));
    children.push(new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 60, after: 60, line: 340 },
      indent: { left: 720 },
      children: [
        textBody('Visi Usaha: ', { bold: true }),
        textBody(`"${ctx.isMushroomCrispy ? 'Mengembangkan produk Jamur Crispy yang dibuat dengan proses bersih dan memperhatikan mutu.' : `Mengembangkan usaha ${(ctx.cat && ctx.cat.label ? ctx.cat.label.toLowerCase() : 'kewirausahaan')} dengan memperhatikan mutu produk dan pelayanan.`}"`, { italics: true })
      ]
    }));
    children.push(new Paragraph({ spacing: { before: 80, after: 40 }, children: [textBody('Misi Usaha:', { bold: true })] }));
    const misiList = ctx.isMushroomCrispy
      ? [
          'Memilih jamur tiram yang layak olah dan menyiapkan bahan sesuai kebutuhan produksi.',
          'Mencatat takaran, biaya, jumlah produk, dan hasil penjualan secara teratur.',
          'Menjaga kerenyahan produk melalui proses penirisan dan pengemasan yang sesuai.',
          'Meminta tanggapan pembeli sebagai bahan evaluasi rasa, ukuran porsi, dan harga.'
        ]
      : [
          `Menggunakan bahan baku yang sesuai dengan kebutuhan produk ${ctx.namaProduk}.`,
          'Menetapkan harga jual dengan mempertimbangkan biaya produksi dan kemampuan pasar.',
          'Mencatat pesanan serta transaksi agar kegiatan usaha dapat dievaluasi.',
          'Menjaga mutu produk dan menindaklanjuti masukan pelanggan.'
        ];
    misiList.forEach((m, idx) => children.push(pNumbered(idx + 1, m)));

    children.push(new Paragraph({ spacing: { before: 80, after: 40 }, children: [textBody('Tujuan Kegiatan Wirausaha:', { bold: true })] }));
    const tujuanList = [
      `Menerapkan materi mata pelajaran ${ctx.mataPelajaran} melalui praktik kewirausahaan.`,
      'Melatih pembagian tugas dan kerja sama kelompok dalam menjalankan kegiatan usaha.',
      'Berlatih menghitung modal, harga pokok produksi, dan titik impas berdasarkan data kegiatan.',
      'Mengevaluasi proses produksi, pemasaran, serta pencatatan keuangan.'
    ];
    tujuanList.forEach((t, idx) => children.push(pNumbered(idx + 1, t)));

    children.push(pSubHeading('D.', 'Manfaat Kegiatan Usaha'));
    children.push(pBullet('Bagi siswa: Mendapat kesempatan berlatih merencanakan usaha, membagi tugas, dan mencatat hasil kegiatan.'));
    children.push(pBullet('Bagi sekolah: Menjadi bahan pembelajaran praktik kewirausahaan sesuai tujuan mata pelajaran.'));
    children.push(pBullet('Bagi konsumen: Mendapat pilihan produk yang dibuat kelompok dan dapat memberi masukan terhadap produk tersebut.'));
    children.push(new Paragraph({ children: [new PageBreak()] }));

    // ==========================================
    // 5. BAB II: PROFIL PRODUK & ANALISIS BISNIS
    // ==========================================
    children.push(...pChapterHeading('BAB II', 'PROFIL PRODUK & ANALISIS BISNIS'));

    children.push(pSubHeading('A.', 'Identitas dan Deskripsi Produk'));
    const prodTable = new Table({
      width: { size: 90, type: WidthType.PERCENTAGE },
      alignment: AlignmentType.CENTER,
      borders: {
        top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
        insideVertical: { style: BorderStyle.NONE }
      },
      rows: [
        ['Nama Produk', ctx.namaProduk || '-'],
        ['Kategori', (ctx.cat && ctx.cat.label) || ctx.kategori || '-'],
        ['Kelompok Usaha', ctx.namaKelompok || '-'],
        ['Harga Jual', `${formatRupiah(ctx.hargaJual)} per ${ctx.unitLabel}`],
        ['Target Konsumen', ctx.targetPasar || '-']
      ].map(([label, val]) => new TableRow({
        children: [
          new TableCell({ width: { size: 35, type: WidthType.PERCENTAGE }, children: [new Paragraph({ spacing: { before: 40, after: 40 }, children: [textBody(label, { bold: true })] })] }),
          new TableCell({ width: { size: 65, type: WidthType.PERCENTAGE }, children: [new Paragraph({ spacing: { before: 40, after: 40 }, children: [textBody(val)] })] })
        ]
      }))
    });
    children.push(prodTable);

    children.push(pBody(ctx.deskripsiProduk || (ctx.isMushroomCrispy
      ? `${ctx.namaProduk} adalah camilan berbahan jamur tiram yang diolah dengan lapisan tepung berbumbu. Rasa, takaran, dan jenis kemasan mengikuti hasil praktik kelompok.`
      : `Deskripsi bahan, bentuk, dan fungsi ${ctx.namaProduk} disesuaikan dengan hasil kegiatan kelompok.`)));

    children.push(pSubHeading('B.', 'Keunggulan Produk (Unique Selling Point)'));
    children.push(pBody(ctx.keunggulanProduk || 'Keunggulan produk dikembangkan berdasarkan cita rasa, kualitas bahan baku, keterjangkauan harga, dan kemasan yang higienis.'));
    if (ctx.isMushroomCrispy) {
      children.push(pBullet('Jamur tiram segar digunakan sebagai bahan baku utama camilan bernutrisi.'));
      children.push(pBullet('Tekstur renyah dengan racikan bumbu khas yang disukai berbagai kalangan usia.'));
    } else {
      children.push(pBullet('Mengutamakan kualitas bahan serta proses pengolahan yang higienis.'));
      children.push(pBullet('Penetapan harga yang kompetitif dan ramah di kantong target konsumen.'));
    }

    children.push(pSubHeading('C.', 'Struktur Organisasi Tim & Pembagian Tugas Kerja (Job Description)'));
    children.push(pBody('Pembagian tugas kerja kelompok disusun agar setiap tahapan operasional usaha dapat terlaksana secara teratur dan bertanggung jawab:'));

    const teamTable = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      alignment: AlignmentType.CENTER,
      borders: {
        top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
        insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' }
      },
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            new TableCell({ width: { size: 8, type: WidthType.PERCENTAGE }, shading: { fill: 'F1F5F9' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [textBody('NO.', { bold: true })] })] }),
            new TableCell({ width: { size: 27, type: WidthType.PERCENTAGE }, shading: { fill: 'F1F5F9' }, children: [new Paragraph({ children: [textBody('NAMA PERSONEL', { bold: true })] })] }),
            new TableCell({ width: { size: 27, type: WidthType.PERCENTAGE }, shading: { fill: 'F1F5F9' }, children: [new Paragraph({ children: [textBody('SEKSI / JABATAN', { bold: true })] })] }),
            new TableCell({ width: { size: 38, type: WidthType.PERCENTAGE }, shading: { fill: 'F1F5F9' }, children: [new Paragraph({ children: [textBody('URAIAN TUGAS POKOK', { bold: true })] })] })
          ]
        }),
        ...(ctx.teamStructure || []).map(m => new TableRow({
          children: [
            new TableCell({ width: { size: 8, type: WidthType.PERCENTAGE }, children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 30, after: 30 }, children: [textBody(String(m.no))] })] }),
            new TableCell({ width: { size: 27, type: WidthType.PERCENTAGE }, children: [new Paragraph({ spacing: { before: 30, after: 30 }, children: [textBody(m.nama, { bold: true })] })] }),
            new TableCell({ width: { size: 27, type: WidthType.PERCENTAGE }, children: [new Paragraph({ spacing: { before: 30, after: 30 }, children: [textBody(m.seksi)] })] }),
            new TableCell({ width: { size: 38, type: WidthType.PERCENTAGE }, children: [new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { before: 30, after: 30, line: 280 }, children: [textBody(m.tugas)] })] })
          ]
        }))
      ]
    });
    children.push(teamTable);

    children.push(pSubHeading('D.', 'Analisis SWOT (Strengths, Weaknesses, Opportunities, Threats)'));
    children.push(pBody('Pemetaan analisis SWOT merangkum faktor internal dan eksternal yang dihadapi kelompok:'));

    const swotTable = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      alignment: AlignmentType.CENTER,
      borders: {
        top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' }
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              shading: { fill: 'F8FAFC' },
              children: [
                new Paragraph({ spacing: { before: 40, after: 30 }, children: [textBody('1. STRENGTHS (Kekuatan)', { bold: true, color: '166534' })] }),
                ...(ctx.swot?.strengths || []).map(s => pBullet(s))
              ]
            }),
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              shading: { fill: 'F8FAFC' },
              children: [
                new Paragraph({ spacing: { before: 40, after: 30 }, children: [textBody('2. WEAKNESSES (Kelemahan)', { bold: true, color: '92400E' })] }),
                ...(ctx.swot?.weaknesses || []).map(w => pBullet(w))
              ]
            })
          ]
        }),
        new TableRow({
          children: [
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              shading: { fill: 'F8FAFC' },
              children: [
                new Paragraph({ spacing: { before: 40, after: 30 }, children: [textBody('3. OPPORTUNITIES (Peluang)', { bold: true, color: '1E40AF' })] }),
                ...(ctx.swot?.opportunities || []).map(o => pBullet(o))
              ]
            }),
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              shading: { fill: 'F8FAFC' },
              children: [
                new Paragraph({ spacing: { before: 40, after: 30 }, children: [textBody('4. THREATS (Ancaman)', { bold: true, color: '991B1B' })] }),
                ...(ctx.swot?.threats || []).map(t => pBullet(t))
              ]
            })
          ]
        })
      ]
    });
    children.push(swotTable);
    children.push(new Paragraph({ children: [new PageBreak()] }));

    // ==========================================
    // 6. BAB III: METODE PRODUKSI & OPERASIONAL
    // ==========================================
    children.push(...pChapterHeading('BAB III', 'METODE PRODUKSI & OPERASIONAL'));

    children.push(pSubHeading('A.', 'Peralatan Kerja dan Bahan Baku Produksi'));
    children.push(pBody(`Sebelum memulai proses pembuatan ${ctx.namaProduk}, kelompok menyiapkan seluruh peralatan kerja dan bahan baku yang diperlukan:`));

    children.push(new Paragraph({ spacing: { before: 60, after: 30 }, children: [textBody('Peralatan yang Digunakan:', { bold: true })] }));
    (ctx.finalEquipmentList || []).forEach(eq => children.push(pBullet(eq)));

    children.push(new Paragraph({ spacing: { before: 100, after: 40 }, children: [textBody('Bahan Baku dan Biaya:', { bold: true })] }));

    if (ctx.rincianBahan && ctx.rincianBahan.length > 0) {
      const tableRows = [
        new TableRow({
          tableHeader: true,
          children: [
            new TableCell({ width: { size: 8, type: WidthType.PERCENTAGE }, shading: { fill: 'E2E8F0' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [textBody('NO.', { bold: true })] })] }),
            new TableCell({ width: { size: 36, type: WidthType.PERCENTAGE }, shading: { fill: 'E2E8F0' }, children: [new Paragraph({ children: [textBody('NAMA BAHAN', { bold: true })] })] }),
            new TableCell({ width: { size: 18, type: WidthType.PERCENTAGE }, shading: { fill: 'E2E8F0' }, children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [textBody('TAKARAN', { bold: true })] })] }),
            new TableCell({ width: { size: 18, type: WidthType.PERCENTAGE }, shading: { fill: 'E2E8F0' }, children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [textBody('HARGA SATUAN', { bold: true })] })] }),
            new TableCell({ width: { size: 20, type: WidthType.PERCENTAGE }, shading: { fill: 'E2E8F0' }, children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [textBody('SUBTOTAL', { bold: true })] })] })
          ]
        }),
        ...ctx.rincianBahan.map((b, i) => new TableRow({
          children: [
            new TableCell({ width: { size: 8, type: WidthType.PERCENTAGE }, children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 20, after: 20 }, children: [textBody(String(i + 1))] })] }),
            new TableCell({ width: { size: 36, type: WidthType.PERCENTAGE }, children: [new Paragraph({ spacing: { before: 20, after: 20 }, children: [textBody(b.nama)] })] }),
            new TableCell({ width: { size: 18, type: WidthType.PERCENTAGE }, children: [new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 20, after: 20 }, children: [textBody(b.quantityLabel)] })] }),
            new TableCell({ width: { size: 18, type: WidthType.PERCENTAGE }, children: [new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 20, after: 20 }, children: [textBody(b.unitPriceLabel)] })] }),
            new TableCell({ width: { size: 20, type: WidthType.PERCENTAGE }, children: [new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 20, after: 20 }, children: [textBody(formatRupiah(b.subtotal))] })] })
          ]
        })),
        new TableRow({
          children: [
            new TableCell({
              width: { size: 80, type: WidthType.PERCENTAGE },
              columnSpan: 4,
              shading: { fill: 'F8FAFC' },
              children: [new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 30, after: 30 }, children: [textBody('Total Pengeluaran Bahan Baku:', { bold: true })] })]
            }),
            new TableCell({
              width: { size: 20, type: WidthType.PERCENTAGE },
              shading: { fill: 'F8FAFC' },
              children: [new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 30, after: 30 }, children: [textBody(formatRupiah(ctx.rincianBahan.reduce((sum, item) => sum + item.subtotal, 0)), { bold: true })] })]
            })
          ]
        })
      ];

      children.push(new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: tableRows
      }));
    }

    children.push(new Paragraph({ spacing: { before: 80, after: 30 }, children: [textBody('Kemasan Produk:', { bold: true })] }));
    (ctx.packagingList || []).forEach(pkg => children.push(pBullet(pkg)));

    children.push(pSubHeading('B.', 'Alur dan Langkah-Langkah Produksi'));
    children.push(pBody(`Urutan langkah kerja dalam proses pembuatan ${ctx.namaProduk} adalah sebagai berikut:`));
    const langkahListDocx = (splitLines(ctx.langkahProduksi) || []).map(s => s.replace(/^\s*\d+[\.\)]\s*/, ''));
    const finalLangkah = langkahListDocx.length ? langkahListDocx : [
      'Pilih dan bersihkan bahan baku, lalu tiriskan dan siapkan seluruh peralatan kerja.',
      'Racik bumbu dan campur dengan bahan sesuai takaran resep kelompok.',
      'Lakukan proses pengolahan hingga matang dan mencapai standar kualitas yang diharapkan.',
      'Tiriskan dan dinginkan produk sebelum dikemas secara higienis dan rapat.'
    ];
    finalLangkah.forEach((step, idx) => children.push(pNumbered(idx + 1, step)));

    children.push(pSubHeading('C.', 'Standar Higienitas, Sanitasi, dan Keselamatan Kerja (K3)'));
    children.push(pNumbered(1, 'Kebersihan diri: Mencuci tangan menggunakan sabun sebelum mengolah bahan pangan dan mengenakan celemek/sarung tangan jika diperlukan.'));
    children.push(pNumbered(2, 'Kebersihan alat dan area kerja: Membersihkan peralatan dan meja pengolahan sebelum dan sesudah kegiatan produksi.'));
    children.push(pNumbered(3, 'Keselamatan kerja: Berhati-hati dalam mengoperasikan kompor gas, minyak panas, serta perkakas pemotong.'));

    children.push(pSubHeading('D.', 'Pengendalian Kualitas (Quality Control) & Kemasan'));
    children.push(pNumbered(1, 'Pemeriksaan Bahan Baku: Memastikan kesegaran dan kelayakan bahan baku sebelum masuk proses masak.'));
    children.push(pNumbered(2, 'Kontrol Proses: Memeriksa tingkat kematangan, kerenyahan, dan rasa produk saat proses penggorengan/pembuatan.'));
    children.push(pNumbered(3, 'Kontrol Pengemasan: Memastikan produk dingin sempurna sebelum diseal agar tidak melempem dan menempel label dengan rapi.'));
    children.push(new Paragraph({ children: [new PageBreak()] }));

    // ==========================================
    // 7. BAB IV: RENCANA PEMASARAN & STRATEGI PENJUALAN
    // ==========================================
    children.push(...pChapterHeading('BAB IV', 'RENCANA PEMASARAN & STRATEGI PENJUALAN'));

    children.push(pSubHeading('A.', 'Analisis Pasar (STP: Segmenting, Targeting, Positioning)'));
    children.push(pBody('Strategi penentuan segmentasi, target sasaran, dan positioning produk direncanakan sebagai berikut:'));
    children.push(new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 30, after: 30, line: 320 },
      indent: { left: 540, hanging: 360 },
      children: [
        textBody('1. Segmenting (Segmentasi Pasar): ', { bold: true }),
        textBody(`Calon konsumen dikelompokkan berdasarkan lingkungan sekolah dan masyarakat sekitar dengan kebutuhan camilan praktis. Karakteristik: ${ctx.targetPasar || 'Siswa, guru, dan warga sekolah'}.`)
      ]
    }));
    children.push(new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 30, after: 30, line: 320 },
      indent: { left: 540, hanging: 360 },
      children: [
        textBody('2. Targeting (Sasaran Pasar): ', { bold: true }),
        textBody(`Sasaran utama penjualan difokuskan kepada ${ctx.targetPasar || 'warga sekolah dan konsumen sekitar'}.`)
      ]
    }));
    children.push(new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 30, after: 50, line: 320 },
      indent: { left: 540, hanging: 360 },
      children: [
        textBody('3. Positioning (Citra Produk): ', { bold: true }),
        textBody(`${ctx.namaProduk} diposisikan sebagai produk wirausaha berkualitas dengan cita rasa enak, porsi memadai, dan harga terjangkau (${formatRupiah(ctx.hargaJual)} per ${ctx.unitLabel}).`)
      ]
    }));

    children.push(pSubHeading('B.', 'Bauran Pemasaran (Marketing Mix 4P)'));
    children.push(new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 30, after: 30, line: 320 },
      indent: { left: 540, hanging: 360 },
      children: [
        textBody('1. PRODUCT (Produk): ', { bold: true }),
        textBody(`${ctx.namaProduk} dibuat menggunakan bahan baku pilihan dengan proses pengolahan yang bersih dan kemasan praktis yang menjaga kerenyahan.`)
      ]
    }));
    children.push(new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 30, after: 30, line: 320 },
      indent: { left: 540, hanging: 360 },
      children: [
        textBody('2. PRICE (Harga): ', { bold: true }),
        textBody(`Harga jual ditetapkan sebesar ${formatRupiah(ctx.hargaJual)} per ${ctx.unitLabel}, disesuaikan dengan daya beli target konsumen serta perhitungan HPP.`)
      ]
    }));
    children.push(new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 30, after: 30, line: 320 },
      indent: { left: 540, hanging: 360 },
      children: [
        textBody('3. PLACE (Tempat / Distribusi): ', { bold: true }),
        textBody('Penjualan dilakukan secara langsung (direct selling) di lingkungan sekolah, area bazar, serta melalui sistem pesan-antar (pre-order).')
      ]
    }));
    children.push(new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 30, after: 50, line: 320 },
      indent: { left: 540, hanging: 360 },
      children: [
        textBody('4. PROMOTION (Promosi): ', { bold: true }),
        textBody(ctx.strategiPemasaran || 'Promosi dilakukan secara langsung dari mulut ke mulut serta pemanfaatan media sosial WhatsApp/Instagram.')
      ]
    }));

    children.push(pSubHeading('C.', 'Saluran dan Media Promosi yang Digunakan'));
    children.push(pBody(ctx.strategiPemasaran ? `Saluran pemasaran yang aktif digunakan kelompok adalah: ${ctx.strategiPemasaran}` : 'Pemasaran memanfaatkan media sosial WhatsApp grup kelas, status media sosial, serta penawaran langsung kepada teman sekelas dan bapak/ibu guru.'));
    children.push(new Paragraph({ children: [new PageBreak()] }));

    // ==========================================
    // 8. BAB V: LAPORAN KEUANGAN & ANALISIS PROFITABILITAS
    // ==========================================
    children.push(...pChapterHeading('BAB V', 'LAPORAN KEUANGAN & ANALISIS PROFITABILITAS'));

    children.push(pSubHeading('A.', 'Total Modal dan Biaya Produksi'));
    children.push(pBody(`Total pengeluaran modal produksi yang dialokasikan kelompok untuk kegiatan praktik ini adalah sebesar ${formatRupiah(ctx.totalModal)}. Modal ini mencakup pengadaan bahan baku, bahan penolong, kemasan, dan biaya operasional penunjang.`));

    children.push(pSubHeading('B.', 'Perhitungan Harga Pokok Produksi (HPP)'));
    const hppTable = new Table({
      width: { size: 90, type: WidthType.PERCENTAGE },
      alignment: AlignmentType.CENTER,
      borders: {
        top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
        insideVertical: { style: BorderStyle.NONE }
      },
      rows: [
        ['Total Biaya Produksi (TC)', formatRupiah(ctx.totalModal)],
        ['Jumlah Produk yang Dihasilkan (Q)', `${ctx.unitProduksi} ${ctx.unitLabel}`],
        ['Harga Pokok Produksi (HPP = TC / Q)', `${formatRupiah(ctx.hpp)} / ${ctx.unitLabel}`],
        ['Harga Jual yang Ditetapkan', `${formatRupiah(ctx.hargaJual)} / ${ctx.unitLabel}`],
        ['Selisih Margin Kotor per Unit', `${formatRupiah(ctx.hargaJual - ctx.hpp)} (${ctx.hargaJual > 0 ? Math.round(((ctx.hargaJual - ctx.hpp) / ctx.hargaJual) * 100) : 0}%)`]
      ].map(([label, val]) => new TableRow({
        children: [
          new TableCell({ width: { size: 60, type: WidthType.PERCENTAGE }, children: [new Paragraph({ spacing: { before: 30, after: 30 }, children: [textBody(label, { bold: label.includes('HPP') })] })] }),
          new TableCell({ width: { size: 40, type: WidthType.PERCENTAGE }, children: [new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 30, after: 30 }, children: [textBody(val, { bold: true })] })] })
        ]
      }))
    });
    children.push(hppTable);

    children.push(pSubHeading('C.', 'Laporan Laba/Rugi Penjualan Riil'));
    children.push(pBody(`Berdasarkan data penjualan riil kelompok, tercatat produksi sebanyak ${ctx.unitProduksi} ${ctx.unitLabel} dan penjualan terealisasi sebanyak ${ctx.unitTerjual} ${ctx.unitLabel}. Rekapitulasi keuangan disajikan pada tabel berikut:`));

    const labaRugiTable = new Table({
      width: { size: 90, type: WidthType.PERCENTAGE },
      alignment: AlignmentType.CENTER,
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            new TableCell({ width: { size: 65, type: WidthType.PERCENTAGE }, shading: { fill: 'E2E8F0' }, children: [new Paragraph({ children: [textBody('URAIAN FINANSIAL', { bold: true })] })] }),
            new TableCell({ width: { size: 35, type: WidthType.PERCENTAGE }, shading: { fill: 'E2E8F0' }, children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [textBody('JUMLAH (RP)', { bold: true })] })] })
          ]
        }),
        new TableRow({
          children: [
            new TableCell({ width: { size: 65, type: WidthType.PERCENTAGE }, children: [new Paragraph({ spacing: { before: 30, after: 30 }, children: [textBody(`Total Pendapatan Kotor (${ctx.unitTerjual} ${ctx.unitLabel} × ${formatRupiah(ctx.hargaJual)})`)] })] }),
            new TableCell({ width: { size: 35, type: WidthType.PERCENTAGE }, children: [new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 30, after: 30 }, children: [textBody(formatRupiah(ctx.totalPendapatan), { bold: true })] })] })
          ]
        }),
        new TableRow({
          children: [
            new TableCell({ width: { size: 65, type: WidthType.PERCENTAGE }, children: [new Paragraph({ spacing: { before: 30, after: 30 }, children: [textBody('Total Modal Produksi yang Dikeluarkan')] })] }),
            new TableCell({ width: { size: 35, type: WidthType.PERCENTAGE }, children: [new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 30, after: 30 }, children: [textBody(`(${formatRupiah(ctx.totalModal)})`)] })] })
          ]
        }),
        new TableRow({
          children: [
            new TableCell({ width: { size: 65, type: WidthType.PERCENTAGE }, shading: { fill: ctx.labaKotor >= 0 ? 'F0FDF4' : 'FEF2F2' }, children: [new Paragraph({ spacing: { before: 40, after: 40 }, children: [textBody(ctx.labaKotor >= 0 ? 'SURPLUS PENDAPATAN ATAS MODAL' : 'KEKURANGAN PENDAPATAN TERHADAP MODAL', { bold: true })] })] }),
            new TableCell({ width: { size: 35, type: WidthType.PERCENTAGE }, shading: { fill: ctx.labaKotor >= 0 ? 'F0FDF4' : 'FEF2F2' }, children: [new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 40, after: 40 }, children: [textBody(formatRupiah(Math.abs(ctx.labaKotor)), { bold: true })] })] })
          ]
        }),
        new TableRow({
          children: [
            new TableCell({ width: { size: 65, type: WidthType.PERCENTAGE }, children: [new Paragraph({ spacing: { before: 20, after: 20 }, children: [textBody('Rasio surplus/defisit terhadap omzet', { italics: true })] })] }),
            new TableCell({ width: { size: 35, type: WidthType.PERCENTAGE }, children: [new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 20, after: 20 }, children: [textBody(`${ctx.marginLaba}%`, { bold: true })] })] })
          ]
        })
      ]
    });
    children.push(labaRugiTable);

    children.push(pSubHeading('D.', 'Perkiraan Target Pengembalian Modal (BEP)'));
    children.push(pBody('Perhitungan Break Even Point (BEP) sederhana dilakukan untuk mengukur batas minimal volume penjualan:'));
    children.push(new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 30, after: 30, line: 320 },
      indent: { left: 540, hanging: 360 },
      children: [
        textBody('1. Target Pengembalian Modal Unit (BEP Unit): ', { bold: true }),
        textBody(`Rumus: Total Modal / Harga Jual per ${ctx.unitLabel}. `),
        textBody(ctx.bep === null ? 'Belum dapat dihitung karena harga jual belum diisi.' : `Target = ${formatRupiah(ctx.totalModal)} / ${formatRupiah(ctx.hargaJual)} = ${ctx.bep} ${ctx.unitLabel}.`)
      ]
    }));
    children.push(new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 30, after: 30, line: 320 },
      indent: { left: 540, hanging: 360 },
      children: [
        textBody('2. Target Pengembalian Modal Rupiah (BEP Rupiah): ', { bold: true }),
        textBody(`Target Omzet = Target Unit × Harga Jual = `),
        textBody(ctx.bep === null ? '-' : `${formatRupiah(ctx.bep * ctx.hargaJual)}.`)
      ]
    }));
    children.push(pBody(ctx.bep === null
      ? 'Harga jual perlu dilengkapi agar target impas dapat dihitung.'
      : ctx.unitTerjual >= ctx.bep
        ? `Analisis: Realisasi penjualan (${ctx.unitTerjual} ${ctx.unitLabel}) telah ${ctx.unitTerjual > ctx.bep ? 'melampaui' : 'mencapai'} target titik impas sebesar ${ctx.bep} ${ctx.unitLabel}. Usaha telah mencapai tahap surplus operasional.`
        : `Analisis: Realisasi penjualan (${ctx.unitTerjual} ${ctx.unitLabel}) masih memerlukan ${ctx.bep - ctx.unitTerjual} ${ctx.unitLabel} lagi untuk mencapai titik impas modal.`));

    children.push(pSubHeading('E.', 'Evaluasi Hasil Produksi dan Penjualan'));
    children.push(pBody(`Berdasarkan data yang dihimpun, dari ${ctx.unitProduksi} ${ctx.unitLabel} yang diproduksi, tercatat ${ctx.unitTerjual} ${ctx.unitLabel} terjual dan tersisa ${Math.max(0, ctx.unitProduksi - ctx.unitTerjual)} ${ctx.unitLabel}. Pendapatan kotor sebesar ${formatRupiah(ctx.totalPendapatan)} dengan selisih operasional ${ctx.labaKotor >= 0 ? `surplus ${formatRupiah(ctx.labaKotor)}` : `defisit ${formatRupiah(Math.abs(ctx.labaKotor))}`}. Angka ini menjadi tolok ukur penting untuk merencanakan kapasitas produksi selanjutnya.`));
    children.push(new Paragraph({ children: [new PageBreak()] }));

    // ==========================================
    // 9. BAB VI: KESIMPULAN & SARAN
    // ==========================================
    children.push(...pChapterHeading('BAB VI', 'KESIMPULAN & SARAN'));

    children.push(pSubHeading('A.', 'Kesimpulan Hasil Praktik'));
    children.push(pNumbered(1, `Kelompok berhasil memproduksi sebanyak ${ctx.unitProduksi} ${ctx.unitLabel} ${ctx.namaProduk} dengan mutu dan standar kebersihan yang baik.`));
    children.push(pNumbered(2, `Penjualan riil mencapai ${ctx.unitTerjual} ${ctx.unitLabel} dengan perolehan omzet total sebesar ${formatRupiah(ctx.totalPendapatan)}.`));
    children.push(pNumbered(3, `Harga Pokok Produksi (HPP) tercatat sebesar ${formatRupiah(ctx.hpp)} per ${ctx.unitLabel}, menghasilkan selisih operasional ${ctx.labaKotor >= 0 ? `surplus ${formatRupiah(ctx.labaKotor)}` : `defisit ${formatRupiah(Math.abs(ctx.labaKotor))}`}.`));
    children.push(pNumbered(4, 'Praktik ini melatih kerja sama tim, kedisiplinan pembagian peran, serta kemampuan menyusun catatan keuangan usaha.'));

    children.push(pSubHeading('B.', 'Saran Pengembangan Usaha'));
    if (ctx.isMushroomCrispy) {
      children.push(pNumbered(1, 'Mencatat takaran bumbu dan tepung secara terstandar agar cita rasa dan kerenyahan selalu konsisten di setiap batch.'));
      children.push(pNumbered(2, 'Memastikan jamur benar-benar tiris dan dingin sebelum dikemas agar kerenyahan tahan lebih lama.'));
      children.push(pNumbered(3, 'Mengembangkan varian rasa baru (misalnya pedas daun jeruk atau keju) berdasarkan masukan dari konsumen.'));
      children.push(pNumbered(4, 'Menerapkan pencatatan stok dan kas harian yang lebih disiplin.'));
    } else {
      children.push(pNumbered(1, 'Mempertahankan standar kualitas bahan baku dan kebersihan pada seluruh siklus produksi.'));
      children.push(pNumbered(2, 'Menggali masukan pembeli secara langsung untuk meningkatkan kualitas produk.'));
      children.push(pNumbered(3, 'Mengoptimalkan promosi daring dan kemitraan konsinyasi untuk memperluas jangkauan pasar.'));
      children.push(pNumbered(4, 'Menjaga kerapian administrasi kas dan inventaris stok.'));
    }

    children.push(pBody('Demikian laporan hasil praktik kewirausahaan ini kami susun dengan sungguh-sungguh sebagai pertanggungjawaban kegiatan. Semoga laporan ini bermanfaat bagi kami dan para pembaca.'));

    children.push(
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { before: 240, after: 20 },
        indent: { right: 720 },
        children: [textBody(`${ctx.kota || 'Wonogiri'}, ${ctx.tanggalPraktik || '2026'}`)]
      }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { before: 0, after: 20 },
        indent: { right: 720 },
        children: [textBody(`Kelompok ${ctx.namaKelompok || ''}`, { bold: true })]
      }),
      new Paragraph({ children: [new PageBreak()] })
    );

    // ==========================================
    // 10. LAMPIRAN DOKUMENTASI KEGIATAN
    // ==========================================
    children.push(
      pTitle('LAMPIRAN DOKUMENTASI KEGIATAN'),
      pBody('Dokumentasi kegiatan persiapan bahan, proses produksi, produk akhir, dan pemasaran wirausaha:')
    );

    const photoCaptions = [
      'Persiapan bahan dan peralatan',
      'Proses pengolahan / produksi',
      'Produk jadi dan kemasan',
      'Pemasaran atau penjualan produk'
    ];

    for (let index = 0; index < photoCaptions.length; index += 1) {
      const photo = ctx.photos && ctx.photos[index];
      children.push(pHeading(`${index + 1}. ${photoCaptions[index]}`));
      if (!photo || !photo.dataUrl) {
        children.push(pBody('Foto belum diunggah.'));
        continue;
      }
      try {
        const base64 = photo.dataUrl.split(',')[1];
        if (!base64) {
          children.push(pBody('Data foto tidak valid.'));
          continue;
        }
        const binary = typeof atob === 'function' ? atob(base64) : Buffer.from(base64, 'base64').toString('binary');
        const imageData = Uint8Array.from(binary, c => c.charCodeAt(0));

        children.push(new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 60, after: 120 },
          children: [new ImageRun({
            data: imageData,
            transformation: { width: 380, height: 230 }
          })]
        }));
      } catch (err) {
        children.push(pBody(`[Gagal menyematkan foto: ${err.message}]`));
      }
    }

    if (ctx.referenceList && ctx.referenceList.length) {
      children.push(new Paragraph({ children: [new PageBreak()] }), pTitle('DAFTAR PUSTAKA'));
      ctx.referenceList.forEach((reference, index) => {
        children.push(pNumbered(index + 1, reference));
      });
    }

    const doc = new Document({
      sections: [{
        properties: {
          page: {
            margin: { top: 2268, bottom: 1701, left: 2268, right: 1701 } // 4-4-3-3 cm
          }
        },
        children
      }]
    });

    return await Packer.toBlob(doc);
  }

  function addWatermark(element, text) {
    text = text || 'JokiLaporan.id — Versi Gratis';
    if (!element) return;
    const existing = element.querySelector('.pdf-watermark');
    if (existing) existing.remove();
    const wm = document.createElement('div');
    wm.className = 'pdf-watermark';
    wm.textContent = text;
    wm.style.cssText = [
      'position:absolute',
      'top:50%',
      'left:50%',
      'transform:translate(-50%,-50%) rotate(-45deg)',
      'font-size:3rem',
      'font-weight:900',
      'color:rgba(124,58,237,0.08)',
      'white-space:nowrap',
      'pointer-events:none',
      'z-index:10',
      'user-select:none'
    ].join(';');
    element.style.position = 'relative';
    element.appendChild(wm);
  }

  return {
    generate,
    generateHtmlPreview,
    generateDocx,
    addWatermark,
    PRODUCT_CATEGORIES,
    detectCategory,
    getVariantIndex,
    formatRupiah
  };

})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = PKWU_GENERATOR;
}
