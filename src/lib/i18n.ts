import type { LocaleCode, MessageCategory } from '../types/mail';

export interface Translations {
  appName: string;
  nav: {
    inbox: string;
    analytics: string;
    security: string;
    settings: string;
  };
  header: {
    newMailbox: string;
    copyAddress: string;
    copied: string;
    qrCode: string;
    extend: string;
    burn: string;
    customAlias: string;
    refresh: string;
    sendTest: string;
  };
  sidebar: {
    activeAddresses: string;
    lifetimeLeft: string;
    encryptedLabel: string;
    createNew: string;
    expiresIn: string;
    expired: string;
    liveMode: string;
    localMode: string;
  };
  inbox: {
    searchPlaceholder: string;
    all: string;
    unread: string;
    otp: string;
    attachments: string;
    security: string;
    emptyTitle: string;
    emptyDescription: string;
    waitingForMail: string;
    nextSyncIn: string;
    paused: string;
    pauseAuto: string;
    resumeAuto: string;
    sendSampleBtn: string;
    selectMessagePrompt: string;
    copyOtp: string;
    otpCopied: string;
    detectedCode: string;
    viewHtml: string;
    viewText: string;
    viewEncrypted: string;
    externalImagesBlocked: string;
    allowImagesOnce: string;
    scriptsBlockedNotice: string;
    deleteMessage: string;
    downloadSafe: string;
    verifyingHash: string;
    hashVerified: string;
    hashMismatch: string;
    highRiskAttachment: string;
    cautionAttachment: string;
    safeAttachment: string;
    confirmDownloadRisky: string;
    downloadAnyway: string;
    cancel: string;
    attachmentSection: string;
    from: string;
    to: string;
    receivedAt: string;
    category: string;
    encryptedAtRest: string;
    pullToRefresh: string;
    releaseToRefresh: string;
    refreshingInbox: string;
  };
  exitModal: {
    title: string;
    message: string;
    cancel: string;
    confirm: string;
  };
  extendModal: {
    title: string;
    subtitle: string;
    currentExpiry: string;
    add15m: string;
    add1h: string;
    add6h: string;
    add24h: string;
    maxNote: string;
    extendedToast: string;
  };
  newModal: {
    title: string;
    subtitle: string;
    serverLabel: string;
    aliasLabel: string;
    aliasPlaceholder: string;
    domainLabel: string;
    durationLabel: string;
    generateRandom: string;
    createBtn: string;
    minutes: string;
    hour: string;
    hours: string;
  };
  testModal: {
    title: string;
    subtitle: string;
    otpTitle: string;
    otpDesc: string;
    invoiceTitle: string;
    invoiceDesc: string;
    securityTitle: string;
    securityDesc: string;
    csvTitle: string;
    csvDesc: string;
    customTab: string;
    templatesTab: string;
    fromLabel: string;
    subjectLabel: string;
    bodyLabel: string;
    attachmentLabel: string;
    attachmentPlaceholder: string;
    sendBtn: string;
    sentToast: string;
  };
  qrModal: {
    title: string;
    subtitle: string;
    close: string;
  };
  analytics: {
    title: string;
    subtitle: string;
    exportCsv: string;
    resetData: string;
    kpiMessages: string;
    kpiMailboxes: string;
    kpiAttachments: string;
    kpiExtended: string;
    kpiAvgLatency: string;
    kpiOtpExtracted: string;
    chartVolumeTitle: string;
    chartVolumeSub: string;
    chartCategoriesTitle: string;
    chartCategoriesSub: string;
    chartDomainsTitle: string;
    chartDomainsSub: string;
    tableActivityTitle: string;
    tableActivitySub: string;
    colEvent: string;
    colDomain: string;
    colDetail: string;
    colTime: string;
    noDataYet: string;
    noDataHint: string;
    encryptedStorageRatio: string;
    eventsLabel: {
      mailbox_created: string;
      mailbox_extended: string;
      mailbox_burned: string;
      message_received: string;
      attachment_downloaded: string;
      otp_copied: string;
      key_rotated: string;
    };
  };
  security: {
    title: string;
    subtitle: string;
    cipherSpec: string;
    fingerprintLabel: string;
    exportKey: string;
    rotateKey: string;
    keyRotatedToast: string;
    inspectTitle: string;
    inspectSubtitle: string;
    noEncryptedPayload: string;
    safeguardsTitle: string;
    safeguard1Title: string;
    safeguard1Desc: string;
    safeguard2Title: string;
    safeguard2Desc: string;
    safeguard3Title: string;
    safeguard3Desc: string;
    safeguard4Title: string;
    safeguard4Desc: string;
    algorithmLabel: string;
    ivLabel: string;
    ciphertextLabel: string;
    rotatedAt: string;
  };
  settings: {
    title: string;
    subtitle: string;
    languageLabel: string;
    languageDesc: string;
    themeLabel: string;
    themeDesc: string;
    darkMode: string;
    lightMode: string;
    notificationsLabel: string;
    notificationsDesc: string;
    enablePush: string;
    pushGranted: string;
    pushDenied: string;
    pushUnsupported: string;
    testNotification: string;
    soundLabel: string;
    soundDesc: string;
    pollIntervalLabel: string;
    pollIntervalDesc: string;
    blockImagesLabel: string;
    blockImagesDesc: string;
    defaultTtlLabel: string;
    defaultTtlDesc: string;
    seconds: string;
    clearAllData: string;
    clearConfirm: string;
    notifPreviewTitle: string;
    notifPreviewBody: string;
  };
  categories: Record<MessageCategory, string>;
  toast: {
    newMailTitle: string;
    burned: string;
    deleted: string;
    errorCreating: string;
    errorGeneric: string;
    keyExported: string;
  };
}

export const LOCALE_OPTIONS: { code: LocaleCode; label: string; short: string }[] = [
  { code: 'id', label: 'Bahasa Indonesia', short: 'ID' },
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'ja', label: '日本語', short: 'JA' },
  { code: 'es', label: 'Español', short: 'ES' },
];

