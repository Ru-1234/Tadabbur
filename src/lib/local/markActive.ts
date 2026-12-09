"use client";

import { readLocal, writeLocal } from "./storage";
import { ACTIVITY_KEY, addDay } from "./activity";

/** Records today as an active day (studied, practised or reflected). On this device only. */
export function markActive(): void {
  try {
    const days = readLocal<string[]>(ACTIVITY_KEY, []);
    const next = addDay(days);
    if (next !== days) writeLocal(ACTIVITY_KEY, next);
  } catch {
    // Storage may be full or blocked; the streak is a nicety, never an error.
  }
}
