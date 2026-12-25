# SaskaMail

**Email sementara instan, bersih, bebas iklan, dan terenkripsi end-to-end di perangkat.**

SaskaMail adalah aplikasi TempMail modern berbasis Web (GitHub Pages) dan Android APK (Capacitor 7) yang dirancang untuk melindungi email utama Anda dari spam, pelacakan piksel, dan kebocoran data saat mendaftar di layanan online, media sosial, GitHub, Cloudflare, maupun pengujian aplikasi.

---

## Fitur Utama

- **Multi-Server Relay (35+ Domain Aktif)** — Dukungan 3 pool relay publik (`Rotating Clean`, `Multi-Pool`, dan `Classic Mesh`) untuk berbagai layanan web, media sosial, GitHub, dan Cloudflare.
- **Mode Serverless Otomatis** — Berjalan langsung di GitHub Pages dan Android APK **tanpa perlu menyewa server backend**.
- **Enkripsi End-to-End Lokal (AES-256-GCM)** — Setiap alamat memiliki kunci unik dengan IV acak 96-bit yang dibuat langsung di perangkat via Web Crypto API, lengkap dengan inspektor ciphertext, ekspor cadangan kunci (`.json`), dan rotasi kunci.
- **Kotak Masuk Otomatis & Deteksi OTP** — Sinkronisasi otomatis yang dapat dijeda/diubah intervalnya, ekstraksi kode OTP sekali klik, salin alamat instan, dan berbagi lewat QR Code.
- **Tarik untuk Menyegarkan (Pull-to-Refresh)** — Gestur tarik halus di mobile web dan Android APK.
- **Perpanjang Masa Aktif & Hapus Instan** — Tambah durasi alamat (+15m, +1j, +6j, +24j hingga maksimal 72 jam) atau bakar alamat kapan saja.
- **Pembaca Aman & Verifikasi Lampiran** — Sanitasi HTML (`DOMPurify`), isolasi `iframe sandbox=""`, pemblokir gambar pelacak bawaan, serta verifikasi integritas **SHA-256** dan peringatan ekstensi berisiko sebelum mengunduh lampiran.
- **Dashboard Analitik Lokal** — Grafik volume pesan per jam, kategori, domain pengirim teratas, log aktivitas lokal, dan ekspor CSV (tanpa pelacak pihak ketiga).
- **Multi-Bahasa & Tema Responsif** — Dukungan Bahasa Indonesia (default), English, 日本語, dan Español dengan Mode Gelap & Mode Terang.
- **Android APK Siap Rilis** — Ikon & splash screen sesuai logo SaskaMail, tombol kembali dengan dialog konfirmasi keluar, serta penandatanganan sertifikat permanen **`AED.RSA` / `AED.SF`**.
- **Informasi & Legal Terpadu** — Halaman *Tentang Aplikasi*, *Syarat & Ketentuan*, dan *Kebijakan & Privasi* langsung di dalam aplikasi (tersedia di footer dan menu Pengaturan).

---

## Deploy GitHub Pages (Tanpa Server)

1. Push repository ini ke branch **`main`**.
2. Buka **Settings → Pages → Build and deployment → Source → GitHub Actions**.
3. Workflow `.github/workflows/pages.yml` otomatis membangun dan menerbitkan aplikasi.
4. Variabel `VITE_API_BASE_URL` **boleh dikosongkan** (mode serverless otomatis aktif).

---

## Build Android Release APK Permanen (Tanpa PC / Termux)

SaskaMail menggunakan workflow otomatis agar Anda bisa membuat sertifikat rilis permanen langsung dari browser HP, tanpa komputer atau Termux:

