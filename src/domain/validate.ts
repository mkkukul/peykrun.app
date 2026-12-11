import { mesafeEtiket, specById } from "./constants";
import { formatISODate, parseISODate, planWindow } from "./dates";
import { parseDecimal, parseSure } from "./time";
import type { AthleteInput, FormValues, MesafeId } from "./types";

export type FieldErrors = Partial<Record<keyof FormValues | "form", string>>;

const MESAFE_IDS: MesafeId[] = ["5K", "10K", "21K", "30K", "42K", "patika-15-30", "50K", "60-70K", "100K", "120K", "160K+", "diger"];

function num(raw: string): number | null {
  return parseDecimal(raw);
}

export function emptyForm(): FormValues {
  return {
    ad: "",
    yas: "",
    cinsiyet: "",
    mesafe: "",
    patikaKm: "21",
    digerKm: "",
    ultra160Km: "160",
    zemin: "",
    yukselti: "",
    maxIrtifa: "",
    yarisTarihi: "",
    deneyim: "",
    enUzunYaris: "",
    haftalikKm: "",
    enUzunKosu: "",
    gunSayisi: "",
    uzunGun: "6",
    yokusErisim: "",
    gunlukSure: "60",
    performansMesafe: "",
    performansSure: "",
    saglik: "",
    saglikNot: "",
    kamp: "",
    yalinAyak: "",
    hedef: "bitirmek",
    hedefSure: "",
    seciliYarisId: "",
  };
}

