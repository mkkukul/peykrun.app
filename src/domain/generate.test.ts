import { describe, expect, it } from "vitest";
import { addDays, formatISODate, parseISODate } from "./dates";
import { generatePlan, planSearchText } from "./generate";
import type { AthleteInput, MesafeId, Plan } from "./types";
import { emptyForm, validate } from "./validate";

const TODAY = parseISODate("2026-12-07");

function sundayRace(weeks: number): string {
  return formatISODate(addDays(TODAY, weeks * 7 - 1));
}

function athlete(partial: Partial<AthleteInput> & Pick<AthleteInput, "mesafe" | "mesafeKm" | "mesafeEtiket">): AthleteInput {
  return {
    ad: "Test Koşucusu",
    yas: 34,
    zemin: "asfalt",
    yukseltiM: 0,
    maxIrtifaM: 0,
    yarisTarihi: sundayRace(12),
    deneyim: "6-24",
    enUzunYarisKm: 10,
    haftalikKm: 30,
    enUzunKosuKm: 12,
    gunSayisi: 4,
    uzunGun: 6,
    yokusErisim: true,
    gunlukSureDk: 60,
    saglik: false,
    saglikNot: "",
    kamp: false,
    yalinAyak: false,
    hedef: "bitirmek",
    ...partial,
  };
}

function kmOf(plan: Plan): number[] {
  return plan.haftalar.map((w) => w.kmAntrenman);
}

