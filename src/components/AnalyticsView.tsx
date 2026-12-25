import { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import { Download, RotateCcw, BarChart3 } from 'lucide-react';
import type { AnalyticsEvent, LocaleCode, MailMessage, MessageCategory } from '../types/mail';
import type { Translations } from '../lib/i18n';
import { exportAnalyticsCsv, formatBytes, formatDateTime } from '../lib/utils';

interface AnalyticsViewProps {
  events: AnalyticsEvent[];
  messages: MailMessage[];
  totalMailboxesCreated: number;
  totalMinutesExtended: number;
  isDark: boolean;
  locale: LocaleCode;
  t: Translations;
  onResetAnalytics: () => void;
}

const CATEGORY_COLORS: Record<MessageCategory, string> = {
  otp: '#10b981',
  invoice: '#3b82f6',
  security: '#f59e0b',
  attachment: '#6366f1',
  general: '#64748b',
};

export function AnalyticsView({
  events,
  messages,
  totalMailboxesCreated,
  totalMinutesExtended,
  isDark,
  locale,
  t,
  onResetAnalytics,
}: AnalyticsViewProps) {
  const stats = useMemo(() => {
    const receivedEvents = events.filter((e) => e.type === 'message_received');
    const attEvents = events.filter((e) => e.type === 'attachment_downloaded');
    const otpCopiedEvents = events.filter((e) => e.type === 'otp_copied');
    const latencies = receivedEvents
      .map((e) => e.latencyMs)
      .filter((v): v is number => typeof v === 'number' && v > 0);
    const avgLatency =
      latencies.length > 0
        ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
        : 0;
    const totalAttachmentsPresent = messages.reduce((sum, m) => sum + m.attachments.length, 0);
    const totalOtps = messages.filter((m) => Boolean(m.otpCode)).length;

    return {
      totalMessages: Math.max(receivedEvents.length, messages.length),
      attachmentsScanned: Math.max(attEvents.length, totalAttachmentsPresent),
      avgLatency,
      otpCount: Math.max(otpCopiedEvents.length, totalOtps),
    };
  }, [events, messages]);

  const hourlyVolume = useMemo(() => {
    const now = new Date();
    const buckets: { label: string; hourKey: string; count: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 3600_000);
      const hourKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${d.getHours()}`;
      const label = `${String(d.getHours()).padStart(2, '0')}:00`;
      buckets.push({ label, hourKey, count: 0 });
    }
    const map = new Map(buckets.map((b) => [b.hourKey, b]));
    const receivedTs = events.filter((e) => e.type === 'message_received').map((e) => e.timestamp);
    const sourceTs = receivedTs.length > 0 ? receivedTs : messages.map((m) => m.receivedAt);

    for (const ts of sourceTs) {
      const d = new Date(ts);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${d.getHours()}`;
      const bucket = map.get(key);
      if (bucket) bucket.count += 1;
    }
    return buckets;
  }, [events, messages]);

  const categoryData = useMemo(() => {
    const counts: Record<MessageCategory, number> = {
      otp: 0,
      invoice: 0,
      security: 0,
      attachment: 0,
      general: 0,
    };
    for (const m of messages) {
      counts[m.category] = (counts[m.category] || 0) + 1;
    }
    const totalInEvents = events.filter((e) => e.type === 'message_received');
    if (messages.length === 0 && totalInEvents.length > 0) {
      for (const ev of totalInEvents) {
        if (ev.category) counts[ev.category] = (counts[ev.category] || 0) + 1;
      }
    }
    return (Object.keys(counts) as MessageCategory[]).map((cat) => ({
      key: cat,
      name: t.categories[cat],
      count: counts[cat],
      color: CATEGORY_COLORS[cat],
    }));
  }, [messages, events, t]);

  const topDomains = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of messages) {
      if (m.senderDomain) {
        map.set(m.senderDomain, (map.get(m.senderDomain) || 0) + 1);
      }
    }
    if (map.size === 0) {
      for (const ev of events) {
        if (ev.type === 'message_received' && ev.senderDomain) {
          map.set(ev.senderDomain, (map.get(ev.senderDomain) || 0) + 1);
        }
      }
    }
    const sorted = Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    const max = sorted[0]?.[1] || 1;
    return sorted.map(([domain, count]) => ({
      domain,
      count,
      pct: Math.round((count / max) * 100),
    }));
  }, [messages, events]);

  const gridStroke = isDark ? '#1e293b' : '#e2e8f0';
  const tickColor = isDark ? '#94a3b8' : '#64748b';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0f172a' : '#ffffff',
    borderColor: isDark ? '#334155' : '#e2e8f0',
    borderRadius: '8px',
    fontSize: '12px',
    color: isDark ? '#f1f5f9' : '#0f172a',
  };

  const kpis = [
    { label: t.analytics.kpiMessages, value: String(stats.totalMessages) },
    { label: t.analytics.kpiMailboxes, value: String(totalMailboxesCreated) },
    { label: t.analytics.kpiAttachments, value: String(stats.attachmentsScanned) },
    { label: t.analytics.kpiExtended, value: `${totalMinutesExtended}m` },
    { label: t.analytics.kpiAvgLatency, value: stats.avgLatency > 0 ? `${stats.avgLatency}ms` : '—' },
    { label: t.analytics.kpiOtpExtracted, value: String(stats.otpCount) },
  ];

  const recentEvents = events.slice(0, 15);

  return (
    <div className="shrink-0 space-y-5 pb-8">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {t.analytics.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {t.analytics.subtitle}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => exportAnalyticsCsv(events)}
            disabled={events.length === 0}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            {t.analytics.exportCsv}
          </button>
          <button
            type="button"
            onClick={onResetAnalytics}
            disabled={events.length === 0}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200 dark:hover:border-rose-900 dark:hover:bg-rose-950/30 dark:hover:text-rose-300 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.analytics.resetData}
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-[#111827]"
          >
            <div className="truncate text-xs text-slate-500 dark:text-slate-400">
              {kpi.label}
            </div>
            <div className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-7 dark:border-slate-800 dark:bg-[#111827]">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.analytics.chartVolumeTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.analytics.chartVolumeSub}
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyVolume} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="mailVolGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#mailVolGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.analytics.chartCategoriesTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.analytics.chartCategoriesSub}
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={88}
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={20}>
                  {categoryData.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Top Domains + Activity Log */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.analytics.chartDomainsTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.analytics.chartDomainsSub}
            </p>
          </div>
          {topDomains.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <BarChart3 className="mb-2 h-6 w-6 text-slate-400" />
              <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {t.analytics.noDataYet}
              </div>
              <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                {t.analytics.noDataHint}
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {topDomains.map((item) => (
                <div key={item.domain}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="truncate font-mono text-slate-800 dark:text-slate-200">
                      {item.domain}
                    </span>
                    <span className="font-mono font-medium text-slate-500 tabular-nums dark:text-slate-400">
                      {item.count}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white xl:col-span-7 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.analytics.tableActivityTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.analytics.tableActivitySub}
              </p>
            </div>
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
              {t.analytics.encryptedStorageRatio}
            </span>
          </div>
          {recentEvents.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              {t.analytics.noDataHint}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">{t.analytics.colEvent}</th>
                    <th className="px-3 py-2.5 font-medium">{t.analytics.colDomain}</th>
                    <th className="px-3 py-2.5 font-medium">{t.analytics.colDetail}</th>
                    <th className="px-5 py-2.5 text-right font-medium">{t.analytics.colTime}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {recentEvents.map((ev) => {
                    const detail = ev.minutesAdded
                      ? `+${ev.minutesAdded}m`
                      : ev.bytes
                        ? formatBytes(ev.bytes)
                        : ev.latencyMs
                          ? `${ev.latencyMs}ms`
                          : ev.category
                            ? t.categories[ev.category]
                            : '—';
                    return (
                      <tr key={ev.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-2.5 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {t.analytics.eventsLabel[ev.type]}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-600 dark:text-slate-400">
                          {ev.senderDomain || ev.mailboxDomain || '—'}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-600 tabular-nums dark:text-slate-400 whitespace-nowrap">
                          {detail}
                        </td>
                        <td className="px-5 py-2.5 text-right font-mono text-slate-500 tabular-nums dark:text-slate-400 whitespace-nowrap">
                          {formatDateTime(ev.timestamp, locale)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
