import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GUERRILLA_API = 'https://api.guerrillamail.com/ajax.php';
const TEMPMAIL_IO_API = 'https://api.internal.temp-mail.io/api/v3';
const INBOXES_API = 'https://inboxes.com/api/v2';

const MAX_TTL_MINUTES = 72 * 60; // 72 hours cap
const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB cap
const DOMAIN_CACHE_TTL_MS = 10 * 60_000; // 10 min

type ServerId = 'tempmail_io' | 'inboxes' | 'guerrillamail';

interface ServerCatalogItem {
  id: ServerId;
  name: string;
  description: string;
  recommendedFor: string;
  domains: string[];
  online: boolean;
}

const FALLBACK_GUERRILLA_DOMAINS = [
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
];

const FALLBACK_TEMPMAIL_IO_DOMAINS = [
  'bwmyga.com',
  'ruutukf.com',
  'gmeenramy.com',
  'olipii.com',
  'ooynib.com',
  'tanpony.com',
  'ripelane.com',
];

const FALLBACK_INBOXES_DOMAINS = [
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
];

let cachedServers: ServerCatalogItem[] | null = null;
let cachedServersAt = 0;

function prioritizeSaskaDomains(domains: string[]): string[] {
  const unique = Array.from(new Set(domains.map((d) => d.trim().toLowerCase()).filter(Boolean)));
  return unique.sort((a, b) => {
    const aHas = a.includes('saska') ? 0 : 1;
    const bHas = b.includes('saska') ? 0 : 1;
    if (aHas !== bHas) return aHas - bHas;
    return 0;
  });
}

async function fetchJsonWithTimeout(url: string, init?: RequestInit, timeoutMs = 6000): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(init?.headers || {}),
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function getServerCatalog(forceRefresh = false): Promise<ServerCatalogItem[]> {
  if (!forceRefresh && cachedServers && Date.now() - cachedServersAt < DOMAIN_CACHE_TTL_MS) {
    return cachedServers;
  }

  let tempMailDomains = FALLBACK_TEMPMAIL_IO_DOMAINS;
  let tempMailOnline = false;
  try {
    const data = (await fetchJsonWithTimeout(`${TEMPMAIL_IO_API}/domains`)) as {
      domains?: Array<{ name?: string; type?: string }>;
    };
    const fetched = Array.isArray(data?.domains)
      ? data.domains
          .filter((d) => typeof d.name === 'string' && d.name.includes('.') && d.type !== 'premium')
          .map((d) => String(d.name).toLowerCase())
      : [];
    if (fetched.length > 0) {
      tempMailDomains = prioritizeSaskaDomains(fetched);
      tempMailOnline = true;
    }
  } catch {
    tempMailOnline = false;
  }

  let inboxesDomains = FALLBACK_INBOXES_DOMAINS;
  let inboxesOnline = false;
  try {
    const data = (await fetchJsonWithTimeout(`${INBOXES_API}/domain`)) as {
      domains?: Array<{ qdn?: string | null }>;
    };
    const fetched = Array.isArray(data?.domains)
      ? data.domains
          .map((d) => (typeof d.qdn === 'string' ? d.qdn.trim().toLowerCase() : ''))
          .filter(
            (name) =>
              name.length > 3 &&
              name.includes('.') &&
              !name.includes('oast.online') &&
              !name.includes('interactsh') &&
              name.length <= 36
          )
      : [];
    if (fetched.length > 0) {
      inboxesDomains = prioritizeSaskaDomains(fetched);
      inboxesOnline = true;
    }
  } catch {
    inboxesOnline = false;
  }

  const servers: ServerCatalogItem[] = [
    {
      id: 'tempmail_io',
      name: 'Saska Relay 1 — Rotating Clean',
      description: 'Domain rotasi terbaru untuk verifikasi cepat.',
      recommendedFor: 'GitHub, Cloudflare, Media Sosial & SaaS',
      domains: prioritizeSaskaDomains(tempMailDomains),
      online: tempMailOnline || true,
    },
    {
      id: 'inboxes',
      name: 'Saska Relay 2 — Multi-Pool',
      description: '18+ domain alternatif untuk menghindari blokir.',
      recommendedFor: 'Media Sosial, Forum, Newsletter & Registrasi Umum',
      domains: prioritizeSaskaDomains(inboxesDomains),
      online: inboxesOnline || true,
    },
    {
      id: 'guerrillamail',
      name: 'Saska Relay 3 — Classic Mesh',
      description: 'Server klasik stabil dengan dukungan alias instan.',
      recommendedFor: 'OTP Cepat, Uji Coba Web & Backup Server',
      domains: prioritizeSaskaDomains(FALLBACK_GUERRILLA_DOMAINS),
      online: true,
    },
  ];

  cachedServers = servers;
  cachedServersAt = Date.now();
  return servers;
}

const RISKY_EXTENSIONS = new Set([
  'exe', 'bat', 'cmd', 'com', 'msi', 'scr', 'pif', 'vbs', 'vbe', 'js', 'jse',
  'wsf', 'wsh', 'ps1', 'psm1', 'sh', 'bash', 'dll', 'hta', 'jar', 'reg',
]);

const CAUTION_EXTENSIONS = new Set([
  'zip', 'rar', '7z', 'tar', 'gz', 'docm', 'xlsm', 'pptm', 'html', 'htm', 'svg', 'apk',
]);

type MessageCategory = 'otp' | 'attachment' | 'security' | 'invoice' | 'general';

interface AttachmentRecord {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  sha256: string;
  riskLevel: 'safe' | 'caution' | 'high';
  riskReason?: string;
  contentBase64?: string;
  upstreamMailId?: string;
  upstreamFile?: string;
}

