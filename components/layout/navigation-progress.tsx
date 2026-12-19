"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Lightweight, zero-dependency top navigation progress bar.
 * Gives instant visual feedback (<16ms) whenever a user clicks any internal link,
 * and completes smoothly as soon as the new route renders.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [state, setState] = React.useState<"idle" | "loading" | "done">("idle");
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = React.useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Complete bar whenever route finishes transitioning
  React.useEffect(() => {
    clearTimer();
    setState((prev) => {
      if (prev === "loading") {
        timerRef.current = setTimeout(() => setState("idle"), 260);
        return "done";
      }
      return "idle";
    });
  }, [pathname, searchParams, clearTimer]);

  // Listen for internal link clicks in capture phase for 0ms feedback
  React.useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const href = anchor.getAttribute("href") ?? "";
      if (href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;

      try {
        const nextUrl = new URL(anchor.href, window.location.href);
        if (nextUrl.origin !== window.location.origin) return;
        const currentPath = window.location.pathname + window.location.search;
        const nextPath = nextUrl.pathname + nextUrl.search;
        if (currentPath === nextPath) return;
        clearTimer();
        setState("loading");
      } catch {
        // Ignore malformed URLs
      }
    };

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      clearTimer();
    };
  }, [clearTimer]);

  if (state === "idle") return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.5 bg-transparent overflow-hidden"
    >
      <div
        className={
          state === "done"
            ? "h-full w-full bg-primary transition-all duration-200 ease-out opacity-0"
            : "h-full w-3/4 bg-primary shadow-[0_0_8px_hsl(var(--primary))] animate-pulse transition-all duration-500 ease-out"
        }
      />
    </div>
  );
}
