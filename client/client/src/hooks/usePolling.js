import { useEffect, useRef } from "react";

/**
 * Polling helper for "real-time" updates without Socket.io.
 *
 * Runs `callback` every `intervalMs` while the tab is visible:
 * - pauses automatically when the tab is hidden (document.hidden),
 * - runs once immediately when the tab becomes visible again,
 * - never overlaps runs (a tick is skipped while the previous
 *   callback is still running),
 * - does not run on mount unless `immediate: true` is passed
 *   (pages already fetch their data on mount).
 *
 * Rate-limit note: the backend allows 300 requests / 15 min / IP.
 * A 30s poller makes 30 requests / 15 min, so keep at most
 * 2 pollers on any one page.
 */
export function usePolling(callback, intervalMs, options = {}) {
  const { enabled = true, immediate = false } = options;
  const callbackRef = useRef(callback);
  const runningRef = useRef(false);

  // Always call the latest callback so state guards inside it
  // (for example "payment checkout is open") stay fresh.
  useEffect(() => {
    callbackRef.current = callback;
  });

  useEffect(() => {
    if (!enabled || !intervalMs) {
      return undefined;
    }

    let cancelled = false;

    const run = async () => {
      if (cancelled || runningRef.current || document.hidden) {
        return;
      }
      runningRef.current = true;
      try {
        await callbackRef.current();
      } catch {
        // Polling failures are silent by design: the page keeps
        // showing its last good data and the next tick retries.
      } finally {
        runningRef.current = false;
      }
    };

    if (immediate) {
      void run();
    }

    const intervalId = setInterval(() => {
      void run();
    }, intervalMs);

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        void run();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [enabled, intervalMs, immediate]);
}

export default usePolling;
