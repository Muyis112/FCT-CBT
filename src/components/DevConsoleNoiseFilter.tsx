"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect } from "react";

// Suppresses noisy dev-time HMR/RSC abort logs without hiding real runtime errors
const NOISY_PATTERNS = [
  // HMR
  "webpack.hot-update.json",
  "hot-update.json",
  "webpack.hot-update.js",
  "/_next/static/webpack/",
  "__webpack_require__.hmrM",
  "Fast Refresh had to perform a full reload",
  // RSC aborts
  "net::ERR_ABORTED",
  "Failed to load resource",
  "TypeError: aborted",
  "?_rsc=",
  "&_rsc=",
  "ide_webview_request_time=",
  "?ide_webview_request_time=",
  "Failed to fetch RSC payload",
  "Falling back to browser navigation",
  "TypeError: Failed to fetch",
  // Next client internals often in abort stacks
  "fetch-server-response.js",
  "hot-reloader-client.js",
  "app-router.js",
  "fast-refresh-reducer",
  "use-reducer-with-devtools",
  "prefetch-cache-utils.js",
  "promise-queue.js",
  "navigate-reducer.js",
  "action-queue.js",
  // Mixed dev adapter messages
  "/@vite/client",
  // Dev overlay internals and focus tests
  "ReactDevOverlay",
  "maintain--tab-focus.js",
  "/_next/static/chunks/app-index.js",
  "ServerRoot",
  "Root (webpack-internal:///",
  // SVG data URIs used by overlay
  "data:image/svg+xml",
  // Windows filesystem cache warnings seen in dev
  "EPERM: operation not permitted",
  "ENOENT: no such file or directory",
];

function matchesNoise(args: unknown[]): boolean {
  try {
    for (const arg of args) {
      if (typeof arg === "string") {
        for (const p of NOISY_PATTERNS) {
          if (arg.includes(p)) return true;
        }
      } else if (arg && typeof arg === "object") {
        const msg = (arg as any).message ?? (arg as any).toString?.();
        const stack = (arg as any).stack;
        if (typeof msg === "string") {
          for (const p of NOISY_PATTERNS) {
            if (msg.includes(p)) return true;
          }
        }
        if (typeof stack === "string") {
          for (const p of NOISY_PATTERNS) {
            if (stack.includes(p)) return true;
          }
        }
      }
    }
  } catch {
    // best-effort filter; never throw
  }
  return false;
}

export default function DevConsoleNoiseFilter() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (process.env.NODE_ENV !== "development") return;

    const originalError = console.error;
    const originalWarn = console.warn;
    const originalLog = console.log;
    const originalInfo = console.info;
    const originalDebug = console.debug;

    console.error = (...args: unknown[]) => {
      if (matchesNoise(args)) return;
      originalError(...(args as any));
    };
    console.warn = (...args: unknown[]) => {
      if (matchesNoise(args)) return;
      originalWarn(...(args as any));
    };
    console.log = (...args: unknown[]) => {
      if (matchesNoise(args)) return;
      originalLog(...(args as any));
    };
    console.info = (...args: unknown[]) => {
      if (matchesNoise(args)) return;
      originalInfo(...(args as any));
    };
    console.debug = (...args: unknown[]) => {
      if (matchesNoise(args)) return;
      originalDebug(...(args as any));
    };

    const errorListener = (event: ErrorEvent) => {
      const args: unknown[] = [event.message, event.error, (event as any).filename];
      if (matchesNoise(args)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    const rejectionListener = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const args: unknown[] = [
        typeof reason === "string" ? reason : reason?.message,
        reason,
      ];
      if (matchesNoise(args)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    window.addEventListener("error", errorListener, true);
    window.addEventListener("unhandledrejection", rejectionListener, true);

    // Hide noisy Next.js dev overlay elements that surface aborted fetch logs in IDE webviews
    const hideOverlay = () => {
      try {
        const selectors = [
          '[data-nextjs-react-dev-overlay-root]',
          '#nextjs__container',
          '.nextjs-dev-overlay',
        ];
        for (const sel of selectors) {
          const nodes = document.querySelectorAll(sel);
          nodes.forEach((node) => {
            (node as HTMLElement).style.display = 'none';
          });
        }
      } catch {}
    };
    hideOverlay();
    const mo = new MutationObserver(() => hideOverlay());
    try {
      mo.observe(document.documentElement, { childList: true, subtree: true });
    } catch {}

    return () => {
      console.error = originalError;
      console.warn = originalWarn;
      console.log = originalLog;
      console.info = originalInfo;
      console.debug = originalDebug;
      window.removeEventListener("error", errorListener, true);
      window.removeEventListener("unhandledrejection", rejectionListener, true);
      try { mo.disconnect(); } catch {}
    };
  }, []);

  // No UI; just installs filters on mount
  return null;
}