// Opening hours. Keys follow JS Date#getDay(): 0 = Sunday … 5 = Friday, 6 = Saturday.
export const HOURS: Record<number, { open: string; close: string } | null> = {
  0: { open: "08:00", close: "17:00" },
  1: { open: "08:00", close: "17:00" },
  2: { open: "08:00", close: "17:00" },
  3: { open: "08:00", close: "17:00" },
  4: { open: "09:00", close: "17:00" }, // Thursday
  5: null, // Friday – closed
  6: { open: "08:00", close: "17:00" },
};

// Lunch break: no bookings between 12:00 and 13:00.
export const LUNCH = { start: "12:00", end: "13:00" };

const toMin = (s: string) => {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
};
const toStr = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** Parse "YYYY-MM-DD" as a local date (avoids UTC shifts). */
export function parseISODate(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return isNaN(d.getTime()) ? null : d;
}

export function todayISO(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function isFriday(iso: string): boolean {
  return parseISODate(iso)?.getDay() === 5;
}

/** 30‑minute slots; last slot starts at 16:30 so the visit ends by 17:00. Lunch break is skipped. */
export function slotsForDate(iso: string, now = new Date()): string[] {
  const d = parseISODate(iso);
  if (!d) return [];
  const h = HOURS[d.getDay()];
  if (!h) return [];
  const out: string[] = [];
  const isToday = iso === todayISO(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const lunchStart = toMin(LUNCH.start);
  const lunchEnd = toMin(LUNCH.end);
  for (let m = toMin(h.open); m + 30 <= toMin(h.close); m += 30) {
    if (isToday && m <= nowMin) continue;
    if (m < lunchEnd && m + 30 > lunchStart) continue; // overlaps lunch
    out.push(toStr(m));
  }
  return out;
}

export function openStatus(now = new Date()) {
  const h = HOURS[now.getDay()];
  if (!h) return { open: false, today: null as null | { open: string; close: string }, opensAt: null as string | null };
  const n = now.getHours() * 60 + now.getMinutes();
  if (n >= toMin(LUNCH.start) && n < toMin(LUNCH.end)) {
    return { open: false, today: h, opensAt: LUNCH.end as string | null };
  }
  const open = n >= toMin(h.open) && n < toMin(h.close);
  return { open, today: h, opensAt: n < toMin(h.open) ? h.open : null };
}