export function validate(form: FormValues, today: Date): { errors: FieldErrors; value?: AthleteInput } {
  const errors: FieldErrors = {};
  const ad = form.ad.trim().replace(/\s+/g, " ");
  if (ad.length < 2 || ad.length > 60) errors.ad = "Ad soyad 2–60 karakter olmalı.";

  const yas = num(form.yas);
  if (yas === null || !Number.isInteger(yas) || yas < 14 || yas > 80) {
    errors.yas = "Yaş 14 ile 80 arasında tam sayı olmalı.";
  }

  if (!form.mesafe || !MESAFE_IDS.includes(form.mesafe)) errors.mesafe = "Hedef mesafeyi seç.";

  let mesafeKm = form.mesafe ? specById(form.mesafe).km : 0;
  if (form.mesafe === "patika-15-30") {
    const km = num(form.patikaKm);
    if (km === null || km < 15 || km > 30) errors.patikaKm = "Patika mesafesi 15 ile 30 km arasında olmalı.";
    else mesafeKm = km;
  }
  if (form.mesafe === "diger") {
    const km = num(form.digerKm);
    if (km === null || km < 5 || km > 250) errors.digerKm = "Mesafe 5 ile 250 km arasında olmalı.";
    else mesafeKm = km;
  }
  if (form.mesafe === "160K+") {
    const km = form.ultra160Km.trim() ? num(form.ultra160Km) : 160;
    if (km === null || km < 160 || km > 400) errors.ultra160Km = "160 ile 400 km arasında bir mesafe yaz.";
    else mesafeKm = km;
  }

  if (form.zemin !== "asfalt" && form.zemin !== "patika" && form.zemin !== "dag") {
    errors.zemin = "Parkur türünü seç.";
  }

  let yukselti = 0;
  if (form.yukselti.trim()) {
    const n = num(form.yukselti);
    if (n === null || n < 0 || n > 12000) errors.yukselti = "Yükselti 0 ile 12000 m arasında olmalı.";
    else yukselti = n;
  }
  let maxIrtifa = 0;
  if (form.maxIrtifa.trim()) {
    const n = num(form.maxIrtifa);
    if (n === null || n < 0 || n > 5000) errors.maxIrtifa = "İrtifa 0 ile 5000 m arasında olmalı.";
    else maxIrtifa = n;
  }

  if (!form.yarisTarihi) {
    errors.yarisTarihi = "Yarış tarihini seç.";
  } else {
    const race = parseISODate(form.yarisTarihi);
    if (Number.isNaN(race.getTime())) errors.yarisTarihi = "Tarih geçersiz.";
    else {
      const window = planWindow(today, race);
      if ("error" in window) {
        errors.yarisTarihi =
          window.error === "gecmis"
            ? "Yarış tarihi geçmişte kalamaz."
            : window.error === "min"
              ? "Yarışa en az 4 hafta olmalı. Daha kısa sürede güvenli program kurulamaz."
              : "Yarış tarihi en fazla 52 hafta sonra olabilir.";
      }
    }
  }

  if (!form.deneyim) errors.deneyim = "Koşu deneyimini seç.";

  let enUzunYaris = 0;
  if (form.enUzunYaris.trim()) {
    const n = num(form.enUzunYaris);
    if (n === null || n < 0 || n > 400) errors.enUzunYaris = "0 ile 400 km arasında olmalı.";
    else enUzunYaris = n;
  }

  const haftalik = num(form.haftalikKm);
  if (haftalik === null || haftalik < 0 || haftalik > 250) {
    errors.haftalikKm = "Son 4 haftanın ortalaması 0 ile 250 km arasında olmalı.";
  }
  const enUzun = num(form.enUzunKosu);
  if (enUzun === null || enUzun < 0 || enUzun > 100) {
    errors.enUzunKosu = "En uzun koşu 0 ile 100 km arasında olmalı.";
  }

  const gun = Number(form.gunSayisi);
  if (![3, 4, 5, 6, 7].includes(gun)) errors.gunSayisi = "Haftalık gün sayısını seç.";

  const uzunGun = form.uzunGun === "" ? 6 : Number(form.uzunGun);
  if (![0, 1, 2, 3, 4, 5, 6].includes(uzunGun)) errors.uzunGun = "Uzun koşu gününü seç.";

  const sure = form.gunlukSure === "" ? 60 : Number(form.gunlukSure);
  if (![45, 60, 90, 120].includes(sure)) errors.gunlukSure = "Hafta içi süreyi seç.";

  let performans: AthleteInput["performans"];
  const pKmRaw = form.performansMesafe.trim();
  const pSureRaw = form.performansSure.trim();
  if (pKmRaw || pSureRaw) {
    const pKm = num(pKmRaw);
    const pMin = parseSure(pSureRaw, pKm);
    if (pKm === null || pKm < 1 || pKm > 100) errors.performansMesafe = "Performans mesafesi 1–100 km olmalı.";
    if (pMin === null || pMin <= 0) errors.performansSure = "Süreyi dakika, 55:00 (dk:sn) veya 5:30:00 (sa:dk:sn) olarak yaz.";
    if (pKm && pMin && pKm > 0) {
      const pace = pMin / pKm;
      if (pace < 2.5) errors.performansSure = "Bu süre gerçekçi görünmüyor, kontrol et.";
      else if (pace > 15) errors.performansSure = "Tempo çok yavaş görünüyor; dakikayı kontrol et.";
      else performans = { km: pKm, dakika: pMin };
    }
  }

  let hedefSureDk: number | undefined;
  if (form.hedef === "sure" && form.hedefSure.trim()) {
    const hedefDk = parseSure(form.hedefSure, mesafeKm || null);
    if (hedefDk === null || hedefDk <= 0) errors.hedefSure = "Süreyi 55:00, 3:45:00 veya 5:30:00 biçiminde yaz.";
    else if (mesafeKm > 0) {
      const pace = hedefDk / mesafeKm;
      if (pace < 2.5) errors.hedefSure = "Bu süre gerçekçi görünmüyor, kontrol et.";
      else if (pace > 15) errors.hedefSure = "Tempo çok yavaş görünüyor; dakikayı kontrol et.";
      else hedefSureDk = hedefDk;
    }
  }

  if (form.saglikNot.trim().length > 300) errors.saglikNot = "Not 300 karakteri geçmesin.";

  if (form.cinsiyet && !["kadin", "erkek", "belirtme"].includes(form.cinsiyet)) {
    errors.cinsiyet = "Cinsiyet seçimi geçersiz.";
  }

  if (Object.keys(errors).length || !form.mesafe || !form.zemin || !form.deneyim || yas === null || haftalik === null || enUzun === null) {
    return { errors };
  }

  const yokusDefault = form.zemin !== "asfalt";
  const yokusErisim = form.yokusErisim === "" ? yokusDefault : form.yokusErisim === "evet";

  const value: AthleteInput = {
    ad,
    yas,
    cinsiyet: form.cinsiyet || undefined,
    mesafe: form.mesafe,
    mesafeKm,
    mesafeEtiket: mesafeEtiket(form.mesafe, mesafeKm),
    zemin: form.zemin,
    yukseltiM: yukselti,
    maxIrtifaM: maxIrtifa,
    yarisTarihi: form.yarisTarihi,
    deneyim: form.deneyim,
    enUzunYarisKm: enUzunYaris,
    haftalikKm: haftalik,
    enUzunKosuKm: enUzun,
    gunSayisi: gun as AthleteInput["gunSayisi"],
    uzunGun,
    yokusErisim,
    gunlukSureDk: sure as AthleteInput["gunlukSureDk"],
    performans,
    saglik: form.saglik === "evet",
    saglikNot: form.saglikNot.trim(),
    kamp: form.kamp === "evet",
    yalinAyak: form.yalinAyak === "evet",
    hedef: form.hedef === "sure" ? "sure" : "bitirmek",
    hedefSureDk,
  };
  return { errors, value };
}

export function todayISO(today = new Date()): string {
  return formatISODate(new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())));
}
