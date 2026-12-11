import { KITAP_KURALLARI, VARSAYILAN_KURALLAR } from "../content/kaynaklar";
import { VARSAYILAN, trimKm } from "./constants";
import { roundHalf } from "./volume";
import type { DefterSatir, Hafta, Plan, Seans } from "./types";

export interface UyarlamaNotu {
  haftaNo: number;
  onceKm: number;
  sonraKm: number;
  neden: string;
}

export interface Uyarlama {
  plan: Plan;
  notlar: UyarlamaNotu[];
  ayniMetin: string | null;
  agri: boolean;
  kacan: { tarih: string; baslik: string }[];
}

const ARTIS_METNI = VARSAYILAN_KURALLAR.find((row) => row.id === "artis")?.metin ?? "";
const KACAN_METNI = KITAP_KURALLARI.find((row) => row.id === "T14")?.metin ?? "";
const AGRI_METNI = "Ağrı işaretledin. Antrenmanı kes ve dinlen. Ağrı sürerse bir doktora veya fizyoterapiste danış.";

export function adaptPlan(plan: Plan, rows: DefterSatir[], todayISO: string): Uyarlama {
  const agri = rows.some((row) => row.agri);
  const dates = rows.map((row) => row.tarih).filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date)).sort();
  const kacan = dates.length ? missed(plan, rows, todayISO, dates[0]) : [];
  if (!dates.length && !agri) return { plan, notlar: [], ayniMetin: null, agri: false, kacan };

  const anchor = lastBuild(plan, rows, todayISO, dates[0] ?? todayISO);
  const notlar: UyarlamaNotu[] = [];
  let prev = anchor?.km ?? 0;
  const haftalar = plan.haftalar.map((week) => {
    if (week.bitis < todayISO) return week;
    const original = week.kmAntrenman;
    let target = original;
    const bits: string[] = [];
    const raceWeek = week.gunler.some((seans) => seans.tip === "yaris");
    const carries = !week.taper && !raceWeek && !week.toparlanma;
    if (anchor && !week.taper && !raceWeek && original > 0) {
      if (week.toparlanma) {
        const cap = prev * (1 - VARSAYILAN.toparlanmaKesinti) + 0.6;
        target = original <= cap + 0.4 ? original : roundHalf(Math.min(original, cap));
        if (target < original - 0.3) bits.push("Toparlanma haftasında hacim, yapılan kilometresinin üstüne çıkmaz.");
      } else {
        const cap = prev * (1 + VARSAYILAN.artis) + 0.55;
        target = original <= cap + 0.05 ? original : roundHalf(Math.min(original, cap));
        if (target < original - 0.3) {
          bits.push(
            anchor.kind === "kacan"
              ? `Kapanan haftada yaklaşık ${trimKm(anchor.km)} km yazıldı. ${KACAN_METNI}`
              : anchor.kind === "guclu"
                ? `Güçlü hafta yaklaşık ${trimKm(anchor.km)} km. Sonraki hafta özgün planı ve artış tavanını aşmaz.`
                : `Yapılan hacim yaklaşık ${trimKm(anchor.km)} km. Sonraki hafta özgün planı aşmaz.`,
          );
        }
      }
    }
    if (agri && original > 0) {
      const reduced = roundHalf(target * VARSAYILAN.hacimCarpanYasVeyaSaglik);
      if (reduced < target - 0.3) {
        target = reduced;
        bits.push(AGRI_METNI);
      }
    }
    if (target >= original - 0.3 || original <= 0) {
      if (anchor && carries) prev = original;
      return week;
    }
    const next = scaleWeek(week, target / original);
    notlar.push({
      haftaNo: week.no,
      onceKm: original,
      sonraKm: next.kmAntrenman,
      neden: `${bits.join(" ")} ${ARTIS_METNI}`.trim(),
    });
    if (carries) prev = next.kmAntrenman;
    return next;
  });

  const changed = notlar.length > 0;
  const ayniMetin =
    !changed && dates.length
      ? `Program aynı kaldı. ${KACAN_METNI} ${ARTIS_METNI}`.trim()
      : null;
  if (!changed) return { plan, notlar, ayniMetin, agri, kacan };
  const peaks = haftalar.filter((week) => !week.gunler.some((seans) => seans.tip === "yaris")).map((week) => week.kmAntrenman);
  return {
    plan: { ...plan, haftalar, planlananPikKm: roundHalf(Math.max(...peaks, 0)) },
    notlar,
    ayniMetin: null,
    agri,
    kacan,
  };
}

