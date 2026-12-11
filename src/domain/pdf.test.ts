import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { addDays, formatISODate, parseISODate } from "./dates";
import { generatePlan } from "./generate";
import { buildPdf } from "./pdf";
import type { AthleteInput } from "./types";

describe("PDF", () => {
  it("Türkçe karakterleri gömülü fontla yazar", () => {
    const today = parseISODate("2026-12-07");
    const input: AthleteInput = {
      ad: "Çağrı Öğüt",
      yas: 36,
      mesafe: "21K",
      mesafeKm: 21.1,
      mesafeEtiket: "Yarı maraton (21K)",
      zemin: "patika",
      yukseltiM: 900,
      maxIrtifaM: 1800,
      yarisTarihi: formatISODate(addDays(today, 12 * 7 - 1)),
      deneyim: "6-24",
      enUzunYarisKm: 10,
      haftalikKm: 28,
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
    };
    const plan = generatePlan(input, { today });
    const fonts = {
      regular: readFileSync("public/fonts/NotoSans-Regular.ttf").toString("base64"),
      bold: readFileSync("public/fonts/NotoSans-Bold.ttf").toString("base64"),
    };
    const doc = buildPdf(plan, fonts, false);
    const latin = Buffer.from(doc.output("arraybuffer")).toString("latin1");
    expect(latin.startsWith("%PDF")).toBe(true);
    expect(latin).toContain("NotoSans");
    const text = decodePdfText(latin);
    for (const word of ["Peykrun", "Çağrı", "Öğüt", "ısınma", "Güç", "Çarşamba", "Kukul"]) {
      expect(text, word).toContain(word);
    }
    expect(doc.getNumberOfPages()).toBeGreaterThan(8);
  });
});

function decodePdfText(pdf: string): string {
  const map = new Map<string, string>();
  const cmapStart = pdf.indexOf("beginbfchar");
  const cmapEnd = pdf.indexOf("endbfchar");
  const cmap = pdf.slice(cmapStart, cmapEnd);
  for (const match of cmap.matchAll(/<([0-9A-Fa-f]+)><([0-9A-Fa-f]+)>/g)) {
    map.set(match[1].toLowerCase(), String.fromCharCode(Number.parseInt(match[2], 16)));
  }
  const body = pdf.slice(0, cmapStart);
  let out = "";
  for (const match of body.matchAll(/<([0-9A-Fa-f]+)>/g)) {
    const hex = match[1];
    if (hex.length < 4 || hex.length % 4 !== 0) continue;
    let word = "";
    let ok = true;
    for (let i = 0; i < hex.length; i += 4) {
      const ch = map.get(hex.slice(i, i + 4).toLowerCase());
      if (!ch) {
        ok = false;
        break;
      }
      word += ch;
    }
    if (ok) out += `${word}\n`;
  }
  return out;
}
