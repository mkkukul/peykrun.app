import type { Level, MesafeId } from "./types";

/** Rules taken from Kukul's books. Page tags are internal. */
export const KITAP = {
  minHaftaTercih: 12,
  etap: [
    { d: 80, h: 10, g: 10, ad: "Etap 1 — Dayanıklılık" },
    { d: 65, h: 15, g: 20, ad: "Etap 2 — Güç köprüsü" },
    { d: 30, h: 60, g: 10, ad: "Etap 3 — Hız ve pik" },
  ],
  uzunMerdiven: [21, 28, 32, 38],
  yarisOncesiUzunKm: 21,
  tempoDk: 20,
  tempoKm: [12, 10, 8, 6],
  tempoYuzde: [70, 80, 90],
  yokusAna: "8×200 m",
  yokusBaslangic: ["8×50 m", "6×100 m"],
  yokusBaslangicYuzde: 50,
  yokusYuzde: [70, 80],
  isinmaDk: [15, 20],
  sogumaDk: [10, 15],
  squat: "3×12",
  lunge: "3×12 her bacak",
  dinlenmeMin: 1,
  karbSaat: [60, 80],
  karbYuklemeGun: [3, 4],
  karbYuklemeYuzde: [70, 75],
  irtifaEsikM: 2000,
  irtifaOnemliM: 2500,
  irtifaYavasYuzde: 20,
  siviKaybiYuzde: 3,
} as const;

/**
 * Gaps the books do not quantify. The UI must not present these as quotations
 * from Kemal Kukul's books.
 */
export const VARSAYILAN = {
  kaynakDisi: true as const,
  artis: 0.1,
  toparlanmaHer: 4,
  toparlanmaKesinti: 0.25,
  riegel: 1.06,
  hacimCarpanYasVeyaSaglik: 0.8,
  bitirmeHacimCarpan: 0.92,
  taperHafta: {
    kisa: 1,
    yari: 1,
    maraton: 2,
    ultra: 2,
    ultraUzun: 3,
  },
} as const;

export interface MesafeSpec {
  id: MesafeId;
  etiket: string;
  km: number;
  ultra: boolean;
  trailBias: boolean;
  /** Peak weekly km by level: başlangıç, orta, ileri. Planning default. */
  pik: [number, number, number];
  /** Long-run ceiling by level. Ultra ladder 21/28/32/38 is the book ceiling; shorter races are scaled. */
  uzunTavan: [number, number, number];
  taper: number;
}

export const MESAFELER: MesafeSpec[] = [
  { id: "5K", etiket: "5K", km: 5, ultra: false, trailBias: false, pik: [18, 30, 42], uzunTavan: [8, 10, 12], taper: 1 },
  { id: "10K", etiket: "10K", km: 10, ultra: false, trailBias: false, pik: [24, 40, 55], uzunTavan: [12, 14, 16], taper: 1 },
  { id: "21K", etiket: "Yarı maraton (21K)", km: 21.1, ultra: false, trailBias: false, pik: [35, 50, 65], uzunTavan: [16, 18, 21], taper: 1 },
  { id: "30K", etiket: "30K", km: 30, ultra: false, trailBias: false, pik: [40, 58, 78], uzunTavan: [18, 22, 26], taper: 2 },
  { id: "42K", etiket: "Maraton (42K)", km: 42.2, ultra: false, trailBias: false, pik: [50, 70, 90], uzunTavan: [24, 28, 32], taper: 2 },
  { id: "patika-15-30", etiket: "Patika 15–30K", km: 21, ultra: false, trailBias: true, pik: [28, 45, 60], uzunTavan: [14, 18, 21], taper: 1 },
  { id: "50K", etiket: "Ultra 50K", km: 50, ultra: true, trailBias: true, pik: [60, 80, 100], uzunTavan: [26, 30, 34], taper: 2 },
  { id: "60-70K", etiket: "Ultra 60–70K", km: 65, ultra: true, trailBias: true, pik: [65, 90, 115], uzunTavan: [28, 32, 36], taper: 2 },
  { id: "100K", etiket: "Ultra 100K", km: 100, ultra: true, trailBias: true, pik: [80, 105, 130], uzunTavan: [30, 34, 38], taper: 3 },
  { id: "120K", etiket: "Ultra 120K", km: 120, ultra: true, trailBias: true, pik: [85, 112, 135], uzunTavan: [32, 36, 38], taper: 3 },
  { id: "160K+", etiket: "Ultra 160K+", km: 160, ultra: true, trailBias: true, pik: [90, 120, 145], uzunTavan: [32, 36, 38], taper: 3 },
  { id: "diger", etiket: "Diğer mesafe", km: 21, ultra: false, trailBias: false, pik: [35, 50, 65], uzunTavan: [16, 18, 21], taper: 1 },
];

