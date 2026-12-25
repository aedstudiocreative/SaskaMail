/**
 * Lightweight bridge to Capacitor native plugins (App, SplashScreen)
 * exposed on window.Capacitor.Plugins inside the Android APK build.
 * Remains completely safe and no-op on standard web browsers.
 */

interface PluginListenerHandle {
  remove: () => Promise<void>;
}

interface CapacitorAppPlugin {
  addListener: (
    eventName: 'backButton',
    listenerFunc: (data: { canGoBack: boolean }) => void
  ) => Promise<PluginListenerHandle> | PluginListenerHandle;
  exitApp: () => Promise<void> | void;
}

interface CapacitorSplashPlugin {
  hide: (options?: { fadeOutDuration?: number }) => Promise<void> | void;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  Plugins?: {
    App?: CapacitorAppPlugin;
    SplashScreen?: CapacitorSplashPlugin;
  };
}

function getCapacitor(): CapacitorGlobal | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
}

export function isNativeCapacitor(): boolean {
  const cap = getCapacitor();
  if (!cap) return false;
  if (typeof cap.isNativePlatform === 'function') {
    return cap.isNativePlatform();
  }
  return Boolean(cap.Plugins?.App);
}

export function registerHardwareBackButton(handler: () => void): () => void {
  const app = getCapacitor()?.Plugins?.App;
  if (!app || typeof app.addListener !== 'function') {
    return () => {};
  }

  let disposed = false;
  let listenerHandle: PluginListenerHandle | null = null;

  Promise.resolve(app.addListener('backButton', () => handler()))
    .then((handle) => {
      if (disposed) {
        handle?.remove?.();
      } else {
        listenerHandle = handle;
      }
    })
    .catch(() => {
      // Ignore if plugin not registered in web preview
    });

  return () => {
    disposed = true;
    listenerHandle?.remove?.();
  };
}

export function exitNativeApp(): boolean {
  const app = getCapacitor()?.Plugins?.App;
  if (!app || typeof app.exitApp !== 'function') {
    return false;
  }
  try {
    void app.exitApp();
    return true;
  } catch {
    return false;
  }
}

export function hideNativeSplash(): void {
  const splash = getCapacitor()?.Plugins?.SplashScreen;
  if (!splash || typeof splash.hide !== 'function') return;
  try {
    void splash.hide({ fadeOutDuration: 280 });
  } catch {
    // Ignore on web
  }
}
