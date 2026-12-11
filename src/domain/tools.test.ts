import { describe, expect, it } from "vitest";
import { googleCalendarUrl, programIcs } from "./calendar";
import { generatePlan } from "./generate";
import { addDays, formatISODate, parseISODate } from "./dates";
import type { AthleteInput } from "./types";
import { decodeShare, encodeShare } from "./share";
import { emptyForm } from "./validate";
import { itraUrlGecerli } from "./itra";
import { hesaplaTempo } from "./paceCalc";
import { beslenmePlani } from "./nutrition";
import { parseActivity } from "./activity";
import { defterCsv } from "./logExport";
import { stravaAcik, stravaGirisAdresi } from "./strava";

const TODAY = parseISODate("2026-12-07");

function plan() {
  const input: AthleteInput = {
    ad: "Ayşe",
    yas: 34,
    mesafe: "10K",
    mesafeKm: 10,
    mesafeEtiket: "10K",
    zemin: "asfalt",
    yukseltiM: 0,
    maxIrtifaM: 0,
    yarisTarihi: formatISODate(addDays(TODAY, 10 * 7 - 1)),
    deneyim: "6-24",
    enUzunYarisKm: 10,
    haftalikKm: 25,
    enUzunKosuKm: 10,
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
  return generatePlan(input, { today: TODAY });
}

describe("takvim, paylaşım ve araçlar", () => {
  it("Google bağlantısı ve ICS hatırlatması üretir", () => {
    const ready = plan();
    const seans = ready.haftalar[0].gunler.find((item) => item.tip !== "dinlenme");
    expect(seans).toBeTruthy();
    const url = googleCalendarUrl(ready, seans!);
    expect(url.startsWith("https://calendar.google.com/calendar/render?")).toBe(true);
    expect(new URL(url).searchParams.get("text")).toContain(seans!.baslik);
    const ics = programIcs(ready, new Date("2026-12-07T00:00:00Z"));
    expect(ics).toContain("BEGIN:VALARM");
    expect(ics).toContain("TRIGGER:-PT60M");
    expect(ics).toContain("BEGIN:VCALENDAR");
  });

  it("form bağlantısı aynı formu geri açar", () => {
    const form = { ...emptyForm(), ad: "Ayşe Demir", yas: "34", mesafe: "10K" as const, hedefSure: "55:00" };
    const token = encodeShare({ form, gecmis: [], itra: { url: "https://itra.run/runners/1", puan: 540 } });
    const back = decodeShare(token);
    expect(back?.form.ad).toBe("Ayşe Demir");
    expect(back?.form.hedefSure).toBe("55:00");
    expect(back?.itra.puan).toBe(540);
  });

  it("yalnızca itra.run bağlantısını kabul eder", () => {
    expect(itraUrlGecerli("https://itra.run/runners/abc")).toBe(true);
    expect(itraUrlGecerli("https://www.itra.run/runner/1")).toBe(true);
    expect(itraUrlGecerli("http://itra.run/runners/abc")).toBe(false);
    expect(itraUrlGecerli("https://itra.run.evil.com/runners/abc")).toBe(false);
    expect(itraUrlGecerli("https://evil.com/itra.run")).toBe(false);
  });

  it("tempo ve efor kilometresini hesaplar", () => {
    const result = hesaplaTempo({ km: 10, dakika: 55, tempo: null, dPlusM: 500 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.tempo).toBeCloseTo(5.5, 5);
    expect(result.value.eforKm).toBe(15);
  });

  it("beslenme planı kitaptaki 60–80 gramı yazar", () => {
    const result = beslenmePlani({ saat: 2, istasyonDakika: 60, mesafeKm: 42 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.saatler).toHaveLength(2);
    expect(result.value.saatler[0].karbon).toContain("60");
    expect(result.value.saatler[0].karbon).toContain("80");
    expect(result.value.istasyonlar).toHaveLength(2);
    expect(result.value.notlar.join(" ")).toMatch(/genel öneri, kişiye göre değişir/i);
  });

  it("örnek FIT dosyasından mesafe, D+ ve süreyi okur", () => {
    const file = sampleFit({ distance: 1_000_000, ascent: 250, timer: 3_600_000, start: fitStamp("2026-06-01") });
    const parsed = parseActivity("kosu.fit", file);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.value.mesafeKm).toBe(10);
    expect(parsed.value.dPlusM).toBe(250);
    expect(parsed.value.sureDk).toBe(60);
    expect(parsed.value.tarih).toBe("2026-06-01");
  });

  it("defteri Excel noktalı virgülüyle yazar", () => {
    const ready = plan();
    const csv = defterCsv(ready, []);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.split("\r\n")[0]).toContain("Tarih;Hafta;Seans");
  });

  it("boş Strava ayarını kapalı sayar", () => {
    expect(stravaAcik({ workerUrl: "", clientId: "" })).toBe(false);
    expect(stravaAcik({ workerUrl: "https://peykrun.example.workers.dev", clientId: "12345" })).toBe(true);
    const url = stravaGirisAdresi({ workerUrl: "https://peykrun.example.workers.dev", clientId: "12345" }, "https://peykrun.vercel.app/");
    expect(url).toContain("/authorize");
    expect(url).toContain(encodeURIComponent("https://peykrun.vercel.app/"));
  });
});

function fitStamp(iso: string): number {
  const epoch = Date.UTC(1989, 11, 31) / 1000;
  return Math.round(Date.parse(`${iso}T00:00:00Z`) / 1000 - epoch);
}

function sampleFit(values: { distance: number; ascent: number; timer: number; start: number }): Uint8Array {
  const fields = [
    [9, 4, 0x86],
    [22, 2, 0x84],
    [8, 4, 0x86],
    [2, 4, 0x86],
  ];
  const def = [0x40, 0x00, 0x00, 18, 0x00, fields.length, ...fields.flat()];
  const data = [0x00, ...u32(values.distance), ...u16(values.ascent), ...u32(values.timer), ...u32(values.start)];
  const body = [...def, ...data];
  const header = [14, 0x10, 0x4b, 0x08, ...u32(body.length), ...Array.from(".FIT", (char) => char.charCodeAt(0)), 0, 0];
  return Uint8Array.from([...header, ...body]);
}

function u16(value: number): number[] {
  return [value & 0xff, (value >> 8) & 0xff];
}

function u32(value: number): number[] {
  return [value & 0xff, (value >> 8) & 0xff, (value >> 16) & 0xff, (value >>> 24) & 0xff];
}
