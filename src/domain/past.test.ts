import { describe, expect, it } from "vitest";
import { addDays, formatISODate, parseISODate } from "./dates";
import { generatePlan } from "./generate";
import { applyPastRaces } from "./past";
import type { AthleteInput, GecmisYaris } from "./types";
import { classifyLevel } from "./volume";

const TODAY = parseISODate("2026-12-07");

function athlete(): AthleteInput {
  return {
    ad: "Test",
    yas: 32,
    mesafe: "50K",
    mesafeKm: 50,
    mesafeEtiket: "Ultra 50K",
    zemin: "patika",
    yukseltiM: 2000,
    maxIrtifaM: 0,
    yarisTarihi: formatISODate(addDays(TODAY, 16 * 7 - 1)),
    deneyim: "6-24",
    enUzunYarisKm: 10,
    haftalikKm: 30,
    enUzunKosuKm: 16,
    gunSayisi: 5,
    uzunGun: 6,
    yokusErisim: true,
    gunlukSureDk: 90,
    saglik: false,
    saglikNot: "",
    kamp: false,
    yalinAyak: false,
    hedef: "bitirmek",
  };
}

describe("geçmiş yarışlar", () => {
  it("en uzun yarışı ve tempo çıpasını seviyeye taşır", () => {
    const base = athlete();
    expect(classifyLevel(base)).toBe("orta");
    const races: GecmisYaris[] = [
      { id: "1", ad: "Deneme 50K", tarih: "2025-06-01", mesafeKm: 50, dPlusM: 1800, sureDakika: 420, itra: 540 },
    ];
    const next = applyPastRaces(base, races);
    expect(next.enUzunYarisKm).toBe(50);
    expect(classifyLevel(next)).toBe("ileri");
    expect(next.performans?.km).toBe(50);
    expect(next.performans?.dakika).toBe(420);
    expect(next.performans?.dPlusM).toBe(1800);
    const plan = generatePlan(next, { today: TODAY, inisM: 1600 });
    expect(plan.seviye).toBe("ileri");
    expect(plan.tahmin).toBeTruthy();
    expect(plan.tahmin?.metin.toLocaleLowerCase("tr")).toContain("tahmindir");
    expect(plan.haftalar.some((week) => (week.irtifaHedefM ?? 0) > 0)).toBe(true);
  });

  it("ileri seviyenin D+ hedefi başlangıçtan yüksektir", () => {
    const shared = {
      mesafe: "21K" as const,
      mesafeKm: 21.1,
      mesafeEtiket: "Yarı maraton (21K)",
      zemin: "patika" as const,
      yukseltiM: 2500,
      yarisTarihi: formatISODate(addDays(TODAY, 12 * 7 - 1)),
    };
    const beginner = generatePlan(
      athleteFrom({
        ...shared,
        deneyim: "hic",
        haftalikKm: 0,
        enUzunKosuKm: 0,
        enUzunYarisKm: 0,
        gunSayisi: 3,
        yokusErisim: false,
        gunlukSureDk: 45,
      }),
      { today: TODAY },
    );
    const advanced = generatePlan(
      athleteFrom({
        ...shared,
        deneyim: "yarisci",
        haftalikKm: 55,
        enUzunKosuKm: 20,
        enUzunYarisKm: 42,
        gunSayisi: 5,
        yokusErisim: true,
      }),
      { today: TODAY },
    );
    expect(beginner.seviye).toBe("baslangic");
    expect(advanced.seviye).toBe("ileri");
    const maxOf = (plan: { haftalar: { irtifaHedefM: number | null }[] }) =>
      Math.max(...plan.haftalar.map((week) => week.irtifaHedefM ?? 0));
    expect(maxOf(advanced)).toBeGreaterThan(maxOf(beginner));
  });
});

function athleteFrom(over: Partial<AthleteInput> & Pick<AthleteInput, "mesafe" | "mesafeKm" | "mesafeEtiket">): AthleteInput {
  return { ...athlete(), ...over };
}
