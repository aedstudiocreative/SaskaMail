# Panduan Deploy GitHub Pages & Build Android Release APK — SaskaMail

Konfigurasi ini **sudah berjalan 100% tanpa server backend tambahan (Serverless Mode)**. Anda **tidak perlu** menyewa server atau mengisi `VITE_API_BASE_URL`.

## 1. GitHub Pages (Langsung Jalan Tanpa Server)
1. Push repository ini ke branch `main` di GitHub.
2. Buka **Settings → Pages → Build and deployment**.
3. Pada bagian **Source**, pilih **GitHub Actions**.
4. Workflow `.github/workflows/pages.yml` otomatis membangun dan menerbitkan aplikasi.

## 2. Build Android Release APK (Sertifikat Permanen `AED.RSA` / `AED.SF`)
### Opsi Otomatis Tanpa PC / Termux (Direkomendasikan)
1. Buka repository GitHub dari browser HP → tab **Actions**.
2. Pilih workflow **`Generate Permanent AED Keystore`** → tekan **Run workflow**.
3. Isi **`keystore_password`** (minimal 6 karakter, catat & simpan baik-baik).
4. Setelah selesai, unduh artifact **`AED-Keystore-Backup`** lalu ekstrak di HP.
   - Alias: **`AED`** → menghasilkan **`META-INF/AED.SF`** dan **`META-INF/AED.RSA`**
   - Sertifikat (DN): **`CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID`**
   - Berlaku: **10.000 hari (~27 tahun)**
5. Buka **Settings → Secrets and variables → Actions → New repository secret**, lalu masukkan:
   - `ANDROID_KEYSTORE_BASE64` → seluruh teks satu baris dari `aed-release.jks.base64.txt`
   - `ANDROID_KEYSTORE_PASSWORD` → password yang Anda buat
   - `ANDROID_KEY_ALIAS` → `AED`
   - `ANDROID_KEY_PASSWORD` → password yang sama
6. Simpan file `aed-release.jks` sebagai backup pribadi (jangan upload ke repository GitHub).

### Build & Update APK
1. Push ke branch `main` atau jalankan **`Build SaskaMail Android APK`** di tab **Actions**.
2. Unduh artifact **`SaskaMail-Release-APK`** (`SaskaMail-release.apk`).
3. Karena sertifikat selalu sama dan `versionCode` otomatis naik di setiap build, APK baru bisa langsung di-install untuk **update** tanpa menghapus APK sebelumnya.

*(Opsi terminal/PC tetap tersedia lewat `scripts/generate-release-keystore.sh`.)*

## 3. `VITE_API_BASE_URL` (Opsional — Boleh Dikosongkan)
Biarkan kosong jika Anda tidak memiliki server backend sendiri. Jika suatu saat Anda men-deploy `server.ts` ke hosting Node.js (Cloud Run, Render, Railway, atau VPS), barulah isi variable repository `VITE_API_BASE_URL` dengan URL backend tersebut.
