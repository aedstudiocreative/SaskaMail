# Panduan Deploy GitHub Pages & Build Android APK — SaskaMail

Konfigurasi ini **sudah berjalan 100% tanpa server backend tambahan (Serverless Mode)**. Anda **tidak perlu** menyewa server atau mengisi `VITE_API_BASE_URL`.

## 1. GitHub Pages (Langsung Jalan Tanpa Server)
1. Push repository ini ke branch `main` di GitHub.
2. Buka **Settings → Pages → Build and deployment**.
3. Pada bagian **Source**, pilih **GitHub Actions**.
4. Workflow `.github/workflows/pages.yml` otomatis membangun dan menerbitkan aplikasi.
5. Secara otomatis mode serverless memakai **Saska Relay (Guerrilla Mail)** yang mengizinkan akses langsung dari browser (`Access-Control-Allow-Origin: *`), lengkap dengan enkripsi AES-256-GCM lokal.

## 2. Build Android APK (Semua 3 Server Aktif Tanpa Server!)
1. Push ke branch `main` atau jalankan manual lewat **Actions → Build SaskaMail Android APK → Run workflow**.
2. Setelah selesai, unduh artifact **`SaskaMail-APK`** (berisi `SaskaMail-debug.apk`).
3. Karena `CapacitorHttp` sudah diaktifkan di `capacitor.config.json`, **ketiga server live (Rotating Clean, Multi-Pool, Classic Mesh)** bisa langsung dipakai di dalam APK tanpa backend eksternal.

## 3. `VITE_API_BASE_URL` (Opsional — Boleh Dikosongkan)
Biarkan kosong jika Anda tidak memiliki server backend sendiri. Jika suatu saat Anda men-deploy `server.ts` ke hosting Node.js (Cloud Run, Render, Railway, atau VPS), barulah isi variable repository `VITE_API_BASE_URL` dengan URL backend tersebut.
