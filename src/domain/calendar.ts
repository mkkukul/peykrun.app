import { formatTrShort } from "./dates";
import type { Plan, Seans } from "./types";

const START_MIN = 7 * 60;

export function googleCalendarUrl(plan: Plan, seans: Seans): string {
  const minutes = seans.tip === "dinlenme" ? 30 : seans.sureDk && seans.sureDk > 0 ? seans.sureDk : 60;
  const start = stamp(seans.tarih, START_MIN);
  const end = stamp(seans.tarih, START_MIN + minutes);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Peykrun · ${seans.baslik}`,
    dates: `${start}/${end}`,
    details: eventDetails(plan, seans),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function programIcs(plan: Plan, now = new Date()): string {
  const dtstamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const events = plan.haftalar.flatMap((week) => week.gunler.map((seans) => eventIcs(plan, seans, dtstamp)));
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Peykrun//Program//TR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", ...events, "END:VCALENDAR", ""].join("\r\n");
}

export function downloadText(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function whatsappMetin(plan: Plan, kind: "bugun" | "hafta" | "link", todayISO: string, link: string): string {
  if (kind === "link") {
    return `Peykrun programım: ${plan.mesafeEtiket}, ${plan.haftaSayisi} hafta. Aynı formu açan bağlantı: ${link}`;
  }
  if (kind === "bugun") {
    const seans = plan.haftalar.flatMap((week) => week.gunler).find((item) => item.tarih === todayISO);
    if (!seans) return `Peykrun · ${plan.ad}. Bugünün tarihi programın dışında. Bağlantı: ${link}`;
    return `Peykrun · bugün ${formatTrShort(seans.tarih)}: ${seans.baslik}. ${seans.yogunluk} ${link}`;
  }
  const week = plan.haftalar.find((item) => item.baslangic <= todayISO && item.bitis >= todayISO) ?? plan.haftalar[0];
  const lines = week.gunler.map((seans) => `${seans.gun}: ${seans.baslik}`);
  return `Peykrun · hafta ${week.no} (${formatTrShort(week.baslangic)}–${formatTrShort(week.bitis)})\n${lines.join("\n")}\n${link}`;
}

function eventIcs(plan: Plan, seans: Seans, dtstamp: string): string {
  const uid = `peykrun-${seans.tarih}-${seans.tip}@peykrun`;
  const summary = icsEscape(`Peykrun · ${seans.baslik}`);
  const description = icsEscape(eventDetails(plan, seans));
  const alarm =
    seans.tip === "dinlenme"
      ? ""
      : ["BEGIN:VALARM", "TRIGGER:-PT60M", "ACTION:DISPLAY", `DESCRIPTION:${icsEscape("Peykrun antrenmanı: " + seans.baslik)}`, "END:VALARM"].join("\r\n");
  const when =
    seans.tip === "dinlenme"
      ? [`DTSTART;VALUE=DATE:${seans.tarih.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${seans.tarih.replace(/-/g, "")}`]
      : [`DTSTART:${stamp(seans.tarih, START_MIN)}`, `DTEND:${stamp(seans.tarih, START_MIN + (seans.sureDk && seans.sureDk > 0 ? seans.sureDk : 60))}`];
  const lines = ["BEGIN:VEVENT", `UID:${uid}`, `DTSTAMP:${dtstamp}`, ...when, `SUMMARY:${summary}`, `DESCRIPTION:${description}`, alarm, "END:VEVENT"].filter(Boolean);
  return lines.map(fold).join("\r\n");
}

function eventDetails(plan: Plan, seans: Seans): string {
  const bits = [plan.ad, plan.mesafeEtiket, seans.gun, seans.baslik];
  if (seans.mesafeKm) bits.push(`${seans.mesafeKm} km`);
  if (seans.sureDk) bits.push(`${seans.sureDk} dk`);
  if (seans.yogunluk) bits.push(seans.yogunluk);
  if (seans.notlar) bits.push(seans.notlar);
  return bits.join(" · ");
}

function stamp(iso: string, minuteOfDay: number): string {
  const day = iso.replace(/-/g, "");
  const total = Math.max(0, minuteOfDay);
  const extraDays = Math.floor(total / (24 * 60));
  const minutes = total % (24 * 60);
  const date = extraDays ? shiftDate(iso, extraDays).replace(/-/g, "") : day;
  const h = String(Math.floor(minutes / 60)).padStart(2, "0");
  const m = String(minutes % 60).padStart(2, "0");
  return `${date}T${h}${m}00`;
}

function shiftDate(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function icsEscape(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

function fold(line: string): string {
  const out: string[] = [];
  let rest = line;
  let width = 75;
  while (rest.length > width) {
    out.push(rest.slice(0, width));
    rest = ` ${rest.slice(width)}`;
    width = 74;
  }
  out.push(rest);
  return out.join("\r\n");
}
