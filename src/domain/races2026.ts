import type { FormValues, Zemin } from "./types";

/** 2026 Türkiye ultra/trail courses named in Ultra Trail Gazetesi (Aralık 2026, sayı 1).
 * Distances and D+ are copied from that issue. Missing D+ stays null — nothing is guessed.
 */
export interface KatalogParkur {
  id: string;
  yaris: string;
  parkur: string;
  yer: string;
  tarih: string;
  km: number;
  dPlus: number | null;
  maxIrtifa: number | null;
  zemin: Zemin;
  not?: string;
}

export const YARISLAR_2026: KatalogParkur[] = [
  { id: "nif-60", yaris: "Nif Ultra Trail", parkur: "60K", yer: "İzmir", tarih: "14 Şubat 2026", km: 60, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "nif-40", yaris: "Nif Ultra Trail", parkur: "40K", yer: "İzmir", tarih: "14 Şubat 2026", km: 40, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "bodrun-60", yaris: "Bodrun Ultra Maratonu", parkur: "60K", yer: "Bodrum, Muğla", tarih: "15 Şubat 2026", km: 60, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "heliz-45", yaris: "Heliz Kaş Ultra Trail", parkur: "45K", yer: "Kaş, Antalya", tarih: "28 Şubat 2026", km: 45, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "lidya-40", yaris: "Lidya Kral Yolu Trail", parkur: "40K", yer: "Salihli, Manisa", tarih: "15 Mart 2026", km: 40, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "alanya-68", yaris: "Alanya Ultra Trail", parkur: "68K", yer: "Antalya", tarih: "28 Mart 2026", km: 68, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "alanya-42", yaris: "Alanya Ultra Trail", parkur: "42K", yer: "Antalya", tarih: "28 Mart 2026", km: 42, dPlus: null, maxIrtifa: null, zemin: "patika" },
  {
    id: "efes-120",
    yaris: "Efes Ultra Maratonu",
    parkur: "120K (planlanan)",
    yer: "Selçuk, İzmir",
    tarih: "28 Mart 2026",
    km: 120,
    dPlus: null,
    maxIrtifa: null,
    zemin: "patika",
    not: "2026'da yağmur nedeniyle 70. km'de kesildi. 120 km'nin irtifası bu sayıda yok.",
  },
  {
    id: "efes-itra",
    yaris: "Efes Ultra Maratonu",
    parkur: "ITRA 70,21 km",
    yer: "Selçuk, İzmir",
    tarih: "28 Mart 2026",
    km: 70.21,
    dPlus: 2380,
    maxIrtifa: null,
    zemin: "patika",
    not: "ITRA, kısaltılmış parkuru 70,21 km ve +2.380 m olarak listeliyor.",
  },
  { id: "efes-61", yaris: "Efes Ultra Maratonu", parkur: "61K", yer: "Selçuk, İzmir", tarih: "28 Mart 2026", km: 61, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "egirdir-60", yaris: "Eğirdir Ultra Trail", parkur: "60K", yer: "Eğirdir, Isparta", tarih: "25 Nisan 2026", km: 60, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "gomeda-50", yaris: "Gomeda Ultra Trail", parkur: "50K", yer: "Mustafapaşa, Nevşehir", tarih: "2 Mayıs 2026", km: 50, dPlus: null, maxIrtifa: null, zemin: "patika" },
  {
    id: "kremna-20",
    yaris: "Kremna Sky Run",
    parkur: "20K",
    yer: "Bucak, Burdur",
    tarih: "3 Mayıs 2026",
    km: 20,
    dPlus: null,
    maxIrtifa: null,
    zemin: "dag",
    not: "Gazete bunu skyrunning diye ayırır; ultra mesafe sınırının altındadır.",
  },
  {
    id: "tahtali-41",
    yaris: "Corendon Tahtalı Run to Sky",
    parkur: "41K",
    yer: "Kemer, Antalya",
    tarih: "8–10 Mayıs 2026",
    km: 41,
    dPlus: null,
    maxIrtifa: null,
    zemin: "dag",
    not: "Gazete bunu skyrunning diye ayırır.",
  },
  { id: "frig-54", yaris: "Frig Ultramaratonu", parkur: "54K", yer: "Afyonkarahisar", tarih: "16 Mayıs 2026", km: 54, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "caretta-34", yaris: "Run Caretta Run", parkur: "34K", yer: "Dalyan, Muğla", tarih: "24 Mayıs 2026", km: 34, dPlus: null, maxIrtifa: null, zemin: "patika" },
  {
    id: "caretta-10",
    yaris: "Run Caretta Run",
    parkur: "10K",
    yer: "Dalyan, Muğla",
    tarih: "24 Mayıs 2026",
    km: 10,
    dPlus: null,
    maxIrtifa: null,
    zemin: "asfalt",
    not: "Gazete 10K parkurunu yol koşusu diye ayırır.",
  },
  {
    id: "caretta-5",
    yaris: "Run Caretta Run",
    parkur: "5K",
    yer: "Dalyan, Muğla",
    tarih: "24 Mayıs 2026",
    km: 5,
    dPlus: null,
    maxIrtifa: null,
    zemin: "asfalt",
    not: "Gazete 5K parkurunu yol koşusu diye ayırır.",
  },
  {
    id: "sumela-61",
    yaris: "Ultra Sümela",
    parkur: "61K",
    yer: "Maçka / Altındere Vadisi, Trabzon",
    tarih: "6 Haziran 2026",
    km: 61,
    dPlus: 2968,
    maxIrtifa: null,
    zemin: "patika",
    not: "ITRA: 59,12 km, +2.968 m. Süre sınırı 12 saat. Mesafe, duyurulan 61 km.",
  },
  { id: "sumela-22", yaris: "Ultra Sümela", parkur: "22K", yer: "Maçka / Altındere Vadisi, Trabzon", tarih: "6 Haziran 2026", km: 22, dPlus: null, maxIrtifa: null, zemin: "patika" },
  {
    id: "sumela-10",
    yaris: "Ultra Sümela",
    parkur: "10K",
    yer: "Maçka / Altındere Vadisi, Trabzon",
    tarih: "6 Haziran 2026",
    km: 10,
    dPlus: 776,
    maxIrtifa: null,
    zemin: "patika",
    not: "ITRA: 9,47 km, +776 m. Mesafe, duyurulan 10 km.",
  },
  { id: "sandras-70", yaris: "Sandras Ultra Trail", parkur: "70K", yer: "Beyağaç, Denizli", tarih: "6 Haziran 2026", km: 70, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "sandras-50", yaris: "Sandras Ultra Trail", parkur: "50K", yer: "Beyağaç, Denizli", tarih: "6 Haziran 2026", km: 50, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "karagecit-50", yaris: "Karageçit Trail", parkur: "50K", yer: "Tarsus, Mersin", tarih: "7 Haziran 2026", km: 50, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "sapanca-55", yaris: "Sapanca Ultra Maratonu", parkur: "55K", yer: "Sapanca, Sakarya", tarih: "13 Haziran 2026", km: 55, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "amanos-50", yaris: "Amanos Ultra Trail", parkur: "50K", yer: "Zorkun, Osmaniye", tarih: "28 Haziran 2026", km: 50, dPlus: null, maxIrtifa: null, zemin: "patika" },
  {
    id: "palandoken-53",
    yaris: "Run to Stars",
    parkur: "53K Nenehatun",
    yer: "Palandöken Dağı, Erzurum",
    tarih: "3–4 Temmuz 2026",
    km: 53,
    dPlus: 2460,
    maxIrtifa: null,
    zemin: "dag",
    not: "ITRA: 51,54 km, +2.460 m. Organizatör +3.100 m diyor. Burada ITRA tırmanışı yazıldı.",
  },
  { id: "palandoken-28", yaris: "Run to Stars", parkur: "28K", yer: "Palandöken Dağı, Erzurum", tarih: "3–4 Temmuz 2026", km: 28, dPlus: null, maxIrtifa: null, zemin: "dag" },
  { id: "palandoken-13", yaris: "Run to Stars", parkur: "13K İpek Yolu", yer: "Palandöken Dağı, Erzurum", tarih: "3–4 Temmuz 2026", km: 13, dPlus: null, maxIrtifa: null, zemin: "dag" },
  {
    id: "palandoken-5",
    yaris: "Run to Stars",
    parkur: "5K Mustafa Tekin VK",
    yer: "Palandöken Dağı, Erzurum",
    tarih: "3–4 Temmuz 2026",
    km: 5,
    dPlus: 1000,
    maxIrtifa: 3176,
    zemin: "dag",
    not: "Snowdora Otel'den 3.176 m Ejder Zirve'ye, yaklaşık 1.000 m tırmanış.",
  },
  { id: "hasandagi-45", yaris: "Hasandağı Ultra Trail", parkur: "45K", yer: "Aksaray", tarih: "11 Temmuz 2026", km: 45, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "konya-74", yaris: "Konya Ultra Trail", parkur: "74K", yer: "Sille, Konya", tarih: "1 Ağustos 2026", km: 74, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "konya-55", yaris: "Konya Ultra Trail", parkur: "55K", yer: "Sille, Konya", tarih: "1 Ağustos 2026", km: 55, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "abant-60", yaris: "Ultra Abant", parkur: "60K", yer: "Bolu", tarih: "15 Ağustos 2026", km: 60, dPlus: null, maxIrtifa: null, zemin: "patika" },
  {
    id: "abant-34",
    yaris: "Ultra Abant",
    parkur: "34K Lotus",
    yer: "Bolu",
    tarih: "15 Ağustos 2026",
    km: 34,
    dPlus: null,
    maxIrtifa: null,
    zemin: "patika",
    not: "PassTiming bu parkuru Lotus adıyla 34 km listeliyor.",
  },
  { id: "kocaeli-50", yaris: "Kocaeli Ultra Trail", parkur: "50K", yer: "Kartepe", tarih: "29 Ağustos 2026", km: 50, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "beypazari-52", yaris: "Beypazarı Ultra Trail", parkur: "52K", yer: "Ankara", tarih: "3 Ekim 2026", km: 52, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "beypazari-39", yaris: "Beypazarı Ultra Trail", parkur: "39K", yer: "Ankara", tarih: "3 Ekim 2026", km: 39, dPlus: null, maxIrtifa: null, zemin: "patika" },
  {
    id: "afsin-100",
    yaris: "Afşin-Elbistan Ultra Maratonu",
    parkur: "100K",
    yer: "Kahramanmaraş",
    tarih: "3–4 Ekim 2026",
    km: 100,
    dPlus: null,
    maxIrtifa: null,
    zemin: "patika",
    not: "15. edisyon, Türkiye Şampiyonası olarak koşuldu.",
  },
  { id: "kyzikos-65", yaris: "Kyzikos Ultra", parkur: "65K", yer: "Erdek, Balıkesir", tarih: "10–11 Ekim 2026", km: 65, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "kyzikos-35", yaris: "Kyzikos Ultra", parkur: "35K", yer: "Erdek, Balıkesir", tarih: "10–11 Ekim 2026", km: 35, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "cappadocia-119", yaris: "Salomon Cappadocia Ultra Trail", parkur: "119K", yer: "Ürgüp, Nevşehir", tarih: "16–18 Ekim 2026", km: 119, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "cappadocia-63", yaris: "Salomon Cappadocia Ultra Trail", parkur: "63K", yer: "Ürgüp, Nevşehir", tarih: "16–18 Ekim 2026", km: 63, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "cappadocia-38", yaris: "Salomon Cappadocia Ultra Trail", parkur: "38K", yer: "Ürgüp, Nevşehir", tarih: "16–18 Ekim 2026", km: 38, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "cappadocia-14", yaris: "Salomon Cappadocia Ultra Trail", parkur: "14K", yer: "Ürgüp, Nevşehir", tarih: "16–18 Ekim 2026", km: 14, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "varda-59", yaris: "Varda Ultra Trail", parkur: "59K", yer: "Karaisalı, Adana", tarih: "7 Kasım 2026", km: 59, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "canyon-77", yaris: "Antalya Canyon Ultra", parkur: "77K", yer: "Antalya", tarih: "14 Kasım 2026", km: 77, dPlus: null, maxIrtifa: null, zemin: "patika" },
  {
    id: "latmos-45",
    yaris: "Latmos Ultra",
    parkur: "45K",
    yer: "Bafa, Muğla",
    tarih: "14–15 Kasım 2026",
    km: 45,
    dPlus: null,
    maxIrtifa: null,
    zemin: "patika",
    not: "Tarih kaynaklarda 14 Kasım ve 15 Kasım olarak farklı geçer.",
  },
  { id: "catalkaya-74", yaris: "Çatalkaya Ultra Trail", parkur: "74K", yer: "Balçova, İzmir", tarih: "21–22 Kasım 2026", km: 74, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "catalkaya-45", yaris: "Çatalkaya Ultra Trail", parkur: "45K", yer: "Balçova, İzmir", tarih: "21–22 Kasım 2026", km: 45, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "cenedag-57", yaris: "Çenedağ Ultra", parkur: "57K", yer: "Derince, Kocaeli", tarih: "22 Kasım 2026", km: 57, dPlus: null, maxIrtifa: null, zemin: "patika" },
  { id: "ida-105", yaris: "Kar Spor İda Ultra", parkur: "İda Ultra 105K", yer: "Kaz Dağları, Edremit", tarih: "28 Kasım 2026", km: 105, dPlus: null, maxIrtifa: null, zemin: "dag" },
  { id: "ida-66", yaris: "Kar Spor İda Ultra", parkur: "Hades 66K", yer: "Kaz Dağları, Edremit", tarih: "28 Kasım 2026", km: 66, dPlus: null, maxIrtifa: null, zemin: "dag" },
  { id: "ida-44", yaris: "Kar Spor İda Ultra", parkur: "Zeus 44K", yer: "Kaz Dağları, Edremit", tarih: "28 Kasım 2026", km: 44, dPlus: null, maxIrtifa: null, zemin: "dag" },
  { id: "ida-30", yaris: "Kar Spor İda Ultra", parkur: "Poseidon 30K", yer: "Kaz Dağları, Edremit", tarih: "28 Kasım 2026", km: 30, dPlus: null, maxIrtifa: null, zemin: "dag" },
  {
    id: "ida-15",
    yaris: "Kar Spor İda Ultra",
    parkur: "Afrodit 15K",
    yer: "Kaz Dağları, Edremit",
    tarih: "28 Kasım 2026",
    km: 15,
    dPlus: null,
    maxIrtifa: null,
    zemin: "dag",
    not: "Gazete bu parkuru ultra mesafe saymaz.",
  },
  {
    id: "ida-8",
    yaris: "Kar Spor İda Ultra",
    parkur: "Hera 8,5K",
    yer: "Kaz Dağları, Edremit",
    tarih: "28 Kasım 2026",
    km: 8.5,
    dPlus: null,
    maxIrtifa: null,
    zemin: "dag",
    not: "Gazete bu parkuru ultra mesafe saymaz.",
  },
];

