import { VARSAYILAN } from "./constants";
import type { PaceBilgisi, Performans } from "./types";

export function formatPace(minPerKm: number): string {
  const total = Math.max(0, Math.round(minPerKm * 60));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function predictMinutes(perf: Performans, km: number): number {
  return perf.dakika * Math.pow(km / perf.km, VARSAYILAN.riegel);
}

export function buildPace(perf?: Performans, altitudeM = 0): PaceBilgisi {
  const kitapNotu =
    "Uzun ve kolay koşu rahat konuşma temposundadır. Tempolu koşu, maksimum hızın %70–80'i; hız haftalarında %90'a kadar çıkabilir. Kesik nefese düşmeden ses çıkarabiliyorsan tempo sürdürülebilir.";

  if (!perf) {
    return {
      sayisal: false,
      kaynak: "varsayilan",
      kolayDkPerKm: 7.2,
      tempoDkPerKm: 6.3,
      kitapNotu,
      satirlar: [
        { ad: "Kolay / uzun", deger: "RPE 3–4/10 · tam cümlelerle konuşulur" },
        { ad: "Tempolu", deger: "RPE 6–7/10 · maks. hızın %70–80'i" },
        { ad: "Hızlı tekrar", deger: "RPE 8/10 · maks. hızın %85–90'ı" },
        { ad: "Yokuş", deger: "RPE 6–7/10 · %70–80 güç (başlangıçta %50)" },
      ],
    };
  }

  const p10 = predictMinutes(perf, 10) / 10;
  const p21 = predictMinutes(perf, 21.0975) / 21.0975;
  const easyA = p21 * 1.12;
  const easyB = p21 * 1.25;
  const tempoA = p10 * 1.02;
  const tempoB = Math.max(p21 * 1.06, tempoA + 0.15);
  const intA = p10 * 0.93;
  const intB = p10 * 0.99;
  const satirlar = [
    { ad: "Kolay / uzun", deger: `${formatPace(easyA)}–${formatPace(easyB)}/km · RPE 3–4` },
    { ad: "Tempolu", deger: `${formatPace(tempoA)}–${formatPace(tempoB)}/km · %70–90 efor` },
    { ad: "Hızlı tekrar", deger: `${formatPace(intA)}–${formatPace(intB)}/km · RPE 8` },
    { ad: "Yokuş", deger: "Çıkışta efor %70–80; başlangıç seviyesi %50. İniş kontrollü." },
  ];

  if (altitudeM >= 2000) {
    const sample = formatPace(easyA);
    const slow = formatPace(easyA / 0.8);
    satirlar.push({
      ad: "İrtifa uyarısı",
      deger: `Yarış irtifasında hız yaklaşık %20 daha yavaş (${sample}/km deniz seviyesi → yaklaşık ${slow}/km).`,
    });
  }

  return {
    sayisal: true,
    kaynak: "varsayilan",
    kolayDkPerKm: (easyA + easyB) / 2,
    tempoDkPerKm: (tempoA + tempoB) / 2,
    kitapNotu,
    satirlar,
  };
}

export function formatSure(dk: number): string {
  const m = Math.max(0, Math.round(dk));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h <= 0) return `${r} dk`;
  if (r === 0) return `${h} sa`;
  return `${h} sa ${r} dk`;
}
