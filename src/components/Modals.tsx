import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  X,
  Shuffle,
  Clock,
  ShieldCheck,
  FileText,
  KeyRound,
  AlertTriangle,
  FileSpreadsheet,
  Send,
  Copy,
  Check,
  Server,
} from 'lucide-react';
import type { Translations } from '../lib/i18n';
import { formatDateTime } from '../lib/utils';
import type { LocaleCode, ServerId, ServerInfo } from '../types/mail';

interface ModalShellProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}

function ModalShell({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-lg',
}: ModalShellProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`flex max-h-[90dvh] w-full ${maxWidth} flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#111827] dark:text-slate-100`}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 touch-pan-y">{children}</div>
      </div>
    </div>
  );
}

interface NewMailboxModalProps {
  open: boolean;
  onClose: () => void;
  servers: ServerInfo[];
  defaultTtlMinutes: number;
  creating: boolean;
  t: Translations;
  onCreate: (opts: { serverId: ServerId; alias: string; domain: string; ttlMinutes: number }) => void;
}

export function NewMailboxModal({
  open,
  onClose,
  servers,
  defaultTtlMinutes,
  creating,
  t,
  onCreate,
}: NewMailboxModalProps) {
  const [serverId, setServerId] = useState<ServerId>(servers[0]?.id || 'tempmail_io');
  const [alias, setAlias] = useState('');
  const activeServer = servers.find((s) => s.id === serverId) || servers[0];
  const serverDomains = activeServer?.domains || [];
  const [domain, setDomain] = useState(serverDomains[0] || 'olipii.com');
  const [ttlMinutes, setTtlMinutes] = useState(defaultTtlMinutes);

  useEffect(() => {
    if (open) {
      const initialServer = servers[0];
      if (initialServer) {
        setServerId(initialServer.id);
        setDomain(initialServer.domains[0] || 'olipii.com');
      }
      setTtlMinutes(defaultTtlMinutes);
      setAlias('');
    }
  }, [open, servers, defaultTtlMinutes]);

  const handleSelectServer = (srv: ServerInfo) => {
    setServerId(srv.id);
    setDomain(srv.domains[0] || '');
  };

  const randomizeAlias = () => {
    const words = ['amber', 'cipher', 'delta', 'frost', 'lunar', 'pulse', 'quiet', 'relay', 'saska', 'vault'];
    const suffix = Math.floor(100 + Math.random() * 8999);
    const word = words[Math.floor(Math.random() * words.length)];
    setAlias(`${word}.${suffix}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate({ serverId, alias: alias.trim(), domain, ttlMinutes });
  };

  const durationOptions = [
    { value: 15, label: `15 ${t.newModal.minutes}` },
    { value: 60, label: `1 ${t.newModal.hour}` },
    { value: 360, label: `6 ${t.newModal.hours}` },
    { value: 1440, label: `24 ${t.newModal.hours}` },
  ];

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={t.newModal.title}
      subtitle={t.newModal.subtitle}
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Multi-Server Relay Picker */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            {t.newModal.serverLabel}
          </label>
          <div className="space-y-2">
            {servers.map((srv) => {
              const selected = srv.id === serverId;
              return (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => handleSelectServer(srv)}
                  className={`flex w-full items-start gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                    selected
                      ? 'border-emerald-600 bg-emerald-50/70 dark:border-emerald-500 dark:bg-emerald-950/30'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0B0F17] dark:hover:bg-slate-800/50'
                  }`}
                >
                  <Server
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      selected ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {srv.name}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        {srv.domains.length} domain
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                      {srv.recommendedFor}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t.newModal.aliasLabel}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={alias}
                onChange={(e) => setAlias(e.target.value.replace(/[^a-zA-Z0-9._-]/g, '').toLowerCase())}
                placeholder={t.newModal.aliasPlaceholder}
                maxLength={32}
                className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100"
              />
              <button
                type="button"
                onClick={randomizeAlias}
                className="flex h-10 shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                title={t.newModal.generateRandom}
              >
                <Shuffle className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t.newModal.domainLabel}
            </label>
            <select
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100"
            >
              {serverDomains.map((d) => (
                <option key={d} value={d}>
                  @{d}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            {t.newModal.durationLabel}
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {durationOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTtlMinutes(opt.value)}
                className={`h-10 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                  ttlMinutes === opt.value
                    ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-slate-950'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            {t.inbox.cancel}
          </button>
          <button
            type="submit"
            disabled={creating}
            className="flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-60 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400 whitespace-nowrap"
          >
            <ShieldCheck className="h-4 w-4" />
            {creating ? '...' : t.newModal.createBtn}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

interface ExtendLifetimeModalProps {
  open: boolean;
  onClose: () => void;
  expiresAt: number;
  locale: LocaleCode;
  t: Translations;
  onExtend: (minutes: number) => void;
}

export function ExtendLifetimeModal({
  open,
  onClose,
  expiresAt,
  locale,
  t,
  onExtend,
}: ExtendLifetimeModalProps) {
  const options = [
    { minutes: 15, label: t.extendModal.add15m },
    { minutes: 60, label: t.extendModal.add1h },
    { minutes: 360, label: t.extendModal.add6h },
    { minutes: 1440, label: t.extendModal.add24h },
  ];

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={t.extendModal.title}
      subtitle={t.extendModal.subtitle}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 text-sm dark:border-slate-800">
          <span className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
            <Clock className="h-4 w-4" />
            {t.extendModal.currentExpiry}
          </span>
          <span className="font-mono font-medium text-slate-900 tabular-nums dark:text-slate-100">
            {formatDateTime(expiresAt, locale)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {options.map((opt) => (
            <button
              key={opt.minutes}
              type="button"
              onClick={() => {
                onExtend(opt.minutes);
                onClose();
              }}
              className="flex h-12 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 font-mono text-sm font-semibold text-slate-900 transition-colors hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100 dark:hover:border-emerald-500 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300 tabular-nums"
            >
              {opt.label}
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          {t.extendModal.maxNote}
        </p>
      </div>
    </ModalShell>
  );
}

interface QrShareModalProps {
  open: boolean;
  onClose: () => void;
  address: string;
  copied: boolean;
  onCopy: () => void;
  t: Translations;
}

export function QrShareModal({
  open,
  onClose,
  address,
  copied,
  onCopy,
  t,
}: QrShareModalProps) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={t.qrModal.title}
      subtitle={t.qrModal.subtitle}
      maxWidth="max-w-sm"
    >
      <div className="flex flex-col items-center gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700">
          <QRCodeSVG
            value={`mailto:${address}`}
            size={188}
            level="M"
            bgColor="#FFFFFF"
            fgColor="#0F172A"
          />
        </div>
        <div className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-[#0B0F17]">
          <span className="min-w-0 flex-1 truncate font-mono text-xs text-slate-800 dark:text-slate-200">
            {address}
          </span>
          <button
            type="button"
            onClick={onCopy}
            className="flex h-8 shrink-0 items-center gap-1 rounded-md bg-emerald-600 px-2.5 text-xs font-medium text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-slate-950 whitespace-nowrap"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? t.header.copied : t.header.copyAddress}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

interface TestMailModalProps {
  open: boolean;
  onClose: () => void;
  sending: boolean;
  t: Translations;
  onSend: (payload: {
    template: 'otp' | 'invoice_pdf' | 'security_alert' | 'csv_report' | 'custom';
    from?: string;
    subject?: string;
    body?: string;
    attachmentName?: string;
  }) => void;
}

export function TestMailModal({
  open,
  onClose,
  sending,
  t,
  onSend,
}: TestMailModalProps) {
  const [tab, setTab] = useState<'templates' | 'custom'>('templates');
  const [from, setFrom] = useState('noreply@service.example');
  const [subject, setSubject] = useState('Verification code 739184');
  const [body, setBody] = useState('Your one-time verification code is 739184. Valid for 10 minutes.');
  const [attachmentName, setAttachmentName] = useState('');

  const templates = [
    {
      id: 'otp' as const,
      title: t.testModal.otpTitle,
      desc: t.testModal.otpDesc,
      icon: KeyRound,
    },
    {
      id: 'invoice_pdf' as const,
      title: t.testModal.invoiceTitle,
      desc: t.testModal.invoiceDesc,
      icon: FileText,
    },
    {
      id: 'security_alert' as const,
      title: t.testModal.securityTitle,
      desc: t.testModal.securityDesc,
      icon: AlertTriangle,
    },
    {
      id: 'csv_report' as const,
      title: t.testModal.csvTitle,
      desc: t.testModal.csvDesc,
      icon: FileSpreadsheet,
    },
  ];

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={t.testModal.title}
      subtitle={t.testModal.subtitle}
      maxWidth="max-w-xl"
    >
      <div className="mb-4 inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#0B0F17]">
        <button
          type="button"
          onClick={() => setTab('templates')}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            tab === 'templates'
              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          {t.testModal.templatesTab}
        </button>
        <button
          type="button"
          onClick={() => setTab('custom')}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            tab === 'custom'
              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          {t.testModal.customTab}
        </button>
      </div>

      {tab === 'templates' ? (
        <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {templates.map((tpl) => {
            const Icon = tpl.icon;
            return (
              <button
                key={tpl.id}
                type="button"
                disabled={sending}
                onClick={() => onSend({ template: tpl.id })}
                className="flex w-full items-center gap-4 px-4 py-3.5 text-left transition-colors hover:bg-slate-50 disabled:opacity-50 dark:hover:bg-slate-800/50"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-emerald-600 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-emerald-400">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {tpl.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {tpl.desc}
                  </div>
                </div>
                <Send className="h-4 w-4 shrink-0 text-slate-400" />
              </button>
            );
          })}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSend({
              template: 'custom',
              from,
              subject,
              body,
              attachmentName: attachmentName.trim() || undefined,
            });
          }}
          className="space-y-3"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t.testModal.fromLabel}
            </label>
            <input
              type="text"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t.testModal.subjectLabel}
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t.testModal.bodyLabel}
            </label>
            <textarea
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t.testModal.attachmentLabel}
            </label>
            <input
              type="text"
              value={attachmentName}
              onChange={(e) => setAttachmentName(e.target.value)}
              placeholder={t.testModal.attachmentPlaceholder}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100"
            />
          </div>
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={sending}
              className="flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 dark:bg-emerald-500 dark:text-slate-950"
            >
              <Send className="h-4 w-4" />
              {t.testModal.sendBtn}
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}
