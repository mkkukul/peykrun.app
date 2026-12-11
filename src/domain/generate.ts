import { KAYNAK_DISI_IDLERI, KITAP, scaledPeaks, SEVIYE_ETIKET, specById, trimKm, ZEMIN_ETIKET } from "./constants";
import { diffDays, formatISODate, parseISODate, planWindow, weekdayIndex } from "./dates";
import { finishEstimate } from "./estimate";
import { buildPace } from "./paces";
import { buildWeekSessions, isHard, isKampWindow, type WeekContext } from "./sessions";
import type { AthleteInput, Ekler, Hafta, Level, Plan, Uyari } from "./types";
import {
  buildLongTargets,
  buildPhases,
  buildVolumeTargets,
  classifyLevel,
  computePeak,
  longCeiling,
  needsWalkRun,
  roundHalf,
  taperWeeksFor,
} from "./volume";

export interface GenerateOptions {
  today?: Date;
  /** Descent from an uploaded course, shown on the estimate. Not a book input. */
  inisM?: number | null;
}

export function generatePlan(input: AthleteInput, options: GenerateOptions = {}): Plan {
  const today = options.today ?? parseISODate(input.yarisTarihi);
  const window = planWindow(today, parseISODate(input.yarisTarihi));
  if ("error" in window) {
    throw new Error("Yarış tarihi bu programın aralığı dışında.");
  }

  const level = classifyLevel(input);
  const walk = needsWalkRun(input, level);
  const pace = buildPace(input.performans, input.maxIrtifaM);
  let train = input.gunSayisi >= 7 ? 6 : input.gunSayisi;
  let rest = 7 - train;
  const uyarilar: Uyari[] = [];

  const needTwoRest = level === "baslangic" || input.yas >= 50 || input.saglik;
  if (needTwoRest && rest < 2) {
    rest = 2;
    train = 5;
    uyarilar.push({
      kod: "dinlenme2",
      metin: "Yeni başlayan, 50 yaş üstü veya sağlık notu için haftada iki dinlenme günü kondu.",
    });
  } else if (input.gunSayisi === 7) {
    uyarilar.push({
      kod: "yedi_gun",
      metin: "Haftanın her günü seçildi. Program yine bir tam dinlenme günü bırakır ve 6 antrenman günü kurar.",
    });
  }

  if (window.weeks < KITAP.minHaftaTercih) {
    uyarilar.push({
      kod: "sure_12",
      metin: `Uzun soluklu hazırlık için en az 12 hafta önerilir. Bu program ${window.weeks} haftaya sıkıştırıldı; yük artışı yavaş tutuldu. Öncelik sağlıklı şekilde yarışa çıkmak olsun.`,
    });
  }

  if (input.yas >= 50) {
    uyarilar.push({
      kod: "yas",
      metin: "50 yaş üzerinde bu programa başlamadan önce bir doktordan onay al. Hacim yaklaşık %20 düşürüldü.",
    });
  } else if (input.yas < 18) {
    uyarilar.push({
      kod: "genc",
      metin: "18 yaş altı için programı bir hekim veya antrenörle birlikte uygula.",
    });
  }

  if (input.saglik) {
    uyarilar.push({
      kod: "saglik",
      metin: input.saglikNot
        ? `Sağlık notu nedeniyle hacim yaklaşık %20 düşürüldü. Notun: ${input.saglikNot}. Ağrı varsa antrenmanı kes, dinlen ve bir uzmana danış.`
        : "Sağlık veya sakatlık belirttiğin için hacim yaklaşık %20 düşürüldü. Ağrı varsa antrenmanı kes, dinlen ve bir uzmana danış.",
    });
  }

  const baseKm = Math.max(input.enUzunYarisKm, input.enUzunKosuKm);
  if (
    (level === "baslangic" && input.mesafeKm >= 42) ||
    (input.deneyim === "hic" && input.mesafeKm > 21) ||
    (input.mesafeKm >= 80 && baseKm < 42 && level !== "ileri")
  ) {
    uyarilar.push({
      kod: "sicrama",
      metin: "Hedef mesafe, bugünkü koşu geçmişine göre büyük bir sıçrama. Kısa mesafeden başlayıp etap etap uzamak daha güvenli. İstersen ara hedef olarak daha kısa bir yarış seç; bu plan yine de seçtiğin mesafeye göre, artışı sınırlayarak kuruldu.",
    });
  }

  const altitude = input.maxIrtifaM >= KITAP.irtifaEsikM;
  if (altitude) {
    const kamp = input.kamp
      ? "Kamp yapabileceğini belirttin: ideali yarıştan 2–3 hafta önce, en az 2–3 gün; 2500 m'de 3 gün 3 gece iyi bir eşik."
      : "Kamp yapamayacaksan bile yarış temposunu irtifada yaklaşık %20 daha yavaş kur.";
    uyarilar.push({
      kod: "irtifa",
      metin: `Yarışın en yüksek noktası ${Math.round(input.maxIrtifaM)} m. Bu yükseklikte tempo deniz seviyesine göre yaklaşık %20 daha yavaş olmalı. ${kamp}`,
    });
  }

  if (diffDays(window.startMonday, today) > 0) {
    uyarilar.push({
      kod: "baslangic",
      metin: "İlk haftanın bazı günleri bugünden önceye denk geliyorsa o günleri atla. Atlanan seansı sonraki güne ekleme.",
    });
  }

  const spec = specById(input.mesafe);
  const scaled = input.mesafe === "diger" || input.mesafe === "patika-15-30" || input.mesafe === "160K+" ? scaledPeaks(input.mesafeKm) : null;
  const taperPref = scaled ? scaled.taper : spec.taper;
  const taper = taperWeeksFor(input.mesafeKm, window.weeks, taperPref);
  const walkUntil = walkRunUntil(walk, window.weeks, input.mesafeKm);
  const hill = window.weeks >= 8 && !(walk && input.mesafeKm < 21 && input.zemin === "asfalt") && !(level === "baslangic" && input.mesafeKm < 21);
  const phases = buildPhases(window.weeks, taper, hill && (input.yokusErisim || input.zemin !== "asfalt" || input.mesafeKm >= 21));
  const peak = computePeak({
    input,
    level,
    trainDays: train,
    easyMinPerKm: pace.kolayDkPerKm,
    walkRun: walk,
  });
  if (peak.timeCapHit) {
    uyarilar.push({
      kod: "sure",
      metin: "Hafta içi antrenman süren, bazı seansların uzunluğunu sınırladı.",
    });
  }

  const volumes = buildVolumeTargets(phases, {
    weeks: window.weeks,
    peak: peak.peak,
    start: peak.start,
    minWeek: peak.minWeek,
  });
  const ceiling = longCeiling(input, level);
  const longs = buildLongTargets({
    volumes,
    phases,
    ceiling,
    raceKm: input.mesafeKm,
    seedKm: input.enUzunKosuKm,
    walkRun: walk,
    trainDays: train,
  });

  const b2b = new Set<number>();
  if (input.mesafeKm >= 50 && level !== "baslangic" && train >= 5 && !walk) {
    for (const kind of ["etap2", "etap3"] as const) {
      let best = -1;
      let bestKm = -1;
      phases.forEach((phase, index) => {
        if (phase.kind === kind && !phase.taper && !phase.toparlanma && index < window.weeks - 2 && volumes[index] > bestKm) {
          best = index;
          bestKm = volumes[index];
        }
      });
      if (best >= 0) b2b.add(best);
    }
  }

  if (input.yalinAyak && window.weeks < 6) {
    uyarilar.push({
      kod: "yalin",
      metin: "Yarışa az süre kaldığı için yalın ayak dizisi eklenmedi. Alışma en az birkaç hafta ister ve yarıştan 2–3 hafta önce bırakılır.",
    });
  }

  const weekdayCap = Math.max(3, input.gunlukSureDk / pace.kolayDkPerKm);
  const raceDow = weekdayIndex(parseISODate(input.yarisTarihi));
  let lastBuild = 0;
  const haftalar: Hafta[] = [];

  for (let i = 0; i < window.weeks; i++) {
    const phase = phases[i];
    const raceWeek = i === window.weeks - 1;
    let target = volumes[i];
    if (!raceWeek && phase.toparlanma && lastBuild > 0) target = roundHalf(lastBuild * 0.75);
    else if (!raceWeek && phase.taper && lastBuild > 0) target = Math.min(target, roundHalf(lastBuild * 0.82));
    else if (!raceWeek && lastBuild > 0) target = Math.min(target, roundHalf(Math.max(lastBuild * 1.1, lastBuild + 0.5)));
    if (!raceWeek && phase.kind === "etap3" && !phase.taper && !phase.toparlanma && lastBuild > 0) {
      target = Math.min(target, roundHalf(lastBuild * 0.96));
    }
    if (!raceWeek && i === window.weeks - 2 && lastBuild > 0) {
      const factor = input.mesafeKm >= 80 ? 0.5 : input.mesafeKm >= 42 ? 0.62 : 0.75;
      target = Math.min(target, roundHalf(lastBuild * factor));
    }

    const ctx: WeekContext = {
      index: i,
      weeks: window.weeks,
      phase,
      startMonday: window.startMonday,
      raceDow,
      longDow: input.uzunGun,
      trainDays: train,
      level,
      walkUntil,
      targetKm: Math.max(6, target),
      longKm: longs[i],
      raceKm: input.mesafeKm,
      weekdayCap,
      pace,
      zemin: input.zemin,
      yokusErisim: input.yokusErisim,
      ultra: input.mesafeKm >= 50 || spec.ultra,
      backToBack: b2b.has(i),
      barefoot: input.yalinAyak && window.weeks >= 6,
      altitude,
      kampWindow: isKampWindow(i, window.weeks, altitude, input.kamp),
      vertM: weekVert(input.yukseltiM, input.zemin, volumes[i], peak.peak, phase.toparlanma, phase.taper, level),
      easyMin: pace.kolayDkPerKm,
    };
    if (raceWeek) ctx.targetKm = Math.min(8, Math.max(3, volumes[i]));

    const built = buildWeekSessions(ctx);
    const week: Hafta = {
      no: i + 1,
      baslangic: built.gunler[0].tarih,
      bitis: built.gunler[6].tarih,
      etap: phase.kind,
      etapEtiket: phase.taper ? `${phase.label} · yarışa iniş` : phase.label,
      mixEtiket: phase.mixEtiket,
      taper: phase.taper,
      toparlanma: phase.toparlanma,
      odak: odak(phase, raceWeek, i < walkUntil),
      kmAntrenman: built.kmAntrenman,
      kmToplam: built.kmToplam,
      uzunKm: built.uzunKm,
      irtifaHedefM: ctx.vertM,
      ipuclari: built.ipuclari,
      gunler: built.gunler,
    };
    haftalar.push(week);
    if (!raceWeek && !phase.toparlanma) lastBuild = built.kmAntrenman;
  }

  const planlananPik = Math.max(...haftalar.filter((h) => !h.gunler.some((g) => g.tip === "yaris")).map((h) => h.kmAntrenman));
  if (peak.tablePeak > peak.start + 8 && planlananPik < peak.tablePeak * 0.7) {
    uyarilar.push({
      kod: "hacim",
      metin: `Mevcut kilometresinden kontrollü artışla üst hacim hedefi (${trimKm(peak.tablePeak)} km) bu sürede dolmayabilir. Program erişilebilir olanı yazar; pik yaklaşık ${trimKm(planlananPik)} km.`,
    });
  }

  const plan: Plan = {
    ad: input.ad,
    uretimTarihi: formatISODate(today),
    seviye: level,
    seviyeEtiket: SEVIYE_ETIKET[level],
    walkRun: walkUntil > 0,
    haftaSayisi: window.weeks,
    sikistirilmis: window.weeks < 12,
    antrenmanGunu: train,
    dinlenmeGunu: rest,
    mesafeEtiket: input.mesafeEtiket,
    mesafeKm: input.mesafeKm,
    ultra: input.mesafeKm >= 50,
    parkurEtiket: ZEMIN_ETIKET[input.zemin],
    zemin: input.zemin,
    yarisTarihi: input.yarisTarihi,
    yukseltiM: input.yukseltiM,
    maxIrtifaM: input.maxIrtifaM,
    hedefPikKm: peak.tablePeak,
    planlananPikKm: roundHalf(planlananPik),
    uyarilar,
    pace,
    tahmin: finishEstimate(input, options.inisM),
    hedefSureDk: input.hedefSureDk ?? null,
    haftalar,
    ekler: buildEkler(input, altitude),
    kaynakDisi: [...KAYNAK_DISI_IDLERI],
  };
  assertPlan(plan);
  return plan;
}