describe("örnek programlar", () => {
  it("başlangıç 5K, 10 hafta, 3 gün, yürü-koş", () => {
    const plan = generatePlan(
      athlete({
        ad: "Ayşe Demir",
        yas: 34,
        mesafe: "5K",
        mesafeKm: 5,
        mesafeEtiket: "5K",
        zemin: "asfalt",
        yarisTarihi: sundayRace(10),
        deneyim: "hic",
        enUzunYarisKm: 0,
        haftalikKm: 0,
        enUzunKosuKm: 0,
        gunSayisi: 3,
        yokusErisim: false,
        gunlukSureDk: 45,
      }),
      { today: TODAY },
    );

    expect(plan.seviye).toBe("baslangic");
    expect(plan.walkRun).toBe(true);
    expect(plan.haftaSayisi).toBe(10);
    expect(plan.sikistirilmis).toBe(true);
    expect(plan.uyarilar.some((u) => u.kod === "sure_12")).toBe(true);
    expect(plan.dinlenmeGunu).toBeGreaterThanOrEqual(2);
    const text = planSearchText(plan);
    expect(text.toLocaleLowerCase("tr")).toContain("yürü");
    expect(text.toLocaleLowerCase("tr")).toContain("squat");
    expect(text).not.toMatch(/3×2000|12K tempolu|8×200 m yokuş, %70–80/);
    expect(plan.haftalar.at(-1)?.gunler.some((g) => g.tip === "yaris" && g.mesafeKm === 5)).toBe(true);
    const maxLong = Math.max(
      ...plan.haftalar.slice(0, -1).map((w) => w.gunler.find((g) => g.tip === "uzun")?.mesafeKm ?? 0),
    );
    expect(maxLong).toBeLessThanOrEqual(12);
    expect(plan.planlananPikKm).toBeLessThanOrEqual(30);
    expect(kmOf(plan).every((km) => km > 0 && km < 40)).toBe(true);
  });

  it("orta seviye 21K, 12 hafta, 4 gün", () => {
    const plan = generatePlan(
      athlete({
        ad: "Mehmet Kaya",
        yas: 32,
        mesafe: "21K",
        mesafeKm: 21.1,
        mesafeEtiket: "Yarı maraton (21K)",
        yarisTarihi: sundayRace(12),
        deneyim: "6-24",
        haftalikKm: 32,
        enUzunKosuKm: 14,
        enUzunYarisKm: 10,
        gunSayisi: 4,
        yokusErisim: true,
        hedef: "bitirmek",
      }),
      { today: TODAY },
    );

    expect(plan.seviye).toBe("orta");
    expect(plan.haftaSayisi).toBe(12);
    expect(plan.sikistirilmis).toBe(false);
    expect(plan.uyarilar.some((u) => u.kod === "sure_12")).toBe(false);
    expect(plan.haftalar.filter((h) => h.etap === "temel")).toHaveLength(0);
    expect(plan.haftalar.filter((h) => h.etap === "etap1")).toHaveLength(4);
    expect(plan.haftalar.filter((h) => h.etap === "etap2")).toHaveLength(4);
    expect(plan.haftalar.filter((h) => h.etap === "etap3")).toHaveLength(4);
    expect(plan.haftalar[0].mixEtiket).toContain("%80");
    expect(plan.haftalar[8].mixEtiket).toContain("%30");
    const text = planSearchText(plan);
    expect(text).toMatch(/Tempolu|tempolu/);
    expect(text).toMatch(/Yokuş|yokuş/);
    expect(text).toMatch(/3×400|4×600|6×800|4×1000/);
    const trainLongs = plan.haftalar.slice(0, -1).map((w) => w.uzunKm);
    expect(Math.max(...trainLongs)).toBeLessThanOrEqual(21.5);
    expect(plan.haftalar.at(-2)?.uzunKm).toBeLessThanOrEqual(16);
    expect(plan.planlananPikKm).toBeGreaterThanOrEqual(25);
    expect(plan.planlananPikKm).toBeLessThanOrEqual(65);
    expect(plan.haftalar.at(-1)?.taper).toBe(true);
    expectPhase3NotHigher(plan);
  });

  it("ileri 100K patika, 16 hafta, 6 gün, 3000 m+", () => {
    const plan = generatePlan(
      athlete({
        ad: "Deniz Aslan",
        yas: 38,
        cinsiyet: "erkek",
        mesafe: "100K",
        mesafeKm: 100,
        mesafeEtiket: "Ultra 100K",
        zemin: "patika",
        yukseltiM: 3200,
        maxIrtifaM: 2750,
        yarisTarihi: sundayRace(16),
        deneyim: "yarisci",
        enUzunYarisKm: 56,
        haftalikKm: 75,
        enUzunKosuKm: 30,
        gunSayisi: 6,
        yokusErisim: true,
        gunlukSureDk: 120,
        kamp: true,
        hedef: "bitirmek",
        performans: { km: 42.2, dakika: 210 },
      }),
      { today: TODAY },
    );

    expect(plan.seviye).toBe("ileri");
    expect(plan.haftaSayisi).toBe(16);
    expect(plan.walkRun).toBe(false);
    expect(plan.haftalar.filter((h) => h.etap === "temel")).toHaveLength(4);
    expect(plan.dinlenmeGunu).toBe(1);
    expect(plan.uyarilar.some((u) => u.kod === "irtifa" && u.metin.includes("%20"))).toBe(true);
    expect(plan.haftalar.some((h) => h.irtifaHedefM && h.irtifaHedefM > 0)).toBe(true);
    const text = planSearchText(plan);
    expect(text).toMatch(/yokuş|Yokuş/);
    expect(text).toMatch(/Süre hedefi/);
    expect(text).toMatch(/Arka arkaya/);
    expect(text).toMatch(/60–80 g|60-80/);
    const longs = plan.haftalar.slice(0, -1).map((w) => w.gunler.find((g) => g.tip === "uzun")?.mesafeKm ?? 0);
    expect(Math.max(...longs)).toBeLessThanOrEqual(38);
    expect(Math.max(...longs)).toBeGreaterThanOrEqual(21);
    expect(plan.haftalar.at(-2)?.uzunKm).toBeLessThanOrEqual(21.5);
    expect(plan.haftalar.filter((h) => h.taper)).toHaveLength(3);
    expect(plan.pace.sayisal).toBe(true);
    expect(plan.pace.kaynak).toBe("varsayilan");
    expectPhase3NotHigher(plan);
    expect(plan.haftalar.every((h) => h.gunler.filter((g) => g.tip === "dinlenme").length >= 1)).toBe(true);
  });
});

