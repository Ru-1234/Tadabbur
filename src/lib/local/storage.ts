// On-device storage. Nothing here is ever sent to a server.
"use client";

import { useCallback, useEffect, useState } from "react";

const PREFIX = "tadabbur:";

export function readLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeLocal<T>(key: string, value: T): void {
  window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  window.dispatchEvent(new CustomEvent("tadabbur-storage", { detail: key }));
}

export function removeLocal(key: string): void {
  window.localStorage.removeItem(PREFIX + key);
  window.dispatchEvent(new CustomEvent("tadabbur-storage", { detail: key }));
}

/** useState backed by localStorage, synced across components and tabs. `ready` is false until hydrated. */
export function useLocal<T>(key: string, fallback: T): [T, (next: T | ((prev: T) => T)) => void, boolean] {
  const [value, setValue] = useState<T>(fallback);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setValue(readLocal(key, fallback));
    sync();
    setReady(true);
    const onCustom = (e: Event) => (e as CustomEvent).detail === key && sync();
    const onStorage = (e: StorageEvent) => e.key === PREFIX + key && sync();
    window.addEventListener("tadabbur-storage", onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("tadabbur-storage", onCustom);
      window.removeEventListener("storage", onStorage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      const resolved = typeof next === "function" ? (next as (p: T) => T)(readLocal(key, fallback)) : next;
      writeLocal(key, resolved);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );

  return [value, update, ready];
}