function walkRunUntil(walk: boolean, weeks: number, km: number): number {
  if (!walk) return 0;
  if (weeks <= 5) return weeks - 1;
  if (km <= 10) return Math.min(8, weeks - 2);
  return Math.min(8, Math.max(4, weeks - 4));
}

function odak(phase: { kind: Hafta["etap"]; taper: boolean; toparlanma: boolean }, race: boolean, walk: boolean): string {
  if (race) return "Yarış";
  if (phase.taper) return "Yarışa iniş";
  if (phase.toparlanma) return "Toparlanma";
  if (walk) return "Yürü-koş temeli";
  if (phase.kind === "temel") return "Temel dayanıklılık";
  if (phase.kind === "etap1") return "Dayanıklılık";
  if (phase.kind === "etap2") return "Güç ve tempo";
  return "Hız ve keskinlik";
}

function weekVert(
  raceVert: number,
  zemin: AthleteInput["zemin"],
  weekKm: number,
  peak: number,
  recovery: boolean,
  taper: boolean,
  level: Level,
): number | null {
  if (zemin === "asfalt" && raceVert < 400) return null;
  const pay = level === "baslangic" ? 0.35 : level === "ileri" ? 0.72 : 0.55;
  const base = raceVert > 0 ? raceVert : zemin === "dag" ? 1800 : 700;
  let vert = Math.min(2500, Math.max(200, base * pay)) * (weekKm / Math.max(peak, 1));
  if (recovery) vert *= 0.7;
  if (taper) vert *= 0.4;
  return Math.max(0, Math.round(vert / 10) * 10);
}