describe("kenar durumlar", () => {
  it("4 hafta sıkışır, 52 hafta temel evreyi uzatır", () => {
    const short = generatePlan(
      athlete({
        mesafe: "10K",
        mesafeKm: 10,
        mesafeEtiket: "10K",
        yarisTarihi: sundayRace(4),
        deneyim: "0-6",
        haftalikKm: 15,
        enUzunKosuKm: 8,
        gunSayisi: 3,
      }),
      { today: TODAY },
    );
    expect(short.haftaSayisi).toBe(4);
    expect(short.uyarilar.some((u) => u.kod === "sure_12")).toBe(true);
    expect(short.haftalar.at(-1)?.gunler.some((g) => g.tip === "yaris")).toBe(true);

    const year = generatePlan(
      athlete({
        mesafe: "42K",
        mesafeKm: 42.2,
        mesafeEtiket: "Maraton (42K)",
        yarisTarihi: sundayRace(52),
        deneyim: "2+",
        haftalikKm: 40,
        enUzunKosuKm: 18,
        enUzunYarisKm: 21,
        gunSayisi: 5,
      }),
      { today: TODAY },
    );
    expect(year.haftaSayisi).toBe(52);
    expect(year.haftalar.filter((h) => h.etap === "temel").length).toBe(40);
  });

  it("7 gün seçilse de dinlenme günü kalır", () => {
    const plan = generatePlan(
      athlete({
        mesafe: "42K",
        mesafeKm: 42.2,
        mesafeEtiket: "Maraton (42K)",
        deneyim: "yarisci",
        haftalikKm: 70,
        enUzunKosuKm: 28,
        enUzunYarisKm: 42,
        gunSayisi: 7,
        gunlukSureDk: 90,
        hedef: "sure",
      }),
      { today: TODAY },
    );
    expect(plan.antrenmanGunu).toBe(6);
    expect(plan.haftalar.every((h) => h.gunler.some((g) => g.tip === "dinlenme"))).toBe(true);
  });

  it("50 yaş ve sağlık notu hacmi düşürür, tek sefer", () => {
    const young = generatePlan(baseForVolume({ yas: 32, saglik: false }), { today: TODAY });
    const older = generatePlan(baseForVolume({ yas: 58, saglik: false }), { today: TODAY });
    const both = generatePlan(baseForVolume({ yas: 58, saglik: true, saglikNot: "diz" }), { today: TODAY });
    const sum = (plan: Plan) => plan.haftalar.reduce((a, w) => a + w.kmAntrenman, 0);
    expect(sum(older)).toBeLessThan(sum(young));
    expect(sum(both)).toBeLessThanOrEqual(sum(older) + 1);
    expect(older.uyarilar.some((u) => u.metin.toLocaleLowerCase("tr").includes("doktor"))).toBe(true);
    expect(planSearchText(both)).not.toMatch(/ağrı kesici|aspirin|ağrıyı yok say/i);
  });

  it("yalın ayak yarışa 3 hafta kala kesilir", () => {
    const plan = generatePlan(
      athlete({
        mesafe: "50K",
        mesafeKm: 50,
        mesafeEtiket: "Ultra 50K",
        zemin: "patika",
        deneyim: "2+",
        haftalikKm: 55,
        enUzunKosuKm: 24,
        enUzunYarisKm: 42,
        gunSayisi: 5,
        yalinAyak: true,
        yarisTarihi: sundayRace(12),
      }),
      { today: TODAY },
    );
    const early = plan.haftalar.slice(0, 4).some((w) => w.gunler.some((g) => g.notlar.includes("Yalın ayak")));
    const late = plan.haftalar.slice(-3).every((w) => w.gunler.every((g) => !g.notlar.includes("Yalın ayak")));
    expect(early).toBe(true);
    expect(late).toBe(true);
  });

  it("aynı girdi aynı programı üretir", () => {
    const input = athlete({
      mesafe: "30K",
      mesafeKm: 30,
      mesafeEtiket: "30K",
      zemin: "dag",
      yukseltiM: 1400,
      maxIrtifaM: 2100,
      kamp: true,
    });
    const a = generatePlan(input, { today: TODAY });
    const b = generatePlan(input, { today: TODAY });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.kaynakDisi).toContain("pace_riegel_rpe");
    expect(a.kaynakDisi).toContain("artis_yuzde_10");
    expect(a.pace.kitapNotu).not.toMatch(/Riegel/);
  });

  it("tüm mesafeler program üretir", () => {
    const cases: Array<[MesafeId, number, string]> = [
      ["5K", 5, "5K"],
      ["10K", 10, "10K"],
      ["21K", 21.1, "21K"],
      ["30K", 30, "30K"],
      ["42K", 42.2, "42K"],
      ["patika-15-30", 25, "Patika 25K"],
      ["50K", 50, "50K"],
      ["60-70K", 65, "65K"],
      ["100K", 100, "100K"],
      ["120K", 120, "120K"],
      ["160K+", 170, "170K"],
      ["diger", 15, "15K"],
    ];
    for (const [id, km, etiket] of cases) {
      const plan = generatePlan(
        athlete({
          mesafe: id,
          mesafeKm: km,
          mesafeEtiket: etiket,
          zemin: km >= 50 ? "patika" : "asfalt",
          deneyim: km >= 80 ? "yarisci" : km >= 42 ? "2+" : "6-24",
          haftalikKm: km >= 80 ? 70 : km >= 42 ? 45 : 25,
          enUzunKosuKm: km >= 80 ? 28 : km >= 42 ? 20 : 12,
          enUzunYarisKm: km >= 80 ? 50 : km >= 42 ? 21 : 10,
          gunSayisi: km >= 50 ? 5 : 4,
          gunlukSureDk: km >= 80 ? 120 : 60,
          yarisTarihi: sundayRace(km >= 80 ? 16 : 12),
          hedef: "sure",
        }),
        { today: TODAY },
      );
      expect(plan.haftalar.length).toBeGreaterThanOrEqual(12);
      expect(plan.haftalar.at(-1)?.gunler.some((g) => g.tip === "yaris")).toBe(true);
    }
  });
});

