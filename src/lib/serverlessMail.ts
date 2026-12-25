import type {
  AttachmentRiskLevel,
  EmailAttachment,
  MailMessage,
  Mailbox,
  MessageCategory,
  ServerId,
  ServerInfo,
} from '../types/mail';
import { computeSha256Hex } from './crypto';

const GUERRILLA_API = 'https://api.guerrillamail.com/ajax.php';
const TEMPMAIL_IO_API = 'https://api.internal.temp-mail.io/api/v3';
const INBOXES_API = 'https://inboxes.com/api/v2';

export const DEFAULT_SERVERS: ServerInfo[] = [
  {
    id: 'guerrillamail',
    name: 'Saska Relay 1 — Direct Browser',
    description: 'Berjalan langsung tanpa backend di GitHub Pages & APK.',
    recommendedFor: 'GitHub Pages, Android APK, OTP Cepat & Backup',
    domains: [
      'sharklasers.com',
      'guerrillamail.info',
      'grr.la',
      'guerrillamail.biz',
      'guerrillamail.com',
      'guerrillamail.de',
      'guerrillamail.net',
      'guerrillamail.org',
      'guerrillamailblock.com',
      'spam4.me',
    ],
    online: true,
  },
  {
    id: 'tempmail_io',
    name: 'Saska Relay 2 — Rotating Clean',
    description: 'Domain rotasi terbaru untuk verifikasi cepat.',
    recommendedFor: 'GitHub, Cloudflare, Media Sosial & SaaS (APK/Backend)',
    domains: [
      'bwmyga.com',
      'ruutukf.com',
      'gmeenramy.com',
      'olipii.com',
      'ooynib.com',
      'tanpony.com',
      'ripelane.com',
    ],
    online: true,
  },
  {
    id: 'inboxes',
    name: 'Saska Relay 3 — Multi-Pool',
    description: '18+ domain alternatif untuk menghindari blokir.',
    recommendedFor: 'Media Sosial, Forum & Newsletter (APK/Backend)',
    domains: [
      'getnada.com',
      'dropjar.com',
      'getairmail.com',
      'inboxbear.com',
      'replyloop.com',
      'blondmail.com',
      'chapsmail.com',
      'clowmail.com',
      'fivermail.com',
      'getmule.com',
      'gimpmail.com',
      'givmail.com',
      'guysmail.com',
      'robot-mail.com',
      'tafmail.com',
      'temptami.com',
      'tupmail.com',
      'vomoto.com',
    ],
    online: true,
  },
];

const RISKY_EXTENSIONS = new Set([
  'exe', 'bat', 'cmd', 'com', 'msi', 'scr', 'pif', 'vbs', 'vbe', 'js', 'jse',
  'wsf', 'wsh', 'ps1', 'psm1', 'sh', 'bash', 'dll', 'hta', 'jar', 'reg',
]);
const CAUTION_EXTENSIONS = new Set([
  'zip', 'rar', '7z', 'tar', 'gz', 'docm', 'xlsm', 'pptm', 'html', 'htm', 'svg', 'apk',
]);

// Store client-only test attachments and upstream session tokens in memory
const localAttachmentBytes = new Map<string, ArrayBuffer>();
const localUpstreamTokens = new Map<string, string>();
const localMessageStore = new Map<string, MailMessage[]>();

export function isDirectMailboxToken(token: string): boolean {
  return token.startsWith('direct_');
}

