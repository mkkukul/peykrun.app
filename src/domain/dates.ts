export function calendarToday(now = new Date()): Date {
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
}

export function formatISODate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export function diffDays(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / 86_400_000);
}

/** 1 = Monday … 7 = Sunday */
export function isoWeekday(date: Date): number {
  const js = date.getUTCDay();
  return js === 0 ? 7 : js;
}

export function mondayOnOrBefore(date: Date): Date {
  return addDays(date, -(isoWeekday(date) - 1));
}

export function weekdayIndex(date: Date): number {
  return isoWeekday(date) - 1;
}

export interface PlanWindow {
  weeks: number;
  startMonday: Date;
  daysUntil: number;
}

/** Rounded training weeks from today through race week, anchored so the race sits in the last week. */
export function planWindow(today: Date, race: Date): PlanWindow | { error: "min" | "max" | "gecmis" } {
  const startToday = parseISODate(formatISODate(today));
  const raceDay = parseISODate(formatISODate(race));
  const days = diffDays(startToday, raceDay);
  if (days < 0) return { error: "gecmis" };
  if (days < 26) return { error: "min" };
  if (days > 52 * 7 + 3) return { error: "max" };
  const weeks = Math.round(days / 7);
  if (weeks < 4) return { error: "min" };
  if (weeks > 52) return { error: "max" };
  const raceMonday = mondayOnOrBefore(raceDay);
  const startMonday = addDays(raceMonday, -(weeks - 1) * 7);
  return { weeks, startMonday, daysUntil: days };
}

export function formatTrDate(iso: string): string {
  const AY = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
  const d = parseISODate(iso);
  return `${d.getUTCDate()} ${AY[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function formatTrShort(iso: string): string {
  const AY = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
  const d = parseISODate(iso);
  return `${d.getUTCDate()} ${AY[d.getUTCMonth()]}`;
}
