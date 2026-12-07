
# JokiLaporan.id 📄✨
*Karya / Dikembangkan oleh: **Neo Restu Yuano***

Platform generator laporan PKL (Praktik Kerja Lapangan) dan PKWU otomatis berbasis AI untuk siswa SMK Indonesia karya Neo Restu Yuano. Laporan dihasilkan 100% sesuai format akademik standar dengan teknologi Google Gemini AI untuk menjamin keunikan setiap naskah (anti-plagiasi).

---

## 🗂️ Struktur Direktori

```
web-joki-laporan-main/
├── 📁 admin/                          # Panel administrasi (khusus admin)
│   ├── index.html                     # Dashboard utama admin
│   ├── plans.html                     # Manajemen paket & harga
│   ├── schools.html                   # Data sekolah & jurusan
│   ├── templates.html                 # Engine template laporan
│   └── users.html                     # Manajemen pengguna
├── 📁 assets/                         # Gambar & asset visual
│   ├── LOGO-SMKN-1-PRACI-822x1024.png # Logo utama
│   ├── logo-smkn1pracimantoro.png     # Logo fallback
│   ├── qris-payment.png               # QRIS pembayaran
│   └── favicon.svg                    # Favicon
├── docs/
│   ├── assets/
│   │   └── logo_base64.txt            # Data logo sumber, non-runtime
│   └── examples/
│       └── Contoh_Laporan_PKL_Bagas_Aji.docx
├── 📁 scripts/                        # Modul JavaScript utama
│   ├── ai.js                          # Integrasi Google Gemini AI (anti-plagiasi)
│   ├── app.js                         # Auth, session, state & UI helpers
│   ├── db.js                          # LocalStorage database & seed data
│   ├── generator.js                   # AST laporan, HTML Preview & DOCX compiler
│   └── payment.js                     # Simulasi pembayaran QRIS
├── 📁 styles/                         # Lembar gaya CSS
│   └── main.css                       # Design system & komponen lengkap
├── 📁 api/                             # Vercel Serverless Functions
│   ├── ai/
│   ├── notify/
│   ├── orders/
│   ├── health.js
│   └── storage.js
├── 📁 supabase/                        # Skema database Supabase
│   └── schema.sql
├── .gitignore                         # File yang diabaikan Git
├── package.json                       # Definisi proyek & npm scripts
├── server.js                          # Node.js static dev server (entrypoint lokal)
├── README.md                          # Dokumentasi proyek ini
│
│   — Halaman Publik (Client-Facing) —
├── index.html                         # Halaman Utama (Landing Page)
├── generate.html                      # Wizard pembuatan laporan PKL
├── preview.html                       # Pratinjau draf laporan
├── result.html                        # Download DOCX / PDF
├── payment.html                       # Checkout & simulasi QRIS
├── dashboard.html                     # Dasbor pengguna / siswa
└── reward.html                        # Program afiliasi & komisi
```

---

## 🚀 Cara Menjalankan

Pastikan **Node.js** sudah terinstall (v16+), lalu:

```bash
# Jalankan dev server
npm start
# atau
node server.js
```

Buka browser di: **http://localhost:3000**

Panel Admin: **http://localhost:3000/admin/**

---

## 🔑 Login Admin

| Email | Password |
|-------|----------|
| `admin@jokilaporan.id` | `admin123` |

---

## 📦 Paket & Fitur

| Paket | Harga | Fitur |
|-------|-------|-------|
| **Gratis** | Rp 0 | 1x Laporan, Preview, Download PDF (watermark) |
| **Pro** | Rp 30.000 | 1x Laporan, PDF + DOCX, Tanpa Watermark, 5x Revisi |
| **Premium** | Rp 50.000 | 3x Laporan, PDF + DOCX, **AI Anti-Plagiasi 100% Unik**, 10x Revisi |

---

## 🤖 Integrasi Google Gemini AI

Fitur AI tersedia **eksklusif untuk paket Premium**. AI secara otomatis menulis ulang narasi Bab I (Pendahuluan), Bab IV (Hasil Kegiatan), dan Bab V (Penutup) agar setiap laporan memiliki teks yang unik dan tidak terdeteksi plagiat.

- **Engine:** Google Gemini (model `gemini-2.0-flash`)
- **Konfigurasi API Key:** Login sebagai admin → Admin Dashboard → panel *Konfigurasi AI Google Gemini*
- **Fallback:** Jika API Key tidak dikonfigurasi, sistem menggunakan *Smart Local Variation Engine* (mengacak kombinasi gaya bahasa secara lokal)

---

## 📐 Standar Format Laporan PKL

Dokumen yang dihasilkan mematuhi standar format laporan SMK:

- **Margin:** 4 cm (kiri & atas), 3 cm (kanan & bawah)
- **Font:** Times New Roman 12pt
- **Spasi:** 1.5 baris
- **Struktur:** Cover → Lembar Pengesahan → Kata Pengantar → Daftar Isi → Bab I–V → Daftar Pustaka → Lampiran

---

## 🛠️ Teknologi

- **Frontend:** HTML5, Vanilla CSS, Vanilla JavaScript (ES6+)
- **Dokumen:** [docx.js v7](https://docxjs.com/) via CDN (unpkg)
- **AI:** Google Gemini API (`gemini-2.0-flash`)
- **Database:** Supabase (shared persistence) dengan LocalStorage sebagai cache offline
- **Server:** Node.js built-in `http` module

## 🗄️ Konfigurasi Supabase

Sinkronisasi semua state aplikasi (akun, pesanan, draft, sekolah, jurusan, template,
paket, dan data admin) menggunakan tabel `app_storage`. Cache LocalStorage tetap
dipakai agar halaman lama tetap kompatibel dan tetap dapat dibuka saat Supabase
belum dikonfigurasi.

1. Buat project di Supabase.
2. Jalankan [supabase/schema.sql](supabase/schema.sql) di **SQL Editor**.
3. Salin `.env.example` menjadi `.env`, lalu isi:

   ```env
   SUPABASE_URL=https://project-ref.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=...
   ```

   `SUPABASE_SERVICE_ROLE_KEY` hanya boleh berada di server/Vercel Environment
   Variables, jangan dimasukkan ke HTML atau JavaScript frontend.
4. Untuk deployment Vercel, tambahkan kedua variable tersebut di **Project
   Settings → Environment Variables**, lalu deploy ulang.

Tambahkan `FONNTE_TOKEN` dan `ADMIN_WA_NUMBER` sebagai Environment Variables
Production jika ingin mengaktifkan notifikasi WhatsApp otomatis. Token Fonnte
tidak boleh dimasukkan ke HTML, JavaScript frontend, LocalStorage, atau URL.

Endpoint `/api/storage` memakai service-role key di server dan menolak key selain
yang berawalan `joki_`. Jika environment belum diisi, aplikasi otomatis kembali
berjalan dengan LocalStorage dan endpoint health akan melaporkan
`supabaseReady: false`.

Login aplikasi menggunakan Supabase Auth. Untuk memberi akses admin, buka
**Authentication → Users**, pilih akun, lalu isi **App Metadata** dengan:

```json
{"role":"admin"}
```

Jangan menyimpan password di kode atau LocalStorage. Password hanya diproses oleh
Supabase Auth.

Untuk fitur lupa password, tambahkan URL berikut ke **Authentication → URL
Configuration → Redirect URLs** di Supabase:

```text
https://jokilaporan-mobile.vercel.app/reset-password.html
http://localhost:3124/reset-password.html
```
