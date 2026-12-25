import { useState } from 'react';
import {
  Globe,
  Moon,
  Sun,
  Bell,
  Volume2,
  Clock,
  ImageOff,
  Trash2,
  Info,
  FileText,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import type { AppSettings, LocaleCode } from '../types/mail';
import { LOCALE_OPTIONS, type Translations } from '../lib/i18n';
import type { LegalTab } from './LegalInfoModal';

interface SettingsViewProps {
  settings: AppSettings;
  pushPermission: NotificationPermission | 'unsupported';
  t: Translations;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onRequestPush: () => void;
  onTestNotification: () => void;
  onClearAllData: () => void;
  onOpenLegal: (tab: LegalTab) => void;
}

export function SettingsView({
  settings,
  pushPermission,
  t,
  onUpdate,
  onRequestPush,
  onTestNotification,
  onClearAllData,
  onOpenLegal,
}: SettingsViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const pollOptions = [5, 10, 20, 30, 60];
  const ttlOptions = [
    { value: 15, label: `15 ${t.newModal.minutes}` },
    { value: 60, label: `1 ${t.newModal.hour}` },
    { value: 360, label: `6 ${t.newModal.hours}` },
    { value: 1440, label: `24 ${t.newModal.hours}` },
  ];

  return (
    <div className="w-full max-w-3xl shrink-0 space-y-5 pb-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {t.settings.title}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {t.settings.subtitle}
        </p>
      </div>

      <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111827]">
        {/* Language */}
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Globe className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.settings.languageLabel}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.settings.languageDesc}
              </div>
            </div>
          </div>
          <div className="inline-flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#0B0F17]">
            {LOCALE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => onUpdate({ locale: opt.code as LocaleCode })}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  settings.locale === opt.code
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {opt.short}
              </button>
            ))}
          </div>
        </div>

        {/* Theme */}
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            {settings.theme === 'dark' ? (
              <Moon className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            ) : (
              <Sun className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            )}
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.settings.themeLabel}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.settings.themeDesc}
              </div>
            </div>
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#0B0F17]">
            <button
              type="button"
              onClick={() => onUpdate({ theme: 'dark' })}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                settings.theme === 'dark'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              {t.settings.darkMode}
            </button>
            <button
              type="button"
              onClick={() => onUpdate({ theme: 'light' })}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                settings.theme === 'light'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              {t.settings.lightMode}
            </button>
          </div>
        </div>

        {/* Browser Push Notifications */}
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Bell className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.settings.notificationsLabel}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {pushPermission === 'granted'
                  ? t.settings.pushGranted
                  : pushPermission === 'denied'
                    ? t.settings.pushDenied
                    : pushPermission === 'unsupported'
                      ? t.settings.pushUnsupported
                      : t.settings.notificationsDesc}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {pushPermission !== 'granted' && pushPermission !== 'unsupported' && (
              <button
                type="button"
                onClick={onRequestPush}
                className="h-9 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-slate-950 whitespace-nowrap"
              >
                {t.settings.enablePush}
              </button>
            )}
            <button
              type="button"
              onClick={onTestNotification}
              className="h-9 rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              {t.settings.testNotification}
            </button>
          </div>
        </div>

        {/* Sound Chime */}
        <div className="flex items-center justify-between gap-4 p-5">
          <div className="flex items-start gap-3">
            <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.settings.soundLabel}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.settings.soundDesc}
              </div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.soundEnabled}
            onClick={() => onUpdate({ soundEnabled: !settings.soundEnabled })}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
              settings.soundEnabled ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                settings.soundEnabled ? 'translate-x-5.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {/* Block External Images */}
        <div className="flex items-center justify-between gap-4 p-5">
          <div className="flex items-start gap-3">
            <ImageOff className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.settings.blockImagesLabel}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.settings.blockImagesDesc}
              </div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.blockExternalImages}
            onClick={() => onUpdate({ blockExternalImages: !settings.blockExternalImages })}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
              settings.blockExternalImages ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                settings.blockExternalImages ? 'translate-x-5.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {/* Poll Interval */}
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.settings.pollIntervalLabel}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.settings.pollIntervalDesc}
              </div>
            </div>
          </div>
          <select
            value={settings.pollIntervalSec}
            onChange={(e) => onUpdate({ pollIntervalSec: Number(e.target.value) })}
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100"
          >
            {pollOptions.map((sec) => (
              <option key={sec} value={sec}>
                {sec} {t.settings.seconds}
              </option>
            ))}
          </select>
        </div>

        {/* Default TTL */}
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.settings.defaultTtlLabel}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.settings.defaultTtlDesc}
              </div>
            </div>
          </div>
          <select
            value={settings.defaultTtlMinutes}
            onChange={(e) => onUpdate({ defaultTtlMinutes: Number(e.target.value) })}
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100"
          >
            {ttlOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Clear All Local Data */}
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Trash2 className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.settings.clearAllData}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.security.safeguard4Desc}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!confirmClear) {
                setConfirmClear(true);
                setTimeout(() => setConfirmClear(false), 3500);
                return;
              }
              setConfirmClear(false);
              onClearAllData();
            }}
            className={`h-9 rounded-lg border px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
              confirmClear
                ? 'border-rose-600 bg-rose-600 text-white hover:bg-rose-500'
                : 'border-rose-300 text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/30'
            }`}
          >
            {confirmClear ? t.settings.clearConfirm : t.settings.clearAllData}
          </button>
        </div>
      </div>

      {/* Information & Legal Links */}
      <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111827]">
        {(
          [
            {
              tab: 'about' as LegalTab,
              icon: Info,
              label:
                settings.locale === 'en'
                  ? 'About SaskaMail'
                  : settings.locale === 'ja'
                    ? 'SaskaMailについて'
                    : settings.locale === 'es'
                      ? 'Acerca de SaskaMail'
                      : 'Tentang SaskaMail',
              desc: 'Versi 1.0.0 · Aed Studio Creative',
            },
            {
              tab: 'terms' as LegalTab,
              icon: FileText,
              label:
                settings.locale === 'en'
                  ? 'Terms & Conditions'
                  : settings.locale === 'ja'
                    ? '利用規約'
                    : settings.locale === 'es'
                      ? 'Términos y Condiciones'
                      : 'Syarat & Ketentuan',
              desc:
                settings.locale === 'en'
                  ? 'Usage rules and service limitations'
                  : settings.locale === 'ja'
                    ? '利用ルールと制限事項'
                    : settings.locale === 'es'
                      ? 'Reglas de uso y limitaciones'
                      : 'Ketentuan penggunaan dan batasan layanan',
            },
            {
              tab: 'privacy' as LegalTab,
              icon: ShieldCheck,
              label:
                settings.locale === 'en'
                  ? 'Privacy Policy'
                  : settings.locale === 'ja'
                    ? 'プライバシーポリシー'
                    : settings.locale === 'es'
                      ? 'Política de Privacidad'
                      : 'Kebijakan & Privasi',
              desc:
                settings.locale === 'en'
                  ? 'Local AES-256-GCM storage & zero trackers'
                  : settings.locale === 'ja'
                    ? 'ローカル暗号化・トラッカーなし'
                    : settings.locale === 'es'
                      ? 'Cifrado local y cero rastreadores'
                      : 'Penyimpanan lokal AES-256-GCM tanpa pelacak',
            },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.tab}
              type="button"
              onClick={() => onOpenLegal(item.tab)}
              className="flex w-full items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Icon className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.label}
                  </div>
                  <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {item.desc}
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
