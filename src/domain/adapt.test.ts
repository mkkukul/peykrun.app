import { describe, expect, it } from "vitest";
import { adaptPlan } from "./adapt";
import { addDays, formatISODate, parseISODate } from "./dates";
import { generatePlan } from "./generate";
import type { AthleteInput, DefterSatir, Plan, Seans } from "./types";

const TODAY = parseISODate("2026-12-07");

function athlete(): AthleteInput {
  return {
    ad: "Test",
    yas: 34,
    cinsiyet: "belirtme",
    mesafe: "21K",
    mesafeKm: 21.1,
    mesafeEtiket: "Yarı maraton (21K)",
    zemin: "asfalt",
    yukseltiM: 0,
    maxIrtifaM: 0,
    yarisTarihi: formatISODate(addDays(TODAY, 12 * 7 - 1)),
    deneyim: "6-24",
    enUzunYarisKm: 10,
    haftalikKm: 30,
    enUzunKosuKm: 12,
    gunSayisi: 4,
    uzunGun: 6,
    yokusErisim: false,
    gunlukSureDk: 60,
    saglik: false,
    saglikNot: "",
    kamp: false,
    yalinAyak: false,
    hedef: "bitirmek",
  };
}

function row(seans: Seans, partial: Partial<DefterSatir>): DefterSatir {
  return {
    tarih: seans.tarih,
    tip: seans.tip,
    yapildi: true,
    km: seans.mesafeKm,
    dPlusM: null,
    sureDk: seans.sureDk,
    his: 3,
    agri: false,
    not: "",
    kaynak: "manuel",
    ...partial,
  };
}

function train(plan: Plan, weekIndex: number) {
  return plan.haftalar[weekIndex].gunler.filter((seans) => seans.tip !== "dinlenme" && seans.tip !== "yaris");
}

describe("program uyarlaması", () => {
  const plan = generatePlan(athlete(), { today: TODAY });
  const today = plan.haftalar[4].baslangic;

  it("plana uyulan haftalarda hacmi değiştirmez", () => {
    const rows = plan.haftalar.slice(0, 4).flatMap((week) =>
      week.gunler.filter((seans) => seans.tip !== "dinlenme" && seans.tip !== "yaris").map((seans) => row(seans, {})),
    );
    const result = adaptPlan(plan, rows, today);
    expect(result.notlar).toEqual([]);
    expect(result.ayniMetin).toMatch(/aynı kaldı/i);
    expect(result.plan.haftalar[4].kmAntrenman).toBe(plan.haftalar[4].kmAntrenman);
    expect(result.ayniMetin).not.toMatch(/ağrı kesici|aspirin/i);
  });

  it("kaçan haftadan sonra hacmi sıçratmaz", () => {
    const sessions = train(plan, 2);
    const rows = [row(sessions[0], { km: 3, yapildi: true })];
    const result = adaptPlan(plan, rows, today);
    const note = result.notlar.find((item) => item.haftaNo === plan.haftalar[4].no);
    expect(note).toBeTruthy();
    expect(note!.sonraKm).toBeLessThan(note!.onceKm);
    expect(note!.sonraKm).toBeLessThan(12);
    expect(note!.neden).toMatch(/eklenmez|kademeli|%10/i);
    expect(result.kacan.length).toBeGreaterThan(0);
    expect(JSON.stringify(result.notlar)).not.toMatch(/ağrı kesici|aspirin|umursama/i);
  });

  it("ağrı işaretinde yaklaşan haftayı azaltır ve dinlenmeyi söyler", () => {
    const sessions = train(plan, 3);
    const rows = sessions.map((seans) => row(seans, seans === sessions[0] ? { agri: true } : {}));
    const result = adaptPlan(plan, rows, today);
    expect(result.agri).toBe(true);
    const note = result.notlar.find((item) => item.haftaNo === plan.haftalar[4].no);
    expect(note).toBeTruthy();
    expect(note!.sonraKm).toBeLessThan(note!.onceKm);
    expect(note!.sonraKm).toBeGreaterThan(note!.onceKm * 0.7);
    expect(note!.neden).toMatch(/dinlen/i);
    expect(note!.neden).toMatch(/doktor|fizyoterapist/i);
    expect(note!.neden).not.toMatch(/ağrı kesici|aspirin/i);
  });
});