describe("doğrulama", () => {
  it("eksik ve imkânsız alanları reddeder", () => {
    const form = emptyForm();
    const bad = validate(form, TODAY);
    expect(bad.value).toBeUndefined();
    expect(bad.errors.ad).toBeTruthy();
    expect(bad.errors.mesafe).toBeTruthy();

    const soon = { ...filledForm(), yarisTarihi: "2026-12-20" };
    expect(validate(soon, TODAY).errors.yarisTarihi).toMatch(/4 hafta/);

    const far = { ...filledForm(), yarisTarihi: "2028-06-01" };
    expect(validate(far, TODAY).errors.yarisTarihi).toMatch(/52/);

    const young = { ...filledForm(), yas: "13" };
    expect(validate(young, TODAY).errors.yas).toBeTruthy();

    const fast = { ...filledForm(), performansMesafe: "5", performansSure: "10:00" };
    expect(validate(fast, TODAY).errors.performansSure).toBeTruthy();
  });

  it("geçerli formu sporcu girdisine çevirir", () => {
    const result = validate(filledForm(), TODAY);
    expect(result.errors).toEqual({});
    expect(result.value?.ad).toBe("Ayşe Demir");
    expect(result.value?.mesafeKm).toBe(21.1);
    expect(result.value?.gunSayisi).toBe(4);
  });
});

function expectPhase3NotHigher(plan: Plan) {
  const peak = (kind: Plan["haftalar"][number]["etap"]) => {
    const rows = plan.haftalar.filter((w) => w.etap === kind && !w.taper && !w.toparlanma);
    if (!rows.length) return null;
    return Math.max(...rows.map((w) => w.kmAntrenman));
  };
  const p2 = peak("etap2");
  const p3 = peak("etap3");
  if (p2 !== null && p3 !== null) expect(p3).toBeLessThanOrEqual(p2 + 0.5);
}

function baseForVolume(over: Partial<AthleteInput>): AthleteInput {
  return athlete({
    mesafe: "21K",
    mesafeKm: 21.1,
    mesafeEtiket: "Yarı maraton (21K)",
    deneyim: "2+",
    haftalikKm: 45,
    enUzunKosuKm: 18,
    enUzunYarisKm: 21,
    gunSayisi: 5,
    gunlukSureDk: 90,
    hedef: "sure",
    yarisTarihi: sundayRace(12),
    ...over,
  });
}

function filledForm() {
  return {
    ...emptyForm(),
    ad: "Ayşe Demir",
    yas: "34",
    mesafe: "21K" as const,
    zemin: "asfalt" as const,
    yarisTarihi: sundayRace(12),
    deneyim: "6-24" as const,
    haftalikKm: "32",
    enUzunKosu: "14",
    gunSayisi: "4" as const,
    yokusErisim: "evet" as const,
  };
}
