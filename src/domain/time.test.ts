import { describe, expect, it } from "vitest";
import { parseSure } from "./time";
import { emptyForm, validate } from "./validate";
import { parseISODate, addDays, formatISODate } from "./dates";

const TODAY = parseISODate("2026-12-07");

function filled() {
  return {
    ...emptyForm(),
    ad: "Ayşe Demir",
    yas: "34",
    mesafe: "21K" as const,
    zemin: "asfalt" as const,
    yarisTarihi: formatISODate(addDays(TODAY, 12 * 7 - 1)),
    deneyim: "6-24" as const,
    haftalikKm: "32",
    enUzunKosu: "14",
    gunSayisi: "4" as const,
    yokusErisim: "evet" as const,
  };
}

describe("süre ayrıştırma", () => {
  it("55:00 on dakikadır, 5:30:00 beş buçuk saattir", () => {
    expect(parseSure("55:00", 10)).toBe(55);
    expect(parseSure("55:00")).toBe(55);
    expect(parseSure("5:30:00", 50)).toBe(330);
    expect(parseSure("3:45:00", 42.2)).toBe(225);
    expect(parseSure("3:45", 42.2)).toBe(225);
    expect(parseSure("48:30", 10)).toBe(48.5);
  });

  it("form 55:00 ve 5:30:00 kabul eder", () => {
    const ten = validate({ ...filled(), performansMesafe: "10", performansSure: "55:00" }, TODAY);
    expect(ten.errors.performansSure).toBeUndefined();
    expect(ten.value?.performans?.dakika).toBe(55);

    const ultra = validate({ ...filled(), mesafe: "50K", performansMesafe: "50", performansSure: "5:30:00" }, TODAY);
    expect(ultra.errors.performansSure).toBeUndefined();
    expect(ultra.value?.performans?.dakika).toBe(330);

    const fast = validate({ ...filled(), performansMesafe: "5", performansSure: "10:00" }, TODAY);
    expect(fast.errors.performansSure).toBeTruthy();
  });
});