function lastBuild(plan: Plan, rows: DefterSatir[], todayISO: string, first: string): { km: number; kind: "kacan" | "guclu" | "orta" } | null {
  let found: { km: number; kind: "kacan" | "guclu" | "orta" } | null = null;
  for (const week of plan.haftalar) {
    if (week.bitis < first || week.bitis >= todayISO || week.toparlanma || week.taper) continue;
    if (week.gunler.some((seans) => seans.tip === "yaris")) continue;
    const sessions = train(week);
    if (!sessions.length || week.kmAntrenman <= 0) continue;
    const actual = actualKm(sessions, rows);
    const done = sessions.filter((seans) => isDone(rows, seans)).length;
    const ratio = done / sessions.length;
    const kmRatio = actual / week.kmAntrenman;
    const followed = ratio >= 0.999 && Math.abs(kmRatio - 1) <= 0.1;
    const km = followed ? week.kmAntrenman : actual;
    let kind: "kacan" | "guclu" | "orta" = "orta";
    if (ratio < 0.5 || kmRatio < 0.6) kind = "kacan";
    else if (ratio >= 0.8 && kmRatio >= 0.9) kind = "guclu";
    found = { km, kind };
  }
  return found;
}

function missed(plan: Plan, rows: DefterSatir[], todayISO: string, first: string): { tarih: string; baslik: string }[] {
  const out: { tarih: string; baslik: string }[] = [];
  for (const week of plan.haftalar) {
    for (const seans of train(week)) {
      if (seans.tarih < first || seans.tarih >= todayISO) continue;
      if (!isDone(rows, seans)) out.push({ tarih: seans.tarih, baslik: seans.baslik });
    }
  }
  return out;
}

function actualKm(sessions: Seans[], rows: DefterSatir[]): number {
  return sessions.reduce((sum, seans) => {
    const row = findRow(rows, seans);
    if (!row?.yapildi) return sum;
    return sum + (row.km == null ? seans.mesafeKm ?? 0 : row.km);
  }, 0);
}

function scaleWeek(week: Hafta, factor: number): Hafta {
  const safe = Math.min(1, Math.max(0, factor));
  const gunler = week.gunler.map((seans) => {
    if (seans.tip === "dinlenme" || seans.tip === "yaris") return seans;
    if (!seans.mesafeKm) {
      if (!seans.sureDk) return seans;
      return { ...seans, sureDk: Math.max(10, Math.round(seans.sureDk * safe)) };
    }
    const mesafeKm = roundHalf(Math.max(0.5, seans.mesafeKm * safe));
    const sureDk = seans.sureDk ? Math.max(10, Math.round(seans.sureDk * (mesafeKm / seans.mesafeKm))) : seans.sureDk;
    return { ...seans, mesafeKm, sureDk };
  });
  const kmAntrenman = roundHalf(gunler.filter((seans) => seans.tip !== "yaris").reduce((sum, seans) => sum + (seans.mesafeKm ?? 0), 0));
  const raceKm = gunler.filter((seans) => seans.tip === "yaris").reduce((sum, seans) => sum + (seans.mesafeKm ?? 0), 0);
  const uzunKm = Math.max(0, ...gunler.filter((seans) => seans.tip === "uzun" || seans.tip === "orta_uzun").map((seans) => seans.mesafeKm ?? 0));
  const irtifaHedefM =
    week.irtifaHedefM == null || week.kmAntrenman <= 0
      ? week.irtifaHedefM
      : Math.min(2500, Math.round((week.irtifaHedefM * (kmAntrenman / week.kmAntrenman)) / 10) * 10);
  return { ...week, gunler, kmAntrenman, kmToplam: roundHalf(kmAntrenman + raceKm), uzunKm: uzunKm || week.uzunKm, irtifaHedefM };
}

function train(week: Hafta): Seans[] {
  return week.gunler.filter((seans) => seans.tip !== "dinlenme" && seans.tip !== "yaris");
}

function findRow(rows: DefterSatir[], seans: Seans): DefterSatir | undefined {
  return rows.find((row) => row.tarih === seans.tarih && row.tip === seans.tip);
}

function isDone(rows: DefterSatir[], seans: Seans): boolean {
  return Boolean(findRow(rows, seans)?.yapildi);
}
