"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import { useSyncExternalStore, type ReactNode } from "react";
import { X } from "lucide-react";

/**
 * Hides a workspace-shell element on the listed top-level workspace pages (the segment right under
 * `/workspace/[orgSlug]`), e.g. a banner whose message the page already shows as its own state.
 * Display only: never use it to enforce anything.
 */
export function HideOnSegments({ segments, children }: { segments: string[]; children: ReactNode }) {
  const segment = useSelectedLayoutSegment();
  return segment && segments.includes(segment) ? null : children;
}

// Session-scoped dismissals. sessionStorage can throw (privacy mode, quota), so a module-level set
// keeps the banner hidden for the rest of this page's life even when it can't be stored.
const dismissedInMemory = new Set<string>();
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};
function isDismissed(key: string) {
  if (dismissedInMemory.has(key)) return true;
  try {
    return window.sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}
function dismiss(key: string) {
  dismissedInMemory.add(key);
  try {
    window.sessionStorage.setItem(key, "1");
  } catch {
    // Not stored: stays hidden until the next full page load.
  }
  listeners.forEach((l) => l());
}

/** Wraps an informational banner with a close button; once closed it stays hidden for the browser session. */
export function SessionDismissible({ storageKey, label, children }: { storageKey: string; label: string; children: ReactNode }) {
  // The server (and the hydration pass) always renders the banner; the stored choice applies right after.
  const dismissed = useSyncExternalStore(subscribe, () => isDismissed(storageKey), () => false);
  if (dismissed) return null;
  return (
    <div className="relative">
      {children}
      <button
        type="button"
        onClick={() => dismiss(storageKey)}
        aria-label={label}
        className="absolute top-2 right-2 grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:outline-2"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
