import { calendarToday, diffDays, formatISODate, parseISODate } from "./dates";
import type { Plan, Seans } from "./types";

export function focusWeekIndex(plan: Plan, today = calendarToday()): number {
  const iso = formatISODate(today);
  const hit = plan.haftalar.findIndex((week) => week.gunler.some((seans) => seans.tarih === iso));
  if (hit >= 0) return hit;
  if (!plan.haftalar.length) return 0;
  if (iso < plan.haftalar[0].baslangic) return 0;
  return plan.haftalar.length - 1;
}

export function todaySession(plan: Plan, today = calendarToday()): { weekIndex: number; seans: Seans } | null {
  const iso = formatISODate(today);
  for (let i = 0; i < plan.haftalar.length; i++) {
    const seans = plan.haftalar[i].gunler.find((item) => item.tarih === iso);
    if (seans) return { weekIndex: i, seans };
  }
  return null;
}

export function raceCountdown(iso: string, today = calendarToday()): number {
  return diffDays(today, parseISODate(iso));
}
