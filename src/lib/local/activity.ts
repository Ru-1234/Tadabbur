// Days on which the learner studied, practised or reflected, for the streak on the Progress page.
// Stored on this device only, as a list of local dates ("2027-02-20").

export const ACTIVITY_KEY = "activity";
const KEEP_DAYS = 400;

export function dayKey(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDay(days: string[], d = new Date()): string[] {
  const k = dayKey(d);
  if (days.includes(k)) return days;
  return [...days, k].sort().slice(-KEEP_DAYS);
}

const prevDay = (k: string) => {
  const [y, m, d] = k.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
};

/** Current streak counts today, or yesterday if today has no activity yet. */
export function streaks(days: string[], today = new Date()): { current: number; longest: number } {
  const set = new Set(days);
  let start = dayKey(today);
  if (!set.has(start)) start = prevDay(start);
  let current = 0;
  for (let k = start; set.has(k); k = prevDay(k)) current++;
  let longest = 0;
  let run = 0;
  let last: string | null = null;
  for (const k of [...set].sort()) {
    run = last && prevDay(k) === last ? run + 1 : 1;
    longest = Math.max(longest, run);
    last = k;
  }
  return { current, longest };
}