export const GUN_ADLARI = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"] as const;

export const SEVIYE_ETIKET: Record<Level, string> = {
  baslangic: "Başlangıç",
  orta: "Orta",
  ileri: "İleri",
};

export const ZEMIN_ETIKET = {
  asfalt: "Asfalt",
  patika: "Patika",
  dag: "Dağ / Sky",
} as const;

export const KAYNAK_DISI_IDLERI = [
  "pace_riegel_rpe",
  "hacim_tablosu",
  "artis_yuzde_10",
  "toparlanma_haftasi_yuzdesi",
  "taper_suresi",
  "yuru_kos_programi",
  "kisa_mesafe_olcekleme",
  "uzun_kosu_esleme",
  "haftalik_irtifa_hedefi",
] as const;

export function specById(id: MesafeId): MesafeSpec {
  return MESAFELER.find((m) => m.id === id) ?? MESAFELER[2];
}

export function levelIndex(level: Level): 0 | 1 | 2 {
  if (level === "baslangic") return 0;
  if (level === "orta") return 1;
  return 2;
}

/** Planning-default peak and long-run ceiling for an arbitrary distance. */
export function scaledPeaks(km: number): { pik: [number, number, number]; uzun: [number, number, number]; taper: number; ultra: boolean } {
  const rows = [
    { km: 5, pik: [18, 30, 42] as [number, number, number], uzun: [8, 10, 12] as [number, number, number], taper: 1, ultra: false },
    { km: 10, pik: [24, 40, 55] as [number, number, number], uzun: [12, 14, 16] as [number, number, number], taper: 1, ultra: false },
    { km: 21.1, pik: [35, 50, 65] as [number, number, number], uzun: [16, 18, 21] as [number, number, number], taper: 1, ultra: false },
    { km: 30, pik: [40, 58, 78] as [number, number, number], uzun: [18, 22, 26] as [number, number, number], taper: 2, ultra: false },
    { km: 42.2, pik: [50, 70, 90] as [number, number, number], uzun: [24, 28, 32] as [number, number, number], taper: 2, ultra: false },
    { km: 50, pik: [60, 80, 100] as [number, number, number], uzun: [26, 30, 34] as [number, number, number], taper: 2, ultra: true },
    { km: 65, pik: [65, 90, 115] as [number, number, number], uzun: [28, 32, 36] as [number, number, number], taper: 2, ultra: true },
    { km: 100, pik: [80, 105, 130] as [number, number, number], uzun: [30, 34, 38] as [number, number, number], taper: 3, ultra: true },
    { km: 120, pik: [85, 112, 135] as [number, number, number], uzun: [32, 36, 38] as [number, number, number], taper: 3, ultra: true },
    { km: 160, pik: [90, 120, 145] as [number, number, number], uzun: [32, 36, 38] as [number, number, number], taper: 3, ultra: true },
  ];
  const clamped = Math.min(200, Math.max(5, km));
  let hi = rows.findIndex((r) => r.km >= clamped);
  if (hi <= 0) return rows[0];
  if (hi < 0) return rows[rows.length - 1];
  const a = rows[hi - 1];
  const b = rows[hi];
  const t = (clamped - a.km) / (b.km - a.km);
  const mix = (x: [number, number, number], y: [number, number, number]): [number, number, number] => [
    Math.round(x[0] + (y[0] - x[0]) * t),
    Math.round(x[1] + (y[1] - x[1]) * t),
    Math.round(x[2] + (y[2] - x[2]) * t),
  ];
  return {
    pik: mix(a.pik, b.pik),
    uzun: mix(a.uzun, b.uzun),
    taper: clamped >= 80 ? 3 : clamped >= 30 ? 2 : 1,
    ultra: clamped >= 50,
  };
}

export function mesafeEtiket(id: MesafeId, km: number): string {
  if (id === "patika-15-30") return `Patika ${trimKm(km)}K`;
  if (id === "diger") return `Özel ${trimKm(km)}K`;
  if (id === "160K+") return km > 160 ? `Ultra ${trimKm(km)}K` : "Ultra 160K+";
  return specById(id).etiket;
}

export function trimKm(km: number): string {
  const rounded = Math.round(km * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}
