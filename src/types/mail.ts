export type LocaleCode = 'id' | 'en' | 'ja' | 'es';

export type ServerId = 'tempmail_io' | 'inboxes' | 'guerrillamail';

export interface ServerInfo {
  id: ServerId;
  name: string;
  description: string;
  recommendedFor: string;
  domains: string[];
  online: boolean;
}

export type MessageCategory = 'otp' | 'attachment' | 'security' | 'invoice' | 'general';

export type AppView = 'inbox' | 'analytics' | 'security' | 'settings';

export type AttachmentRiskLevel = 'safe' | 'caution' | 'high';

export interface EmailAttachment {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  sha256: string;
  riskLevel: AttachmentRiskLevel;
  riskReason?: string;
}

export interface EncryptedEnvelope {
  algorithm: 'AES-256-GCM';
  iv: string; // base64
  ciphertext: string; // base64
  encryptedAt: number;
}

export interface MailMessage {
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
  sizeBytes: number;
  hasExternalImages: boolean;
  hasBlockedScripts: boolean;
  attachments: EmailAttachment[];
  encryptedEnvelope?: EncryptedEnvelope;
}

export interface Mailbox {
  id: string;
  address: string;
  alias: string;
  domain: string;
  serverId?: ServerId;
  serverName?: string;
  provider: 'live' | 'local';
  createdAt: number;
  expiresAt: number;
  accessToken: string;
  keyFingerprint: string;
  keyJwk: JsonWebKey;
  keyRotatedAt: number;
  extensionsCount: number;
  totalMinutesExtended: number;
  lastSyncedAt: number;
  lastLatencyMs: number;
  providerOnline: boolean;
}

export interface AnalyticsEvent {
  id: string;
  type: 'mailbox_created' | 'mailbox_extended' | 'mailbox_burned' | 'message_received' | 'attachment_downloaded' | 'otp_copied' | 'key_rotated';
  timestamp: number;
  mailboxDomain?: string;
  senderDomain?: string;
  category?: MessageCategory;
  bytes?: number;
  minutesAdded?: number;
  latencyMs?: number;
  riskLevel?: AttachmentRiskLevel;
}

export interface AppSettings {
  locale: LocaleCode;
  theme: 'dark' | 'light';
  pollIntervalSec: number;
  pushEnabled: boolean;
  soundEnabled: boolean;
  blockExternalImages: boolean;
  autoEncryptVault: boolean;
  defaultTtlMinutes: number;
}
