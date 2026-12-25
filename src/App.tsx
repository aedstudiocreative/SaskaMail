import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Inbox,
  BarChart3,
  ShieldCheck,
  Settings as SettingsIcon,
  Copy,
  Check,
  QrCode,
  Clock,
  Plus,
  Flame,
  Send,
  Sun,
  Moon,
  Menu,
  X,
  Bell,
  RefreshCw,
} from 'lucide-react';
import type {
  AnalyticsEvent,
  AppSettings,
  AppView,
  EmailAttachment,
  EncryptedEnvelope,
  LocaleCode,
  MailMessage,
  Mailbox,
  ServerId,
  ServerInfo,
} from './types/mail';
import { LOCALE_OPTIONS, TRANSLATIONS } from './lib/i18n';
import {
  decryptPayload,
  encryptPayload,
  generateMailboxKey,
  importMailboxKey,
} from './lib/crypto';
import {
  copyTextToClipboard,
  formatCountdown,
  playSoftNotificationTone,
} from './lib/utils';
import { apiUrl } from './lib/api';
import {
  createServerlessMailbox,
  createServerlessTestMail,
  deleteServerlessMailbox,
  deleteServerlessMessage,
  fetchServerlessFullMessage,
  getServerlessDefaultServers,
  isDirectMailboxToken,
  syncServerlessMessages,
} from './lib/serverlessMail';
import { InboxView } from './components/InboxView';
import { AnalyticsView } from './components/AnalyticsView';
import { SecurityView } from './components/SecurityView';
import { SettingsView } from './components/SettingsView';
import {
  ExtendLifetimeModal,
  NewMailboxModal,
  QrShareModal,
  TestMailModal,
} from './components/Modals';
import { ExitConfirmModal } from './components/ExitConfirmModal';
import { LegalInfoModal, type LegalTab } from './components/LegalInfoModal';
import {
  exitNativeApp,
  hideNativeSplash,
  registerHardwareBackButton,
} from './lib/nativeBridge';

const STORAGE_SETTINGS = 'saskamail_settings_v1';
const STORAGE_MAILBOXES = 'saskamail_mailboxes_v1';
const STORAGE_VAULT = 'saskamail_encrypted_vault_v1';
const STORAGE_ANALYTICS = 'saskamail_analytics_v1';
const STORAGE_TOTAL_CREATED = 'saskamail_total_created_v1';

const DEFAULT_SETTINGS: AppSettings = {
  locale: 'id',
  theme: 'dark',
  pollIntervalSec: 10,
  pushEnabled: true,
  soundEnabled: true,
  blockExternalImages: true,
  autoEncryptVault: true,
  defaultTtlMinutes: 60,
};

interface ToastNotice {
  id: string;
  title: string;
  body?: string;
  tone: 'success' | 'info' | 'danger';
}

type StoredVault = Record<string, Record<string, EncryptedEnvelope>>;

function safeLoadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...safeLoadJson<Partial<AppSettings>>(STORAGE_SETTINGS, {}),
  }));
  const [view, setView] = useState<AppView>('inbox');
  const [servers, setServers] = useState<ServerInfo[]>([
    {
      id: 'tempmail_io',
      name: 'Saska Relay 1 — Rotating Clean',
      description: 'Domain rotasi terbaru untuk verifikasi cepat.',
      recommendedFor: 'GitHub, Cloudflare, Media Sosial & SaaS',
      domains: ['bwmyga.com', 'ruutukf.com', 'gmeenramy.com', 'olipii.com', 'ooynib.com', 'tanpony.com', 'ripelane.com'],
      online: true,
    },
    {
      id: 'inboxes',
      name: 'Saska Relay 2 — Multi-Pool',
      description: '18+ domain alternatif untuk menghindari blokir.',
      recommendedFor: 'Media Sosial, Forum, Newsletter & Registrasi Umum',
      domains: ['getnada.com', 'dropjar.com', 'getairmail.com', 'inboxbear.com', 'replyloop.com', 'vomoto.com'],
      online: true,
    },
    {
      id: 'guerrillamail',
      name: 'Saska Relay 3 — Classic Mesh',
      description: 'Server klasik stabil dengan dukungan alias instan.',
      recommendedFor: 'OTP Cepat, Uji Coba Web & Backup Server',
      domains: ['sharklasers.com', 'guerrillamail.info', 'grr.la', 'guerrillamail.biz', 'guerrillamail.com', 'guerrillamailblock.com', 'spam4.me'],
      online: true,
    },
  ]);
  const [mailboxes, setMailboxes] = useState<Mailbox[]>(() =>
    safeLoadJson<Mailbox[]>(STORAGE_MAILBOXES, []).filter((m) => m.expiresAt > Date.now())
  );
  const [activeMailboxId, setActiveMailboxId] = useState<string | null>(null);
  const [messagesByBox, setMessagesByBox] = useState<Record<string, MailMessage[]>>({});
  const [selectedMsgId, setSelectedMsgId] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsEvent[]>(() =>
    safeLoadJson<AnalyticsEvent[]>(STORAGE_ANALYTICS, [])
  );
  const [totalCreated, setTotalCreated] = useState<number>(() =>
    safeLoadJson<number>(STORAGE_TOTAL_CREATED, 0)
  );

  const [now, setNow] = useState<number>(() => Date.now());
  const [creating, setCreating] = useState(false);
  const [loadingInbox, setLoadingInbox] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [autoPaused, setAutoPaused] = useState(false);
  const [nextSyncSec, setNextSyncSec] = useState<number>(settings.pollIntervalSec);
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [rotatingKey, setRotatingKey] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [newModalOpen, setNewModalOpen] = useState(false);
  const [extendModalOpen, setExtendModalOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<LegalTab | null>(null);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  // Pull-to-refresh state
  const [pullDistance, setPullDistance] = useState(0);
  const [pullRefreshing, setPullRefreshing] = useState(false);
  const mainScrollRef = useRef<HTMLElement | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const isPullingRef = useRef(false);

  const keyCacheRef = useRef<Map<string, CryptoKey>>(new Map());
  const knownMsgIdsRef = useRef<Map<string, Set<string>>>(new Map());
  const vaultRef = useRef<StoredVault>(safeLoadJson<StoredVault>(STORAGE_VAULT, {}));
  const initializedRef = useRef(false);
  const serverlessModeRef = useRef(false);
  const backHandlerRef = useRef<() => void>(() => {});

  const t = TRANSLATIONS[settings.locale];
  const isDark = settings.theme === 'dark';

  const activeMailbox = useMemo(
    () => mailboxes.find((m) => m.id === activeMailboxId) || mailboxes[0] || null,
    [mailboxes, activeMailboxId]
  );

  const activeMessages = useMemo(
    () => (activeMailbox ? messagesByBox[activeMailbox.id] || [] : []),
    [activeMailbox, messagesByBox]
  );

  const unreadCount = useMemo(
    () => activeMessages.filter((m) => !m.read).length,
    [activeMessages]
  );

  const totalMinutesExtended = useMemo(
    () =>
      analytics
        .filter((e) => e.type === 'mailbox_extended')
        .reduce((sum, e) => sum + (e.minutesAdded || 0), 0),
    [analytics]
  );

  const pushPermission: NotificationPermission | 'unsupported' = useMemo(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    try {
      return Notification.permission;
    } catch {
      return 'unsupported';
    }
  }, [settings.pushEnabled]);

  const showToast = useCallback(
    (title: string, body?: string, tone: ToastNotice['tone'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [{ id, title, body, tone }, ...prev].slice(0, 4));
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4200);
    },
    []
  );

  const recordEvent = useCallback((event: Omit<AnalyticsEvent, 'id' | 'timestamp'>) => {
    const full: AnalyticsEvent = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: Date.now(),
      ...event,
    };
    setAnalytics((prev) => [full, ...prev].slice(0, 250));
  }, []);

  const triggerPushNotification = useCallback(
    (title: string, body: string) => {
      showToast(title, body, 'success');
      if (settings.soundEnabled) {
        playSoftNotificationTone();
      }
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification(title, { body });
        } catch {
          // Iframe may restrict native notification construction; toast already shown
        }
      }
    },
    [settings.soundEnabled, showToast]
  );

  // Sync theme & html lang
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.lang = settings.locale;
    try {
      localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(settings));
    } catch {
      // Storage quota ignored
    }
  }, [settings]);

  // Persist mailboxes, analytics, counters
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MAILBOXES, JSON.stringify(mailboxes));
    } catch {
      // ignore
    }
  }, [mailboxes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ANALYTICS, JSON.stringify(analytics));
    } catch {
      // ignore
    }
  }, [analytics]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_TOTAL_CREATED, JSON.stringify(totalCreated));
    } catch {
      // ignore
    }
  }, [totalCreated]);

  const persistVault = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_VAULT, JSON.stringify(vaultRef.current));
    } catch {
      // Storage full
    }
  }, []);

  const getCryptoKeyForMailbox = useCallback(async (box: Mailbox): Promise<CryptoKey> => {
    const cached = keyCacheRef.current.get(box.id);
    if (cached) return cached;
    const imported = await importMailboxKey(box.keyJwk);
    keyCacheRef.current.set(box.id, imported);
    return imported;
  }, []);

  const encryptMessagesIntoVault = useCallback(
    async (box: Mailbox, msgs: MailMessage[]): Promise<MailMessage[]> => {
      const key = await getCryptoKeyForMailbox(box);
      const boxVault: Record<string, EncryptedEnvelope> = vaultRef.current[box.id] || {};
      const updated = await Promise.all(
        msgs.map(async (msg) => {
          const existing = msg.encryptedEnvelope || boxVault[msg.id];
          if (existing) {
            boxVault[msg.id] = existing;
            return { ...msg, encryptedEnvelope: existing };
          }
          const envelope = await encryptPayload(key, JSON.stringify({
            id: msg.id,
            source: msg.source,
            from: msg.from,
            senderDomain: msg.senderDomain,
            subject: msg.subject,
            excerpt: msg.excerpt,
            bodyText: msg.bodyText,
            bodyHtml: msg.bodyHtml,
            receivedAt: msg.receivedAt,
            read: msg.read,
            category: msg.category,
            otpCode: msg.otpCode,
            sizeBytes: msg.sizeBytes,
            hasExternalImages: msg.hasExternalImages,
            hasBlockedScripts: msg.hasBlockedScripts,
            attachments: msg.attachments,
          }));
          boxVault[msg.id] = envelope;
          return { ...msg, encryptedEnvelope: envelope };
        })
      );
      vaultRef.current[box.id] = boxVault;
      persistVault();
      return updated;
    },
    [getCryptoKeyForMailbox, persistVault]
  );

  // Hydrate decrypted messages from encrypted local vault on startup
  useEffect(() => {
    const hydrate = async () => {
      for (const box of mailboxes) {
        const boxVault = vaultRef.current[box.id];
        if (!boxVault) continue;
        try {
          const key = await getCryptoKeyForMailbox(box);
          const restored: MailMessage[] = [];
          const known = new Set<string>();
          for (const [msgId, env] of Object.entries(boxVault)) {
            try {
              const json = await decryptPayload(key, env);
              const parsed = JSON.parse(json) as MailMessage;
              restored.push({ ...parsed, encryptedEnvelope: env });
              known.add(msgId);
            } catch {
              // Skip corrupted or old-key entry
            }
          }
          if (restored.length > 0) {
            restored.sort((a, b) => b.receivedAt - a.receivedAt);
            knownMsgIdsRef.current.set(box.id, known);
            setMessagesByBox((prev) => ({
              ...prev,
              [box.id]: restored,
            }));
          }
        } catch {
          // ignore
        }
      }
    };
    hydrate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load supported relay servers & domains from Express backend; fall back to serverless direct mode if no backend exists
  useEffect(() => {
    fetch(apiUrl('/api/domains'))
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('no backend'))))
      .then((data) => {
        if (data && Array.isArray(data.servers) && data.servers.length > 0) {
          serverlessModeRef.current = false;
          setServers(data.servers);
        } else {
          throw new Error('invalid payload');
        }
      })
      .catch(() => {
        serverlessModeRef.current = true;
        setServers(getServerlessDefaultServers());
      });
  }, []);

  const createMailbox = useCallback(
    async (opts?: { serverId?: ServerId; alias?: string; domain?: string; ttlMinutes?: number }) => {
      setCreating(true);
      try {
        const defaultServer = servers[0];
        const chosenServerId = opts?.serverId || defaultServer?.id || 'guerrillamail';
        const chosenDomain = opts?.domain || defaultServer?.domains[0];
        const ttl = opts?.ttlMinutes || settings.defaultTtlMinutes;

        let data: {
          id: string;
          address: string;
          alias: string;
          domain: string;
          serverId: ServerId;
          serverName: string;
          provider: 'live' | 'local';
          createdAt: number;
          expiresAt: number;
          accessToken: string;
        };

        if (serverlessModeRef.current) {
          data = await createServerlessMailbox({
            serverId: chosenServerId,
            alias: opts?.alias || '',
            domain: chosenDomain,
            ttlMinutes: ttl,
          });
        } else {
          try {
            const res = await fetch(apiUrl('/api/mailboxes'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                serverId: chosenServerId,
                alias: opts?.alias || '',
                domain: chosenDomain,
                ttlMinutes: ttl,
              }),
            });
            const ct = res.headers.get('content-type') || '';
            if (!res.ok || !ct.includes('application/json')) {
              throw new Error('Backend unavailable');
            }
            data = await res.json();
          } catch {
            serverlessModeRef.current = true;
            setServers(getServerlessDefaultServers());
            data = await createServerlessMailbox({
              serverId: chosenServerId,
              alias: opts?.alias || '',
              domain: chosenDomain,
              ttlMinutes: ttl,
            });
          }
        }

        const { key, jwk, fingerprint } = await generateMailboxKey();

        const newBox: Mailbox = {
          id: data.id,
          address: data.address,
          alias: data.alias,
          domain: data.domain,
          serverId: data.serverId,
          serverName: data.serverName,
          provider: data.provider,
          createdAt: data.createdAt,
          expiresAt: data.expiresAt,
          accessToken: data.accessToken,
          keyFingerprint: fingerprint,
          keyJwk: jwk,
          keyRotatedAt: Date.now(),
          extensionsCount: 0,
          totalMinutesExtended: 0,
          lastSyncedAt: Date.now(),
          lastLatencyMs: 0,
          providerOnline: data.provider === 'live',
        };

        keyCacheRef.current.set(newBox.id, key);
        knownMsgIdsRef.current.set(newBox.id, new Set());
        setMailboxes((prev) => [newBox, ...prev]);
        setActiveMailboxId(newBox.id);
        setSelectedMsgId(null);
        setTotalCreated((c) => c + 1);
        recordEvent({
          type: 'mailbox_created',
          mailboxDomain: newBox.domain,
        });
        setNewModalOpen(false);
        return newBox;
      } catch {
        showToast(t.toast.errorCreating, undefined, 'danger');
        return null;
      } finally {
        setCreating(false);
      }
    },
    [servers, settings.defaultTtlMinutes, recordEvent, showToast, t.toast.errorCreating]
  );

  // Ensure an active disposable email exists immediately on first load
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    if (mailboxes.length > 0) {
      setActiveMailboxId(mailboxes[0].id);
    } else {
      createMailbox();
    }
  }, [mailboxes, createMailbox]);

  const syncMessages = useCallback(
    async (box: Mailbox, silent = false) => {
      if (!silent) setSyncing(true);
      try {
        let incoming: MailMessage[] = [];
        let latencyMs = 0;
        let syncedAt = Date.now();
        let providerOnline = false;

        if (isDirectMailboxToken(box.accessToken) || serverlessModeRef.current) {
          const direct = await syncServerlessMessages(box);
          incoming = direct.messages;
          latencyMs = direct.latencyMs;
          syncedAt = direct.syncedAt;
          providerOnline = direct.providerOnline;
        } else {
          const res = await fetch(apiUrl(`/api/mailboxes/${encodeURIComponent(box.id)}/messages`), {
            headers: { Authorization: `Bearer ${box.accessToken}` },
          });
          if (res.status === 404 || res.status === 410 || res.status === 401) {
            setMailboxes((prev) =>
              prev.map((m) => (m.id === box.id ? { ...m, providerOnline: false } : m))
            );
            return;
          }
          if (!res.ok) return;
          const data = await res.json();
          incoming = Array.isArray(data.messages) ? (data.messages as MailMessage[]) : [];
          latencyMs = Number(data.latencyMs) || 0;
          syncedAt = Number(data.syncedAt) || Date.now();
          providerOnline = Boolean(data.providerOnline);
        }
        const data = { syncedAt, providerOnline };

        setMailboxes((prev) =>
          prev.map((m) =>
            m.id === box.id
              ? {
                  ...m,
                  lastSyncedAt: Number(data.syncedAt) || Date.now(),
                  lastLatencyMs: latencyMs,
                  providerOnline: Boolean(data.providerOnline),
                }
              : m
          )
        );

        const known = knownMsgIdsRef.current.get(box.id) || new Set<string>();
        const existingLocal = new Map<string, MailMessage>(
          (messagesByBox[box.id] || []).map((m) => [m.id, m])
        );

        // Merge: preserve already-decrypted full bodies/read state on client
        const merged = incoming.map((srvMsg) => {
          const local = existingLocal.get(srvMsg.id);
          if (local && (local.bodyHtml || local.read)) {
            return {
              ...srvMsg,
              read: local.read || srvMsg.read,
              bodyHtml: local.bodyHtml || srvMsg.bodyHtml,
              bodyText: local.bodyText || srvMsg.bodyText,
              encryptedEnvelope: local.encryptedEnvelope,
            };
          }
          return srvMsg;
        });

        const newlyArrived = merged.filter((m) => !known.has(m.id));
        const encrypted = await encryptMessagesIntoVault(box, merged);

        for (const m of encrypted) known.add(m.id);
        knownMsgIdsRef.current.set(box.id, known);

        setMessagesByBox((prev) => ({
          ...prev,
          [box.id]: encrypted,
        }));

        if (newlyArrived.length > 0 && silent) {
          const latest = newlyArrived[0];
          triggerPushNotification(
            `${t.toast.newMailTitle}: ${latest.subject}`,
            latest.from
          );
          for (const nm of newlyArrived) {
            recordEvent({
              type: 'message_received',
              mailboxDomain: box.domain,
              senderDomain: nm.senderDomain,
              category: nm.category,
              bytes: nm.sizeBytes,
              latencyMs,
            });
          }
        }
      } catch {
        // Keep silent during transient network drops
      } finally {
        if (!silent) setSyncing(false);
        setNextSyncSec(settings.pollIntervalSec);
      }
    },
    [encryptMessagesIntoVault, messagesByBox, recordEvent, settings.pollIntervalSec, t.toast.newMailTitle, triggerPushNotification]
  );

  // Initial sync when switching active mailbox
  useEffect(() => {
    if (!activeMailbox) return;
    let cancelled = false;
    setLoadingInbox(true);
    syncMessages(activeMailbox, false).finally(() => {
      if (!cancelled) setLoadingInbox(false);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMailbox?.id]);

  // 1-second timer for lifetime countdown + auto-sync countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
      if (!autoPaused && activeMailbox) {
        setNextSyncSec((prev) => {
          if (prev <= 1) {
            syncMessages(activeMailbox, true);
            return settings.pollIntervalSec;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [autoPaused, activeMailbox, settings.pollIntervalSec, syncMessages]);

  const handleCopyAddress = async () => {
    if (!activeMailbox) return;
    await copyTextToClipboard(activeMailbox.address);
    setCopiedAddr(true);
    setTimeout(() => setCopiedAddr(false), 1800);
  };

  const handleSelectMessage = async (msgId: string | null) => {
    setSelectedMsgId(msgId);
    if (!msgId || !activeMailbox) return;

    const current = activeMessages.find((m) => m.id === msgId);
    if (!current) return;

    // Mark read optimistically
    const updatedList = activeMessages.map((m) =>
      m.id === msgId ? { ...m, read: true } : m
    );
    setMessagesByBox((prev) => ({ ...prev, [activeMailbox.id]: updatedList }));

    // Fetch full message body if live message hasn't loaded HTML yet
    if (current.source === 'live' && !current.bodyHtml) {
      try {
        let fullMsg: MailMessage | null = null;
        if (isDirectMailboxToken(activeMailbox.accessToken) || serverlessModeRef.current) {
          fullMsg = await fetchServerlessFullMessage(activeMailbox, current);
        } else {
          const res = await fetch(
            apiUrl(`/api/mailboxes/${encodeURIComponent(activeMailbox.id)}/messages/${encodeURIComponent(msgId)}`),
            { headers: { Authorization: `Bearer ${activeMailbox.accessToken}` } }
          );
          if (res.ok) {
            const data = await res.json();
            fullMsg = data.message as MailMessage;
          }
        }
        if (fullMsg) {
          const [encryptedFull] = await encryptMessagesIntoVault(activeMailbox, [
            { ...fullMsg, read: true },
          ]);
          setMessagesByBox((prev) => ({
            ...prev,
            [activeMailbox.id]: (prev[activeMailbox.id] || []).map((m) =>
              m.id === msgId ? encryptedFull : m
            ),
          }));
        }
      } catch {
        // Keep existing excerpt
      }
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    if (!activeMailbox) return;
    if (isDirectMailboxToken(activeMailbox.accessToken) || serverlessModeRef.current) {
      deleteServerlessMessage(activeMailbox.id, msgId);
    } else {
      try {
        await fetch(
          apiUrl(`/api/mailboxes/${encodeURIComponent(activeMailbox.id)}/messages/${encodeURIComponent(msgId)}`),
          {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${activeMailbox.accessToken}` },
          }
        );
      } catch {
        // Remove locally regardless
      }
    }
    if (vaultRef.current[activeMailbox.id]) {
      delete vaultRef.current[activeMailbox.id][msgId];
      persistVault();
    }
    setMessagesByBox((prev) => ({
      ...prev,
      [activeMailbox.id]: (prev[activeMailbox.id] || []).filter((m) => m.id !== msgId),
    }));
    if (selectedMsgId === msgId) setSelectedMsgId(null);
    showToast(t.toast.deleted, undefined, 'info');
  };

  const handleExtendLifetime = async (minutes: number) => {
    if (!activeMailbox) return;
    const maxExpiry = Date.now() + 72 * 3600_000;
    let newExpiry = Math.min(Math.max(activeMailbox.expiresAt, Date.now()) + minutes * 60_000, maxExpiry);

    if (!isDirectMailboxToken(activeMailbox.accessToken) && !serverlessModeRef.current) {
      try {
        const res = await fetch(apiUrl(`/api/mailboxes/${encodeURIComponent(activeMailbox.id)}/extend`), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${activeMailbox.accessToken}`,
          },
          body: JSON.stringify({ minutes }),
        });
        if (res.ok) {
          const data = await res.json();
          if (typeof data.expiresAt === 'number') {
            newExpiry = data.expiresAt;
          }
        }
      } catch {
        // Keep client-extended expiry fallback
      }
    }

    setMailboxes((prev) =>
      prev.map((m) =>
        m.id === activeMailbox.id
          ? {
              ...m,
              expiresAt: newExpiry,
              extensionsCount: m.extensionsCount + 1,
              totalMinutesExtended: m.totalMinutesExtended + minutes,
            }
          : m
      )
    );
    recordEvent({
      type: 'mailbox_extended',
      mailboxDomain: activeMailbox.domain,
      minutesAdded: minutes,
    });
    showToast(`${t.extendModal.extendedToast} (+${minutes}m)`, activeMailbox.address, 'success');
  };

  const handleBurnMailbox = async (boxId: string) => {
    const target = mailboxes.find((m) => m.id === boxId);
    if (!target) return;
    if (isDirectMailboxToken(target.accessToken) || serverlessModeRef.current) {
      deleteServerlessMailbox(target.id);
    } else {
      try {
        await fetch(apiUrl(`/api/mailboxes/${encodeURIComponent(target.id)}`), {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${target.accessToken}` },
        });
      } catch {
        // ignore
      }
    }
    delete vaultRef.current[target.id];
    persistVault();
    keyCacheRef.current.delete(target.id);
    knownMsgIdsRef.current.delete(target.id);

    const remaining = mailboxes.filter((m) => m.id !== boxId);
    setMailboxes(remaining);
    setMessagesByBox((prev) => {
      const next = { ...prev };
      delete next[boxId];
      return next;
    });
    recordEvent({
      type: 'mailbox_burned',
      mailboxDomain: target.domain,
    });
    showToast(t.toast.burned, target.address, 'info');

    if (remaining.length > 0) {
      if (activeMailboxId === boxId) {
        setActiveMailboxId(remaining[0].id);
        setSelectedMsgId(null);
      }
    } else {
      setActiveMailboxId(null);
      setSelectedMsgId(null);
      createMailbox();
    }
  };

  const handleSendTestMail = async (payload: {
    template: 'otp' | 'invoice_pdf' | 'security_alert' | 'csv_report' | 'custom';
    from?: string;
    subject?: string;
    body?: string;
    attachmentName?: string;
  }) => {
    if (!activeMailbox) return;
    setSendingTest(true);
    try {
      let rawMsg: MailMessage;
      if (isDirectMailboxToken(activeMailbox.accessToken) || serverlessModeRef.current) {
        rawMsg = await createServerlessTestMail(activeMailbox, payload);
      } else {
        const res = await fetch(apiUrl(`/api/mailboxes/${encodeURIComponent(activeMailbox.id)}/relay-test`), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${activeMailbox.accessToken}`,
          },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error('Relay test failed');
        const data = await res.json();
        rawMsg = data.message as MailMessage;
      }
      const [encrypted] = await encryptMessagesIntoVault(activeMailbox, [rawMsg]);

      const known = knownMsgIdsRef.current.get(activeMailbox.id) || new Set<string>();
      known.add(encrypted.id);
      knownMsgIdsRef.current.set(activeMailbox.id, known);

      setMessagesByBox((prev) => ({
        ...prev,
        [activeMailbox.id]: [encrypted, ...(prev[activeMailbox.id] || [])],
      }));
      setSelectedMsgId(encrypted.id);
      setView('inbox');
      setTestModalOpen(false);
      recordEvent({
        type: 'message_received',
        mailboxDomain: activeMailbox.domain,
        senderDomain: encrypted.senderDomain,
        category: encrypted.category,
        bytes: encrypted.sizeBytes,
        latencyMs: 18,
      });
      triggerPushNotification(t.testModal.sentToast, encrypted.subject);
    } catch {
      showToast(t.toast.errorGeneric, undefined, 'danger');
    } finally {
      setSendingTest(false);
    }
  };

  const handleRotateKey = async () => {
    if (!activeMailbox) return;
    setRotatingKey(true);
    try {
      const { key, jwk, fingerprint } = await generateMailboxKey();
      keyCacheRef.current.set(activeMailbox.id, key);
      const nowTs = Date.now();

      // Re-encrypt all stored messages under the new key
      const freshVault: Record<string, EncryptedEnvelope> = {};
      const reEncrypted: MailMessage[] = [];
      for (const msg of activeMessages) {
        const envelope = await encryptPayload(
          key,
          JSON.stringify({ ...msg, encryptedEnvelope: undefined })
        );
        freshVault[msg.id] = envelope;
        reEncrypted.push({ ...msg, encryptedEnvelope: envelope });
      }
      vaultRef.current[activeMailbox.id] = freshVault;
      persistVault();

      setMessagesByBox((prev) => ({
        ...prev,
        [activeMailbox.id]: reEncrypted,
      }));
      setMailboxes((prev) =>
        prev.map((m) =>
          m.id === activeMailbox.id
            ? { ...m, keyJwk: jwk, keyFingerprint: fingerprint, keyRotatedAt: nowTs }
            : m
        )
      );
      recordEvent({
        type: 'key_rotated',
        mailboxDomain: activeMailbox.domain,
      });
      showToast(t.security.keyRotatedToast, fingerprint.slice(0, 19), 'success');
    } finally {
      setRotatingKey(false);
    }
  };

  const handleRequestPush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showToast(t.settings.pushUnsupported, undefined, 'info');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setSettings((prev) => ({ ...prev, pushEnabled: result === 'granted' }));
      if (result === 'granted') {
        triggerPushNotification(t.settings.notifPreviewTitle, t.settings.notifPreviewBody);
      }
    } catch {
      showToast(t.settings.pushUnsupported, undefined, 'info');
    }
  };

  const handleClearAllData = () => {
    try {
      localStorage.removeItem(STORAGE_MAILBOXES);
      localStorage.removeItem(STORAGE_VAULT);
      localStorage.removeItem(STORAGE_ANALYTICS);
      localStorage.removeItem(STORAGE_TOTAL_CREATED);
    } catch {
      // ignore
    }
    vaultRef.current = {};
    keyCacheRef.current.clear();
    knownMsgIdsRef.current.clear();
    setMailboxes([]);
    setMessagesByBox({});
    setAnalytics([]);
    setTotalCreated(0);
    setSelectedMsgId(null);
    createMailbox();
  };

  // Hide native Android splash screen once app mounts
  useEffect(() => {
    const timer = setTimeout(() => hideNativeSplash(), 180);
    return () => clearTimeout(timer);
  }, []);

  // Scroll back to top smoothly when switching views (Inbox/Analytics/Security/Settings)
  useEffect(() => {
    mainScrollRef.current?.scrollTo({ top: 0 });
  }, [view]);

  // Keep latest Android back-button priority handler in a ref
  backHandlerRef.current = () => {
    if (exitModalOpen) {
      setExitModalOpen(false);
    } else if (legalModalTab) {
      setLegalModalTab(null);
    } else if (mobileMenuOpen) {
      setMobileMenuOpen(false);
    } else if (newModalOpen) {
      setNewModalOpen(false);
    } else if (extendModalOpen) {
      setExtendModalOpen(false);
    } else if (qrModalOpen) {
      setQrModalOpen(false);
    } else if (testModalOpen) {
      setTestModalOpen(false);
    } else if (selectedMsgId) {
      setSelectedMsgId(null);
    } else if (view !== 'inbox') {
      setView('inbox');
    } else {
      setExitModalOpen(true);
    }
  };

  useEffect(() => {
    return registerHardwareBackButton(() => backHandlerRef.current());
  }, []);

  // Close exit modal on Escape key (desktop/web)
  useEffect(() => {
    if (!exitModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExitModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exitModalOpen]);

  const handleConfirmExit = useCallback(() => {
    setExitModalOpen(false);
    exitNativeApp();
  }, []);

  // Pull-to-refresh touch handlers for mobile & Android APK WebView
  const PULL_THRESHOLD = 58;
  const PULL_MAX = 92;

  const canStartPullAtTarget = (target: EventTarget | null): boolean => {
    if (view !== 'inbox' || !activeMailbox) return false;
    if (exitModalOpen || legalModalTab || newModalOpen || extendModalOpen || qrModalOpen || testModalOpen || mobileMenuOpen) {
      return false;
    }
    const mainEl = mainScrollRef.current;
    if (!mainEl || mainEl.scrollTop > 2) return false;

    // Respect inner scrollable containers (e.g. scrolled message list or iframe reader)
    let node = target instanceof HTMLElement ? target : null;
    while (node && node !== mainEl) {
      const style = window.getComputedStyle(node);
      if (
        (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
        node.scrollHeight > node.clientHeight &&
        node.scrollTop > 2
      ) {
        return false;
      }
      if (node.tagName === 'IFRAME' || node.tagName === 'INPUT' || node.tagName === 'TEXTAREA') {
        return false;
      }
      node = node.parentElement;
    }
    return true;
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    if (pullRefreshing || e.touches.length !== 1) return;
    if (!canStartPullAtTarget(e.target)) {
      touchStartYRef.current = null;
      return;
    }
    touchStartYRef.current = e.touches[0].clientY;
    touchStartXRef.current = e.touches[0].clientX;
    isPullingRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLElement>) => {
    if (pullRefreshing || touchStartYRef.current === null || touchStartXRef.current === null) return;
    if (e.touches.length !== 1) return;
    const dy = e.touches[0].clientY - touchStartYRef.current;
    const dx = e.touches[0].clientX - touchStartXRef.current;

    if (!isPullingRef.current) {
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8) {
        touchStartYRef.current = null;
        return;
      }
      if (dy <= 6) return;
      if ((mainScrollRef.current?.scrollTop || 0) > 2) {
        touchStartYRef.current = null;
        return;
      }
      isPullingRef.current = true;
    }

    if (dy <= 0) {
      setPullDistance(0);
      return;
    }
    const damped = Math.min(PULL_MAX, dy * 0.48);
    setPullDistance(damped);
  };

  const handleTouchEnd = async () => {
    const shouldRefresh = isPullingRef.current && pullDistance >= PULL_THRESHOLD && activeMailbox && !pullRefreshing;
    touchStartYRef.current = null;
    touchStartXRef.current = null;
    isPullingRef.current = false;

    if (shouldRefresh && activeMailbox) {
      setPullRefreshing(true);
      setPullDistance(52);
      try {
        await Promise.all([
          syncMessages(activeMailbox, false),
          new Promise((r) => setTimeout(r, 380)),
        ]);
      } finally {
        setPullRefreshing(false);
        setPullDistance(0);
      }
    } else {
      setPullDistance(0);
    }
  };

  const expiryProgressPct = useMemo(() => {
    if (!activeMailbox) return 0;
    const total = Math.max(1, activeMailbox.expiresAt - activeMailbox.createdAt);
    const remaining = Math.max(0, activeMailbox.expiresAt - now);
    return Math.min(100, Math.round((remaining / total) * 100));
  }, [activeMailbox, now]);

  const isExpiringSoon = activeMailbox ? activeMailbox.expiresAt - now < 5 * 60_000 : false;

  const navItems: { id: AppView; label: string; icon: typeof Inbox; badge?: number }[] = [
    { id: 'inbox', label: t.nav.inbox, icon: Inbox, badge: unreadCount },
    { id: 'analytics', label: t.nav.analytics, icon: BarChart3 },
    { id: 'security', label: t.nav.security, icon: ShieldCheck },
    { id: 'settings', label: t.nav.settings, icon: SettingsIcon },
  ];

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-slate-50 text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 dark:border-slate-800 dark:bg-[#0E1420] ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950">
              <ShieldCheck className="h-4.5 w-4.5" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {t.appName}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setView(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex h-10 w-full items-center justify-between rounded-lg px-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="font-mono text-xs font-semibold tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Active Addresses Switcher */}
        <div className="mt-2 flex min-h-0 flex-1 flex-col border-t border-slate-200 px-3 pt-4 dark:border-slate-800">
          <div className="mb-2 flex items-center justify-between px-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t.sidebar.activeAddresses}
            </span>
            <button
              type="button"
              onClick={() => {
                setNewModalOpen(true);
                setMobileMenuOpen(false);
              }}
              className="flex h-6 w-6 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-emerald-600 dark:hover:bg-slate-800 dark:hover:text-emerald-400"
              title={t.sidebar.createNew}
              aria-label={t.sidebar.createNew}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 space-y-1 overflow-y-auto pb-3">
            {mailboxes.map((box) => {
              const selected = activeMailbox?.id === box.id;
              const expired = box.expiresAt <= now;
              return (
                <button
                  key={box.id}
                  type="button"
                  onClick={() => {
                    setActiveMailboxId(box.id);
                    setSelectedMsgId(null);
                    setView('inbox');
                    setMobileMenuOpen(false);
                  }}
                  className={`block w-full rounded-lg border px-2.5 py-2 text-left transition-colors ${
                    selected
                      ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/60 dark:bg-emerald-950/25'
                      : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="truncate font-mono text-xs font-medium text-slate-900 dark:text-slate-100">
                    {box.address}
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{box.providerOnline ? t.sidebar.liveMode : t.sidebar.localMode}</span>
                    <span className="font-mono tabular-nums">
                      {expired ? t.sidebar.expired : formatCountdown(box.expiresAt, now)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Copyright Footer */}
        <div className="border-t border-slate-200 px-5 py-3.5 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
          SaskaMail @ {new Date().getFullYear()} | Aed Studio Creative
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 dark:border-slate-800 dark:bg-[#0E1420]">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 lg:hidden dark:border-slate-700 dark:text-slate-300"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="truncate font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.nav[view]}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <select
              aria-label="Language"
              value={settings.locale}
              onChange={(e) => setSettings((prev) => ({ ...prev, locale: e.target.value as LocaleCode }))}
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2 font-mono text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-200"
            >
              {LOCALE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.short}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                setSettings((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))
              }
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setTestModalOpen(true)}
              disabled={!activeMailbox}
              className="hidden h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 sm:flex dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" />
              {t.header.sendTest}
            </button>

            <button
              type="button"
              onClick={() => setNewModalOpen(true)}
              className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">{t.header.newMailbox}</span>
            </button>
          </div>
        </header>

        {/* Main Scrollable Viewport with Pull-to-Refresh */}
        <main
          ref={mainScrollRef}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          className={`flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] touch-pan-y sm:p-6 ${
            view === 'inbox' ? 'overscroll-y-contain' : ''
          }`}
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {/* Pull-to-Refresh Indicator */}
          {view === 'inbox' && (pullDistance > 0 || pullRefreshing) && (
            <div
              className="flex shrink-0 items-center justify-center overflow-hidden transition-all duration-150"
              style={{ height: `${Math.max(0, pullDistance)}px` }}
              aria-live="polite"
            >
              <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3.5 py-1.5 text-xs font-medium text-emerald-700 shadow-sm dark:border-emerald-900/70 dark:bg-[#111827] dark:text-emerald-300">
                <RefreshCw
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    pullRefreshing ? 'animate-spin' : ''
                  }`}
                  style={
                    pullRefreshing
                      ? undefined
                      : { transform: `rotate(${Math.min(180, (pullDistance / PULL_THRESHOLD) * 180)}deg)` }
                  }
                />
                <span>
                  {pullRefreshing
                    ? t.inbox.refreshingInbox
                    : pullDistance >= PULL_THRESHOLD
                      ? t.inbox.releaseToRefresh
                      : t.inbox.pullToRefresh}
                </span>
              </div>
            </div>
          )}

          {/* Active Address Hero Strip (visible on Inbox view) */}
          {activeMailbox && view === 'inbox' && (
            <section className="shrink-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-[#111827]">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span>{activeMailbox.serverName || (activeMailbox.providerOnline ? t.sidebar.liveMode : t.sidebar.localMode)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{activeMailbox.keyFingerprint.slice(0, 14)}…</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700 dark:text-emerald-400">
                      {t.sidebar.encryptedLabel}
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                    <h1 className="break-all font-mono text-lg font-semibold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                      {activeMailbox.address}
                    </h1>
                  </div>
                </div>

                {/* Action Controls */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    className="flex h-10 shrink-0 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400 whitespace-nowrap"
                  >
                    {copiedAddr ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copiedAddr ? t.header.copied : t.header.copyAddress}
                  </button>

                  <button
                    type="button"
                    onClick={() => setQrModalOpen(true)}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-200 dark:hover:bg-slate-800"
                    title={t.header.qrCode}
                    aria-label={t.header.qrCode}
                  >
                    <QrCode className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setExtendModalOpen(true)}
                    className={`flex h-10 shrink-0 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      isExpiringSoon
                        ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    <span className="font-mono font-semibold tabular-nums">
                      {activeMailbox.expiresAt <= now
                        ? t.sidebar.expired
                        : formatCountdown(activeMailbox.expiresAt, now)}
                    </span>
                    <span className="text-slate-400">|</span>
                    <span>{t.header.extend}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleBurnMailbox(activeMailbox.id)}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-400 dark:hover:border-rose-900 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                    title={t.header.burn}
                    aria-label={t.header.burn}
                  >
                    <Flame className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Subtle Expiry Progress Bar */}
              <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isExpiringSoon ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${expiryProgressPct}%` }}
                />
              </div>
            </section>
          )}

          {/* Active View Body */}
          {view === 'inbox' && activeMailbox && (
            <InboxView
              mailbox={activeMailbox}
              messages={activeMessages}
              selectedId={selectedMsgId}
              loading={loadingInbox}
              syncing={syncing}
              autoPaused={autoPaused}
              nextSyncSec={nextSyncSec}
              locale={settings.locale}
              blockExternalImages={settings.blockExternalImages}
              t={t}
              onSelectMessage={handleSelectMessage}
              onRefresh={() => syncMessages(activeMailbox, false)}
              onToggleAuto={() => setAutoPaused((p) => !p)}
              onOpenTestModal={() => setTestModalOpen(true)}
              onDeleteMessage={handleDeleteMessage}
              onOtpCopied={() =>
                recordEvent({
                  type: 'otp_copied',
                  mailboxDomain: activeMailbox.domain,
                })
              }
              onAttachmentDownloaded={(riskLevel: EmailAttachment['riskLevel'], bytes: number) =>
                recordEvent({
                  type: 'attachment_downloaded',
                  mailboxDomain: activeMailbox.domain,
                  riskLevel,
                  bytes,
                })
              }
            />
          )}

          {view === 'analytics' && (
            <AnalyticsView
              events={analytics}
              messages={Object.values(messagesByBox).flat()}
              totalMailboxesCreated={Math.max(totalCreated, mailboxes.length)}
              totalMinutesExtended={totalMinutesExtended}
              isDark={isDark}
              locale={settings.locale}
              t={t}
              onResetAnalytics={() => setAnalytics([])}
            />
          )}

          {view === 'security' && activeMailbox && (
            <SecurityView
              mailbox={activeMailbox}
              messages={activeMessages}
              rotating={rotatingKey}
              locale={settings.locale}
              t={t}
              onRotateKey={handleRotateKey}
              onKeyExported={() => showToast(t.toast.keyExported, activeMailbox.address, 'success')}
            />
          )}

          {view === 'settings' && (
            <SettingsView
              settings={settings}
              pushPermission={pushPermission}
              t={t}
              onUpdate={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
              onRequestPush={handleRequestPush}
              onTestNotification={() =>
                triggerPushNotification(t.settings.notifPreviewTitle, t.settings.notifPreviewBody)
              }
              onClearAllData={handleClearAllData}
              onOpenLegal={(tab) => setLegalModalTab(tab)}
            />
          )}
          {/* Copyright & Legal Footer */}
          <footer className="mt-auto shrink-0 border-t border-slate-200/80 pt-3 text-center text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
            <div className="mb-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px]">
              <button
                type="button"
                onClick={() => setLegalModalTab('about')}
                className="transition-colors hover:text-emerald-600 dark:hover:text-emerald-400"
              >
                {settings.locale === 'en' ? 'About' : settings.locale === 'ja' ? 'アプリ情報' : settings.locale === 'es' ? 'Acerca de' : 'Tentang'}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setLegalModalTab('terms')}
                className="transition-colors hover:text-emerald-600 dark:hover:text-emerald-400"
              >
                {settings.locale === 'en' ? 'Terms' : settings.locale === 'ja' ? '利用規約' : settings.locale === 'es' ? 'Términos' : 'Syarat & Ketentuan'}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setLegalModalTab('privacy')}
                className="transition-colors hover:text-emerald-600 dark:hover:text-emerald-400"
              >
                {settings.locale === 'en' ? 'Privacy' : settings.locale === 'ja' ? 'プライバシー' : settings.locale === 'es' ? 'Privacidad' : 'Kebijakan & Privasi'}
              </button>
            </div>
            <div>SaskaMail @ {new Date().getFullYear()} | Aed Studio Creative</div>
          </footer>
        </main>
      </div>

      {/* Modals */}
      <NewMailboxModal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        servers={servers}
        defaultTtlMinutes={settings.defaultTtlMinutes}
        creating={creating}
        t={t}
        onCreate={(opts) => createMailbox(opts)}
      />

      {activeMailbox && (
        <>
          <ExtendLifetimeModal
            open={extendModalOpen}
            onClose={() => setExtendModalOpen(false)}
            expiresAt={activeMailbox.expiresAt}
            locale={settings.locale}
            t={t}
            onExtend={handleExtendLifetime}
          />
          <QrShareModal
            open={qrModalOpen}
            onClose={() => setQrModalOpen(false)}
            address={activeMailbox.address}
            copied={copiedAddr}
            onCopy={handleCopyAddress}
            t={t}
          />
          <TestMailModal
            open={testModalOpen}
            onClose={() => setTestModalOpen(false)}
            sending={sendingTest}
            t={t}
            onSend={handleSendTestMail}
          />
        </>
      )}

      <ExitConfirmModal
        open={exitModalOpen}
        onCancel={() => setExitModalOpen(false)}
        onConfirm={handleConfirmExit}
        t={t}
      />

      <LegalInfoModal
        open={legalModalTab !== null}
        activeTab={legalModalTab || 'about'}
        onChangeTab={(tab) => setLegalModalTab(tab)}
        onClose={() => setLegalModalTab(null)}
        locale={settings.locale}
      />

      {/* Non-blocking In-App Notification Toasts */}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0">
        {toasts.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg transition-all ${
              item.tone === 'danger'
                ? 'border-rose-200 bg-white text-rose-900 dark:border-rose-900/70 dark:bg-[#161F30] dark:text-rose-200'
                : item.tone === 'success'
                  ? 'border-emerald-200 bg-white text-slate-900 dark:border-emerald-900/70 dark:bg-[#161F30] dark:text-slate-100'
                  : 'border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-[#161F30] dark:text-slate-100'
            }`}
          >
            <Bell
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                item.tone === 'danger'
                  ? 'text-rose-500'
                  : item.tone === 'success'
                    ? 'text-emerald-500'
                    : 'text-slate-400'
              }`}
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold">{item.title}</div>
              {item.body && (
                <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                  {item.body}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