const BY_ID = new Map(YARISLAR_2026.map((race) => [race.id, race]));

export function findRace(id: string): KatalogParkur | undefined {
  return BY_ID.get(id);
}

export function filterRaces(query: string): KatalogParkur[] {
  const q = query.trim().toLocaleLowerCase("tr");
  if (!q) return YARISLAR_2026;
  return YARISLAR_2026.filter((race) =>
    `${race.yaris} ${race.parkur} ${race.yer} ${race.tarih}`.toLocaleLowerCase("tr").includes(q),
  );
}

export function kmInput(km: number): string {
  const n = Math.round(km * 100) / 100;
  return Number.isInteger(n) ? String(n) : String(n);
}

export function mesafeFromKm(km: number, zemin: Zemin): Pick<FormValues, "mesafe" | "patikaKm" | "digerKm" | "ultra160Km"> {
  const base = { patikaKm: "21", digerKm: "", ultra160Km: "160" };
  const near = (target: number, tol: number) => Math.abs(km - target) <= tol;
  if (near(5, 0.4)) return { ...base, mesafe: "5K" };
  if (near(10, 0.4)) return { ...base, mesafe: "10K" };
  if (near(21.1, 0.4)) return { ...base, mesafe: "21K" };
  if (near(30, 0.4)) return { ...base, mesafe: "30K" };
  if (near(42.2, 0.5)) return { ...base, mesafe: "42K" };
  if (near(50, 0.4)) return { ...base, mesafe: "50K" };
  if (near(100, 0.6)) return { ...base, mesafe: "100K" };
  if (near(120, 0.6)) return { ...base, mesafe: "120K" };
  if (km >= 160) return { ...base, mesafe: "160K+", ultra160Km: kmInput(km) };
  if (zemin !== "asfalt" && km >= 15 && km <= 30) return { ...base, mesafe: "patika-15-30", patikaKm: kmInput(km) };
  return { ...base, mesafe: "diger", digerKm: kmInput(km) };
}

export function applyRace(form: FormValues, race: KatalogParkur): FormValues {
  return {
    ...form,
    ...mesafeFromKm(race.km, race.zemin),
    zemin: race.zemin,
    yukselti: race.dPlus == null ? "" : String(race.dPlus),
    maxIrtifa: race.maxIrtifa == null ? "" : String(race.maxIrtifa),
    seciliYarisId: race.id,
  };
}