export const TRANSLATIONS: Record<LocaleCode, Translations> = {
  id: {
    appName: 'SaskaMail',
    nav: {
      inbox: 'Kotak Masuk',
      analytics: 'Analitik',
      security: 'Enkripsi',
      settings: 'Pengaturan',
    },
    header: {
      newMailbox: 'Alamat Baru',
      copyAddress: 'Salin',
      copied: 'Tersalin',
      qrCode: 'Kode QR',
      extend: 'Perpanjang',
      burn: 'Hapus Alamat',
      customAlias: 'Kustom Alias',
      refresh: 'Segarkan',
      sendTest: 'Uji Kirim',
    },
    sidebar: {
      activeAddresses: 'Alamat Aktif',
      lifetimeLeft: 'Sisa Masa Aktif',
      encryptedLabel: 'AES-256-GCM aktif',
      createNew: 'Buat Email Baru',
      expiresIn: 'Berakhir dalam',
      expired: 'Kedaluwarsa',
      liveMode: 'Relay Langsung',
      localMode: 'Vault Lokal',
    },
    inbox: {
      searchPlaceholder: 'Cari pengirim, subjek, atau kode OTP...',
      all: 'Semua',
      unread: 'Belum Dibaca',
      otp: 'Kode OTP',
      attachments: 'Lampiran',
      security: 'Keamanan',
      emptyTitle: 'Kotak masuk masih kosong',
      emptyDescription: 'Gunakan alamat sementara di atas untuk mendaftar di layanan apa pun. Pesan masuk akan muncul otomatis tanpa iklan.',
      waitingForMail: 'Menunggu pesan masuk',
      nextSyncIn: 'Sinkronisasi berikut',
      paused: 'Dijeda',
      pauseAuto: 'Jeda otomatis',
      resumeAuto: 'Lanjutkan otomatis',
      sendSampleBtn: 'Kirim Email Uji',
      selectMessagePrompt: 'Pilih salah satu pesan untuk membaca isi terenkripsi dan memeriksa lampiran.',
      copyOtp: 'Salin Kode',
      otpCopied: 'Kode Disalin',
      detectedCode: 'Kode verifikasi terdeteksi',
      viewHtml: 'HTML Aman',
      viewText: 'Teks Polos',
      viewEncrypted: 'Ciphertext',
      externalImagesBlocked: 'Gambar eksternal diblokir untuk mencegah pelacakan piksel.',
      allowImagesOnce: 'Tampilkan sekali',
      scriptsBlockedNotice: 'Skrip berbahaya atau pelacak pada pesan ini telah dinetralkan otomatis.',
      deleteMessage: 'Hapus Pesan',
      downloadSafe: 'Unduh Aman',
      verifyingHash: 'Memverifikasi SHA-256...',
      hashVerified: 'SHA-256 terverifikasi',
      hashMismatch: 'Integritas hash tidak cocok',
      highRiskAttachment: 'Ekstensi berisiko tinggi',
      cautionAttachment: 'Format arsip / aktif',
      safeAttachment: 'Terverifikasi aman',
      confirmDownloadRisky: 'Lampiran ini memiliki ekstensi yang berpotensi menjalankan kode di perangkat Anda. Pastikan Anda mempercayai pengirimnya sebelum mengunduh.',
      downloadAnyway: 'Tetap Unduh',
      cancel: 'Batal',
      attachmentSection: 'Lampiran',
      from: 'Dari',
      to: 'Kepada',
      receivedAt: 'Diterima',
      category: 'Kategori',
      encryptedAtRest: 'Terenkripsi AES-256-GCM di perangkat',
      pullToRefresh: 'Tarik untuk menyegarkan',
      releaseToRefresh: 'Lepaskan untuk menyegarkan',
      refreshingInbox: 'Menyegarkan kotak masuk...',
    },
    exitModal: {
      title: 'Keluar dari SaskaMail?',
      message: 'Apakah Anda yakin ingin menutup aplikasi SaskaMail sekarang? Alamat sementara dan pesan terenkripsi tetap tersimpan di perangkat sampai kedaluwarsa.',
      cancel: 'Batal',
      confirm: 'Keluar',
    },
    extendModal: {
      title: 'Perpanjang Masa Aktif Email',
      subtitle: 'Tambahkan durasi aktif agar alamat sementara ini tidak terhapus otomatis.',
      currentExpiry: 'Berakhir saat ini',
      add15m: '+15 Menit',
      add1h: '+1 Jam',
      add6h: '+6 Jam',
      add24h: '+24 Jam',
      maxNote: 'Batas maksimal masa aktif per alamat adalah 72 jam dari sekarang.',
      extendedToast: 'Masa aktif diperpanjang',
    },
    newModal: {
      title: 'Buat Alamat Email Sementara',
      subtitle: 'Pilih server relay aktif, alias khusus, dan domain sesuai layanan tujuan Anda.',
      serverLabel: 'Pilih Server Relay',
      aliasLabel: 'Alias (opsional)',
      aliasPlaceholder: 'mis. saska.promo26',
      domainLabel: 'Pilih Domain',
      durationLabel: 'Durasi Awal',
      generateRandom: 'Acak',
      createBtn: 'Buat Alamat',
      minutes: 'menit',
      hour: 'jam',
      hours: 'jam',
    },
    testModal: {
      title: 'Kirim Email Uji Terenkripsi',
      subtitle: 'Uji notifikasi push, deteksi OTP otomatis, enkripsi AES-256-GCM, dan verifikasi unduh lampiran secara instan.',
      otpTitle: 'Kode Verifikasi OTP',
      otpDesc: 'Simulasi kode masuk 6 digit dengan tombol salin cepat.',
      invoiceTitle: 'Struk PDF Terverifikasi',
      invoiceDesc: 'Pesan tagihan lengkap dengan lampiran PDF dan hash SHA-256.',
      securityTitle: 'Peringatan Keamanan + Skrip Diblokir',
      securityDesc: 'Menguji pembersihan skrip otomatis di dalam kotak pasir HTML.',
      csvTitle: 'Laporan CSV + Sampel Berisiko (.js)',
      csvDesc: 'Menguji peringatan keamanan ekstensi berisiko sebelum diunduh.',
      customTab: 'Pesan Kustom',
      templatesTab: 'Templat Cepat',
      fromLabel: 'Alamat Pengirim',
      subjectLabel: 'Subjek',
      bodyLabel: 'Isi Pesan',
      attachmentLabel: 'Nama Lampiran (opsional)',
      attachmentPlaceholder: 'contoh: dokumen.txt atau skrip.bat',
      sendBtn: 'Kirim ke Kotak Masuk',
      sentToast: 'Email uji diterima dan dienkripsi',
    },
    qrModal: {
      title: 'Pindai untuk Salin Alamat',
      subtitle: 'Pindai kode QR ini menggunakan ponsel untuk menggunakan alamat sementara di perangkat lain.',
      close: 'Tutup',
    },
    analytics: {
      title: 'Dashboard Analitik',
      subtitle: 'Ringkasan aktivitas kotak masuk, distribusi pengirim, efisiensi OTP, dan verifikasi keamanan.',
      exportCsv: 'Ekspor CSV',
      resetData: 'Reset Data',
      kpiMessages: 'Pesan Diterima',
      kpiMailboxes: 'Alamat Dibuat',
      kpiAttachments: 'Lampiran Dipindai',
      kpiExtended: 'Total Perpanjangan',
      kpiAvgLatency: 'Rata-rata Sinkron',
      kpiOtpExtracted: 'OTP Terdeteksi',
      chartVolumeTitle: 'Volume Pesan per Jam',
      chartVolumeSub: 'Distribusi pesan yang masuk selama 12 jam terakhir',
      chartCategoriesTitle: 'Kategori Pesan',
      chartCategoriesSub: 'Klasifikasi otomatis berdasarkan isi dan lampiran',
      chartDomainsTitle: 'Domain Pengirim Teratas',
      chartDomainsSub: 'Frekuensi pengirim yang paling sering diterima',
      tableActivityTitle: 'Log Aktivitas Lokal',
      tableActivitySub: 'Tercatat secara lokal di peramban Anda tanpa pelacak pihak ketiga',
      colEvent: 'Aktivitas',
      colDomain: 'Domain',
      colDetail: 'Rincian',
      colTime: 'Waktu',
      noDataYet: 'Belum ada data analitik',
      noDataHint: 'Terima pesan atau kirim email uji dari kotak masuk untuk mulai mengisi grafik.',
      encryptedStorageRatio: '100% terenkripsi lokal',
      eventsLabel: {
        mailbox_created: 'Alamat dibuat',
        mailbox_extended: 'Masa aktif diperpanjang',
        mailbox_burned: 'Alamat dihapus',
        message_received: 'Pesan diterima',
        attachment_downloaded: 'Lampiran diunduh',
        otp_copied: 'Kode OTP disalin',
        key_rotated: 'Kunci enkripsi diputar',
      },
    },
    security: {
      title: 'Enkripsi End-to-End',
      subtitle: 'Setiap alamat memiliki kunci unik AES-256-GCM yang dibuat langsung di peramban Anda.',
      cipherSpec: 'AES-256-GCM · IV 96-bit acak · SHA-256',
      fingerprintLabel: 'Sidik Jari Kunci (SHA-256)',
      exportKey: 'Cadangkan Kunci (.json)',
      rotateKey: 'Putar Kunci Baru',
      keyRotatedToast: 'Kunci enkripsi berhasil diperbarui dan semua pesan dienkripsi ulang',
      inspectTitle: 'Inspektor Payload Terenkripsi',
      inspectSubtitle: 'Lihat bukti fisik data terenkripsi yang tersimpan di vault lokal perangkat Anda.',
      noEncryptedPayload: 'Belum ada pesan terenkripsi pada alamat ini.',
      safeguardsTitle: 'Perlindungan Aktif',
      safeguard1Title: 'Isolasi Kotak Pasir HTML',
      safeguard1Desc: 'Email HTML dirender di dalam iframe terisolasi tanpa eksekusi skrip maupun akses penyimpanan lokal.',
      safeguard2Title: 'Anti-Pelacakan Piksel',
      safeguard2Desc: 'Gambar eksternal diblokir secara bawaan agar pengirim tidak mengetahui kapan email dibuka.',
      safeguard3Title: 'Verifikasi Integritas Lampiran',
      safeguard3Desc: 'Setiap unduhan divalidasi dengan hash SHA-256, header nosniff, dan peringatan ekstensi berisiko.',
      safeguard4Title: 'Zero-Account & Tanpa Iklan',
      safeguard4Desc: 'Tidak ada pelacak analitik eksternal, tidak ada pendaftaran wajib, dan data terhapus saat masa aktif habis.',
      algorithmLabel: 'Algoritma',
      ivLabel: 'Initialization Vector (IV)',
      ciphertextLabel: 'Ciphertext (Base64)',
      rotatedAt: 'Terakhir diperbarui',
    },
    settings: {
      title: 'Pengaturan',
      subtitle: 'Sesuaikan bahasa, tampilan, notifikasi push, dan preferensi privasi kotak masuk.',
      languageLabel: 'Bahasa Antarmuka',
      languageDesc: 'Ubah bahasa seluruh aplikasi secara instan.',
      themeLabel: 'Tema Tampilan',
      themeDesc: 'Pilih mode gelap yang nyaman di mata atau mode terang bersih.',
      darkMode: 'Mode Gelap',
      lightMode: 'Mode Terang',
      notificationsLabel: 'Notifikasi Push Browser',
      notificationsDesc: 'Terima pemberitahuan langsung saat email baru masuk meski tab diminimalkan.',
      enablePush: 'Aktifkan Notifikasi',
      pushGranted: 'Notifikasi browser aktif',
      pushDenied: 'Izin notifikasi ditolak di peramban',
      pushUnsupported: 'Browser/iframe membatasi API notifikasi; gunakan notifikasi dalam aplikasi.',
      testNotification: 'Uji Notifikasi',
      soundLabel: 'Suara Peringatan Lembut',
      soundDesc: 'Putar nada halus saat pesan baru diterima.',
      pollIntervalLabel: 'Interval Sinkronisasi Otomatis',
      pollIntervalDesc: 'Seberapa sering kotak masuk memeriksa email baru.',
      blockImagesLabel: 'Blokir Gambar Eksternal',
      blockImagesDesc: 'Mencegah pelacakan alamat IP dan waktu baca email.',
      defaultTtlLabel: 'Durasi Awal Alamat Baru',
      defaultTtlDesc: 'Masa aktif standar setiap kali membuat alamat email baru.',
      seconds: 'detik',
      clearAllData: 'Hapus Semua Data Lokal',
      clearConfirm: 'Klik lagi untuk konfirmasi',
      notifPreviewTitle: 'SaskaMail — Tes Notifikasi',
      notifPreviewBody: 'Notifikasi email baru berhasil diaktifkan.',
    },
    categories: {
      otp: 'OTP',
      invoice: 'Tagihan',
      security: 'Keamanan',
      attachment: 'Lampiran',
      general: 'Umum',
    },
    toast: {
      newMailTitle: 'Email baru masuk',
      burned: 'Alamat sementara dihapus',
      deleted: 'Pesan dihapus',
      errorCreating: 'Gagal membuat alamat baru',
      errorGeneric: 'Terjadi gangguan sinkronisasi',
      keyExported: 'Cadangan kunci diunduh',
    },
  },
  en: {
    appName: 'SaskaMail',
    nav: {
      inbox: 'Inbox',
      analytics: 'Analytics',
      security: 'Encryption',
      settings: 'Settings',
    },
    header: {
      newMailbox: 'New Address',
      copyAddress: 'Copy',
      copied: 'Copied',
      qrCode: 'QR Code',
      extend: 'Extend',
      burn: 'Burn Address',
      customAlias: 'Custom Alias',
      refresh: 'Refresh',
      sendTest: 'Test Mail',
    },
    sidebar: {
      activeAddresses: 'Active Addresses',
      lifetimeLeft: 'Time Remaining',
      encryptedLabel: 'AES-256-GCM active',
      createNew: 'Create New Address',
      expiresIn: 'Expires in',
      expired: 'Expired',
      liveMode: 'Live Relay',
      localMode: 'Local Vault',
    },
    inbox: {
      searchPlaceholder: 'Search sender, subject, or OTP code...',
      all: 'All',
      unread: 'Unread',
      otp: 'OTP Codes',
      attachments: 'Attachments',
      security: 'Security',
      emptyTitle: 'Your inbox is empty',
      emptyDescription: 'Use the temporary address above for any sign-up. Incoming mail arrives automatically with zero ads.',
      waitingForMail: 'Waiting for incoming mail',
      nextSyncIn: 'Next sync in',
      paused: 'Paused',
      pauseAuto: 'Pause auto-sync',
      resumeAuto: 'Resume auto-sync',
      sendSampleBtn: 'Send Test Email',
      selectMessagePrompt: 'Select a message to read the decrypted body and inspect attachments safely.',
      copyOtp: 'Copy Code',
      otpCopied: 'Code Copied',
      detectedCode: 'Verification code detected',
      viewHtml: 'Safe HTML',
      viewText: 'Plain Text',
      viewEncrypted: 'Ciphertext',
      externalImagesBlocked: 'External images are blocked to prevent tracking pixels.',
      allowImagesOnce: 'Load once',
      scriptsBlockedNotice: 'Potentially unsafe scripts or trackers in this message were neutralized.',
      deleteMessage: 'Delete Message',
      downloadSafe: 'Safe Download',
      verifyingHash: 'Verifying SHA-256...',
      hashVerified: 'SHA-256 verified',
      hashMismatch: 'Hash integrity mismatch',
      highRiskAttachment: 'High-risk extension',
      cautionAttachment: 'Archive / active format',
      safeAttachment: 'Verified safe',
      confirmDownloadRisky: 'This attachment uses an extension that can execute code on your device. Only download if you trust the sender.',
      downloadAnyway: 'Download Anyway',
      cancel: 'Cancel',
      attachmentSection: 'Attachments',
      from: 'From',
      to: 'To',
      receivedAt: 'Received',
      category: 'Category',
      encryptedAtRest: 'AES-256-GCM encrypted locally',
      pullToRefresh: 'Pull down to refresh',
      releaseToRefresh: 'Release to refresh',
      refreshingInbox: 'Refreshing inbox...',
    },
    exitModal: {
      title: 'Exit SaskaMail?',
      message: 'Are you sure you want to close SaskaMail now? Your temporary addresses and encrypted messages stay saved until they expire.',
      cancel: 'Cancel',
      confirm: 'Exit',
    },
    extendModal: {
      title: 'Extend Mailbox Lifetime',
      subtitle: 'Add extra active time so this disposable address does not expire automatically.',
      currentExpiry: 'Current expiry',
      add15m: '+15 Min',
      add1h: '+1 Hour',
      add6h: '+6 Hours',
      add24h: '+24 Hours',
      maxNote: 'Maximum lifetime per address is 72 hours from now.',
      extendedToast: 'Lifetime extended',
    },
    newModal: {
      title: 'Create Temporary Address',
      subtitle: 'Pick an active relay server, custom alias, and domain tailored to your target service.',
      serverLabel: 'Select Relay Server',
      aliasLabel: 'Alias (optional)',
      aliasPlaceholder: 'e.g. saska.demo26',
      domainLabel: 'Select Domain',
      durationLabel: 'Initial Lifetime',
      generateRandom: 'Random',
      createBtn: 'Create Address',
      minutes: 'min',
      hour: 'hour',
      hours: 'hours',
    },
    testModal: {
      title: 'Send Encrypted Test Email',
      subtitle: 'Verify push notifications, OTP detection, AES-256-GCM encryption, and safe attachment checks immediately.',
      otpTitle: 'OTP Verification Code',
      otpDesc: 'Simulates a 6-digit login code with one-click copy.',
      invoiceTitle: 'Verified PDF Receipt',
      invoiceDesc: 'Billing email with a real PDF attachment and SHA-256 hash.',
      securityTitle: 'Security Alert + Blocked Script',
      securityDesc: 'Tests automatic script stripping inside the HTML sandbox.',
      csvTitle: 'CSV Report + Risky Sample (.js)',
      csvDesc: 'Tests high-risk extension warnings before download.',
      customTab: 'Custom Email',
      templatesTab: 'Quick Templates',
      fromLabel: 'Sender Address',
      subjectLabel: 'Subject',
      bodyLabel: 'Message Body',
      attachmentLabel: 'Attachment Name (optional)',
      attachmentPlaceholder: 'e.g. notes.txt or tool.bat',
      sendBtn: 'Deliver to Inbox',
      sentToast: 'Test email received and encrypted',
    },
    qrModal: {
      title: 'Scan to Copy Address',
      subtitle: 'Scan this QR code with your phone to use the temporary address on another device.',
      close: 'Close',
    },
    analytics: {
      title: 'Analytics Dashboard',
      subtitle: 'Live overview of inbox activity, sender domains, OTP extraction, and attachment security.',
      exportCsv: 'Export CSV',
      resetData: 'Reset Data',
      kpiMessages: 'Messages Received',
      kpiMailboxes: 'Addresses Created',
      kpiAttachments: 'Attachments Scanned',
      kpiExtended: 'Time Extended',
      kpiAvgLatency: 'Avg Sync Latency',
      kpiOtpExtracted: 'OTPs Extracted',
      chartVolumeTitle: 'Hourly Message Volume',
      chartVolumeSub: 'Incoming mail distribution over the last 12 hours',
      chartCategoriesTitle: 'Message Categories',
      chartCategoriesSub: 'Automatic classification by content and attachments',
      chartDomainsTitle: 'Top Sender Domains',
      chartDomainsSub: 'Most frequent domains received in this session',
      tableActivityTitle: 'Local Activity Log',
      tableActivitySub: 'Stored strictly in your browser with zero third-party trackers',
      colEvent: 'Event',
      colDomain: 'Domain',
      colDetail: 'Detail',
      colTime: 'Time',
      noDataYet: 'No analytics data yet',
      noDataHint: 'Receive mail or send a test email from the inbox to populate the charts.',
      encryptedStorageRatio: '100% locally encrypted',
      eventsLabel: {
        mailbox_created: 'Address created',
        mailbox_extended: 'Lifetime extended',
        mailbox_burned: 'Address burned',
        message_received: 'Message received',
        attachment_downloaded: 'Attachment downloaded',
        otp_copied: 'OTP code copied',
        key_rotated: 'Encryption key rotated',
      },
    },
    security: {
      title: 'End-to-End Encryption',
      subtitle: 'Each mailbox uses a unique AES-256-GCM key generated locally in your browser.',
      cipherSpec: 'AES-256-GCM · Random 96-bit IV · SHA-256',
      fingerprintLabel: 'Key Fingerprint (SHA-256)',
      exportKey: 'Export Key (.json)',
      rotateKey: 'Rotate Key',
      keyRotatedToast: 'Key rotated and all stored messages re-encrypted',
      inspectTitle: 'Encrypted Payload Inspector',
      inspectSubtitle: 'Inspect the actual AES-256-GCM ciphertext stored inside your local vault.',
      noEncryptedPayload: 'No encrypted messages stored for this address yet.',
      safeguardsTitle: 'Active Safeguards',
      safeguard1Title: 'Sandboxed HTML Rendering',
      safeguard1Desc: 'HTML messages render in an isolated iframe with scripts and storage access completely disabled.',
      safeguard2Title: 'Tracking Pixel Blocking',
      safeguard2Desc: 'External images stay blocked by default so senders cannot track when messages are opened.',
      safeguard3Title: 'Attachment Integrity Verification',
      safeguard3Desc: 'Downloads are validated with SHA-256 digests, nosniff headers, and executable extension warnings.',
      safeguard4Title: 'Zero-Account & Ad-Free',
      safeguard4Desc: 'No external analytics trackers, no signup required, and automatic cleanup on expiry.',
      algorithmLabel: 'Algorithm',
      ivLabel: 'Initialization Vector (IV)',
      ciphertextLabel: 'Ciphertext (Base64)',
      rotatedAt: 'Last rotated',
    },
    settings: {
      title: 'Settings',
      subtitle: 'Customize language, theme, push notifications, and inbox privacy defaults.',
      languageLabel: 'Interface Language',
      languageDesc: 'Switch the entire application language instantly.',
      themeLabel: 'Appearance Theme',
      themeDesc: 'Choose a comfortable dark slate theme or crisp light mode.',
      darkMode: 'Dark Mode',
      lightMode: 'Light Mode',
      notificationsLabel: 'Browser Push Notifications',
      notificationsDesc: 'Receive instant alerts when new emails arrive even while minimized.',
      enablePush: 'Enable Notifications',
      pushGranted: 'Browser notifications enabled',
      pushDenied: 'Notification permission denied in browser',
      pushUnsupported: 'Browser/iframe restricts push API; in-app notifications remain active.',
      testNotification: 'Test Alert',
      soundLabel: 'Subtle Sound Chime',
      soundDesc: 'Play a soft tone when a new email is detected.',
      pollIntervalLabel: 'Auto-Sync Interval',
      pollIntervalDesc: 'How frequently the inbox checks for incoming mail.',
      blockImagesLabel: 'Block External Images',
      blockImagesDesc: 'Prevents IP and open-time tracking pixels.',
      defaultTtlLabel: 'Default New Address Lifetime',
      defaultTtlDesc: 'Initial active duration when generating a new mailbox.',
      seconds: 'sec',
      clearAllData: 'Clear All Local Data',
      clearConfirm: 'Click again to confirm',
      notifPreviewTitle: 'SaskaMail — Test Alert',
      notifPreviewBody: 'New email notifications are working.',
    },
    categories: {
      otp: 'OTP',
      invoice: 'Invoice',
      security: 'Security',
      attachment: 'Attachment',
      general: 'General',
    },
    toast: {
      newMailTitle: 'New email received',
      burned: 'Temporary address burned',
      deleted: 'Message deleted',
      errorCreating: 'Failed to create address',
      errorGeneric: 'Sync interruption occurred',
      keyExported: 'Key backup downloaded',
    },
  },
  ja: {
    appName: 'SaskaMail',
    nav: {
      inbox: '受信トレイ',
      analytics: '分析',
      security: '暗号化',
      settings: '設定',
    },
    header: {
      newMailbox: '新規アドレス',
      copyAddress: 'コピー',
      copied: 'コピー済',
      qrCode: 'QRコード',
      extend: '延長',
      burn: 'アドレス破棄',
      customAlias: 'カスタム',
      refresh: '更新',
      sendTest: 'テスト送信',
    },
    sidebar: {
      activeAddresses: '有効なアドレス',
      lifetimeLeft: '残り有効期限',
      encryptedLabel: 'AES-256-GCM 有効',
      createNew: '新しいメールを作成',
      expiresIn: '有効期限',
      expired: '期限切れ',
      liveMode: 'ライブリレー',
      localMode: 'ローカル保管',
    },
    inbox: {
      searchPlaceholder: '送信元、件名、OTPコードを検索...',
      all: 'すべて',
      unread: '未読',
      otp: 'OTPコード',
      attachments: '添付ファイル',
      security: 'セキュリティ',
      emptyTitle: '受信トレイは空です',
      emptyDescription: '上の使い捨てアドレスを登録などで使用できます。広告なしで自動的にメールが届きます。',
      waitingForMail: 'メール受信を待機中',
      nextSyncIn: '次回同期',
      paused: '一時停止中',
      pauseAuto: '自動同期を停止',
      resumeAuto: '自動同期を再開',
      sendSampleBtn: 'テストメールを送信',
      selectMessagePrompt: 'メッセージを選択すると復号化された本文と添付ファイルを確認できます。',
      copyOtp: 'コードをコピー',
      otpCopied: 'コピー完了',
      detectedCode: '認証コードを検出しました',
      viewHtml: '安全なHTML',
      viewText: 'テキスト',
      viewEncrypted: '暗号文',
      externalImagesBlocked: 'トラッキング防止のため外部画像をブロックしました。',
      allowImagesOnce: '一度だけ表示',
      scriptsBlockedNotice: '潜在的に危険なスクリプトやトラッカーを無効化しました。',
      deleteMessage: '削除',
      downloadSafe: '安全にダウンロード',
      verifyingHash: 'SHA-256を検証中...',
      hashVerified: 'SHA-256 検証済',
      hashMismatch: 'ハッシュが一致しません',
      highRiskAttachment: '高リスク拡張子',
      cautionAttachment: '圧縮 / 動的ファイル',
      safeAttachment: '安全性確認済',
      confirmDownloadRisky: 'このファイルは実行可能コードを含む可能性があります。信頼できる送信元の場合のみダウンロードしてください。',
      downloadAnyway: 'ダウンロードする',
      cancel: 'キャンセル',
      attachmentSection: '添付ファイル',
      from: '送信元',
      to: '宛先',
      receivedAt: '受信日時',
      category: 'カテゴリ',
      encryptedAtRest: '端末内でAES-256-GCM暗号化済',
      pullToRefresh: '引っ張って更新',
      releaseToRefresh: '離して更新',
      refreshingInbox: '受信トレイを更新中...',
    },
    exitModal: {
      title: 'SaskaMailを終了しますか？',
      message: '今すぐアプリを閉じますか？一時アドレスと暗号化メールは期限切れまで端末内に保存されます。',
      cancel: 'キャンセル',
      confirm: '終了',
    },
    extendModal: {
      title: '有効期限を延長',
      subtitle: '自動削除を防ぐためにアドレスの有効時間を追加します。',
      currentExpiry: '現在の期限',
      add15m: '+15分',
      add1h: '+1時間',
      add6h: '+6時間',
      add24h: '+24時間',
      maxNote: '最大有効期限は現在から72時間です。',
      extendedToast: '有効期限を延長しました',
    },
    newModal: {
      title: '新しい一時メールを作成',
      subtitle: '利用中のサービスに合わせてリレーサーバーとドメインを選択できます。',
      serverLabel: 'リレーサーバー選択',
      aliasLabel: 'エイリアス（任意）',
      aliasPlaceholder: '例: saska.demo26',
      domainLabel: 'ドメイン選択',
      durationLabel: '初期有効期間',
      generateRandom: 'ランダム',
      createBtn: 'アドレス作成',
      minutes: '分',
      hour: '時間',
      hours: '時間',
    },
    testModal: {
      title: '暗号化テストメールを送信',
      subtitle: 'プッシュ通知、OTP抽出、E2E暗号化、添付ファイル検証をすぐに試せます。',
      otpTitle: 'OTP認証コード',
      otpDesc: 'ワンクリックコピー対応の6桁コード通知。',
      invoiceTitle: 'PDF領収書（検証済）',
      invoiceDesc: 'SHA-256付きPDF添付ファイルメール。',
      securityTitle: 'セキュリティ警告＋スクリプト除去',
      securityDesc: 'HTMLサンドボックスの保護動作を検証します。',
      csvTitle: 'CSVレポート＋警告サンプル(.js)',
      csvDesc: '危険な拡張子の警告表示をテストします。',
      customTab: 'カスタム',
      templatesTab: 'テンプレート',
      fromLabel: '送信元',
      subjectLabel: '件名',
      bodyLabel: '本文',
      attachmentLabel: '添付ファイル名（任意）',
      attachmentPlaceholder: '例: report.txt または script.bat',
      sendBtn: '受信トレイに送信',
      sentToast: 'テストメールを受信・暗号化しました',
    },
    qrModal: {
      title: 'QRコードで共有',
      subtitle: 'スマートフォンで読み取って一時メールアドレスをコピーできます。',
      close: '閉じる',
    },
    analytics: {
      title: '分析ダッシュボード',
      subtitle: '受信状況、送信ドメイン、OTP検出、添付ファイル検査の統計。',
      exportCsv: 'CSV出力',
      resetData: 'リセット',
      kpiMessages: '受信数',
      kpiMailboxes: '作成アドレス数',
      kpiAttachments: 'スキャン済添付',
      kpiExtended: '延長合計',
      kpiAvgLatency: '平均同期時間',
      kpiOtpExtracted: '抽出OTP',
      chartVolumeTitle: '時間帯別受信数',
      chartVolumeSub: '過去12時間の受信分布',
      chartCategoriesTitle: 'カテゴリ別内訳',
      chartCategoriesSub: '内容に基づく自動分類',
      chartDomainsTitle: '主な送信ドメイン',
      chartDomainsSub: '受信頻度の高いドメイン',
      tableActivityTitle: 'ローカル活動ログ',
      tableActivitySub: '第三者トラッカーなしでお使いの端末内に保存',
      colEvent: 'イベント',
      colDomain: 'ドメイン',
      colDetail: '詳細',
      colTime: '時刻',
      noDataYet: '分析データがありません',
      noDataHint: 'メールを受信するかテスト送信するとグラフに反映されます。',
      encryptedStorageRatio: '100% ローカル暗号化',
      eventsLabel: {
        mailbox_created: 'アドレス作成',
        mailbox_extended: '期限延長',
        mailbox_burned: 'アドレス破棄',
        message_received: 'メール受信',
        attachment_downloaded: '添付ダウンロード',
        otp_copied: 'OTPコピー',
        key_rotated: '鍵ローテーション',
      },
    },
    security: {
      title: 'エンドツーエンド暗号化',
      subtitle: '各アドレスはブラウザ内で生成される独自のAES-256-GCM鍵で保護されます。',
      cipherSpec: 'AES-256-GCM · ランダム96bit IV · SHA-256',
      fingerprintLabel: '鍵フィンガープリント (SHA-256)',
      exportKey: '鍵をバックアップ (.json)',
      rotateKey: '鍵を更新',
      keyRotatedToast: '暗号鍵を更新し、すべてのメッセージを再暗号化しました',
      inspectTitle: '暗号化ペイロード確認',
      inspectSubtitle: 'ローカル保管庫に保存されているAES-256-GCM暗号文を確認できます。',
      noEncryptedPayload: '暗号化されたメッセージはまだありません。',
      safeguardsTitle: '有効な保護機能',
      safeguard1Title: 'HTMLサンドボックス隔離',
      safeguard1Desc: 'スクリプトやストレージアクセスを完全に遮断した状態でHTMLを表示します。',
      safeguard2Title: 'トラッキングピクセル防止',
      safeguard2Desc: '開封通知を防ぐため、外部画像はデフォルトでブロックされます。',
      safeguard3Title: '添付ファイル検証',
      safeguard3Desc: 'SHA-256整合性確認と危険拡張子の事前警告を行います。',
      safeguard4Title: 'アカウント不要・広告なし',
      safeguard4Desc: '登録も外部トラッカーも不要で、期限切れ後に自動削除されます。',
      algorithmLabel: 'アルゴリズム',
      ivLabel: '初期化ベクトル (IV)',
      ciphertextLabel: '暗号文 (Base64)',
      rotatedAt: '最終更新',
    },
    settings: {
      title: '設定',
      subtitle: '言語、テーマ、プッシュ通知、プライバシー設定を変更します。',
      languageLabel: '表示言語',
      languageDesc: 'インターフェースの言語を即座に切り替えます。',
      themeLabel: '外観テーマ',
      themeDesc: 'ダークモードまたはライトモードを選択できます。',
      darkMode: 'ダークモード',
      lightMode: 'ライトモード',
      notificationsLabel: 'ブラウザプッシュ通知',
      notificationsDesc: '新着メール到着時にデスクトップ通知を表示します。',
      enablePush: '通知を有効にする',
      pushGranted: 'プッシュ通知は有効です',
      pushDenied: 'ブラウザで通知が拒否されています',
      pushUnsupported: 'この環境ではプッシュAPIが制限されているためアプリ内通知を使用します。',
      testNotification: '通知テスト',
      soundLabel: '通知サウンド',
      soundDesc: '新着時に穏やかな音を鳴らします。',
      pollIntervalLabel: '自動同期間隔',
      pollIntervalDesc: '新着メールを確認する頻度。',
      blockImagesLabel: '外部画像をブロック',
      blockImagesDesc: 'IP追跡や開封確認ピクセルを防ぎます。',
      defaultTtlLabel: '新規アドレスの初期期限',
      defaultTtlDesc: '新しく生成する際のデフォルト有効時間。',
      seconds: '秒',
      clearAllData: 'ローカルデータを消去',
      clearConfirm: 'もう一度クリックで確認',
      notifPreviewTitle: 'SaskaMail — 通知テスト',
      notifPreviewBody: '新着メール通知は正常に動作しています。',
    },
    categories: {
      otp: 'OTP',
      invoice: '請求書',
      security: 'セキュリティ',
      attachment: '添付',
      general: '一般',
    },
    toast: {
      newMailTitle: '新着メール',
      burned: 'アドレスを破棄しました',
      deleted: 'メールを削除しました',
      errorCreating: 'アドレスの作成に失敗しました',
      errorGeneric: '同期エラーが発生しました',
      keyExported: '暗号鍵を保存しました',
    },
  },
  es: {
    appName: 'SaskaMail',
    nav: {
      inbox: 'Bandeja',
      analytics: 'Analítica',
      security: 'Cifrado',
      settings: 'Ajustes',
    },
    header: {
      newMailbox: 'Nuevo Correo',
      copyAddress: 'Copiar',
      copied: 'Copiado',
      qrCode: 'Código QR',
      extend: 'Extender',
      burn: 'Eliminar',
      customAlias: 'Alias',
      refresh: 'Actualizar',
      sendTest: 'Prueba',
    },
    sidebar: {
      activeAddresses: 'Direcciones Activas',
      lifetimeLeft: 'Tiempo Restante',
      encryptedLabel: 'AES-256-GCM activo',
      createNew: 'Crear Nuevo Correo',
      expiresIn: 'Expira en',
      expired: 'Expirado',
      liveMode: 'Relay en Vivo',
      localMode: 'Bóveda Local',
    },
    inbox: {
      searchPlaceholder: 'Buscar remitente, asunto o código OTP...',
      all: 'Todos',
      unread: 'No Leídos',
      otp: 'OTP',
      attachments: 'Adjuntos',
      security: 'Seguridad',
      emptyTitle: 'Tu bandeja está vacía',
      emptyDescription: 'Usa la dirección temporal de arriba en cualquier registro. Los correos llegan automáticamente sin anuncios.',
      waitingForMail: 'Esperando correos entrantes',
      nextSyncIn: 'Próxima sincronización',
      paused: 'En pausa',
      pauseAuto: 'Pausar auto-sincronización',
      resumeAuto: 'Reanudar auto-sincronización',
      sendSampleBtn: 'Enviar Correo de Prueba',
      selectMessagePrompt: 'Selecciona un mensaje para leer el contenido descifrado e inspeccionar los adjuntos.',
      copyOtp: 'Copiar Código',
      otpCopied: 'Copiado',
      detectedCode: 'Código de verificación detectado',
      viewHtml: 'HTML Seguro',
      viewText: 'Texto Plano',
      viewEncrypted: 'Cifrado',
      externalImagesBlocked: 'Imágenes externas bloqueadas para evitar rastreo.',
      allowImagesOnce: 'Mostrar una vez',
      scriptsBlockedNotice: 'Se neutralizaron scripts o rastreadores potencialmente inseguros.',
      deleteMessage: 'Eliminar',
      downloadSafe: 'Descarga Segura',
      verifyingHash: 'Verificando SHA-256...',
      hashVerified: 'SHA-256 verificado',
      hashMismatch: 'El hash no coincide',
      highRiskAttachment: 'Extensión de alto riesgo',
      cautionAttachment: 'Archivo / formato activo',
      safeAttachment: 'Verificado seguro',
      confirmDownloadRisky: 'Este archivo podría ejecutar código en tu dispositivo. Descárgalo solo si confías en el remitente.',
      downloadAnyway: 'Descargar igual',
      cancel: 'Cancelar',
      attachmentSection: 'Adjuntos',
      from: 'De',
      to: 'Para',
      receivedAt: 'Recibido',
      category: 'Categoría',
      encryptedAtRest: 'Cifrado con AES-256-GCM localmente',
      pullToRefresh: 'Desliza hacia abajo para actualizar',
      releaseToRefresh: 'Suelta para actualizar',
      refreshingInbox: 'Actualizando bandeja...',
    },
    exitModal: {
      title: '¿Salir de SaskaMail?',
      message: '¿Seguro que deseas cerrar SaskaMail ahora? Tus direcciones temporales y correos cifrados seguirán guardados hasta que expiren.',
      cancel: 'Cancelar',
      confirm: 'Salir',
    },
    extendModal: {
      title: 'Extender Duración del Correo',
      subtitle: 'Añade tiempo adicional para evitar que esta dirección expire automáticamente.',
      currentExpiry: 'Expiración actual',
      add15m: '+15 Min',
      add1h: '+1 Hora',
      add6h: '+6 Horas',
      add24h: '+24 Horas',
      maxNote: 'La duración máxima por dirección es de 72 horas.',
      extendedToast: 'Duración extendida',
    },
    newModal: {
      title: 'Crear Dirección Temporal',
      subtitle: 'Elige un servidor relay activo, un alias personalizado y un dominio para tu registro.',
      serverLabel: 'Seleccionar Servidor Relay',
      aliasLabel: 'Alias (opcional)',
      aliasPlaceholder: 'ej. saska.app26',
      domainLabel: 'Seleccionar Dominio',
      durationLabel: 'Duración Inicial',
      generateRandom: 'Aleatorio',
      createBtn: 'Crear Dirección',
      minutes: 'min',
      hour: 'hora',
      hours: 'horas',
    },
    testModal: {
      title: 'Enviar Correo de Prueba Cifrado',
      subtitle: 'Verifica notificaciones push, extracción OTP, cifrado AES-256-GCM y descargas seguras.',
      otpTitle: 'Código de Verificación OTP',
      otpDesc: 'Simula un código de 6 dígitos con copia rápida.',
      invoiceTitle: 'Recibo PDF Verificado',
      invoiceDesc: 'Correo de facturación con PDF real y hash SHA-256.',
      securityTitle: 'Alerta de Seguridad + Script Bloqueado',
      securityDesc: 'Prueba el filtrado automático dentro del sandbox HTML.',
      csvTitle: 'Reporte CSV + Muestra (.js)',
      csvDesc: 'Prueba la advertencia de extensión de riesgo.',
      customTab: 'Personalizado',
      templatesTab: 'Plantillas',
      fromLabel: 'Remitente',
      subjectLabel: 'Asunto',
      bodyLabel: 'Mensaje',
      attachmentLabel: 'Nombre del Adjunto (opcional)',
      attachmentPlaceholder: 'ej. notas.txt o script.bat',
      sendBtn: 'Entregar en Bandeja',
      sentToast: 'Correo de prueba recibido y cifrado',
    },
    qrModal: {
      title: 'Escanear para Copiar',
      subtitle: 'Escanea este código QR desde tu móvil para usar la dirección temporal.',
      close: 'Cerrar',
    },
    analytics: {
      title: 'Panel de Analítica',
      subtitle: 'Resumen de actividad, dominios remitentes, códigos OTP y seguridad de adjuntos.',
      exportCsv: 'Exportar CSV',
      resetData: 'Reiniciar',
      kpiMessages: 'Correos Recibidos',
      kpiMailboxes: 'Direcciones Creadas',
      kpiAttachments: 'Adjuntos Analizados',
      kpiExtended: 'Tiempo Extendido',
      kpiAvgLatency: 'Latencia Media',
      kpiOtpExtracted: 'OTP Detectados',
      chartVolumeTitle: 'Volumen por Hora',
      chartVolumeSub: 'Distribución en las últimas 12 horas',
      chartCategoriesTitle: 'Categorías',
      chartCategoriesSub: 'Clasificación automática por contenido',
      chartDomainsTitle: 'Dominios Principales',
      chartDomainsSub: 'Remitentes más frecuentes',
      tableActivityTitle: 'Registro Local',
      tableActivitySub: 'Guardado localmente sin rastreadores externos',
      colEvent: 'Evento',
      colDomain: 'Dominio',
      colDetail: 'Detalle',
      colTime: 'Hora',
      noDataYet: 'Sin datos todavía',
      noDataHint: 'Recibe correos o envía una prueba desde la bandeja para ver las gráficas.',
      encryptedStorageRatio: '100% cifrado local',
      eventsLabel: {
        mailbox_created: 'Dirección creada',
        mailbox_extended: 'Duración extendida',
        mailbox_burned: 'Dirección eliminada',
        message_received: 'Mensaje recibido',
        attachment_downloaded: 'Adjunto descargado',
        otp_copied: 'OTP copiado',
        key_rotated: 'Clave rotada',
      },
    },
    security: {
      title: 'Cifrado de Extremo a Extremo',
      subtitle: 'Cada correo utiliza una clave AES-256-GCM única generada en tu navegador.',
      cipherSpec: 'AES-256-GCM · IV aleatorio 96-bit · SHA-256',
      fingerprintLabel: 'Huella de la Clave (SHA-256)',
      exportKey: 'Exportar Clave (.json)',
      rotateKey: 'Rotar Clave',
      keyRotatedToast: 'Clave rotada y mensajes re-cifrados correctamente',
      inspectTitle: 'Inspector de Carga Cifrada',
      inspectSubtitle: 'Inspecciona el texto cifrado AES-256-GCM real almacenado en tu bóveda local.',
      noEncryptedPayload: 'Aún no hay mensajes cifrados para esta dirección.',
      safeguardsTitle: 'Protecciones Activas',
      safeguard1Title: 'Aislamiento HTML en Sandbox',
      safeguard1Desc: 'El contenido HTML se muestra en un iframe aislado sin scripts ni acceso a datos.',
      safeguard2Title: 'Bloqueo de Píxeles',
      safeguard2Desc: 'Las imágenes externas permanecen bloqueadas por defecto.',
      safeguard3Title: 'Verificación de Adjuntos',
      safeguard3Desc: 'Cada descarga se valida con SHA-256, cabecera nosniff y advertencias de riesgo.',
      safeguard4Title: 'Sin Cuenta y Sin Anuncios',
      safeguard4Desc: 'Cero rastreadores externos y eliminación automática al expirar.',
      algorithmLabel: 'Algoritmo',
      ivLabel: 'Vector de Inicialización (IV)',
      ciphertextLabel: 'Texto Cifrado (Base64)',
      rotatedAt: 'Última rotación',
    },
    settings: {
      title: 'Ajustes',
      subtitle: 'Configura idioma, tema, notificaciones push y privacidad.',
      languageLabel: 'Idioma de la Interfaz',
      languageDesc: 'Cambia el idioma de toda la aplicación al instante.',
      themeLabel: 'Tema Visual',
      themeDesc: 'Alterna entre modo oscuro y modo claro.',
      darkMode: 'Modo Oscuro',
      lightMode: 'Modo Claro',
      notificationsLabel: 'Notificaciones Push',
      notificationsDesc: 'Recibe alertas inmediatas cuando llegue un correo nuevo.',
      enablePush: 'Activar Notificaciones',
      pushGranted: 'Notificaciones del navegador activas',
      pushDenied: 'Permiso de notificación denegado',
      pushUnsupported: 'API push limitada en este entorno; se usan alertas en la app.',
      testNotification: 'Probar Alerta',
      soundLabel: 'Sonido Suave',
      soundDesc: 'Reproduce un tono sutil al recibir mensajes nuevos.',
      pollIntervalLabel: 'Intervalo de Sincronización',
      pollIntervalDesc: 'Frecuencia de comprobación automática.',
      blockImagesLabel: 'Bloquear Imágenes Externas',
      blockImagesDesc: 'Evita rastreadores de apertura e IP.',
      defaultTtlLabel: 'Duración Predeterminada',
      defaultTtlDesc: 'Tiempo inicial al crear una dirección nueva.',
      seconds: 'seg',
      clearAllData: 'Borrar Datos Locales',
      clearConfirm: 'Haz clic para confirmar',
      notifPreviewTitle: 'SaskaMail — Prueba',
      notifPreviewBody: 'Las notificaciones de correo están activas.',
    },
    categories: {
      otp: 'OTP',
      invoice: 'Factura',
      security: 'Seguridad',
      attachment: 'Adjunto',
      general: 'General',
    },
    toast: {
      newMailTitle: 'Nuevo correo recibido',
      burned: 'Dirección temporal eliminada',
      deleted: 'Mensaje eliminado',
      errorCreating: 'Error al crear la dirección',
      errorGeneric: 'Interrupción de sincronización',
      keyExported: 'Copia de clave descargada',
    },
  },
};
