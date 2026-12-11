export type MesafeId =
  | "5K"
  | "10K"
  | "21K"
  | "30K"
  | "42K"
  | "patika-15-30"
  | "50K"
  | "60-70K"
  | "100K"
  | "120K"
  | "160K+"
  | "diger";

export type Zemin = "asfalt" | "patika" | "dag";
export type Deneyim = "hic" | "0-6" | "6-24" | "2+" | "yarisci";
export type Cinsiyet = "kadin" | "erkek" | "belirtme";
export type Hedef = "bitirmek" | "sure";
export type Level = "baslangic" | "orta" | "ileri";
export type GunSayisi = 3 | 4 | 5 | 6 | 7;
export type SureSecim = 45 | 60 | 90 | 120;

export type SeansTip =
  | "dinlenme"
  | "yuru_kos"
  | "kolay"
  | "uzun"
  | "orta_uzun"
  | "tempo"
  | "aralik"
  | "yokus"
  | "fartlek"
  | "yaris";

export type EtapKind = "temel" | "etap1" | "etap2" | "etap3";

export interface Performans {
  km: number;
  dakika: number;
  /** Climbing on the reference race, when the athlete entered it. Used only for the finish estimate. */
  dPlusM?: number;
}

export interface GecmisYaris {
  id: string;
  ad: string;
  tarih: string;
  mesafeKm: number;
  dPlusM: number | null;
  sureDakika: number | null;
  itra: number | null;
}

/** Profile link the runner pastes. Never fetched. The index is typed by hand and is not a pace input. */
export interface ItraProfil {
  url: string;
  puan: number | null;
}

export interface DefterSatir {
  tarih: string;
  tip: SeansTip;
  yapildi: boolean;
  km: number | null;
  dPlusM: number | null;
  sureDk: number | null;
  his: 1 | 2 | 3 | 4 | 5 | null;
  agri: boolean;
  not: string;
  kaynak: "manuel" | "dosya" | "strava";
}

export interface Tahmin {
  eforKm: number;
  dakika: number;
  tempoDkPerKm: number;
  metin: string;
}

/** Raw form values, before validation. */
export interface FormValues {
  ad: string;
  yas: string;
  cinsiyet: "" | Cinsiyet;
  mesafe: "" | MesafeId;
  patikaKm: string;
  digerKm: string;
  ultra160Km: string;
  zemin: "" | Zemin;
  yukselti: string;
  maxIrtifa: string;
  yarisTarihi: string;
  deneyim: "" | Deneyim;
  enUzunYaris: string;
  haftalikKm: string;
  enUzunKosu: string;
  gunSayisi: "" | `${GunSayisi}`;
  uzunGun: "" | `${0 | 1 | 2 | 3 | 4 | 5 | 6}`;
  yokusErisim: "" | "evet" | "hayir";
  gunlukSure: "" | `${SureSecim}`;
  performansMesafe: string;
  performansSure: string;
  saglik: "" | "evet" | "hayir";
  saglikNot: string;
  kamp: "" | "evet" | "hayir";
  yalinAyak: "" | "evet" | "hayir";
  hedef: "" | Hedef;
  hedefSure: string;
  seciliYarisId: string;
}

export interface AthleteInput {
  ad: string;
  yas: number;
  cinsiyet?: Cinsiyet;
  mesafe: MesafeId;
  mesafeKm: number;
  mesafeEtiket: string;
  zemin: Zemin;
  yukseltiM: number;
  maxIrtifaM: number;
  yarisTarihi: string;
  deneyim: Deneyim;
  enUzunYarisKm: number;
  haftalikKm: number;
  enUzunKosuKm: number;
  gunSayisi: GunSayisi;
  uzunGun: number;
  yokusErisim: boolean;
  gunlukSureDk: SureSecim;
  performans?: Performans;
  saglik: boolean;
  saglikNot: string;
  kamp: boolean;
  yalinAyak: boolean;
  hedef: Hedef;
  hedefSureDk?: number;
}

export interface Uyari {
  kod: string;
  metin: string;
}

export interface Seans {
  tarih: string;
  gun: string;
  tip: SeansTip;
  baslik: string;
  mesafeKm: number | null;
  sureDk: number | null;
  yogunluk: string;
  notlar: string;
}

export interface Hafta {
  no: number;
  baslangic: string;
  bitis: string;
  etap: EtapKind;
  etapEtiket: string;
  mixEtiket: string;
  taper: boolean;
  toparlanma: boolean;
  odak: string;
  kmAntrenman: number;
  kmToplam: number;
  uzunKm: number;
  irtifaHedefM: number | null;
  ipuclari: string[];
  gunler: Seans[];
}

export interface PaceSatir {
  ad: string;
  deger: string;
}

export interface PaceBilgisi {
  /** Numeric paces are a planning default, not a book table. */
  sayisal: boolean;
  kaynak: "varsayilan";
  satirlar: PaceSatir[];
  kitapNotu: string;
  kolayDkPerKm: number;
  tempoDkPerKm: number;
}

export interface Plan {
  ad: string;
  uretimTarihi: string;
  seviye: Level;
  seviyeEtiket: string;
  walkRun: boolean;
  haftaSayisi: number;
  sikistirilmis: boolean;
  antrenmanGunu: number;
  dinlenmeGunu: number;
  mesafeEtiket: string;
  mesafeKm: number;
  ultra: boolean;
  parkurEtiket: string;
  zemin: Zemin;
  yarisTarihi: string;
  yukseltiM: number;
  maxIrtifaM: number;
  hedefPikKm: number;
  planlananPikKm: number;
  uyarilar: Uyari[];
  pace: PaceBilgisi;
  tahmin?: Tahmin | null;
  hedefSureDk?: number | null;
  haftalar: Hafta[];
  ekler: Ekler;
  /** Internal ids. Not shown as book citations. */
  kaynakDisi: string[];
}

export interface Ekler {
  isinma: string[];
  kuvvet: string[];
  denge: string[];
  beslenme: string[];
  irtifa: string[] | null;
  yalinAyak: string[] | null;
  sakatlik: string[];
  telafi: string[];
  defter: string[];
  sorumluluk: string[];
  yontemNotu: string;
}

export interface PhaseInfo {
  kind: EtapKind;
  taper: boolean;
  toparlanma: boolean;
  label: string;
  mixEtiket: string;
  mix: { d: number; h: number; g: number };
  hillBlock: number | null;
}
