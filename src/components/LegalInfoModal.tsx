import { useEffect } from 'react';
import {
  Info,
  FileText,
  ShieldCheck,
  X,
  Lock,
  Globe,
  Mail,
  Smartphone,
} from 'lucide-react';
import type { LocaleCode } from '../types/mail';

export type LegalTab = 'about' | 'terms' | 'privacy';

interface LegalInfoModalProps {
  open: boolean;
  activeTab: LegalTab;
  onChangeTab: (tab: LegalTab) => void;
  onClose: () => void;
  locale: LocaleCode;
}

const UI_COPY: Record<
  LocaleCode,
  {
    about: string;
    terms: string;
    privacy: string;
    close: string;
    version: string;
    developer: string;
    email: string;
    license: string;
    updated: string;
    aboutTagline: string;
    aboutDesc: string;
    featuresTitle: string;
    features: string[];
    termsIntro: string;
    termsSections: { title: string; body: string }[];
    privacyIntro: string;
    privacySections: { title: string; body: string }[];
  }
> = {
  id: {
    about: 'Tentang',
    terms: 'Syarat & Ketentuan',
    privacy: 'Kebijakan Privasi',
    close: 'Tutup',
    version: 'Versi 1.0.0',
    developer: 'Aed Studio Creative',
    email: 'devstudiocreativ@gmail.com',
    license: 'Apache-2.0',
    updated: 'Diperbarui: 2026',
    aboutTagline: 'Email sementara instan, bersih, bebas iklan, dan terenkripsi di perangkat.',
    aboutDesc:
      'SaskaMail membantu Anda membuat alamat email sementara secara instan untuk melindungi alamat email utama dari spam, pelacakan, dan kebocoran data saat mendaftar di layanan web, media sosial, GitHub, Cloudflare, maupun pengujian aplikasi.',
    featuresTitle: 'Ringkasan Fitur Utama',
    features: [
      'Dukungan multi-server relay publik (35+ domain siap pakai) dengan fallback serverless otomatis.',
      'Enkripsi end-to-end lokal AES-256-GCM dengan kunci unik per alamat dan inspektor ciphertext.',
      'Kotak masuk otomatis dengan deteksi kode OTP cepat, salin sekali klik, kode QR, dan tarik untuk menyegarkan.',
      'Perpanjang masa aktif email hingga 72 jam serta hapus alamat/pesan secara instan.',
      'Pembaca HTML aman terisolasi (DOMPurify + iframe sandbox), pemblokir piksel pelacak, dan verifikasi unduhan SHA-256.',
      'Dashboard analitik lokal dengan ekspor CSV, notifikasi push, mode gelap/terang, dan 4 bahasa (ID, EN, JA, ES).',
    ],
    termsIntro:
      'Dengan mengakses atau menggunakan aplikasi web maupun APK SaskaMail, Anda menyetujui ketentuan penggunaan berikut.',
    termsSections: [
      {
        title: '1. Tujuan Penggunaan',
        body: 'SaskaMail disediakan untuk kebutuhan privasi ringan, pendaftaran sementara, penerimaan kode verifikasi non-kritis, dan pengujian aplikasi. SaskaMail bukan pengganti layanan email permanen.',
      },
      {
        title: '2. Larangan Penyalahgunaan',
        body: 'Pengguna dilarang memanfaatkan SaskaMail untuk spam, phishing, penipuan, penyebaran malware, akses tidak sah ke akun pihak lain, atau aktivitas yang melanggar hukum yang berlaku.',
      },
      {
        title: '3. Keterbatasan Email Sementara',
        body: 'Alamat bersifat sementara dan pesan dapat kedaluwarsa otomatis. Jangan gunakan alamat SaskaMail untuk akun perbankan, layanan pemerintah, pemulihan kata sandi permanen, atau dokumen rahasia jangka panjang.',
      },
      {
        title: '4. Ketersediaan Server Relay',
        body: 'SaskaMail memanfaatkan beberapa server relay email publik pihak ketiga. Ketersediaan domain, kecepatan pengiriman, serta penerimaan oleh situs tertentu berada di luar kendali penuh pengembang.',
      },
      {
        title: '5. Batasan Tanggung Jawab',
        body: 'Aplikasi disediakan sebagaimana adanya ("as is") tanpa jaminan uptime 100%. Pengembang tidak bertanggung jawab atas kehilangan akses akun, email yang tertunda/gagal masuk, atau penyalahgunaan oleh pihak ketiga.',
      },
      {
        title: '6. Perubahan & Kontak',
        body: 'Ketentuan ini dapat diperbarui sewaktu-waktu seiring pengembangan aplikasi. Untuk pertanyaan atau laporan, hubungi Aed Studio Creative melalui devstudiocreativ@gmail.com.',
      },
    ],
    privacyIntro:
      'SaskaMail dirancang dengan prinsip privasi sejak awal: tanpa wajib daftar akun, bebas iklan, dan tanpa pelacak analitik pihak ketiga.',
    privacySections: [
      {
        title: '1. Data yang Disimpan Secara Lokal',
        body: 'Daftar alamat sementara, isi pesan yang telah dienkripsi, kunci AES-256-GCM unik per alamat, statistik penggunaan lokal, dan preferensi (tema, bahasa, interval sinkronisasi) hanya disimpan di penyimpanan lokal perangkat Anda.',
      },
      {
        title: '2. Enkripsi End-to-End Lokal',
        body: 'Setiap kotak masuk memiliki kunci unik AES-256-GCM dengan IV acak 96-bit yang dibuat langsung di perangkat menggunakan Web Crypto API. Anda dapat mencadangkan atau memutar kunci kapan saja.',
      },
      {
        title: '3. Pemrosesan Server Relay Eksternal',
        body: 'Saat memakai mode relay langsung, aplikasi menghubungi penyedia relay email sementara yang Anda pilih (seperti temp-mail.io, inboxes.com, atau guerrillamail.com) semata-mata untuk membuat alamat dan mengambil pesan masuk.',
      },
      {
        title: '4. Perlindungan Konten & Lampiran',
        body: 'Pesan HTML dibersihkan dengan DOMPurify dan dirender dalam iframe sandbox tanpa eksekusi skrip. Gambar eksternal diblokir secara bawaan guna mencegah pelacakan piksel, dan lampiran diverifikasi dengan hash SHA-256 sebelum diunduh.',
      },
      {
        title: '5. Tanpa Iklan & Tanpa Pelacak',
        body: 'SaskaMail tidak menjual data pengguna, tidak menampilkan iklan jaringan pihak ketiga, dan tidak mengirimkan telemetri analitik ke server eksternal.',
      },
      {
        title: '6. Kontrol & Penghapusan Data',
        body: 'Anda memegang kendali penuh untuk menghapus satu pesan, membakar satu alamat sementara, atau menghapus seluruh data lokal secara permanen melalui menu Pengaturan.',
      },
    ],
  },
  en: {
    about: 'About',
    terms: 'Terms & Conditions',
    privacy: 'Privacy Policy',
    close: 'Close',
    version: 'Version 1.0.0',
    developer: 'Aed Studio Creative',
    email: 'devstudiocreativ@gmail.com',
    license: 'Apache-2.0',
    updated: 'Updated: 2026',
    aboutTagline: 'Instant, clean, ad-free disposable email encrypted right on your device.',
    aboutDesc:
      'SaskaMail helps you create temporary email addresses instantly to shield your primary inbox from spam, tracking pixels, and data leaks during sign-ups and app testing.',
    featuresTitle: 'Key Features',
    features: [
      'Multi-server public relay support (35+ domains) with automatic serverless fallback.',
      'Local AES-256-GCM end-to-end encryption with per-mailbox keys and ciphertext inspector.',
      'Auto-refreshing inbox with OTP extraction, one-click copy, QR sharing, and pull-to-refresh.',
      'Lifetime extension up to 72 hours plus instant message and mailbox deletion.',
      'Sandboxed HTML reader (DOMPurify + strict iframe), default tracker blocking, and SHA-256 attachment verification.',
      'Local analytics dashboard with CSV export, push notifications, dark/light themes, and 4 languages (ID, EN, JA, ES).',
    ],
    termsIntro:
      'By accessing or using the SaskaMail web app or Android APK, you agree to the following terms.',
    termsSections: [
      {
        title: '1. Intended Use',
        body: 'SaskaMail is designed for lightweight privacy, temporary sign-ups, non-critical verification codes, and testing. It is not a replacement for permanent email services.',
      },
      {
        title: '2. Prohibited Conduct',
        body: 'You may not use SaskaMail for spam, phishing, fraud, malware distribution, unauthorized account access, or any unlawful activity.',
      },
      {
        title: '3. Temporary Data Notice',
        body: 'Addresses and messages expire automatically. Do not use SaskaMail for banking, government portals, permanent password recovery, or long-term sensitive records.',
      },
      {
        title: '4. Third-Party Relay Availability',
        body: 'SaskaMail relies on public third-party disposable mail relays. Domain availability, delivery speed, and acceptance by external sites are outside the developer’s direct control.',
      },
      {
        title: '5. Limitation of Liability',
        body: 'The app is provided "as is" without warranties of uninterrupted service. The developer is not liable for lost account access, delayed mail, or third-party misuse.',
      },
      {
        title: '6. Updates & Contact',
        body: 'These terms may be updated as the app evolves. Contact Aed Studio Creative at devstudiocreativ@gmail.com for questions or reports.',
      },
    ],
    privacyIntro:
      'SaskaMail is built privacy-first: zero required accounts, zero ads, and zero third-party analytics trackers.',
    privacySections: [
      {
        title: '1. Local-Only Storage',
        body: 'Temporary addresses, encrypted message vaults, per-mailbox AES-256-GCM keys, local analytics logs, and user preferences are stored strictly on your device.',
      },
      {
        title: '2. Local End-to-End Encryption',
        body: 'Each mailbox generates a unique AES-256-GCM key with random 96-bit IVs using the Web Crypto API. Keys can be exported or rotated at any time.',
      },
      {
        title: '3. External Relay Communication',
        body: 'When using live relays, the app communicates with the selected public relay provider solely to create addresses and fetch incoming messages.',
      },
      {
        title: '4. Content & Attachment Safety',
        body: 'HTML emails are sanitized with DOMPurify and rendered inside a script-disabled iframe. External images are blocked by default, and attachment downloads are checked via SHA-256.',
      },
      {
        title: '5. Zero Ads & Zero Trackers',
        body: 'SaskaMail does not sell personal data, display third-party ads, or send analytics telemetry to external servers.',
      },
      {
        title: '6. Data Control & Deletion',
        body: 'You can delete individual messages, burn active addresses, or wipe all local data permanently inside Settings at any time.',
      },
    ],
  },
  ja: {
    about: 'アプリ情報',
    terms: '利用規約',
    privacy: 'プライバシー',
    close: '閉じる',
    version: 'バージョン 1.0.0',
    developer: 'Aed Studio Creative',
    email: 'devstudiocreativ@gmail.com',
    license: 'Apache-2.0',
    updated: '更新日: 2026',
    aboutTagline: '広告なし・端末内暗号化対応のインスタント一時メール。',
    aboutDesc:
      'SaskaMailはスパムや追跡からメインのメールを守るため、使い捨てメールアドレスを即座に発行できる軽量メールアプリです。',
    featuresTitle: '主な機能',
    features: [
      '35以上のドメインを持つマルチリレー対応（サーバーレス動作）。',
      '端末内で生成されるAES-256-GCMエンドツーエンド暗号化。',
      '自動更新受信トレイ、OTP抽出、ワンクリックコピー、QR共有、引っ張って更新。',
      '最大72時間の期限延長と即時削除機能。',
      'DOMPurify＋サンドボックスHTML表示、画像トラッカー遮断、SHA-256添付検証。',
      'ローカル分析ダッシュボード（CSV出力）、プッシュ通知、ダークモード、4言語対応。',
    ],
    termsIntro: 'SaskaMail（Web/APK）をご利用いただくことで、以下の規約に同意したものとみなされます。',
    termsSections: [
      { title: '1. 利用目的', body: '一時登録、テスト、非重要な認証コード受信など軽量なプライバシー保護を目的としています。' },
      { title: '2. 禁止事項', body: 'スパム、フィッシング、詐欺、マルウェア配布、不正アクセス、違法行為への利用は禁止です。' },
      { title: '3. 一時データについて', body: 'アドレスと受信内容は自動削除されます。銀行・重要アカウント・長期保管には使用しないでください。' },
      { title: '4. 責任範囲', body: '本アプリは現状有姿で提供されます。第三者リレーの障害や遅延について開発者は責任を負いかねます。' },
    ],
    privacyIntro: 'アカウント不要・広告なし・第三者トラッカーなしで設計されています。',
    privacySections: [
      { title: '1. ローカル保存', body: 'アドレス、暗号化メール、鍵、設定、分析ログは端末内にのみ保存されます。' },
      { title: '2. 暗号化', body: '各メールボックスはWeb Crypto APIによる固有のAES-256-GCM鍵で保護されます。' },
      { title: '3. 外部リレー通信', body: '受信メール取得のため、選択した公開リレーサービスとのみ通信します。' },
      { title: '4. データ削除', body: '設定画面からすべてのローカルデータをいつでも完全に消去できます。' },
    ],
  },
  es: {
    about: 'Acerca de',
    terms: 'Términos',
    privacy: 'Privacidad',
    close: 'Cerrar',
    version: 'Versión 1.0.0',
    developer: 'Aed Studio Creative',
    email: 'devstudiocreativ@gmail.com',
    license: 'Apache-2.0',
    updated: 'Actualizado: 2026',
    aboutTagline: 'Correo temporal instantáneo, sin anuncios y cifrado en tu dispositivo.',
    aboutDesc:
      'SaskaMail te permite generar direcciones de correo temporales al instante para proteger tu bandeja principal frente a spam, rastreadores y filtraciones.',
    featuresTitle: 'Características Principales',
    features: [
      'Soporte multi-servidor público (35+ dominios) con modo serverless automático.',
      'Cifrado local de extremo a extremo AES-256-GCM con claves únicas por dirección.',
      'Bandeja automática con detección OTP, copia rápida, código QR y deslizar para actualizar.',
      'Extensión de duración hasta 72 horas y eliminación inmediata.',
      'Lector HTML aislado (DOMPurify + iframe sandbox), bloqueo de píxeles y verificación SHA-256.',
      'Panel de analítica local (CSV), notificaciones push, modo oscuro/claro y 4 idiomas.',
    ],
    termsIntro: 'Al utilizar la web o APK de SaskaMail aceptas los siguientes términos de uso.',
    termsSections: [
      { title: '1. Uso Previsto', body: 'Diseñado para registros temporales, pruebas y códigos de verificación no críticos.' },
      { title: '2. Uso Prohibido', body: 'Se prohíbe el uso para spam, phishing, fraude, malware o actividades ilegales.' },
      { title: '3. Datos Temporales', body: 'Las direcciones expiran automáticamente. No lo uses para banca ni cuentas permanentes importantes.' },
      { title: '4. Limitación de Responsabilidad', body: 'El servicio se ofrece tal cual sin garantía de disponibilidad continua de relays externos.' },
    ],
    privacyIntro: 'Sin cuenta obligatoria, sin anuncios y sin rastreadores de analítica de terceros.',
    privacySections: [
      { title: '1. Almacenamiento Local', body: 'Direcciones, mensajes cifrados, claves, ajustes y estadísticas se guardan únicamente en tu dispositivo.' },
      { title: '2. Cifrado Local', body: 'Cada buzón usa una clave AES-256-GCM única generada mediante Web Crypto API.' },
      { title: '3. Relays Externos', body: 'La app solo contacta al servidor relay elegido para crear el buzón y recibir correos entrantes.' },
      { title: '4. Control de Datos', body: 'Puedes borrar mensajes, direcciones o todos los datos locales en Ajustes en cualquier momento.' },
    ],
  },
};

