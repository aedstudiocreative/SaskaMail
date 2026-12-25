import React, { useMemo, useState } from 'react';
import DOMPurify from 'dompurify';
import {
  ArrowLeft,
  Trash2,
  Copy,
  Check,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Download,
  Lock,
  ImageOff,
  FileText,
  KeyRound,
} from 'lucide-react';
import type { EmailAttachment, LocaleCode, MailMessage } from '../types/mail';
import type { Translations } from '../lib/i18n';
import { formatBytes, formatDateTime, copyTextToClipboard } from '../lib/utils';
import { apiUrl } from '../lib/api';
import { downloadServerlessAttachment, isDirectMailboxToken } from '../lib/serverlessMail';

interface MessageReaderProps {
  message: MailMessage | null;
  mailboxAddress: string;
  mailboxId: string;
  accessToken: string;
  locale: LocaleCode;
  blockExternalImages: boolean;
  t: Translations;
  onBackMobile?: () => void;
  onDelete: (msgId: string) => void;
  onOtpCopied: (code: string) => void;
  onAttachmentDownloaded: (riskLevel: EmailAttachment['riskLevel'], bytes: number) => void;
}

type ViewMode = 'html' | 'text' | 'encrypted';

export function MessageReader({
  message,
  mailboxAddress,
  mailboxId,
  accessToken,
  locale,
  blockExternalImages,
  t,
  onBackMobile,
  onDelete,
  onOtpCopied,
  onAttachmentDownloaded,
}: MessageReaderProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('html');
  const [allowImagesOnce, setAllowImagesOnce] = useState(false);
  const [otpCopied, setOtpCopied] = useState(false);
  const [downloadStates, setDownloadStates] = useState<
    Record<string, 'idle' | 'verifying' | 'verified' | 'mismatch'>
  >({});
  const [confirmRiskyAtt, setConfirmRiskyAtt] = useState<EmailAttachment | null>(null);

  const sanitizedSrcDoc = useMemo(() => {
    if (!message || !message.bodyHtml) return '';
    const shouldBlock = blockExternalImages && !allowImagesOnce;

    const clean = DOMPurify.sanitize(message.bodyHtml, {
      USE_PROFILES: { html: true },
      FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'link', 'meta'],
      FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'formaction'],
    });

    const imgCsp = shouldBlock ? "img-src 'none' data:;" : 'img-src https: data:;';
    const cspMeta = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; ${imgCsp} style-src 'unsafe-inline'; font-src data:;" />`;
    return `<!doctype html><html><head><meta charset="utf-8" />${cspMeta}<style>body{margin:0;padding:18px;font-family:system-ui,-apple-system,sans-serif;font-size:14px;line-height:1.6;color:#1e293b;background:#ffffff;word-break:break-word;}img{max-width:100%;height:auto;}a{color:#059669;}pre{background:#f1f5f9;padding:12px;border-radius:8px;overflow:auto;}</style></head><body>${clean}</body></html>`;
  }, [message, blockExternalImages, allowImagesOnce]);

  if (!message) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-8 py-16 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-[#0B0F17] dark:text-slate-500">
          <Lock className="h-5 w-5" />
        </div>
        <p className="max-w-sm text-sm text-slate-600 dark:text-slate-400">
          {t.inbox.selectMessagePrompt}
        </p>
      </div>
    );
  }

  const handleCopyOtp = async () => {
    if (!message.otpCode) return;
    await copyTextToClipboard(message.otpCode);
    setOtpCopied(true);
    onOtpCopied(message.otpCode);
    setTimeout(() => setOtpCopied(false), 1800);
  };

  const executeSafeDownload = async (att: EmailAttachment) => {
    setConfirmRiskyAtt(null);
    setDownloadStates((prev) => ({ ...prev, [att.id]: 'verifying' }));
    try {
      let buffer: ArrayBuffer;
      let serverHash = '';

      if (isDirectMailboxToken(accessToken)) {
        const direct = await downloadServerlessAttachment(att.id);
        if (!direct) {
          setDownloadStates((prev) => ({ ...prev, [att.id]: 'mismatch' }));
          return;
        }
        buffer = direct.buffer;
        serverHash = att.sha256.toLowerCase();
      } else {
        const url = apiUrl(`/api/mailboxes/${encodeURIComponent(mailboxId)}/messages/${encodeURIComponent(message.id)}/attachments/${encodeURIComponent(att.id)}/download`);
        const res = await fetch(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });
        if (!res.ok) {
          setDownloadStates((prev) => ({ ...prev, [att.id]: 'mismatch' }));
          return;
        }
        serverHash = (res.headers.get('X-Attachment-SHA256') || '').toLowerCase();
        buffer = await res.arrayBuffer();
      }

      const digestBuf = await crypto.subtle.digest('SHA-256', buffer);
      const clientHash = Array.from(new Uint8Array(digestBuf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');

      const verified = !serverHash || clientHash === serverHash;
      if (!verified) {
        setDownloadStates((prev) => ({ ...prev, [att.id]: 'mismatch' }));
        return;
      }

      const blob = new Blob([buffer], { type: 'application/octet-stream' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = att.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

      setDownloadStates((prev) => ({ ...prev, [att.id]: 'verified' }));
      onAttachmentDownloaded(att.riskLevel, buffer.byteLength);
    } catch {
      setDownloadStates((prev) => ({ ...prev, [att.id]: 'mismatch' }));
    }
  };

  const handleDownloadClick = (att: EmailAttachment) => {
    if (att.riskLevel === 'high') {
      setConfirmRiskyAtt(att);
      return;
    }
    executeSafeDownload(att);
  };

  const hasHtml = Boolean(message.bodyHtml && message.bodyHtml.trim().length > 0);
  const activeMode: ViewMode = viewMode === 'html' && !hasHtml ? 'text' : viewMode;

  return (
    <div className="flex h-full min-h-0 flex-col bg-white dark:bg-[#0F1623]">
      {/* Reader Top Bar */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-6 dark:border-slate-800">
        <div className="flex min-w-0 items-center gap-2">
          {onBackMobile && (
            <button
              type="button"
              onClick={onBackMobile}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Back"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-[#0B0F17]">
            {hasHtml && (
              <button
                type="button"
                onClick={() => setViewMode('html')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeMode === 'html'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {t.inbox.viewHtml}
              </button>
            )}
            <button
              type="button"
              onClick={() => setViewMode('text')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                activeMode === 'text'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {t.inbox.viewText}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('encrypted')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                activeMode === 'encrypted'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {t.inbox.viewEncrypted}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onDelete(message.id)}
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-rose-900/60 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 whitespace-nowrap"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t.inbox.deleteMessage}</span>
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 touch-pan-y sm:px-6">
        {/* Subject & Unboxed Metadata */}
        <h2 className="font-display text-xl font-semibold tracking-tight text-slate-900 text-balance dark:text-slate-100">
          {message.subject}
        </h2>

        <div className="mt-3 grid grid-cols-1 gap-1.5 border-b border-slate-200 pb-4 text-xs text-slate-600 sm:grid-cols-2 dark:border-slate-800 dark:text-slate-400">
          <div className="truncate">
            <span className="text-slate-400 dark:text-slate-500">{t.inbox.from}: </span>
            <span className="font-mono text-slate-900 dark:text-slate-200">{message.from}</span>
          </div>
          <div className="truncate">
            <span className="text-slate-400 dark:text-slate-500">{t.inbox.to}: </span>
            <span className="font-mono text-slate-900 dark:text-slate-200">{mailboxAddress}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
            <span>{t.inbox.receivedAt}: {formatDateTime(message.receivedAt, locale)}</span>
            <span aria-hidden="true">·</span>
            <span>{t.categories[message.category]}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatBytes(message.sizeBytes)}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              {t.inbox.encryptedAtRest}
            </span>
          </div>
        </div>

        {/* OTP Quick Copy Bar */}
        {message.otpCode && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-3 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <div className="flex items-center gap-3">
              <KeyRound className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
              <div>
                <div className="text-xs text-emerald-800 dark:text-emerald-300">
                  {t.inbox.detectedCode}
                </div>
                <div className="font-mono text-xl font-semibold tracking-widest text-emerald-950 tabular-nums dark:text-emerald-100">
                  {message.otpCode}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyOtp}
              className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 dark:bg-emerald-500 dark:text-slate-950 whitespace-nowrap"
            >
              {otpCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {otpCopied ? t.inbox.otpCopied : t.inbox.copyOtp}
            </button>
          </div>
        )}

        {/* Security Alerts */}
        {message.hasBlockedScripts && (
          <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{t.inbox.scriptsBlockedNotice}</span>
          </div>
        )}

        {activeMode === 'html' && message.hasExternalImages && blockExternalImages && !allowImagesOnce && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-[#0B0F17] dark:text-slate-300">
            <span className="flex items-center gap-2">
              <ImageOff className="h-4 w-4 shrink-0 text-slate-500" />
              {t.inbox.externalImagesBlocked}
            </span>
            <button
              type="button"
              onClick={() => setAllowImagesOnce(true)}
              className="font-medium text-emerald-700 hover:underline dark:text-emerald-400 whitespace-nowrap"
            >
              {t.inbox.allowImagesOnce}
            </button>
          </div>
        )}

        {/* Body Content */}
        <div className="mt-5">
          {activeMode === 'html' && hasHtml ? (
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700">
              <iframe
                title={`Email ${message.id}`}
                sandbox=""
                srcDoc={sanitizedSrcDoc}
                referrerPolicy="no-referrer"
                className="min-h-[320px] w-full bg-white"
              />
            </div>
          ) : activeMode === 'encrypted' ? (
            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs dark:border-slate-800 dark:bg-[#0B0F17]">
              <div className="flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {message.encryptedEnvelope?.algorithm || 'AES-256-GCM'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t.security.ivLabel}: {message.encryptedEnvelope?.iv || '—'}
                </span>
              </div>
              <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-all rounded-md border border-slate-200 bg-white p-3 text-slate-800 dark:border-slate-800 dark:bg-[#0F1623] dark:text-emerald-300/90">
                {message.encryptedEnvelope?.ciphertext || 'Encrypting payload...'}
              </pre>
            </div>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#0B0F17]">
              <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {message.bodyText || message.excerpt}
              </pre>
            </div>
          )}
        </div>

        {/* Attachments Section */}
        {message.attachments.length > 0 && (
          <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
            <h3 className="mb-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.inbox.attachmentSection} ({message.attachments.length})
            </h3>
            <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {message.attachments.map((att) => {
                const state = downloadStates[att.id] || 'idle';
                const isHigh = att.riskLevel === 'high';
                const isCaution = att.riskLevel === 'caution';
                return (
                  <div
                    key={att.id}
                    className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-400">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-mono text-sm font-medium text-slate-900 dark:text-slate-100">
                          {att.filename}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <span className="tabular-nums">{formatBytes(att.size)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{att.mimeType}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`inline-flex items-center gap-1 font-medium ${
                              isHigh
                                ? 'text-rose-600 dark:text-rose-400'
                                : isCaution
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {isHigh ? (
                              <AlertTriangle className="h-3.5 w-3.5" />
                            ) : (
                              <ShieldCheck className="h-3.5 w-3.5" />
                            )}
                            {isHigh
                              ? t.inbox.highRiskAttachment
                              : isCaution
                                ? t.inbox.cautionAttachment
                                : t.inbox.safeAttachment}
                          </span>
                        </div>
                        <div className="mt-1 truncate font-mono text-[11px] text-slate-400 dark:text-slate-500">
                          SHA-256: {att.sha256.slice(0, 24)}…
                          {state === 'verified' && (
                            <span className="ml-2 text-emerald-600 dark:text-emerald-400">
                              {t.inbox.hashVerified}
                            </span>
                          )}
                          {state === 'mismatch' && (
                            <span className="ml-2 text-rose-600 dark:text-rose-400">
                              {t.inbox.hashMismatch}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDownloadClick(att)}
                      disabled={state === 'verifying'}
                      className={`flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                        isHigh
                          ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                          : 'border-slate-300 bg-white text-slate-800 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-200 dark:hover:border-emerald-500 dark:hover:text-emerald-400'
                      }`}
                    >
                      <Download className="h-3.5 w-3.5" />
                      {state === 'verifying' ? t.inbox.verifyingHash : t.inbox.downloadSafe}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Confirmation dialog for risky executable attachment */}
      {confirmRiskyAtt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-rose-200 bg-white p-6 shadow-2xl dark:border-rose-900/70 dark:bg-[#111827]">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  {t.inbox.highRiskAttachment}: {confirmRiskyAtt.filename}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  {t.inbox.confirmDownloadRisky}
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmRiskyAtt(null)}
                className="h-9 rounded-lg border border-slate-300 px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {t.inbox.cancel}
              </button>
              <button
                type="button"
                onClick={() => executeSafeDownload(confirmRiskyAtt)}
                className="h-9 rounded-lg bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-500"
              >
                {t.inbox.downloadAnyway}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