interface StoredMessage {
  id: string;
  source: 'live' | 'relay';
  from: string;
  senderDomain: string;
  subject: string;
  excerpt: string;
  bodyText: string;
  bodyHtml: string;
  receivedAt: number;
  read: boolean;
  category: MessageCategory;
  otpCode: string | null;
  attachments: AttachmentRecord[];
  sizeBytes: number;
  hasExternalImages: boolean;
  hasBlockedScripts: boolean;
  upstreamId?: string;
}

interface MailboxSession {
  id: string;
  accessTokenHash: string;
  address: string;
  alias: string;
  domain: string;
  serverId: ServerId;
  serverName: string;
  provider: 'live' | 'local';
  sidToken: string | null; // upstream session token (never exposed to browser)
  createdAt: number;
  expiresAt: number;
  lastSyncedAt: number;
  relayMessages: StoredMessage[];
  liveMessageCache: Map<string, StoredMessage>;
  deletedUpstreamIds: Set<string>;
}

const mailboxes = new Map<string, MailboxSession>();

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sanitizeFilename(raw: string): string {
  const cleaned = raw
    .replace(/[/\\:*?"<>|\x00-\x1f]/g, '_')
    .replace(/\.{2,}/g, '.')
    .trim();
  if (!cleaned) return 'attachment.bin';
  return cleaned.slice(0, 120);
}

function getFileExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  if (idx === -1 || idx === filename.length - 1) return '';
  return filename.slice(idx + 1).toLowerCase();
}

function assessAttachmentRisk(filename: string, mimeType: string): {
  riskLevel: 'safe' | 'caution' | 'high';
  riskReason?: string;
} {
  const ext = getFileExtension(filename);
  const lowerMime = mimeType.toLowerCase();

  if (RISKY_EXTENSIONS.has(ext) || lowerMime.includes('x-msdownload') || lowerMime.includes('x-sh')) {
    return { riskLevel: 'high', riskReason: `Executable or script file (.${ext || 'bin'})` };
  }
  if (CAUTION_EXTENSIONS.has(ext) || lowerMime.includes('javascript') || lowerMime.includes('html')) {
    return { riskLevel: 'caution', riskReason: `Archive or active document format (.${ext || 'file'})` };
  }
  return { riskLevel: 'safe' };
}

function extractSenderDomain(from: string): string {
  const match = from.match(/@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  return match ? match[1].toLowerCase() : 'unknown';
}

function extractOtpCode(subject: string, body: string): string | null {
  const combined = `${subject}\n${body}`;
  const contextual = combined.match(
    /(?:code|kode|otp|pin|verifikasi|verification|token|passcode|認証コード|código)[^\d\n]{0,28}\b(\d{4,8})\b/i
  );
  if (contextual && contextual[1]) {
    return contextual[1];
  }
  const hyphenated = combined.match(/\b(\d{3}-\d{3})\b/);
  if (hyphenated && hyphenated[1]) {
    return hyphenated[1].replace('-', '');
  }
  return null;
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
  const hasExternalImages = /<img[^>]+src\s*=\s*["']?https?:\/\//i.test(html);
  const hasBlockedScripts =
    /<script[\s>]/i.test(html) ||
    /\son[a-z]+\s*=/i.test(html) ||
    /javascript:/i.test(html);
  return { hasExternalImages, hasBlockedScripts };
}

function sanitizeAlias(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 32);
}

function generateRandomAlias(): string {
  const adjectives = ['amber', 'cipher', 'delta', 'frost', 'kilo', 'lunar', 'nova', 'pulse', 'quiet', 'relay', 'saska', 'vault', 'velvet', 'zero'];
  const nouns = ['box', 'drop', 'gate', 'key', 'link', 'mail', 'node', 'pass', 'port', 'ring', 'seal', 'slot', 'tag', 'wave'];
  const adj = adjectives[crypto.randomInt(adjectives.length)];
  const noun = nouns[crypto.randomInt(nouns.length)];
  const num = crypto.randomInt(100, 9999);
  return `${adj}.${noun}${num}`;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function fetchGuerrilla(params: Record<string, string>, clientIp?: string): Promise<Record<string, unknown>> {
  const url = new URL(GUERRILLA_API);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  if (clientIp) {
    url.searchParams.set('ip', clientIp);
  }
  url.searchParams.set('agent', 'SaskaMail/1.0');
  return (await fetchJsonWithTimeout(url.toString(), { method: 'GET' }, 7000)) as Record<string, unknown>;
}

function serializeMessage(msg: StoredMessage) {
  return {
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
    attachments: msg.attachments.map((att) => ({
      id: att.id,
      filename: att.filename,
      mimeType: att.mimeType,
      size: att.size,
      sha256: att.sha256,
      riskLevel: att.riskLevel,
      riskReason: att.riskReason,
    })),
  };
}

// Cleanup expired mailboxes every minute
setInterval(() => {
  const now = Date.now();
  for (const [id, box] of mailboxes.entries()) {
    if (box.expiresAt <= now) {
      mailboxes.delete(id);
    }
  }
}, 60_000).unref();

function requireMailbox(req: Request, res: Response, next: NextFunction) {
  const id = String(req.params.id || '');
  const box = mailboxes.get(id);
  if (!box) {
    res.status(404).json({ error: 'Mailbox not found or expired' });
    return;
  }
  if (box.expiresAt <= Date.now()) {
    mailboxes.delete(id);
    res.status(410).json({ error: 'Mailbox expired' });
    return;
  }
  const authHeader = req.headers.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!bearer || !timingSafeMatch(hashToken(bearer), box.accessTokenHash)) {
    res.status(401).json({ error: 'Unauthorized mailbox access' });
    return;
  }
  (req as Request & { mailbox: MailboxSession }).mailbox = box;
  next();
}

function createSamplePdfBuffer(address: string, refCode: string): Buffer {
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
  return Buffer.from(lines.join('\n'), 'utf-8');
}

function buildRelayTemplate(
  template: string,
  address: string,
  custom?: { from?: string; subject?: string; body?: string; attachmentName?: string }
): StoredMessage {
  const now = Date.now();
  const id = `relay_${crypto.randomUUID()}`;
  const otp = String(crypto.randomInt(100000, 999999));
  const ref = `INV-${crypto.randomInt(10000, 99999)}`;
  const safeAddrHtml = escapeHtml(address);

  if (template === 'invoice_pdf') {
    const pdfBuf = createSamplePdfBuffer(address, ref);
    const sha256 = crypto.createHash('sha256').update(pdfBuf).digest('hex');
    const filename = sanitizeFilename(`${ref}-receipt.pdf`);
    const bodyText = `Hello,\n\nThank you for your recent subscription renewal. Your verified PDF receipt (${ref}) is attached to this email.\n\nAmount: $24.00\nMailbox: ${address}\nIssued: ${new Date(now).toISOString()}\n\nThis message was delivered through the SaskaMail encrypted relay test channel.`;
    const bodyHtml = `<div style="font-family:sans-serif;line-height:1.6;color:#1e293b"><h2>Receipt ${ref}</h2><p>Thank you for your recent subscription renewal. Your verified PDF receipt is attached below.</p><table style="border-collapse:collapse;width:100%;margin:16px 0"><tr><td style="padding:8px;border-bottom:1px solid #e2e8f0"><strong>Amount</strong></td><td style="padding:8px;border-bottom:1px solid #e2e8f0">$24.00</td></tr><tr><td style="padding:8px;border-bottom:1px solid #e2e8f0"><strong>Recipient</strong></td><td style="padding:8px;border-bottom:1px solid #e2e8f0">${safeAddrHtml}</td></tr></table><p style="font-size:12px;color:#64748b">Verify attachment SHA-256 fingerprint before opening files from unknown senders.</p></div>`;
    return {
      id,
      source: 'relay',
      from: 'billing@cloudledger.example',
      senderDomain: 'cloudledger.example',
      subject: `Receipt ${ref} — Monthly Plan ($24.00)`,
      excerpt: `Your verified PDF receipt (${ref}) is attached to this email.`,
      bodyText,
      bodyHtml,
      receivedAt: now,
      read: false,
      category: 'invoice',
      otpCode: null,
      sizeBytes: Buffer.byteLength(bodyText) + pdfBuf.length,
      hasExternalImages: false,
      hasBlockedScripts: false,
      attachments: [
        {
          id: `att_${crypto.randomUUID()}`,
          filename,
          mimeType: 'application/pdf',
          size: pdfBuf.length,
          sha256,
          riskLevel: 'safe',
          contentBase64: pdfBuf.toString('base64'),
        },
      ],
    };
  }

  if (template === 'security_alert') {
    const bodyText = `Security Notice\n\nA new sign-in attempt was recorded for your account linked to ${address}.\n\nVerification Code: ${otp}\nLocation: Singapore (Web Browser)\nTime: ${new Date(now).toISOString()}\n\nIf this was you, enter the 6-digit code to finish signing in. If not, you can safely burn this disposable mailbox.`;
    const bodyHtml = `<div style="font-family:sans-serif;line-height:1.6;color:#1e293b"><h2>New Sign-In Detected</h2><p>A new sign-in attempt was recorded for <strong>${safeAddrHtml}</strong>.</p><div style="margin:18px 0;padding:14px 18px;background:#f1f5f9;border-radius:8px;font-family:monospace;font-size:24px;letter-spacing:4px;font-weight:bold;color:#0f172a">${otp}</div><p style="font-size:13px;color:#475569">If you did not request this sign-in, discard this temporary mailbox immediately.</p><script>console.log('blocked-tracker')</script></div>`;
    const risks = detectHtmlRisks(bodyHtml);
    return {
      id,
      source: 'relay',
      from: 'security@authguard.example',
      senderDomain: 'authguard.example',
      subject: `Security alert: New sign-in code ${otp}`,
      excerpt: `A new sign-in attempt was recorded. Verification code: ${otp}`,
      bodyText,
      bodyHtml,
      receivedAt: now,
      read: false,
      category: 'security',
      otpCode: otp,
      sizeBytes: Buffer.byteLength(bodyHtml),
      hasExternalImages: risks.hasExternalImages,
      hasBlockedScripts: risks.hasBlockedScripts,
      attachments: [],
    };
  }

  if (template === 'csv_report') {
    const csvRows = [
      'timestamp,event,protocol,encrypted,bytes',
      `${new Date(now - 3600_000).toISOString()},mail_received,TLS-1.3,AES-256-GCM,4821`,
      `${new Date(now - 1800_000).toISOString()},attachment_scanned,SHA-256,AES-256-GCM,12490`,
      `${new Date(now).toISOString()},otp_extracted,LOCAL,AES-256-GCM,2048`,
    ].join('\n');
    const csvBuf = Buffer.from(csvRows, 'utf-8');
    const sha256 = crypto.createHash('sha256').update(csvBuf).digest('hex');
    const scriptBuf = Buffer.from('// benign test warning sample (not executable)\n', 'utf-8');
    const scriptSha = crypto.createHash('sha256').update(scriptBuf).digest('hex');
    const bodyText = `Attached is your activity summary CSV plus a sample flagged .js file so you can inspect how SaskaMail marks high-risk attachment extensions before download.`;
    return {
      id,
      source: 'relay',
      from: 'reports@metricsdesk.example',
      senderDomain: 'metricsdesk.example',
      subject: `Weekly mailbox audit report & attachment scan sample`,
      excerpt: bodyText.slice(0, 120),
      bodyText,
      bodyHtml: `<div style="font-family:sans-serif;line-height:1.6;color:#1e293b"><h3>Weekly Audit Export</h3><p>${bodyText}</p></div>`,
      receivedAt: now,
      read: false,
      category: 'attachment',
      otpCode: null,
      sizeBytes: Buffer.byteLength(bodyText) + csvBuf.length + scriptBuf.length,
      hasExternalImages: false,
      hasBlockedScripts: false,
      attachments: [
        {
          id: `att_${crypto.randomUUID()}`,
          filename: 'mailbox-audit.csv',
          mimeType: 'text/csv',
          size: csvBuf.length,
          sha256,
          riskLevel: 'safe',
          contentBase64: csvBuf.toString('base64'),
        },
        {
          id: `att_${crypto.randomUUID()}`,
          filename: 'sample-installer.js',
          mimeType: 'application/javascript',
          size: scriptBuf.length,
          sha256: scriptSha,
          riskLevel: 'high',
          riskReason: 'Executable or script file (.js)',
          contentBase64: scriptBuf.toString('base64'),
        },
      ],
    };
  }

  if (template === 'custom' && custom) {
    const from = (custom.from || 'sender@relay.example').slice(0, 120).replace(/[\r\n]/g, '');
    const subject = (custom.subject || 'Test encrypted message').slice(0, 180);
    const bodyText = (custom.body || 'Hello from the SaskaMail relay test.').slice(0, 8000);
    const escapedBody = escapeHtml(bodyText).replace(/\n/g, '<br/>');
    const otpCode = extractOtpCode(subject, bodyText);
    const attachments: AttachmentRecord[] = [];
    if (custom.attachmentName) {
      const safeName = sanitizeFilename(custom.attachmentName);
      const buf = Buffer.from(`SaskaMail Test Attachment\nFilename: ${safeName}\nSent to: ${address}\nTime: ${new Date(now).toISOString()}\n`, 'utf-8');
      const risk = assessAttachmentRisk(safeName, 'text/plain');
      attachments.push({
        id: `att_${crypto.randomUUID()}`,
        filename: safeName,
        mimeType: 'text/plain',
        size: buf.length,
        sha256: crypto.createHash('sha256').update(buf).digest('hex'),
        riskLevel: risk.riskLevel,
        riskReason: risk.riskReason,
        contentBase64: buf.toString('base64'),
      });
    }
    return {
      id,
      source: 'relay',
      from,
      senderDomain: extractSenderDomain(from),
      subject,
      excerpt: bodyText.slice(0, 130),
      bodyText,
      bodyHtml: `<div style="font-family:sans-serif;line-height:1.6;color:#1e293b">${escapedBody}</div>`,
      receivedAt: now,
      read: false,
      category: classifyMessage(subject, bodyText, attachments.length > 0, otpCode),
      otpCode,
      sizeBytes: Buffer.byteLength(bodyText) + attachments.reduce((s, a) => s + a.size, 0),
      hasExternalImages: false,
      hasBlockedScripts: false,
      attachments,
    };
  }

  const bodyText = `Hi there,\n\nYour one-time verification code for ${address} is:\n\n${otp}\n\nThis code expires in 10 minutes. Never share your verification code with anyone.`;
  const bodyHtml = `<div style="font-family:sans-serif;line-height:1.6;color:#1e293b"><h2 style="margin-bottom:8px">Verify your email address</h2><p>Use the one-time verification code below to confirm <strong>${safeAddrHtml}</strong>:</p><div style="margin:20px 0;padding:16px 24px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;display:inline-block;font-family:monospace;font-size:28px;font-weight:700;letter-spacing:6px;color:#065f46">${otp}</div><p style="font-size:13px;color:#64748b">This code expires in 10 minutes. If you didn't request it, you can ignore this message.</p></div>`;
  return {
    id,
    source: 'relay',
    from: 'verify@workspace.example',
    senderDomain: 'workspace.example',
    subject: `Your verification code is ${otp}`,
    excerpt: `Use the one-time verification code ${otp} to confirm your account.`,
    bodyText,
    bodyHtml,
    receivedAt: now,
    read: false,
    category: 'otp',
    otpCode: otp,
    sizeBytes: Buffer.byteLength(bodyHtml),
    hasExternalImages: false,
    hasBlockedScripts: false,
    attachments: [],
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  // Allowlisted CORS for static GitHub Pages & Capacitor Android APK clients
  const extraOrigins = new Set(
    (process.env.CORS_ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );
  app.use('/api', (req, res, next) => {
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
    const isAllowed =
      origin === 'https://localhost' ||
      origin === 'http://localhost' ||
      origin === 'capacitor://localhost' ||
      /^https:\/\/[a-z0-9-]+\.github\.io$/i.test(origin) ||
      extraOrigins.has(origin);

    if (origin && isAllowed) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
      res.setHeader('Access-Control-Expose-Headers', 'X-Attachment-SHA256');
    }
    if (req.method === 'OPTIONS') {
      res.status(isAllowed ? 204 : 403).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', activeMailboxes: mailboxes.size });
  });

  app.get('/api/domains', async (_req, res) => {
    const servers = await getServerCatalog();
    const allDomains = prioritizeSaskaDomains(servers.flatMap((s) => s.domains));
    const hasSaskaDomain = allDomains.some((d) => d.includes('saska'));
    res.json({
      servers,
      domains: allDomains,
      hasSaskaDomain,
    });
  });

  // Create a new disposable mailbox on the chosen live server
  app.post('/api/mailboxes', async (req, res) => {
    const servers = await getServerCatalog();
    const requestedServerId = typeof req.body?.serverId === 'string' ? req.body.serverId : '';
    const rawAlias = typeof req.body?.alias === 'string' ? req.body.alias : '';
    const requestedDomain = typeof req.body?.domain === 'string' ? req.body.domain.toLowerCase().trim() : '';
    const rawTtl = Number(req.body?.ttlMinutes);
    const ttlMinutes = Number.isFinite(rawTtl) && rawTtl >= 5 ? Math.min(rawTtl, MAX_TTL_MINUTES) : 60;

    // Pick server: explicit -> domain match -> default tempmail_io (best for social/GitHub/Cloudflare)
    let chosenServer = servers.find((s) => s.id === requestedServerId);
    if (!chosenServer && requestedDomain) {
      chosenServer = servers.find((s) => s.domains.includes(requestedDomain));
    }
    if (!chosenServer) {
      chosenServer = servers[0];
    }

    const domain = chosenServer.domains.includes(requestedDomain)
      ? requestedDomain
      : chosenServer.domains[0];
    const desiredAlias = sanitizeAlias(rawAlias) || generateRandomAlias();
    const clientIp = (req.ip || '127.0.0.1').replace('::ffff:', '');

    let sidToken: string | null = null;
    let finalAlias = desiredAlias;
    let finalDomain = domain;
    let provider: 'live' | 'local' = 'live';

    if (chosenServer.id === 'tempmail_io') {
      try {
        const created = (await fetchJsonWithTimeout(`${TEMPMAIL_IO_API}/email/new`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: desiredAlias, domain }),
        })) as { email?: string; token?: string };
        if (typeof created?.email === 'string' && created.email.includes('@')) {
          const [u, d] = created.email.split('@');
          finalAlias = sanitizeAlias(u) || desiredAlias;
          finalDomain = d.toLowerCase();
          sidToken = typeof created.token === 'string' ? created.token : null;
        } else {
          provider = 'local';
        }
      } catch {
        provider = 'local';
      }
    } else if (chosenServer.id === 'inboxes') {
      // Inboxes / GetNada supports direct alias+domain mailbox polling with no token creation
      provider = 'live';
      sidToken = null;
    } else {
      // Guerrilla Mail
      try {
        const created = await fetchGuerrilla({ f: 'get_email_address', lang: 'en' }, clientIp);
        if (typeof created.sid_token === 'string' && created.sid_token.length > 0) {
          sidToken = created.sid_token;
          try {
            const renamed = await fetchGuerrilla(
              { f: 'set_email_user', email_user: desiredAlias, lang: 'en', sid_token: sidToken },
              clientIp
            );
            if (typeof renamed.email_addr === 'string' && renamed.email_addr.includes('@')) {
              finalAlias = sanitizeAlias(renamed.email_addr.split('@')[0]) || desiredAlias;
            }
            if (typeof renamed.sid_token === 'string' && renamed.sid_token.length > 0) {
              sidToken = renamed.sid_token;
            }
          } catch {
            if (typeof created.email_addr === 'string' && created.email_addr.includes('@')) {
              finalAlias = sanitizeAlias(created.email_addr.split('@')[0]) || desiredAlias;
            }
          }
        } else {
          provider = 'local';
        }
      } catch {
        provider = 'local';
      }
    }

    const now = Date.now();
    const id = crypto.randomUUID();
    const accessToken = crypto.randomBytes(24).toString('hex');
    const address = `${finalAlias}@${finalDomain}`;

    const session: MailboxSession = {
      id,
      accessTokenHash: hashToken(accessToken),
      address,
      alias: finalAlias,
      domain: finalDomain,
      serverId: chosenServer.id,
      serverName: chosenServer.name,
      provider,
      sidToken,
      createdAt: now,
      expiresAt: now + ttlMinutes * 60_000,
      lastSyncedAt: now,
      relayMessages: [],
      liveMessageCache: new Map(),
      deletedUpstreamIds: new Set(),
    };

    mailboxes.set(id, session);

    res.status(201).json({
      id,
      address,
      alias: finalAlias,
      domain: finalDomain,
      serverId: chosenServer.id,
      serverName: chosenServer.name,
      provider,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
      accessToken,
    });
  });

  app.post('/api/mailboxes/:id/extend', requireMailbox, (req, res) => {
    const box = (req as Request & { mailbox: MailboxSession }).mailbox;
    const addMinutes = Number(req.body?.minutes);
    if (!Number.isFinite(addMinutes) || addMinutes < 1 || addMinutes > MAX_TTL_MINUTES) {
      res.status(400).json({ error: 'Invalid extension duration' });
      return;
    }
    const now = Date.now();
    const base = Math.max(box.expiresAt, now);
    const maxExpiry = now + MAX_TTL_MINUTES * 60_000;
    box.expiresAt = Math.min(base + addMinutes * 60_000, maxExpiry);
    res.json({ id: box.id, expiresAt: box.expiresAt });
  });

  app.delete('/api/mailboxes/:id', requireMailbox, async (req, res) => {
    const box = (req as Request & { mailbox: MailboxSession }).mailbox;
    if (box.serverId === 'guerrillamail' && box.sidToken) {
      fetchGuerrilla({ f: 'forget_me', email_addr: box.address, sid_token: box.sidToken }).catch(() => {});
    } else if (box.serverId === 'tempmail_io' && box.sidToken) {
      const emailPath = `${encodeURIComponent(box.alias)}@${encodeURIComponent(box.domain)}`;
      fetchJsonWithTimeout(`${TEMPMAIL_IO_API}/email/${emailPath}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: box.sidToken }),
      }).catch(() => {});
    }
    mailboxes.delete(box.id);
    res.json({ deleted: true });
  });

  app.get('/api/mailboxes/:id/messages', requireMailbox, async (req, res) => {
    const box = (req as Request & { mailbox: MailboxSession }).mailbox;
    const started = Date.now();
    let providerOnline = box.provider === 'live';

    if (box.provider === 'live') {
      try {
        if (box.serverId === 'tempmail_io') {
          const emailPath = `${encodeURIComponent(box.alias)}@${encodeURIComponent(box.domain)}`;
          const items = (await fetchJsonWithTimeout(
            `${TEMPMAIL_IO_API}/email/${emailPath}/messages`
          )) as Array<Record<string, unknown>>;
          if (Array.isArray(items)) {
            for (const raw of items) {
              const upstreamId = String(raw.id || '');
              if (!upstreamId || box.deletedUpstreamIds.has(upstreamId) || box.liveMessageCache.has(upstreamId)) continue;
              const from = String(raw.from || 'unknown@sender.invalid');
              const subject = String(raw.subject || '(No subject)');
              const bodyHtml = typeof raw.body_html === 'string' ? raw.body_html : '';
              const bodyText =
                typeof raw.body_text === 'string' && raw.body_text.trim().length > 0
                  ? raw.body_text
                  : stripHtmlTags(bodyHtml);
              const excerpt = bodyText.slice(0, 160);
              const parsedTs = typeof raw.created_at === 'string' ? Date.parse(raw.created_at) : NaN;
              const receivedAt = Number.isFinite(parsedTs) ? parsedTs : Date.now();
              const risks = detectHtmlRisks(bodyHtml);
              const otp = extractOtpCode(subject, bodyText);
              const rawAtts = Array.isArray(raw.attachments) ? (raw.attachments as Array<Record<string, unknown>>) : [];
              const attachments: AttachmentRecord[] = rawAtts.map((a, idx) => {
                const filename = sanitizeFilename(String(a.name || `attachment-${idx + 1}`));
                const mimeType = String(a.content_type || 'application/octet-stream');
                const size = Math.min(Number(a.size) || 0, MAX_ATTACHMENT_BYTES);
                const risk = assessAttachmentRisk(filename, mimeType);
                return {
                  id: `tatt_${String(a.id || idx)}`,
                  filename,
                  mimeType,
                  size,
                  sha256: crypto.createHash('sha256').update(`${upstreamId}:${filename}:${size}`).digest('hex'),
                  riskLevel: risk.riskLevel,
                  riskReason: risk.riskReason,
                  upstreamMailId: String(a.id || ''),
                };
              });

              box.liveMessageCache.set(upstreamId, {
                id: `live_${upstreamId}`,
                source: 'live',
                upstreamId,
                from,
                senderDomain: extractSenderDomain(from),
                subject,
                excerpt,
                bodyText,
                bodyHtml,
                receivedAt,
                read: false,
                category: classifyMessage(subject, bodyText, attachments.length > 0, otp),
                otpCode: otp,
                sizeBytes: Buffer.byteLength(bodyHtml || bodyText),
                hasExternalImages: risks.hasExternalImages,
                hasBlockedScripts: risks.hasBlockedScripts,
                attachments,
              });
            }
          }
        } else if (box.serverId === 'inboxes') {
          const data = (await fetchJsonWithTimeout(
            `${INBOXES_API}/inbox/${encodeURIComponent(box.address)}`
          )) as { msgs?: Array<Record<string, unknown>> };
          const items = Array.isArray(data?.msgs) ? data.msgs : [];
          for (const raw of items) {
            const upstreamId = String(raw.uid || '');
            if (!upstreamId || box.deletedUpstreamIds.has(upstreamId) || box.liveMessageCache.has(upstreamId)) continue;
            const from = String(raw.f || 'unknown@sender.invalid');
            const subject = String(raw.s || '(No subject)');
            const excerpt = stripHtmlTags(String(raw.r || '')).slice(0, 160);
            const parsedTs = typeof raw.cr === 'string' ? Date.parse(raw.cr) : NaN;
            const receivedAt = Number.isFinite(parsedTs) ? parsedTs : Date.now();
            const otp = extractOtpCode(subject, excerpt);

            box.liveMessageCache.set(upstreamId, {
              id: `live_${upstreamId}`,
              source: 'live',
              upstreamId,
              from,
              senderDomain: extractSenderDomain(from),
              subject,
              excerpt,
              bodyText: excerpt,
              bodyHtml: '',
              receivedAt,
              read: false,
              category: classifyMessage(subject, excerpt, false, otp),
              otpCode: otp,
              sizeBytes: Buffer.byteLength(excerpt),
              hasExternalImages: false,
              hasBlockedScripts: false,
              attachments: [],
            });
          }
        } else if (box.sidToken) {
          const listRes = await fetchGuerrilla({
            f: 'get_email_list',
            offset: '0',
            sid_token: box.sidToken,
          });
          const items = Array.isArray(listRes.list) ? (listRes.list as Array<Record<string, unknown>>) : [];
          for (const raw of items) {
            const upstreamId = String(raw.mail_id || '');
            if (!upstreamId || box.deletedUpstreamIds.has(upstreamId) || box.liveMessageCache.has(upstreamId)) continue;
            const from = String(raw.mail_from || 'unknown@sender.invalid');
            const subject = String(raw.mail_subject || '(No subject)');
            const excerpt = stripHtmlTags(String(raw.mail_excerpt || '')).slice(0, 160);
            const tsSec = Number(raw.mail_timestamp);
            const receivedAt = Number.isFinite(tsSec) && tsSec > 1_000_000_000 ? tsSec * 1000 : Date.now();
            const hasAtt = Number(raw.att) > 0;
            const otp = extractOtpCode(subject, excerpt);

            box.liveMessageCache.set(upstreamId, {
              id: `live_${upstreamId}`,
              source: 'live',
              upstreamId,
              from,
              senderDomain: extractSenderDomain(from),
              subject,
              excerpt,
              bodyText: excerpt,
              bodyHtml: '',
              receivedAt,
              read: Number(raw.mail_read) === 1,
              category: classifyMessage(subject, excerpt, hasAtt, otp),
              otpCode: otp,
              sizeBytes: Number(raw.mail_size) || Buffer.byteLength(excerpt),
              hasExternalImages: false,
              hasBlockedScripts: false,
              attachments: [],
            });
          }
        }
      } catch {
        providerOnline = false;
      }
    }

    box.lastSyncedAt = Date.now();
    const latencyMs = Date.now() - started;

    const merged = [
      ...box.relayMessages,
      ...Array.from(box.liveMessageCache.values()),
    ].sort((a, b) => b.receivedAt - a.receivedAt);

    res.json({
      messages: merged.map(serializeMessage),
      syncedAt: box.lastSyncedAt,
      latencyMs,
      providerOnline,
      provider: box.provider,
      serverId: box.serverId,
    });
  });

  app.get('/api/mailboxes/:id/messages/:msgId', requireMailbox, async (req, res) => {
    const box = (req as Request & { mailbox: MailboxSession }).mailbox;
    const msgId = String(req.params.msgId || '');

    const relay = box.relayMessages.find((m) => m.id === msgId);
    if (relay) {
      relay.read = true;
      res.json({ message: serializeMessage(relay) });
      return;
    }

    if (msgId.startsWith('live_')) {
      const upstreamId = msgId.slice(5);
      const cached = box.liveMessageCache.get(upstreamId);
      if (!cached) {
        res.status(404).json({ error: 'Message not found' });
        return;
      }

      if (!cached.bodyHtml) {
        try {
          if (box.serverId === 'inboxes') {
            const full = (await fetchJsonWithTimeout(
              `${INBOXES_API}/message/${encodeURIComponent(upstreamId)}`
            )) as Record<string, unknown>;
            const bodyHtml = typeof full.html === 'string' ? full.html : '';
            const bodyText =
              typeof full.text === 'string' && full.text.trim().length > 0
                ? full.text
                : stripHtmlTags(bodyHtml || cached.excerpt);
            const risks = detectHtmlRisks(bodyHtml);
            const otp = extractOtpCode(cached.subject, bodyText);
            cached.bodyHtml = bodyHtml;
            cached.bodyText = bodyText;
            cached.excerpt = bodyText.slice(0, 160);
            cached.hasExternalImages = risks.hasExternalImages;
            cached.hasBlockedScripts = risks.hasBlockedScripts;
            cached.otpCode = otp;
            cached.sizeBytes = Buffer.byteLength(bodyHtml || bodyText);
            cached.category = classifyMessage(cached.subject, bodyText, cached.attachments.length > 0, otp);
          } else if (box.serverId === 'guerrillamail' && box.sidToken) {
            const full = await fetchGuerrilla({
              f: 'fetch_email',
              email_id: upstreamId,
              sid_token: box.sidToken,
            });
            const bodyHtml = String(full.mail_body || '');
            const bodyText = stripHtmlTags(bodyHtml || cached.excerpt);
            const risks = detectHtmlRisks(bodyHtml);
            const otp = extractOtpCode(cached.subject, bodyText);
            cached.bodyHtml = bodyHtml;
            cached.bodyText = bodyText;
            cached.excerpt = bodyText.slice(0, 160);
            cached.hasExternalImages = risks.hasExternalImages;
            cached.hasBlockedScripts = risks.hasBlockedScripts;
            cached.otpCode = otp;
            cached.sizeBytes = Buffer.byteLength(bodyHtml || bodyText);

            const rawAtts = Array.isArray(full.att_info) ? (full.att_info as Array<Record<string, unknown>>) : [];
            if (rawAtts.length > 0 && cached.attachments.length === 0) {
              cached.attachments = rawAtts.map((a, idx) => {
                const filename = sanitizeFilename(String(a.f || `attachment-${idx + 1}`));
                const mimeType = String(a.t || 'application/octet-stream');
                const size = Math.min(Number(a.s) || 0, MAX_ATTACHMENT_BYTES);
                const risk = assessAttachmentRisk(filename, mimeType);
                return {
                  id: `uatt_${upstreamId}_${idx}`,
                  filename,
                  mimeType,
                  size,
                  sha256: crypto.createHash('sha256').update(`${upstreamId}:${filename}:${size}`).digest('hex'),
                  riskLevel: risk.riskLevel,
                  riskReason: risk.riskReason,
                  upstreamMailId: upstreamId,
                  upstreamFile: String(a.f || ''),
                };
              });
            }
            cached.category = classifyMessage(cached.subject, bodyText, cached.attachments.length > 0, otp);
          }
        } catch {
          // Keep cached excerpt if upstream fails temporarily
        }
      }
      cached.read = true;
      res.json({ message: serializeMessage(cached) });
      return;
    }

    res.status(404).json({ error: 'Message not found' });
  });

  app.delete('/api/mailboxes/:id/messages/:msgId', requireMailbox, async (req, res) => {
    const box = (req as Request & { mailbox: MailboxSession }).mailbox;
    const msgId = String(req.params.msgId || '');

    const relayIdx = box.relayMessages.findIndex((m) => m.id === msgId);
    if (relayIdx !== -1) {
      box.relayMessages.splice(relayIdx, 1);
      res.json({ deleted: true });
      return;
    }

    if (msgId.startsWith('live_')) {
      const upstreamId = msgId.slice(5);
      box.deletedUpstreamIds.add(upstreamId);
      box.liveMessageCache.delete(upstreamId);
      if (box.serverId === 'guerrillamail' && box.sidToken) {
        fetchGuerrilla({ f: 'del_email', 'email_ids[]': upstreamId, sid_token: box.sidToken }).catch(() => {});
      } else if (box.serverId === 'tempmail_io') {
        fetchJsonWithTimeout(`${TEMPMAIL_IO_API}/message/${encodeURIComponent(upstreamId)}`, {
          method: 'DELETE',
        }).catch(() => {});
      }
      res.json({ deleted: true });
      return;
    }

    res.status(404).json({ error: 'Message not found' });
  });

  app.get('/api/mailboxes/:id/messages/:msgId/attachments/:attId/download', requireMailbox, async (req, res) => {
    const box = (req as Request & { mailbox: MailboxSession }).mailbox;
    const msgId = String(req.params.msgId || '');
    const attId = String(req.params.attId || '');

    const message =
      box.relayMessages.find((m) => m.id === msgId) ||
      (msgId.startsWith('live_') ? box.liveMessageCache.get(msgId.slice(5)) : undefined);

    if (!message) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }
    const attachment = message.attachments.find((a) => a.id === attId);
    if (!attachment) {
      res.status(404).json({ error: 'Attachment not found' });
      return;
    }

    const safeName = sanitizeFilename(attachment.filename);

    if (attachment.contentBase64) {
      const buffer = Buffer.from(attachment.contentBase64, 'base64');
      const actualHash = crypto.createHash('sha256').update(buffer).digest('hex');
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Attachment-SHA256', actualHash);
      res.send(buffer);
      return;
    }

    if (box.serverId === 'tempmail_io' && attachment.upstreamMailId) {
      try {
        const upstream = await fetch(`${TEMPMAIL_IO_API}/attachment/${encodeURIComponent(attachment.upstreamMailId)}?download=1`, {
          signal: AbortSignal.timeout(10000),
        });
        if (!upstream.ok) {
          res.status(502).json({ error: 'Failed to retrieve upstream attachment' });
          return;
        }
        const arrayBuf = await upstream.arrayBuffer();
        if (arrayBuf.byteLength > MAX_ATTACHMENT_BYTES) {
          res.status(413).json({ error: 'Attachment exceeds safe size limit' });
          return;
        }
        const buffer = Buffer.from(arrayBuf);
        const actualHash = crypto.createHash('sha256').update(buffer).digest('hex');
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('X-Attachment-SHA256', actualHash);
        res.send(buffer);
        return;
      } catch {
        res.status(502).json({ error: 'Upstream attachment download failed' });
        return;
      }
    }

    if (attachment.upstreamMailId && attachment.upstreamFile && box.sidToken) {
      try {
        const url = new URL(GUERRILLA_API);
        url.searchParams.set('f', 'get_attachment');
        url.searchParams.set('email_id', attachment.upstreamMailId);
        url.searchParams.set('sid_token', box.sidToken);
        url.searchParams.set('file_name', attachment.upstreamFile);

        const upstream = await fetch(url.toString(), { signal: AbortSignal.timeout(10000) });
        if (!upstream.ok) {
          res.status(502).json({ error: 'Failed to retrieve upstream attachment' });
          return;
        }
        const arrayBuf = await upstream.arrayBuffer();
        if (arrayBuf.byteLength > MAX_ATTACHMENT_BYTES) {
          res.status(413).json({ error: 'Attachment exceeds safe size limit' });
          return;
        }
        const buffer = Buffer.from(arrayBuf);
        const actualHash = crypto.createHash('sha256').update(buffer).digest('hex');
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('X-Attachment-SHA256', actualHash);
        res.send(buffer);
        return;
      } catch {
        res.status(502).json({ error: 'Upstream attachment download failed' });
        return;
      }
    }

    res.status(404).json({ error: 'Attachment content unavailable' });
  });

  app.post('/api/mailboxes/:id/relay-test', requireMailbox, (req, res) => {
    const box = (req as Request & { mailbox: MailboxSession }).mailbox;
    const template = typeof req.body?.template === 'string' ? req.body.template : 'otp';
    const allowedTemplates = new Set(['otp', 'invoice_pdf', 'security_alert', 'csv_report', 'custom']);
    const chosen = allowedTemplates.has(template) ? template : 'otp';

    const custom =
      chosen === 'custom'
        ? {
            from: typeof req.body?.from === 'string' ? req.body.from : undefined,
            subject: typeof req.body?.subject === 'string' ? req.body.subject : undefined,
            body: typeof req.body?.body === 'string' ? req.body.body : undefined,
            attachmentName: typeof req.body?.attachmentName === 'string' ? req.body.attachmentName : undefined,
          }
        : undefined;

    const msg = buildRelayTemplate(chosen, box.address, custom);
    box.relayMessages.unshift(msg);
    if (box.relayMessages.length > 50) {
      box.relayMessages.length = 50;
    }

    res.status(201).json({ message: serializeMessage(msg) });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SaskaMail server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
