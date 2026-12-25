import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { App } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';

/**
 * Native bridge powered by the official Capacitor 7 plugins
 * (@capacitor/core, @capacitor/app, @capacitor/splash-screen).
 * Safely no-ops on standard web browsers and GitHub Pages.
 */

export function isNativeCapacitor(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function registerHardwareBackButton(handler: () => void): () => void {
  if (!isNativeCapacitor()) {
    return () => {};
  }

  let disposed = false;
  let listenerHandle: PluginListenerHandle | null = null;

  App.addListener('backButton', () => {
    handler();
  })
    .then((handle) => {
      if (disposed) {
        void handle.remove();
      } else {
        listenerHandle = handle;
      }
    })
    .catch(() => {
      // Ignore if running outside native Android shell
    });

  return () => {
    disposed = true;
    if (listenerHandle) {
      void listenerHandle.remove();
      listenerHandle = null;
    }
  };
}

export function exitNativeApp(): boolean {
  if (!isNativeCapacitor()) {
    return false;
  }
  try {
    void App.exitApp();
    return true;
  } catch {
    return false;
  }
}

export function hideNativeSplash(): void {
  if (!isNativeCapacitor()) return;
  try {
    void SplashScreen.hide({ fadeOutDuration: 280 });
  } catch {
    // Ignore if splash screen plugin is unavailable
  }
}
