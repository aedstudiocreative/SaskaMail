import { useMemo, useState } from 'react';
import {
  Search,
  RefreshCw,
  Pause,
  Play,
  Paperclip,
  MailOpen,
  Send,
  KeyRound,
  ShieldAlert,
} from 'lucide-react';
import type { EmailAttachment, LocaleCode, MailMessage, Mailbox } from '../types/mail';
import type { Translations } from '../lib/i18n';
import { formatRelativeTime } from '../lib/utils';
import { MessageReader } from './MessageReader';

type FilterTab = 'all' | 'unread' | 'otp' | 'attachments' | 'security';

interface InboxViewProps {
  mailbox: Mailbox;
  messages: MailMessage[];
  selectedId: string | null;
  loading: boolean;
  syncing: boolean;
  autoPaused: boolean;
  nextSyncSec: number;
  locale: LocaleCode;
  blockExternalImages: boolean;
  t: Translations;
  onSelectMessage: (id: string | null) => void;
  onRefresh: () => void;
  onToggleAuto: () => void;
  onOpenTestModal: () => void;
  onDeleteMessage: (msgId: string) => void;
  onOtpCopied: (code: string) => void;
  onAttachmentDownloaded: (riskLevel: EmailAttachment['riskLevel'], bytes: number) => void;
}

export function InboxView({
  mailbox,
  messages,
  selectedId,
  loading,
  syncing,
  autoPaused,
  nextSyncSec,
  locale,
  blockExternalImages,
  t,
  onSelectMessage,
  onRefresh,
  onToggleAuto,
  onOpenTestModal,
  onDeleteMessage,
  onOtpCopied,
  onAttachmentDownloaded,
}: InboxViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterTab>('all');

  const filteredMessages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      if (filter === 'unread' && m.read) return false;
      if (filter === 'otp' && !m.otpCode && m.category !== 'otp') return false;
      if (filter === 'attachments' && m.attachments.length === 0) return false;
      if (filter === 'security' && m.category !== 'security') return false;
      if (q) {
        const hay = `${m.from} ${m.subject} ${m.excerpt} ${m.otpCode || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [messages, search, filter]);

  const selectedMessage = useMemo(
    () => messages.find((m) => m.id === selectedId) || null,
    [messages, selectedId]
  );

  const tabs: { id: FilterTab; label: string; count?: number }[] = [
    { id: 'all', label: t.inbox.all, count: messages.length },
    { id: 'unread', label: t.inbox.unread, count: messages.filter((m) => !m.read).length },
    { id: 'otp', label: t.inbox.otp, count: messages.filter((m) => m.otpCode || m.category === 'otp').length },
    { id: 'attachments', label: t.inbox.attachments, count: messages.filter((m) => m.attachments.length > 0).length },
    { id: 'security', label: t.inbox.security, count: messages.filter((m) => m.category === 'security').length },
  ];

  return (
    <div className="flex min-h-[420px] shrink-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white lg:min-h-0 lg:shrink dark:border-slate-800 dark:bg-[#111827]">
      {/* Toolbar: Search, Filter Tabs, Auto-Sync Controls */}
      <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center lg:min-w-0 lg:flex-1">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.inbox.searchPlaceholder}
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100 dark:focus:bg-[#0B0F17]"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`h-8 shrink-0 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
                {typeof tab.count === 'number' && tab.count > 0 ? (
                  <span className="ml-1.5 font-mono opacity-80 tabular-nums">{tab.count}</span>
                ) : null}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400 whitespace-nowrap">
            {autoPaused ? t.inbox.paused : `${t.inbox.nextSyncIn} ${nextSyncSec}s`}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleAuto}
              title={autoPaused ? t.inbox.resumeAuto : t.inbox.pauseAuto}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label={autoPaused ? t.inbox.resumeAuto : t.inbox.pauseAuto}
            >
              {autoPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={syncing}
              title={t.header.refresh}
              className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{t.header.refresh}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Split Pane */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        {/* Message List Column */}
        <div
          className={`flex min-h-0 flex-col border-slate-200 lg:col-span-5 lg:border-r xl:col-span-4 dark:border-slate-800 ${
            selectedMessage ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {loading ? (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="space-y-2 px-4 py-4">
                  <div className="h-3.5 w-1/2 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-4 w-4/5 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800/60" />
                </div>
              ))}
            </div>
          ) : filteredMessages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-[#0B0F17] dark:text-slate-500">
                <MailOpen className="h-5 w-5" />
              </div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.inbox.emptyTitle}
              </h3>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {t.inbox.emptyDescription}
              </p>
              <button
                type="button"
                onClick={onOpenTestModal}
                className="mt-5 flex h-9 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 dark:bg-emerald-500 dark:text-slate-950 whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5" />
                {t.inbox.sendSampleBtn}
              </button>
            </div>
          ) : (
            <div className="flex-1 divide-y divide-slate-200 overflow-y-auto dark:divide-slate-800">
              {filteredMessages.map((msg) => {
                const isActive = msg.id === selectedId;
                return (
                  <button
                    key={msg.id}
                    type="button"
                    onClick={() => onSelectMessage(msg.id)}
                    className={`block w-full px-4 py-3.5 text-left transition-colors ${
                      isActive
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/25'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`truncate font-mono text-xs ${
                          msg.read
                            ? 'text-slate-500 dark:text-slate-400'
                            : 'font-semibold text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {msg.from}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums dark:text-slate-500">
                        {formatRelativeTime(msg.receivedAt, locale)}
                      </span>
                    </div>

                    <div
                      className={`mt-1 truncate text-sm ${
                        msg.read
                          ? 'font-normal text-slate-700 dark:text-slate-300'
                          : 'font-semibold text-slate-900 dark:text-white'
                      }`}
                    >
                      {msg.subject}
                    </div>

                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {msg.excerpt}
                    </p>

                    <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{t.categories[msg.category]}</span>
                      {msg.otpCode && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-mono font-medium text-emerald-700 tabular-nums dark:text-emerald-400">
                            <KeyRound className="h-3 w-3" />
                            {msg.otpCode}
                          </span>
                        </>
                      )}
                      {msg.attachments.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Paperclip className="h-3 w-3" />
                            {msg.attachments.length}
                          </span>
                        </>
                      )}
                      {msg.hasBlockedScripts && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                            <ShieldAlert className="h-3 w-3" />
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Reading Pane Column */}
        <div
          className={`min-h-0 lg:col-span-7 xl:col-span-8 ${
            selectedMessage ? 'flex flex-col' : 'hidden lg:flex lg:flex-col'
          }`}
        >
          <MessageReader
            message={selectedMessage}
            mailboxAddress={mailbox.address}
            mailboxId={mailbox.id}
            accessToken={mailbox.accessToken}
            locale={locale}
            blockExternalImages={blockExternalImages}
            t={t}
            onBackMobile={() => onSelectMessage(null)}
            onDelete={onDeleteMessage}
            onOtpCopied={onOtpCopied}
            onAttachmentDownloaded={onAttachmentDownloaded}
          />
        </div>
      </div>
    </div>
  );
}
