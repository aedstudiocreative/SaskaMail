# Panduan Deploy GitHub Pages & Build Android APK — SaskaMail

Konfigurasi CI/CD sudah tersedia di folder `.github/workflows/` dan `capacitor.config.ts`.

## 1. GitHub Pages
1. Push repository ini ke branch `main` di GitHub.
2. Buka **Settings → Pages → Build and deployment**.
3. Pada bagian **Source**, pilih **GitHub Actions**.
4. Workflow **Deploy SaskaMail to GitHub Pages** (`.github/workflows/pages.yml`) akan otomatis membangun folder `dist` dan menerbitkannya.

## 2. Build Android APK
1. Push repository ke branch `main` atau jalankan manual lewat tab **Actions → Build SaskaMail Android APK → Run workflow**.
2. Setelah workflow selesai, buka run terbaru lalu unduh file **`SaskaMail-APK`** pada bagian **Artifacts** (berisi `SaskaMail-debug.apk`).

## 3. Menghubungkan Backend API (Penting untuk Pages & APK)
GitHub Pages dan APK bersifat statis dan tidak menjalankan server Express (`server.ts`). Untuk menerima email langsung dari server relay:
1. Deploy backend (`server.ts`) ke layanan hosting Node.js seperti Cloud Run, Railway, Render, atau VPS.
2. Di repository GitHub, buka **Settings → Secrets and variables → Actions → Variables**.
3. Tambahkan variable **`VITE_API_BASE_URL`** berisi URL backend Anda (contoh: `https://api-saskamail.domainanda.com`).
4. Jalankan ulang workflow GitHub Pages dan/atau Build Android APK.

## 4. Build APK Secara Lokal (Opsional)
```bash
npm install
VITE_BASE_PATH=./ npm run build
npm install --no-save @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android
```
