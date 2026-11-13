import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

declare global {
  interface Window {
    __dhyaanSessionRunning?: boolean;
  }
}

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let hasReloaded = false;
  let pendingReloadOnIdle = false;

  const triggerSafeReload = () => {
    if (hasReloaded) return;
    if (window.__dhyaanSessionRunning) {
      pendingReloadOnIdle = true;
      return;
    }
    hasReloaded = true;
    window.location.reload();
  };

  window.addEventListener('dhyaan-session-idle', () => {
    if (pendingReloadOnIdle && !hasReloaded) {
      hasReloaded = true;
      window.location.reload();
    }
  });

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) {
      triggerSafeReload();
    }
  });

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      updateSW(true);
    },
    onRegisteredSW(swUrl, registration) {
      if (!registration) return;

      let lastCheckAt = 0;
      const checkForUpdate = async () => {
        if (!navigator.onLine) return;
        const now = Date.now();
        if (now - lastCheckAt < 15_000) return; // Throttle duplicate focus/visibility triggers
        lastCheckAt = now;

        try {
          const resp = await fetch(swUrl, {
            cache: 'no-store',
            headers: {
              cache: 'no-store',
              'cache-control': 'no-cache',
            },
          });
          if (resp?.status === 200) {
            await registration.update();
          }
        } catch {
          // Offline or transient network error — keep running cached build seamlessly
        }
      };

      // Check immediately, on tab wake/focus/reconnect, and every 5 minutes
      checkForUpdate();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          checkForUpdate();
        }
      });
      window.addEventListener('focus', checkForUpdate);
      window.addEventListener('online', checkForUpdate);
      window.setInterval(checkForUpdate, 5 * 60 * 1000);
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