function buildEkler(input: AthleteInput, altitude: boolean): Ekler {
  const cinsiyetNot =
    input.cinsiyet === "kadin"
      ? "Kitaptaki yağ oranı referansı kadınlar için yaklaşık %20–25'tir. Bu bir yarış şartı değil, genel bir nottur."
      : input.cinsiyet === "erkek"
        ? "Kitaptaki yağ oranı referansı erkekler için yaklaşık %9–14'tür. Bu bir yarış şartı değil, genel bir nottur."
        : "Vücut ağırlığını haftada bir, sabah, aynı koşullarda takip etmek yeter. Yağ oranı hedefi tıbbi bir talimat değildir.";

  const beslenme = [
    "Yarıştan 2–3 saat önce bildiğin bir öğün: kompleks karbonhidrat ve az protein. Mide hassassa porsiyonu küçült.",
    input.mesafeKm >= 21
      ? "Yarı maraton ve üzerinde, son 3–4 gün kalorinin yaklaşık %70–75'i karbonhidrat olabilir. Kısa yarışta bu yükleme gerekmeyebilir."
      : "5K ve 10K için ağır karbonhidrat yüklemesi gerekmez. Tanıdığın küçük bir öğün yeter.",
    input.mesafeKm >= 15
      ? "Yarış sırasında karbonhidrat hedefi saatte 60–80 g. Parkura, vücuda ve süreye göre değişir. Jelle birlikte gerçek yiyecek de taşı."
      : "Kısa yarışta birkaç hurma, yarım muz veya bildiğin bir kahve çoğu kişiye yeter.",
    "Su: susamadan önce, küçük yudumlarla, sık. İdrar rengi koyu sarıya dönerse geride kaldın. Aşırı su da iyi değildir.",
    "Terle tuz gider. Uzun antrenman ve yarışta tuzlu atıştırmalık veya elektrolit kullan; önce antrenmanda dene.",
    "Antrenmandan sonra esneme. İstersen 10–15 dk soğuk su ve hafif masaj; sıcak duşu 4–5 saat sonraya bırak.",
    cinsiyetNot,
    "Yarışta yiyeceğin her şeyi antrenmanda dene. Yeni bir ürünü yarış sabahına bırakma.",
  ];

  const irtifa = altitude
    ? [
        `Yarış ${Math.round(input.maxIrtifaM)} m'ye çıkıyor. Tempo yaklaşık %20 daha yavaş olsun.`,
        "Kamp basamakları: en az 2–3 gün, 2500 m'de 3 gün 3 gece, ideali yarıştan 2–3 hafta önce bölgede olmak.",
        "İrtifada her gün üst üste sert antrenman gerekmez. Hafif koşu ve kısa tempo yeter.",
        "Nefes: 4 sn al, 7 sn tut, 8 sn ver. 3 dk × 3 set, sabah ve akşam.",
        "Sıvı ve elektrolit burada daha kritik. Vücut ağırlığının yaklaşık %3'ü kadar kayıp ciddi zorlanmadır.",
        "Yükseldikçe hava soğur. 35°C altına düşen vücut ısısı hipotermi işaretidir; katmanlı giyin.",
        input.kamp ? "Kamp yapabileceğini söyledin. Yarıştan 2–3 hafta önceki pencere programda işaretlenir." : "Kamp yoksa da yarış günü temponu baştan yavaş kur.",
      ]
    : null;

  const yalin =
    input.yalinAyak
      ? [
          "Hafta 1: 3 gün, 15–20 dk yalın ayak yürüyüş.",
          "Hafta 2: 10 dk yürüme + 15 dk çok yavaş koşu.",
          "Hafta 3: 20 dk koşu + 10 dk yürüyüş.",
          "Hafta 4: 30 dk koşu + 10 dk yürüyüş. Sonra azar azar.",
          "Yumuşak zeminde başla. Kısa adım, ayağın önüne doğru bas. Ayakta sorun varsa yapma.",
          "Ultra yarışa en az 2–3 hafta kala yalın ayak koşuyu bırak. Program son üç haftada bu notu keser.",
        ]
      : null;

  return {
    isinma: [
      "Kalite günleri ve uzun koşu: ısınma 15–20 dk çok rahat koşu, sonra hafif açma.",
      "Soğuma 10–15 dk rahat koşu ve esneme.",
      "Yokuşa yeni başlıyorsan ısınma 10 dk hafif koşu ve esneme yeter.",
    ],
    kuvvet: [
      "Squat 3×12.",
      "Lunge 3×12, her bacak.",
      "Ardından 10 dk çok yavaş koşu veya esneme.",
      "Güçsüz kalan tarafı biraz daha özenle, ağrısız aralıkta çalış.",
      "Bu hareketler ısınmadan sonra gelir. Yorulduysan sayıyı düşür, günü boş geçirme korkusuyla zorlama.",
    ],
    denge: [
      "Karşı rüzgârda kısa koşu.",
      "Seksek 3×30 m.",
      "Eller arkada, yokuş aşağı 4×200 m (yokuş yoksa kısa ve düz).",
      "İp atlama 3×3 dk, 1 dk ara.",
      "Çift ayak zıplama 4×10.",
      "Ağırlıklı squat 3×12.",
      "Tek ayak üstünde dengesiz zeminde 3×20–30 sn.",
      "Tek ayak squat: 3 sağ + 3 sol × 10.",
      "Makas 3×30.",
      "Haftada bu listenin 3 hareketi yeter. Tamamı aynı gün şart değil.",
    ],
    beslenme,
    irtifa,
    yalinAyak: yalin,
    sakatlik: [
      "Ağrı veya sakatlıkta antrenmanı kes, dinlen ve bir uzmana danış.",
      "Küçük bir ağrının kronikleşmesine izin verme. Ertesi günü telafi koşusuyla doldurma.",
      "50 yaş üzeri veya kronik rahatsızlığı olanlar programa doktor onayıyla başlamalı.",
    ],
    telafi: [
      "Bugün yapılamayan seans yarına eklenmez. Yarın, takvim ne diyorsa o yapılır.",
      "Hastalık ve sakatlık istisnadır: o günler dinlenmedir, borç değildir.",
      "Hazır hissettiğin günlerde 500 m–1 km fazlası bir tampon olabilir. Bu, kaçan günü ikiye katlamak değildir.",
    ],
    defter: [
      "Her antrenmandan sonra tarih, seans, kilometre, irtifa kazanımı ve bir cümlelik his yaz.",
      "Soru: dünden iyi miyim?",
      "Yarış haftasında uyku, ayakkabı ve beslenme notunu da düş.",
    ],
    sorumluluk: [
      "Peykrun, Kemal Kukul'un kitaplarındaki antrenman ilkelerinden türetilmiş bir şablondur. Kişisel antrenörün veya hekimin yerini tutmaz.",
      "Kopya bir elit program değildir; seviyen, süren ve parkurun kadar kişiselleştirilir.",
      "50 yaş üzeri veya kronik rahatsızlığı olanlar başlamadan önce doktor onayı almalıdır.",
      "Ağrı ve sakatlıkta dinlen, uzmana danış. Yarışa çıkmak senin kararındır.",
    ],
    yontemNotu:
      "Üç etabın %80/10/10, %65/15/20 ve %30/60/10 dağılımı dayanıklılık, tempo ve güç vurgusudur. Kitap bu yüzdelerin kilometre mi süre mi seans mı olduğunu söylemez; program bunu seansların dağılımıyla uygular.",
  };
}

