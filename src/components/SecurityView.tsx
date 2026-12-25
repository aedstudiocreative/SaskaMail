import { useState } from 'react';
import {
  ShieldCheck,
  KeyRound,
  Download,
  RefreshCw,
  Lock,
  ImageOff,
  FileCheck2,
  EyeOff,
} from 'lucide-react';
import type { LocaleCode, MailMessage, Mailbox } from '../types/mail';
import type { Translations } from '../lib/i18n';
import { downloadKeyBackupFile } from '../lib/crypto';
import { formatDateTime } from '../lib/utils';

interface SecurityViewProps {
  mailbox: Mailbox;
  messages: MailMessage[];
  rotating: boolean;
  locale: LocaleCode;
  t: Translations;
  onRotateKey: () => void;
  onKeyExported: () => void;
}

export function SecurityView({
  mailbox,
  messages,
  rotating,
  locale,
  t,
  onRotateKey,
  onKeyExported,
}: SecurityViewProps) {
  const [selectedMsgId, setSelectedMsgId] = useState<string>('');
  const encryptedMessages = messages.filter((m) => Boolean(m.encryptedEnvelope));
  const activeMsg =
    encryptedMessages.find((m) => m.id === selectedMsgId) || encryptedMessages[0] || null;

  const safeguards = [
    {
      icon: Lock,
      title: t.security.safeguard1Title,
      desc: t.security.safeguard1Desc,
    },
    {
      icon: ImageOff,
      title: t.security.safeguard2Title,
      desc: t.security.safeguard2Desc,
    },
    {
      icon: FileCheck2,
      title: t.security.safeguard3Title,
      desc: t.security.safeguard3Desc,
    },
    {
      icon: EyeOff,
      title: t.security.safeguard4Title,
      desc: t.security.safeguard4Desc,
    },
  ];

  const handleExport = () => {
    downloadKeyBackupFile(mailbox.address, mailbox.keyFingerprint, mailbox.keyJwk);
    onKeyExported();
  };

  return (
    <div className="shrink-0 space-y-5 pb-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {t.security.title}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {t.security.subtitle}
        </p>
      </div>

      {/* Active Mailbox Encryption Key Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                {t.security.cipherSpec}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">{mailbox.address}</span>
            </div>

            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.security.fingerprintLabel}
              </div>
              <div className="mt-1 break-all font-mono text-base font-semibold tracking-wide text-slate-900 tabular-nums sm:text-lg dark:text-slate-100">
                {mailbox.keyFingerprint}
              </div>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t.security.rotatedAt}:{' '}
              <span className="font-mono tabular-nums">
                {formatDateTime(mailbox.keyRotatedAt, locale)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExport}
              className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              {t.security.exportKey}
            </button>
            <button
              type="button"
              onClick={onRotateKey}
              disabled={rotating}
              className="flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-60 dark:bg-emerald-500 dark:text-slate-950 whitespace-nowrap"
            >
              <RefreshCw className={`h-4 w-4 ${rotating ? 'animate-spin' : ''}`} />
              {t.security.rotateKey}
            </button>
          </div>
        </div>
      </div>

      {/* Safeguards Grid */}
      <div>
        <h2 className="mb-3 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          {t.security.safeguardsTitle}
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {safeguards.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3.5 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-emerald-600 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-emerald-400">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Ciphertext Inspector */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.security.inspectTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.security.inspectSubtitle}
            </p>
          </div>
          {encryptedMessages.length > 0 && (
            <select
              value={activeMsg?.id || ''}
              onChange={(e) => setSelectedMsgId(e.target.value)}
              className="h-9 max-w-xs rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-200"
            >
              {encryptedMessages.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.subject}
                </option>
              ))}
            </select>
          )}
        </div>

        {!activeMsg || !activeMsg.encryptedEnvelope ? (
          <div className="mt-4 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 py-10 text-center dark:border-slate-700">
            <KeyRound className="mb-2 h-5 w-5 text-slate-400" />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.security.noEncryptedPayload}
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs dark:border-slate-800 dark:bg-[#0B0F17]">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.security.algorithmLabel}
                </div>
                <div className="mt-0.5 font-semibold text-emerald-700 dark:text-emerald-400">
                  {activeMsg.encryptedEnvelope.algorithm}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.security.ivLabel}
                </div>
                <div className="mt-0.5 break-all text-slate-800 dark:text-slate-200">
                  {activeMsg.encryptedEnvelope.iv}
                </div>
              </div>
            </div>
            <div>
              <div className="mb-1 text-[11px] text-slate-500 dark:text-slate-400">
                {t.security.ciphertextLabel}
              </div>
              <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-all rounded-md border border-slate-200 bg-white p-3 text-slate-700 dark:border-slate-800 dark:bg-[#111827] dark:text-emerald-300/90">
                {activeMsg.encryptedEnvelope.ciphertext}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
