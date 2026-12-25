import fs from 'fs';
import path from 'path';

const gradlePath = path.resolve('android', 'app', 'build.gradle');
if (!fs.existsSync(gradlePath)) {
  console.error(`Missing ${gradlePath}`);
  process.exit(1);
}

const versionCode = Number.parseInt(process.env.ANDROID_VERSION_CODE || '1', 10);
const safeVersionCode = Number.isFinite(versionCode) && versionCode > 0 ? versionCode : 1;
const versionName = (process.env.ANDROID_VERSION_NAME || `1.0.${safeVersionCode}`).replace(/[^0-9A-Za-z._-]/g, '');

let content = fs.readFileSync(gradlePath, 'utf8');

// 1. Auto-increment versionCode and versionName so every build updates in-place
content = content.replace(/versionCode\s+\d+/, `versionCode ${safeVersionCode}`);
content = content.replace(/versionName\s+["'][^"']*["']/, `versionName "${versionName}"`);

// 2. Attach signingConfig signingConfigs.release strictly inside buildTypes.release
const buildTypesReleaseRe = /(buildTypes\s*\{[\s\S]*?release\s*\{)/;
if (!buildTypesReleaseRe.test(content)) {
  console.error('Could not locate buildTypes.release block in android/app/build.gradle');
  process.exit(1);
}
if (!/buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?signingConfig\s+signingConfigs\.release/.test(content)) {
  content = content.replace(
    buildTypesReleaseRe,
    `$1\n            signingConfig signingConfigs.release`
  );
}

// 3. Inject permanent release signingConfig reading exclusively from CI env vars
const signingBlock = `
    signingConfigs {
        release {
            def ksPath = System.getenv("AED_KEYSTORE_PATH")
            if (ksPath) {
                storeFile file(ksPath)
                storePassword System.getenv("AED_KEYSTORE_PASSWORD")
                keyAlias System.getenv("AED_KEY_ALIAS") ?: "AED"
                keyPassword System.getenv("AED_KEY_PASSWORD") ?: System.getenv("AED_KEYSTORE_PASSWORD")
                enableV1Signing true
                enableV2Signing true
                enableV3Signing true
            }
        }
    }
`;

if (!content.includes('signingConfigs {')) {
  content = content.replace(/(\s*buildTypes\s*\{)/, `${signingBlock}$1`);
} else {
  console.log('signingConfigs block already exists, keeping existing block.');
}

fs.writeFileSync(gradlePath, content, 'utf8');
console.log(`Patched android/app/build.gradle (versionCode=${safeVersionCode}, versionName="${versionName}", signing=AED v1+v2+v3)`);

// 4. Disable Android 13-15 predictive back interception so hardware/gesture Back
//    always reaches Capacitor's App.addListener('backButton', ...) handler.
const manifestPath = path.resolve('android', 'app', 'src', 'main', 'AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  if (manifest.includes('android:enableOnBackInvokedCallback=')) {
    manifest = manifest.replace(
      /android:enableOnBackInvokedCallback="(?:true|false)"/,
      'android:enableOnBackInvokedCallback="false"'
    );
  } else {
    manifest = manifest.replace(
      /<application(\s)/,
      '<application android:enableOnBackInvokedCallback="false"$1'
    );
  }
  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('Patched AndroidManifest.xml (enableOnBackInvokedCallback="false")');
}
