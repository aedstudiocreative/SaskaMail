#!/usr/bin/env bash
set -euo pipefail

# Generate a permanent Android release keystore for SaskaMail (Aed Studio Creative).
# Alias "AED" produces META-INF/AED.SF and META-INF/AED.RSA inside the signed APK.
# DN: CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID

OUT_FILE="${1:-aed-release.jks}"
ALIAS="AED"
DN="CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID"
VALIDITY_DAYS="10000"

if [ -f "$OUT_FILE" ]; then
  echo "File '$OUT_FILE' sudah ada. Hapus atau pilih nama lain agar sertifikat lama tidak tertimpa!"
  exit 1
fi

read -rsp "Masukkan password keystore (minimal 6 karakter): " STORE_PASS
echo ""
if [ "${#STORE_PASS}" -lt 6 ]; then
  echo "Password minimal 6 karakter."
  exit 1
fi

read -rsp "Ulangi password keystore: " STORE_PASS_CONFIRM
echo ""
if [ "$STORE_PASS" != "$STORE_PASS_CONFIRM" ]; then
  echo "Password tidak cocok."
  exit 1
fi

keytool -genkeypair -v \
  -keystore "$OUT_FILE" \
  -storetype JKS \
  -alias "$ALIAS" \
  -keyalg RSA \
  -keysize 2048 \
  -validity "$VALIDITY_DAYS" \
  -dname "$DN" \
  -storepass "$STORE_PASS" \
  -keypass "$STORE_PASS"

if base64 --version >/dev/null 2>&1 && base64 -w 0 </dev/null >/dev/null 2>&1; then
  base64 -w 0 "$OUT_FILE" > "${OUT_FILE}.base64.txt"
else
  base64 "$OUT_FILE" | tr -d '\n' > "${OUT_FILE}.base64.txt"
fi

echo ""
echo "BERHASIL membuat keystore permanen: $OUT_FILE"
echo "Alias        : $ALIAS (menghasilkan META-INF/AED.SF & META-INF/AED.RSA)"
echo "Sertifikat   : $DN"
echo "File Base64  : ${OUT_FILE}.base64.txt"
echo ""
echo "Langkah selanjutnya (cukup sekali saja):"
echo "1. Simpan '$OUT_FILE' dan password di tempat aman (backup pribadi)."
echo "2. Buka GitHub Repo -> Settings -> Secrets and variables -> Actions -> New repository secret:"
echo "   - ANDROID_KEYSTORE_BASE64   : isi dari file ${OUT_FILE}.base64.txt"
echo "   - ANDROID_KEYSTORE_PASSWORD : password yang Anda buat"
echo "   - ANDROID_KEY_ALIAS         : AED"
echo "   - ANDROID_KEY_PASSWORD      : password yang Anda buat"
echo "3. JANGAN upload file '$OUT_FILE' atau '${OUT_FILE}.base64.txt' ke repository GitHub."