export function isNativeCapacitor(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

export function getServerlessDefaultServers(): ServerInfo[] {
  if (isNativeCapacitor()) {
    // Inside Capacitor APK, native HTTP bypasses CORS so rotating clean domains work first
    return [DEFAULT_SERVERS[1], DEFAULT_SERVERS[2], DEFAULT_SERVERS[0]];
  }
  // On static web / GitHub Pages, prioritize Guerrilla Mail (confirmed Access-Control-Allow-Origin: *)
  return DEFAULT_SERVERS;
}

function randomId(prefix: string): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return `${prefix}_${Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}

function sanitizeAlias(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 32);
}

function sanitizeFilename(raw: string): string {
  const cleaned = raw.replace(/[/\\:*?"<>|\x00-\x1f]/g, '_').replace(/\.{2,}/g, '.').trim();
  return cleaned ? cleaned.slice(0, 120) : 'attachment.bin';
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function detectHtmlRisks(html: string): { hasExternalImages: boolean; hasBlockedScripts: boolean } {
  return {
    hasExternalImages: /<img[^>]+src\s*=\s*["']?https?:\/\//i.test(html),
    hasBlockedScripts: /<script[\s>]/i.test(html) || /\son[a-z]+\s*=/i.test(html) || /javascript:/i.test(html),
  };
}

function extractSenderDomain(from: string): string {
  const m = from.match(/@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  return m ? m[1].toLowerCase() : 'unknown';
}

function extractOtpCode(subject: string, body: string): string | null {
  const combined = `${subject}\n${body}`;
  const contextual = combined.match(
    /(?:code|kode|otp|pin|verifikasi|verification|token|passcode|認証コード|código)[^\d\n]{0,28}\b(\d{4,8})\b/i
  );
  if (contextual?.[1]) return contextual[1];
  const hyphenated = combined.match(/\b(\d{3}-\d{3})\b/);
  return hyphenated?.[1] ? hyphenated[1].replace('-', '') : null;
}

function classifyMessage(
  subject: string,
  body: string,
  hasAttachments: boolean,
  otpCode: string | null
): MessageCategory {
  const lower = `${subject} ${body}`.toLowerCase();
  if (otpCode) return 'otp';
  if (/invoice|receipt|tagihan|faktur|payment|pembayaran|請求書|factura|order #/i.test(lower)) return 'invoice';
  if (/security|login|sign-in|password|sandi|alert|perangkat|suspicious|keamanan|2fa|mfa|セキュリティ|seguridad/i.test(lower)) return 'security';
  if (hasAttachments) return 'attachment';
  return 'general';
}

function assessRisk(filename: string, mimeType: string): { riskLevel: AttachmentRiskLevel; riskReason?: string } {
  const idx = filename.lastIndexOf('.');
  const ext = idx !== -1 ? filename.slice(idx + 1).toLowerCase() : '';
  const lowerMime = mimeType.toLowerCase();
  if (RISKY_EXTENSIONS.has(ext) || lowerMime.includes('x-msdownload') || lowerMime.includes('x-sh')) {
    return { riskLevel: 'high', riskReason: `Executable or script file (.${ext || 'bin'})` };
  }
  if (CAUTION_EXTENSIONS.has(ext) || lowerMime.includes('javascript') || lowerMime.includes('html')) {
    return { riskLevel: 'caution', riskReason: `Archive or active document format (.${ext || 'file'})` };
  }
  return { riskLevel: 'safe' };
}

function generateAlias(): string {
  const adj = ['amber', 'cipher', 'delta', 'frost', 'lunar', 'pulse', 'quiet', 'relay', 'saska', 'vault'];
  const noun = ['box', 'drop', 'gate', 'key', 'link', 'mail', 'node', 'port', 'ring', 'wave'];
  const a = adj[Math.floor(Math.random() * adj.length)];
  const n = noun[Math.floor(Math.random() * noun.length)];
  return `${a}.${n}${Math.floor(100 + Math.random() * 8999)}`;
}

function unpackDirectToken(token: string): string {
  return token.startsWith('direct_') ? token.slice(7) : '';
}

function getSidForMailbox(box: Mailbox): string {
  return localUpstreamTokens.get(box.id) || unpackDirectToken(box.accessToken);
}

export async function createServerlessMailbox(opts?: {
  serverId?: ServerId;
  alias?: string;
  domain?: string;
  ttlMinutes?: number;
}): Promise<{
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
}> {
  const servers = getServerlessDefaultServers();
  const chosen = servers.find((s) => s.id === opts?.serverId) || servers[0];
  const domain =
    opts?.domain && chosen.domains.includes(opts.domain) ? opts.domain : chosen.domains[0];
  const desiredAlias = sanitizeAlias(opts?.alias || '') || generateAlias();
  const ttlMinutes = Math.max(5, Math.min(opts?.ttlMinutes || 60, 72 * 60));

  let finalAlias = desiredAlias;
  let finalDomain = domain;
  let sid = '';
  let provider: 'live' | 'local' = 'live';

  if (chosen.id === 'guerrillamail') {
    try {
      const createdRes = await fetch(`${GUERRILLA_API}?f=get_email_address&lang=en`);
      const created = (await createdRes.json()) as { sid_token?: string; email_addr?: string };
      if (created.sid_token) {
        sid = created.sid_token;
        try {
          const setRes = await fetch(
            `${GUERRILLA_API}?f=set_email_user&email_user=${encodeURIComponent(desiredAlias)}&lang=en&sid_token=${encodeURIComponent(sid)}`
          );
          const renamed = (await setRes.json()) as { sid_token?: string; email_addr?: string };
          if (renamed.sid_token) sid = renamed.sid_token;
          if (renamed.email_addr?.includes('@')) {
            finalAlias = sanitizeAlias(renamed.email_addr.split('@')[0]) || desiredAlias;
          }
        } catch {
          if (created.email_addr?.includes('@')) {
            finalAlias = sanitizeAlias(created.email_addr.split('@')[0]) || desiredAlias;
          }
        }
      } else {
        provider = 'local';
      }
    } catch {
      provider = 'local';
    }
  } else if (chosen.id === 'tempmail_io') {
    try {
      const res = await fetch(`${TEMPMAIL_IO_API}/email/new`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: desiredAlias, domain }),
      });
      if (res.ok) {
        const created = (await res.json()) as { email?: string; token?: string };
        if (created.email?.includes('@')) {
          const [u, d] = created.email.split('@');
          finalAlias = sanitizeAlias(u) || desiredAlias;
          finalDomain = d.toLowerCase();
          sid = created.token || '';
        } else {
          provider = 'local';
        }
      } else {
        provider = 'local';
      }
    } catch {
      provider = 'local';
    }
  } else {
    // Inboxes direct polling requires no upstream creation token
    provider = 'live';
  }

  const now = Date.now();
  const id = randomId('box');
  if (sid) localUpstreamTokens.set(id, sid);

  return {
    id,
    address: `${finalAlias}@${finalDomain}`,
    alias: finalAlias,
    domain: finalDomain,
    serverId: chosen.id,
    serverName: chosen.name,
    provider,
    createdAt: now,
    expiresAt: now + ttlMinutes * 60_000,
    accessToken: `direct_${sid}`,
  };
}

export async function syncServerlessMessages(box: Mailbox): Promise<{
  messages: MailMessage[];
  syncedAt: number;
  latencyMs: number;
  providerOnline: boolean;
}> {
  const started = Date.now();
  const relayMsgs = localMessageStore.get(box.id) || [];
  let liveMsgs: MailMessage[] = [];
  let providerOnline = box.provider === 'live';

  const serverId: ServerId = box.serverId || 'guerrillamail';
  const sid = getSidForMailbox(box);

  if (box.provider === 'live') {
    try {
      if (serverId === 'guerrillamail' && sid) {
        const res = await fetch(
          `${GUERRILLA_API}?f=get_email_list&offset=0&sid_token=${encodeURIComponent(sid)}`
        );
        if (!res.ok) throw new Error('upstream');
        const data = (await res.json()) as { list?: Array<Record<string, unknown>> };
        const items = Array.isArray(data.list) ? data.list : [];
        liveMsgs = items.map((raw) => {
          const upstreamId = String(raw.mail_id || '');
          const from = String(raw.mail_from || 'unknown@sender.invalid');
          const subject = String(raw.mail_subject || '(No subject)');
          const excerpt = stripHtmlTags(String(raw.mail_excerpt || '')).slice(0, 160);
          const tsSec = Number(raw.mail_timestamp);
          const receivedAt = Number.isFinite(tsSec) && tsSec > 1_000_000_000 ? tsSec * 1000 : Date.now();
          const otp = extractOtpCode(subject, excerpt);
          return {
            id: `live_${upstreamId}`,
            source: 'live',
            from,
            senderDomain: extractSenderDomain(from),
            subject,
            excerpt,
            bodyText: excerpt,
            bodyHtml: '',
            receivedAt,
            read: Number(raw.mail_read) === 1,
            category: classifyMessage(subject, excerpt, Number(raw.att) > 0, otp),
            otpCode: otp,
            sizeBytes: Number(raw.mail_size) || excerpt.length,
            hasExternalImages: false,
            hasBlockedScripts: false,
            attachments: [],
          };
        });
      } else if (serverId === 'tempmail_io') {
        const emailPath = `${encodeURIComponent(box.alias)}@${encodeURIComponent(box.domain)}`;
        const res = await fetch(`${TEMPMAIL_IO_API}/email/${emailPath}/messages`);
        if (!res.ok) throw new Error('upstream');
        const items = (await res.json()) as Array<Record<string, unknown>>;
        if (Array.isArray(items)) {
          liveMsgs = items.map((raw) => {
            const upstreamId = String(raw.id || '');
            const from = String(raw.from || 'unknown@sender.invalid');
            const subject = String(raw.subject || '(No subject)');
            const bodyHtml = typeof raw.body_html === 'string' ? raw.body_html : '';
            const bodyText =
              typeof raw.body_text === 'string' && raw.body_text.trim()
                ? raw.body_text
                : stripHtmlTags(bodyHtml);
            const otp = extractOtpCode(subject, bodyText);
            const risks = detectHtmlRisks(bodyHtml);
            const parsedTs = typeof raw.created_at === 'string' ? Date.parse(raw.created_at) : NaN;
            return {
              id: `live_${upstreamId}`,
              source: 'live',
              from,
              senderDomain: extractSenderDomain(from),
              subject,
              excerpt: bodyText.slice(0, 160),
              bodyText,
              bodyHtml,
              receivedAt: Number.isFinite(parsedTs) ? parsedTs : Date.now(),
              read: false,
              category: classifyMessage(subject, bodyText, false, otp),
              otpCode: otp,
              sizeBytes: (bodyHtml || bodyText).length,
              hasExternalImages: risks.hasExternalImages,
              hasBlockedScripts: risks.hasBlockedScripts,
              attachments: [],
            };
          });
        }
      } else if (serverId === 'inboxes') {
        const res = await fetch(`${INBOXES_API}/inbox/${encodeURIComponent(box.address)}`);
        if (!res.ok) throw new Error('upstream');
        const data = (await res.json()) as { msgs?: Array<Record<string, unknown>> };
        const items = Array.isArray(data.msgs) ? data.msgs : [];
        liveMsgs = items.map((raw) => {
          const upstreamId = String(raw.uid || '');
          const from = String(raw.f || 'unknown@sender.invalid');
          const subject = String(raw.s || '(No subject)');
          const excerpt = stripHtmlTags(String(raw.r || '')).slice(0, 160);
          const parsedTs = typeof raw.cr === 'string' ? Date.parse(raw.cr) : NaN;
          const otp = extractOtpCode(subject, excerpt);
          return {
            id: `live_${upstreamId}`,
            source: 'live',
            from,
            senderDomain: extractSenderDomain(from),
            subject,
            excerpt,
            bodyText: excerpt,
            bodyHtml: '',
            receivedAt: Number.isFinite(parsedTs) ? parsedTs : Date.now(),
            read: false,
            category: classifyMessage(subject, excerpt, false, otp),
            otpCode: otp,
            sizeBytes: excerpt.length,
            hasExternalImages: false,
            hasBlockedScripts: false,
            attachments: [],
          };
        });
      }
    } catch {
      providerOnline = false;
    }
  }

  return {
    messages: [...relayMsgs, ...liveMsgs].sort((a, b) => b.receivedAt - a.receivedAt),
    syncedAt: Date.now(),
    latencyMs: Date.now() - started,
    providerOnline,
  };
}

export async function fetchServerlessFullMessage(
  box: Mailbox,
  current: MailMessage
): Promise<MailMessage> {
  if (!current.id.startsWith('live_')) return current;
  const upstreamId = current.id.slice(5);
  const serverId: ServerId = box.serverId || 'guerrillamail';
  const sid = getSidForMailbox(box);

  try {
    if (serverId === 'guerrillamail' && sid) {
      const res = await fetch(
        `${GUERRILLA_API}?f=fetch_email&email_id=${encodeURIComponent(upstreamId)}&sid_token=${encodeURIComponent(sid)}`
      );
      if (!res.ok) return current;
      const full = (await res.json()) as Record<string, unknown>;
      const bodyHtml = String(full.mail_body || '');
      const bodyText = stripHtmlTags(bodyHtml || current.excerpt);
      const risks = detectHtmlRisks(bodyHtml);
      const otp = extractOtpCode(current.subject, bodyText);
      return {
        ...current,
        read: true,
        bodyHtml,
        bodyText,
        excerpt: bodyText.slice(0, 160),
        otpCode: otp,
        hasExternalImages: risks.hasExternalImages,
        hasBlockedScripts: risks.hasBlockedScripts,
        sizeBytes: (bodyHtml || bodyText).length,
        category: classifyMessage(current.subject, bodyText, current.attachments.length > 0, otp),
      };
    }
    if (serverId === 'inboxes') {
      const res = await fetch(`${INBOXES_API}/message/${encodeURIComponent(upstreamId)}`);
      if (!res.ok) return current;
      const full = (await res.json()) as Record<string, unknown>;
      const bodyHtml = typeof full.html === 'string' ? full.html : '';
      const bodyText =
        typeof full.text === 'string' && full.text.trim()
          ? full.text
          : stripHtmlTags(bodyHtml || current.excerpt);
      const risks = detectHtmlRisks(bodyHtml);
      const otp = extractOtpCode(current.subject, bodyText);
      return {
        ...current,
        read: true,
        bodyHtml,
        bodyText,
        excerpt: bodyText.slice(0, 160),
        otpCode: otp,
        hasExternalImages: risks.hasExternalImages,
        hasBlockedScripts: risks.hasBlockedScripts,
        sizeBytes: (bodyHtml || bodyText).length,
        category: classifyMessage(current.subject, bodyText, current.attachments.length > 0, otp),
      };
    }
  } catch {
    return current;
  }
  return current;
}

export function deleteServerlessMailbox(boxId: string): void {
  localUpstreamTokens.delete(boxId);
  localMessageStore.delete(boxId);
}

export function deleteServerlessMessage(boxId: string, msgId: string): void {
  const list = localMessageStore.get(boxId);
  if (list) {
    localMessageStore.set(boxId, list.filter((m) => m.id !== msgId));
  }
}

export async function downloadServerlessAttachment(attId: string): Promise<{
  buffer: ArrayBuffer;
  sha256: string;
} | null> {
  const buffer = localAttachmentBytes.get(attId);
  if (!buffer) return null;
  const sha256 = await computeSha256Hex(buffer);
  return { buffer, sha256 };
}

function createSamplePdf(address: string, refCode: string): ArrayBuffer {
  const lines = [
    '%PDF-1.4',
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length 152 >> stream\nBT /F1 18 Tf 50 720 Td (SaskaMail Verified Receipt) Tj /F1 12 Tf 0 -30 Td (Reference: ${refCode}) Tj 0 -22 Td (Mailbox: ${address.slice(0, 48)}) Tj 0 -22 Td (Status: Verified & AES-256 Encrypted) Tj ET\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    'xref',
    '0 6',
    '0000000000 65535 f ',
    '0000000009 00000 n ',
    '0000000058 00000 n ',
    '0000000115 00000 n ',
    '0000000241 00000 n ',
    '0000000444 00000 n ',
    'trailer << /Size 6 /Root 1 0 R >>',
    'startxref',
    '514',
    '%%EOF',
  ];
  return new TextEncoder().encode(lines.join('\n')).buffer;
}

export async function createServerlessTestMail(
  box: Mailbox,
  payload: {
    template: 'otp' | 'invoice_pdf' | 'security_alert' | 'csv_report' | 'custom';
    from?: string;
    subject?: string;
    body?: string;
    attachmentName?: string;
  }
): Promise<MailMessage> {
  const now = Date.now();
  const id = randomId('relay');
  const otp = String(100000 + Math.floor(Math.random() * 899999));
  const ref = `INV-${10000 + Math.floor(Math.random() * 89999)}`;
  const safeAddr = escapeHtml(box.address);

  let msg: MailMessage;

  if (payload.template === 'invoice_pdf') {
    const pdfBuf = createSamplePdf(box.address, ref);
    const sha256 = await computeSha256Hex(pdfBuf);
    const attId = randomId('att');
    localAttachmentBytes.set(attId, pdfBuf);
    const bodyText = `Hello,\n\nYour verified PDF receipt (${ref}) is attached.\nMailbox: ${box.address}\nIssued: ${new Date(now).toISOString()}`;
    msg = {
      id,
      source: 'relay',
      from: 'billing@cloudledger.example',
      senderDomain: 'cloudledger.example',
      subject: `Receipt ${ref} — Monthly Plan ($24.00)`,
      excerpt: `Your verified PDF receipt (${ref}) is attached.`,
      bodyText,
      bodyHtml: `<div style="font-family:sans-serif;line-height:1.6;color:#1e293b"><h2>Receipt ${ref}</h2><p>Your verified PDF receipt is attached for <strong>${safeAddr}</strong>.</p></div>`,
      receivedAt: now,
      read: false,
      category: 'invoice',
      otpCode: null,
      sizeBytes: bodyText.length + pdfBuf.byteLength,
      hasExternalImages: false,
      hasBlockedScripts: false,
      attachments: [
        {
          id: attId,
          filename: `${ref}-receipt.pdf`,
          mimeType: 'application/pdf',
          size: pdfBuf.byteLength,
          sha256,
          riskLevel: 'safe',
        },
      ],
    };
  } else if (payload.template === 'security_alert') {
    const bodyText = `New sign-in detected for ${box.address}.\nVerification code: ${otp}`;
    const bodyHtml = `<div style="font-family:sans-serif;line-height:1.6;color:#1e293b"><h2>New Sign-In Detected</h2><p>Recorded for <strong>${safeAddr}</strong>.</p><div style="margin:18px 0;padding:14px 18px;background:#f1f5f9;border-radius:8px;font-family:monospace;font-size:24px;letter-spacing:4px;font-weight:bold;color:#0f172a">${otp}</div><script>console.log('blocked')</script></div>`;
    msg = {
      id,
      source: 'relay',
      from: 'security@authguard.example',
      senderDomain: 'authguard.example',
      subject: `Security alert: New sign-in code ${otp}`,
      excerpt: bodyText,
      bodyText,
      bodyHtml,
      receivedAt: now,
      read: false,
      category: 'security',
      otpCode: otp,
      sizeBytes: bodyHtml.length,
      hasExternalImages: false,
      hasBlockedScripts: true,
      attachments: [],
    };
  } else if (payload.template === 'csv_report') {
    const csvBuf = new TextEncoder().encode(
      `timestamp,event,encrypted\n${new Date(now).toISOString()},mail_received,AES-256-GCM\n`
    ).buffer;
    const csvSha = await computeSha256Hex(csvBuf);
    const csvId = randomId('att');
    localAttachmentBytes.set(csvId, csvBuf);

    const jsBuf = new TextEncoder().encode('// benign warning test sample\n').buffer;
    const jsSha = await computeSha256Hex(jsBuf);
    const jsId = randomId('att');
    localAttachmentBytes.set(jsId, jsBuf);

    const bodyText = `Attached is your activity CSV report plus a sample .js file showing how SaskaMail flags high-risk extensions.`;
    msg = {
      id,
      source: 'relay',
      from: 'reports@metricsdesk.example',
      senderDomain: 'metricsdesk.example',
      subject: 'Weekly mailbox audit report & attachment scan sample',
      excerpt: bodyText,
      bodyText,
      bodyHtml: `<div style="font-family:sans-serif;line-height:1.6;color:#1e293b"><h3>Weekly Audit Export</h3><p>${bodyText}</p></div>`,
      receivedAt: now,
      read: false,
      category: 'attachment',
      otpCode: null,
      sizeBytes: bodyText.length + csvBuf.byteLength + jsBuf.byteLength,
      hasExternalImages: false,
      hasBlockedScripts: false,
      attachments: [
        { id: csvId, filename: 'mailbox-audit.csv', mimeType: 'text/csv', size: csvBuf.byteLength, sha256: csvSha, riskLevel: 'safe' },
        { id: jsId, filename: 'sample-installer.js', mimeType: 'application/javascript', size: jsBuf.byteLength, sha256: jsSha, riskLevel: 'high', riskReason: 'Executable or script file (.js)' },
      ],
    };
  } else if (payload.template === 'custom') {
    const from = (payload.from || 'sender@relay.example').slice(0, 120);
    const subject = (payload.subject || 'Test encrypted message').slice(0, 180);
    const bodyText = (payload.body || 'Hello from SaskaMail.').slice(0, 8000);
    const otpCode = extractOtpCode(subject, bodyText);
    const attachments: EmailAttachment[] = [];
    if (payload.attachmentName) {
      const safeName = sanitizeFilename(payload.attachmentName);
      const buf = new TextEncoder().encode(`SaskaMail Test Attachment\nFilename: ${safeName}\n`).buffer;
      const attId = randomId('att');
      localAttachmentBytes.set(attId, buf);
      const risk = assessRisk(safeName, 'text/plain');
      attachments.push({
        id: attId,
        filename: safeName,
        mimeType: 'text/plain',
        size: buf.byteLength,
        sha256: await computeSha256Hex(buf),
        riskLevel: risk.riskLevel,
        riskReason: risk.riskReason,
      });
    }
    msg = {
      id,
      source: 'relay',
      from,
      senderDomain: extractSenderDomain(from),
      subject,
      excerpt: bodyText.slice(0, 130),
      bodyText,
      bodyHtml: `<div style="font-family:sans-serif;line-height:1.6;color:#1e293b">${escapeHtml(bodyText).replace(/\n/g, '<br/>')}</div>`,
      receivedAt: now,
      read: false,
      category: classifyMessage(subject, bodyText, attachments.length > 0, otpCode),
      otpCode,
      sizeBytes: bodyText.length,
      hasExternalImages: false,
      hasBlockedScripts: false,
      attachments,
    };
  } else {
    const bodyText = `Hi there,\n\nYour one-time verification code for ${box.address} is:\n\n${otp}\n\nExpires in 10 minutes.`;
    msg = {
      id,
      source: 'relay',
      from: 'verify@workspace.example',
      senderDomain: 'workspace.example',
      subject: `Your verification code is ${otp}`,
      excerpt: `Use the verification code ${otp} to confirm your account.`,
      bodyText,
      bodyHtml: `<div style="font-family:sans-serif;line-height:1.6;color:#1e293b"><h2>Verify your email address</h2><p>Use this code for <strong>${safeAddr}</strong>:</p><div style="margin:20px 0;padding:16px 24px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;display:inline-block;font-family:monospace;font-size:28px;font-weight:700;letter-spacing:6px;color:#065f46">${otp}</div></div>`,
      receivedAt: now,
      read: false,
      category: 'otp',
      otpCode: otp,
      sizeBytes: bodyText.length,
      hasExternalImages: false,
      hasBlockedScripts: false,
      attachments: [],
    };
  }

  const prev = localMessageStore.get(box.id) || [];
  localMessageStore.set(box.id, [msg, ...prev].slice(0, 50));
  return msg;
}