export function planSearchText(plan: Plan): string {
  return JSON.stringify({
    uyarilar: plan.uyarilar,
    haftalar: plan.haftalar,
    ekler: plan.ekler,
    pace: { satirlar: plan.pace.satirlar, kitapNotu: plan.pace.kitapNotu },
  });
}

export function assertPlan(plan: Plan): void {
  const errors: string[] = [];
  if (plan.haftalar.length !== plan.haftaSayisi) errors.push("Hafta sayısı uyuşmuyor.");
  let last = 0;
  let lastLong = 0;
  plan.haftalar.forEach((week, index) => {
    if (week.gunler.length !== 7) errors.push(`Hafta ${week.no} 7 gün değil.`);
    const race = week.gunler.some((g) => g.tip === "yaris");
    const hasLong = week.gunler.some((g) => g.tip === "uzun" || g.tip === "yaris");
    if (!hasLong) errors.push(`Hafta ${week.no} uzun koşu veya yarış içermiyor.`);
    const rests = week.gunler.filter((g) => g.tip === "dinlenme").length;
    if (rests < 1) errors.push(`Hafta ${week.no} dinlenmesiz.`);
    if (!race && plan.dinlenmeGunu >= 2 && rests < 2) errors.push(`Hafta ${week.no} iki dinlenme günü yok.`);
    for (let i = 0; i < 7; i++) {
      const a = week.gunler[i].tip;
      const b = week.gunler[(i + 1) % 7].tip;
      if (isHard(a) && isHard(b)) errors.push(`Hafta ${week.no}: ${a} ve ${b} ardışık.`);
      if (a === "orta_uzun" && isHard(b) && b !== "uzun") errors.push(`Hafta ${week.no}: orta uzun yanlış komşu.`);
      if (b === "orta_uzun" && isHard(a) && a !== "uzun") errors.push(`Hafta ${week.no}: orta uzun yanlış komşu.`);
    }
    if (!race && week.toparlanma && last > 0 && week.kmAntrenman > last * 0.9 + 0.6) {
      errors.push(`Hafta ${week.no} toparlanma hacmi yüksek (${week.kmAntrenman} / ${last}).`);
    }
    if (!race && !week.toparlanma && last > 0 && week.kmAntrenman > last * 1.1 + 0.55) {
      errors.push(`Hafta ${week.no} artış sınırı aşıldı (${week.kmAntrenman} / ${last}).`);
    }
    if (!race && !week.toparlanma) last = week.kmAntrenman;

    const long = week.gunler.find((g) => g.tip === "uzun")?.mesafeKm ?? 0;
    if (!race && !week.toparlanma && !week.taper && lastLong > 0 && long > lastLong * 1.1 + 0.55) {
      errors.push(`Hafta ${week.no} uzun koşu sıçradı (${long} / ${lastLong}).`);
    }
    if (!race && !week.toparlanma && long > 0) lastLong = long;
    if (index === plan.haftalar.length - 2 && plan.mesafeKm >= 42 && long > 21.5) {
      errors.push(`Yarış öncesi uzun koşu ${long} km; 21 km tavanı aşıldı.`);
    }
  });

  const text = planSearchText(plan);
  if (/ağrı kesici|aspirin|ağrıyı yok say|ağrıyı umursama|ağrıya aldır/i.test(text)) {
    errors.push("Yasaklı ağrı ifadesi var.");
  }
  if (!/uzmana danış/i.test(text) || !/dinlen/i.test(text)) {
    errors.push("Güvenlik uyarısı eksik.");
  }
  if (errors.length) throw new Error(errors.join("\n"));
}