### 1. Buat Keystore Permanen (Cukup Sekali Saja)
1. Buka repository GitHub → tab **Actions**.
2. Pilih workflow **`Generate Permanent AED Keystore`** → tekan **Run workflow**.
3. Masukkan **password keystore** pilihan Anda (minimal 6 karakter, catat & simpan baik-baik).
4. Setelah selesai, unduh artifact **`AED-Keystore-Backup`** dan ekstrak di HP.
   - Alias: **`AED`** (menghasilkan **`META-INF/AED.SF`** dan **`META-INF/AED.RSA`**)
   - Sertifikat: **`CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID`**
   - Berlaku: **10.000 hari (~27 tahun)**

> **Penting:** Simpan file `aed-release.jks` secara pribadi (mis. Google Drive pribadi). **Jangan** upload file `.jks` ke repository GitHub publik.

### 2. Simpan ke GitHub Secrets
Buka **Settings → Secrets and variables → Actions → New repository secret**, lalu tambahkan:
- `ANDROID_KEYSTORE_BASE64` → seluruh isi file `aed-release.jks.base64.txt`
- `ANDROID_KEYSTORE_PASSWORD` → password yang Anda buat di langkah 1
- `ANDROID_KEY_ALIAS` → `AED`
- `ANDROID_KEY_PASSWORD` → password yang sama

### 3. Build & Update APK Otomatis
1. Push ke branch `main` atau jalankan **`Build SaskaMail Android APK`** di tab **Actions**.
2. Unduh artifact **`SaskaMail-Release-APK`** (`SaskaMail-release.apk`).
3. Setiap build menaikkan `versionCode` otomatis dengan sertifikat permanen yang sama, sehingga APK baru bisa langsung di-install untuk **update tanpa menghapus APK sebelumnya**.

---

## Pengembangan Lokal (Opsional)

```bash
npm install --legacy-peer-deps
npm run dev      # Menjalankan server Express + Vite di http://localhost:3000
npm run lint     # Pengecekan TypeScript (tsc --noEmit)
npm run build    # Build produksi ke folder dist/
```

Untuk deployment full-stack (opsional), isi `VITE_API_BASE_URL` di frontend dan `CORS_ALLOWED_ORIGINS` di backend sesuai `.env.example`.

---

## Struktur Proyek

```text
├── .github/workflows/
│   ├── pages.yml                # Deploy otomatis ke GitHub Pages
│   ├── android-apk.yml          # Build signed Release APK (AED.RSA / AED.SF)
│   └── generate-keystore.yml    # Generator keystore permanen tanpa PC/Termux
├── public/                      # Favicon, Apple Touch Icon, PWA icons
├── resources/                   # Master icon & splash screen (1024px / 2732px)
├── scripts/
│   ├── generate-release-keystore.sh
│   └── patch-android-release.mjs
├── src/
│   ├── components/              # Inbox, Reader, Analytics, Security, Settings, Modals, Legal
│   ├── lib/                     # Crypto (AES-256-GCM), i18n, serverlessMail, nativeBridge, utils
│   ├── types/                   # TypeScript interfaces
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── capacitor.config.json        # Konfigurasi Capacitor 7 & SplashScreen
├── GITHUB_DEPLOY.md             # Panduan ringkas GitHub Pages & Release APK
└── server.ts                    # Backend Express opsional (3 live relay + CORS allowlist)
```

---

## Keamanan & Privasi

- Tidak memerlukan pendaftaran akun, bebas iklan, dan tanpa pelacak analitik eksternal.
- Data kotak masuk lokal dienkripsi menggunakan **AES-256-GCM** langsung di perangkat.
- HTML email dibersihkan dengan **DOMPurify** dan dirender di dalam `iframe sandbox=""` tanpa izin skrip.
- Unduhan lampiran diperiksa dengan hash **SHA-256** dan peringatan ekstensi berisiko.
- Tidak disarankan untuk akun perbankan, layanan pemerintah, atau pemulihan kata sandi permanen.

---

## Lisensi & Hak Cipta

Dilisensikan di bawah **Apache-2.0**.  
Kontak pengembang: **devstudiocreativ@gmail.com**

**SaskaMail @ 2026 | Aed Studio Creative**
