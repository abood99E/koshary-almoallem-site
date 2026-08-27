"use client";

import { useEffect } from "react";

/** Registers the service worker in production only — in development it
 * would just get in the way of seeing live code changes. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Non-fatal: the app works fully without the service worker, it just
      // loses the install prompt / offline fallback niceties.
    });
  }, []);

  return null;
}
