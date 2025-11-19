"use client";
import { useEffect } from 'react';

// Define a minimal type for the beforeinstallprompt event at top-level
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }
  interface Window {
    deferredPrompt?: BeforeInstallPromptEvent;
  }
}

export function PWARegistry() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isProd = process.env.NODE_ENV === 'production';
    let refreshing = false;

    if ('serviceWorker' in navigator) {
      if (isProd) {
        const register = async () => {
          try {
            const reg = await navigator.serviceWorker.register('/sw.js');
            // Listen for updates and trigger skipWaiting
            if (reg.waiting) {
              reg.waiting.postMessage({ type: 'SKIP_WAITING' });
            }
            reg.addEventListener('updatefound', () => {
              const newWorker = reg.installing;
              if (!newWorker) return;
              newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                  // New content is available; reload to apply
                  console.log('New version installed');
                }
              });
            });
          } catch (err) {
            console.error('SW registration failed', err);
          }
        };
        register();

        // Auto-reload once when a new controller takes over (fresh content)
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (refreshing) return;
          refreshing = true;
          try { window.location.reload(); } catch {}
        });
      } else {
        // In development, ensure no SW is controlling pages to avoid HMR issues
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((r) => r.unregister());
        });
        if ('caches' in window) {
          caches.keys().then((keys) => keys.forEach((k) => caches.delete(k))).catch(() => {});
        }
      }
    }

    // PWA install prompt (deferred)
    const handler = (e: BeforeInstallPromptEvent) => {
      e.preventDefault();
      window.deferredPrompt = e; // store for a manual trigger
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  return null;
}