import { SEVIYE_ETIKET } from "./constants";
import { calendarToday, formatISODate, parseISODate, planWindow } from "./dates";
import { eforKm, finishEstimate } from "./estimate";
import { applyPastRaces, referenceRace } from "./past";
import { parseDecimal, parseSure } from "./time";
import type { AthleteInput, FormValues, GecmisYaris, Level, Tahmin } from "./types";
import { classifyLevel, needsWalkRun } from "./volume";

export interface PreviewModel {
  hafta: number | null;
  gun: number | null;
  haftaNotu: string;
  seviye: Level | null;
  seviyeEtiket: string;
  walkRun: boolean;
  mesafeKm: number | null;
  dPlus: number | null;
  efor: number | null;
  tahmin: Tahmin | null;
  enUzunYaris: number;
  referans: string | null;
}

export function buildPreview(form: FormValues, gecmis: GecmisYaris[], today = calendarToday()): PreviewModel {
  const race = form.yarisTarihi ? parseISODate(form.yarisTarihi) : null;
  let hafta: number | null = null;
  let gun: number | null = null;
  let haftaNotu = "Yarış tarihini seçince kaç haftan olduğu burada görünür.";
  if (race && !Number.isNaN(race.getTime())) {
    const window = planWindow(today, race);
    if ("error" in window) {
      haftaNotu =
        window.error === "gecmis"
          ? "Bu tarih geçmişte. İleri bir gün seç."
          : window.error === "min"
            ? "Yarışa en az 4 hafta lazım."
            : "En fazla 52 hafta sonrası seçilebilir.";
    } else {
      hafta = window.weeks;
      gun = window.daysUntil;
      haftaNotu = `Yarışa ${gun} gün var · ${hafta} haftalık program`;
    }
  }

  const longestRace = Math.max(numOr(form.enUzunYaris, 0), ...gecmis.map((race) => race.mesafeKm), 0);
  const haftalik = numOr(form.haftalikKm, 0);
  const enUzun = numOr(form.enUzunKosu, 0);
  let seviye: Level | null = null;
  let walkRun = false;
  if (form.deneyim) {
    const draft = {
      deneyim: form.deneyim,
      haftalikKm: haftalik,
      enUzunKosuKm: enUzun,
      enUzunYarisKm: longestRace,
    } as AthleteInput;
    const withRaces = applyPastRaces(draft, gecmis);
    seviye = classifyLevel(withRaces);
    walkRun = needsWalkRun({ ...draft, ...withRaces, haftalikKm: haftalik, enUzunKosuKm: enUzun }, seviye);
  }

  const mesafeKm = previewKm(form);
  const dPlus = form.yukselti.trim() ? numOr(form.yukselti, 0) : null;
  const performans = previewPerformans(form, gecmis);
  const tahmin =
    mesafeKm && performans
      ? finishEstimate({ mesafeKm, yukseltiM: dPlus ?? 0, performans }, null)
      : null;
  const ref = !form.performansMesafe.trim() && !form.performansSure.trim() ? referenceRace(gecmis) : null;

  return {
    hafta,
    gun,
    haftaNotu,
    seviye,
    seviyeEtiket: seviye ? SEVIYE_ETIKET[seviye] : "Deneyimini seçince seviye tahmin edilir",
    walkRun,
    mesafeKm,
    dPlus,
    efor: mesafeKm != null ? Math.round(eforKm(mesafeKm, dPlus ?? 0) * 10) / 10 : null,
    tahmin,
    enUzunYaris: longestRace,
    referans: ref ? `${ref.ad} · ${ref.mesafeKm} km` : null,
  };
}

function previewKm(form: FormValues): number | null {
  if (form.mesafe === "5K") return 5;
  if (form.mesafe === "10K") return 10;
  if (form.mesafe === "21K") return 21.1;
  if (form.mesafe === "30K") return 30;
  if (form.mesafe === "42K") return 42.2;
  if (form.mesafe === "50K") return 50;
  if (form.mesafe === "60-70K") return 65;
  if (form.mesafe === "100K") return 100;
  if (form.mesafe === "120K") return 120;
  if (form.mesafe === "patika-15-30") return numOr(form.patikaKm, 0) || null;
  if (form.mesafe === "160K+") return numOr(form.ultra160Km, 160) || 160;
  if (form.mesafe === "diger") return numOr(form.digerKm, 0) || null;
  return null;
}

function previewPerformans(form: FormValues, gecmis: GecmisYaris[]): AthleteInput["performans"] {
  const km = numOr(form.performansMesafe, 0);
  const dakika = parseSure(form.performansSure, km || null);
  if (km > 0 && dakika && dakika > 0) return { km, dakika };
  const ref = referenceRace(gecmis);
  if (!ref || ref.sureDakika == null) return undefined;
  return { km: ref.mesafeKm, dakika: ref.sureDakika, dPlusM: ref.dPlusM ?? undefined };
}

function numOr(raw: string, fallback: number): number {
  const n = parseDecimal(raw);
  return n == null ? fallback : n;
}

export function todayStamp(today = calendarToday()): string {
  return formatISODate(today);
}