export function LegalInfoModal({
  open,
  activeTab,
  onChangeTab,
  onClose,
  locale,
}: LegalInfoModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const copy = UI_COPY[locale] || UI_COPY.id;

  const tabs: { id: LegalTab; label: string; icon: typeof Info }[] = [
    { id: 'about', label: copy.about, icon: Info },
    { id: 'terms', label: copy.terms, icon: FileText },
    { id: 'privacy', label: copy.privacy, icon: ShieldCheck },
  ];

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111827]">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                SaskaMail
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {copy.version} · {copy.developer}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label={copy.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50/70 px-4 py-2 dark:border-slate-800 dark:bg-[#0B0F17]/60">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div
          className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 text-xs leading-relaxed text-slate-600 touch-pan-y dark:text-slate-300"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {activeTab === 'about' && (
            <>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/25">
                <p className="font-display text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                  {copy.aboutTagline}
                </p>
                <p className="mt-1.5 text-xs text-emerald-800/90 dark:text-emerald-300/90">
                  {copy.aboutDesc}
                </p>
              </div>

              <div>
                <h3 className="mb-2 font-display text-sm font-semibold text-slate-900 dark:text-white">
                  {copy.featuresTitle}
                </h3>
                <ul className="space-y-2">
                  {copy.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 gap-2.5 border-t border-slate-200 pt-4 sm:grid-cols-2 dark:border-slate-800">
                <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-[#0B0F17]">
                  <Smartphone className="h-4 w-4 shrink-0 text-slate-500" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Platform</div>
                    <div className="truncate font-medium text-slate-900 dark:text-slate-100">
                      Web (GitHub Pages) & Android APK
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-[#0B0F17]">
                  <Globe className="h-4 w-4 shrink-0 text-slate-500" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">License</div>
                    <div className="truncate font-medium text-slate-900 dark:text-slate-100">
                      {copy.license} · {copy.updated}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 sm:col-span-2 dark:border-slate-800 dark:bg-[#0B0F17]">
                  <Mail className="h-4 w-4 shrink-0 text-slate-500" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{copy.developer}</div>
                    <div className="truncate font-mono font-medium text-slate-900 dark:text-slate-100">
                      {copy.email}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'terms' && (
            <>
              <p className="text-xs text-slate-600 dark:text-slate-300">{copy.termsIntro}</p>
              <div className="space-y-3">
                {copy.termsSections.map((sec) => (
                  <div
                    key={sec.title}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-[#0B0F17]"
                  >
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      {sec.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {sec.body}
                    </p>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-400">{copy.updated}</p>
            </>
          )}

          {activeTab === 'privacy' && (
            <>
              <p className="text-xs text-slate-600 dark:text-slate-300">{copy.privacyIntro}</p>
              <div className="space-y-3">
                {copy.privacySections.map((sec) => (
                  <div
                    key={sec.title}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-[#0B0F17]"
                  >
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      {sec.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {sec.body}
                    </p>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-400">{copy.updated}</p>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between border-t border-slate-200 px-5 py-3 dark:border-slate-800">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            SaskaMail @ {new Date().getFullYear()} | Aed Studio Creative
          </span>
          <button
            type="button"
            onClick={onClose}
            className="h-8 rounded-lg bg-slate-900 px-4 text-xs font-medium text-white hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            {copy.close}
          </button>
        </div>
      </div>
    </div>
  );
}
