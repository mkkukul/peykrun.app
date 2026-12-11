import { describe, expect, it } from "vitest";
import { applyRace, mesafeFromKm, YARISLAR_2026 } from "./races2026";
import { emptyForm } from "./validate";

const DPLUS: Record<string, number> = {
  "sumela-61": 2968,
  "sumela-10": 776,
  "palandoken-53": 2460,
  "palandoken-5": 1000,
  "efes-itra": 2380,
};

describe("2026 yarış listesi", () => {
  it("yalnızca gazetede yazan irtifayı doldurur", () => {
    expect(YARISLAR_2026.length).toBeGreaterThan(50);
    const ids = new Set<string>();
    for (const race of YARISLAR_2026) {
      expect(ids.has(race.id)).toBe(false);
      ids.add(race.id);
      expect(race.yaris.length).toBeGreaterThan(2);
      expect(race.yer.length).toBeGreaterThan(2);
      expect(race.tarih).toContain("2026");
      expect(race.km).toBeGreaterThan(0);
      if (race.id in DPLUS) expect(race.dPlus).toBe(DPLUS[race.id]);
      else expect(race.dPlus).toBeNull();
    }
    expect(YARISLAR_2026.find((race) => race.id === "palandoken-5")?.maxIrtifa).toBe(3176);
    expect(YARISLAR_2026.find((race) => race.id === "efes-120")?.dPlus).toBeNull();
    expect(YARISLAR_2026.find((race) => race.id === "efes-120")?.km).toBe(120);
  });

  it("seçilen yarış mesafe ve D+ değerini forma yazar", () => {
    const sumela = YARISLAR_2026.find((race) => race.id === "sumela-61");
    if (!sumela) throw new Error("sumela");
    const form = applyRace(emptyForm(), sumela);
    expect(form.yukselti).toBe("2968");
    expect(form.zemin).toBe("patika");
    expect(form.mesafe).toBe("diger");
    expect(form.digerKm).toBe("61");
    expect(form.seciliYarisId).toBe("sumela-61");

    const ten = YARISLAR_2026.find((race) => race.id === "sumela-10");
    if (!ten) throw new Error("10");
    expect(applyRace(emptyForm(), ten).mesafe).toBe("10K");

    const emptyClimb = YARISLAR_2026.find((race) => race.id === "cappadocia-119");
    if (!emptyClimb) throw new Error("cappadocia");
    expect(applyRace({ ...emptyForm(), yukselti: "999" }, emptyClimb).yukselti).toBe("");
  });

  it("bilinen mesafeleri hazır kutulara koyar", () => {
    expect(mesafeFromKm(42, "patika").mesafe).toBe("42K");
    expect(mesafeFromKm(50, "patika").mesafe).toBe("50K");
    expect(mesafeFromKm(22, "patika").mesafe).toBe("patika-15-30");
    expect(mesafeFromKm(70.21, "patika").digerKm).toBe("70.21");
  });
});
