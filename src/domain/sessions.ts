import { GUN_ADLARI, KITAP } from "./constants";
import { addDays, formatISODate } from "./dates";
import { formatSure } from "./paces";
import type { Level, PaceBilgisi, PhaseInfo, Seans, SeansTip, Zemin } from "./types";

export type Slot = "dinlenme" | "tempo" | "kalite2" | "kolay" | "kolay_kuvvet" | "kolay_denge" | "uzun";

export function canonicalSlots(trainDays: number): Slot[] {
  if (trainDays >= 6) return ["dinlenme", "tempo", "kolay_kuvvet", "kalite2", "kolay", "kolay_denge", "uzun"];
  if (trainDays === 5) return ["dinlenme", "tempo", "kolay_kuvvet", "kalite2", "dinlenme", "kolay", "uzun"];
  if (trainDays === 4) return ["dinlenme", "tempo", "dinlenme", "kalite2", "kolay_kuvvet", "dinlenme", "uzun"];
  return ["dinlenme", "tempo", "dinlenme", "kalite2", "dinlenme", "dinlenme", "uzun"];
}

export function rotateSlots(slots: Slot[], longDow: number): Slot[] {
  const shift = longDow - 6;
  return slots.map((_, i) => slots[(i - shift + 70) % 7]);
}

export function isHard(tip: SeansTip): boolean {
  return tip === "tempo" || tip === "aralik" || tip === "yokus" || tip === "fartlek" || tip === "uzun" || tip === "yaris";
}

export interface WeekContext {
  index: number;
  weeks: number;
  phase: PhaseInfo;
  startMonday: Date;
  raceDow: number;
  longDow: number;
  trainDays: number;
  level: Level;
  walkUntil: number;
  targetKm: number;
  longKm: number;
  raceKm: number;
  weekdayCap: number;
  pace: PaceBilgisi;
  zemin: Zemin;
  yokusErisim: boolean;
  ultra: boolean;
  backToBack: boolean;
  barefoot: boolean;
  altitude: boolean;
  /** Race is 2–3 weeks away and the athlete can do an altitude camp. */
  kampWindow: boolean;
  vertM: number | null;
  easyMin: number;
}

const DENGE = [
  "İp atlama 3×3 dk (1 dk ara), tek ayak üstünde dengesiz zeminde 3×20–30 sn, makas 3×30.",
  "Seksek 3×30 m, çift ayak zıplama 4×10, ağırlıklı squat 3×12.",
  "Eller arkada 4×200 m rahat iniş (yokuş yoksa düz ve kısa), tek ayak squat 3 sağ + 3 sol × 10.",
];

const BAREFOOT = [
  "Yalın ayak, yumuşak zeminde: 15–20 dk yürüyüş. Ayakta sorun varsa yapma.",
  "Yalın ayak: 10 dk yürüme + 15 dk çok yavaş koşu. Kısa adım, yumuşak zemin.",
  "Yalın ayak: 20 dk koşu + 10 dk yürüyüş.",
  "Yalın ayak: 30 dk koşu + 10 dk yürüyüş.",
];

export function buildWeekSessions(ctx: WeekContext): { gunler: Seans[]; kmAntrenman: number; kmToplam: number; uzunKm: number; ipuclari: string[] } {
  const raceWeek = ctx.index === ctx.weeks - 1;
  const slots = raceWeek ? null : rotateSlots(canonicalSlots(ctx.trainDays), ctx.longDow);
  const tips = raceWeek ? raceTips(ctx.raceDow) : resolveTips(slots!, ctx);
  const roles = raceWeek ? raceRoles(tips) : resolveRoles(slots!, tips, ctx);
  const km = raceWeek ? raceKm(tips, ctx) : allocateKm(tips, ctx);
  if (!raceWeek) foldTiny(tips, km);
  const monday = addDays(ctx.startMonday, ctx.index * 7);
  const gunler: Seans[] = tips.map((tip, i) => {
    const date = addDays(monday, i);
    const distance = km[i] > 0 ? round1(km[i]) : null;
    const text = describe(tip, roles[i], distance ?? 0, i, ctx);
    return {
      tarih: formatISODate(date),
      gun: GUN_ADLARI[i],
      tip,
      baslik: text.baslik,
      mesafeKm: tip === "yaris" ? ctx.raceKm : distance,
      sureDk: text.sureDk,
      yogunluk: text.yogunluk,
      notlar: text.notlar,
    };
  });

  const kmAntrenman = round1(
    gunler.reduce((sum, g) => sum + (g.tip === "yaris" ? 0 : g.mesafeKm ?? 0), 0),
  );
  const kmToplam = round1(kmAntrenman + (raceWeek ? ctx.raceKm : 0));
  const uzun = gunler.find((g) => g.tip === "uzun" || g.tip === "yaris");
  return {
    gunler,
    kmAntrenman,
    kmToplam,
    uzunKm: uzun?.mesafeKm ?? 0,
    ipuclari: weekTips(ctx, raceWeek),
  };
}

function raceTips(raceDow: number): SeansTip[] {
  const tips = Array.from({ length: 7 }, () => "dinlenme" as SeansTip);
  tips[raceDow] = "yaris";
  const shake = (raceDow + 5) % 7;
  if (tips[shake] !== "yaris") tips[shake] = "kolay";
  return tips;
}

function raceRoles(tips: SeansTip[]): string[] {
  return tips.map((t) => (t === "yaris" ? "race" : t === "kolay" ? "shake" : "rest"));
}

function raceKm(tips: SeansTip[], ctx: WeekContext): number[] {
  return tips.map((t) => (t === "kolay" ? Math.min(5, Math.max(3, ctx.targetKm)) : 0));
}

function resolveTips(slots: Slot[], ctx: WeekContext): SeansTip[] {
  const walk = ctx.index < ctx.walkUntil;
  const preRace = ctx.index === ctx.weeks - 2;
  const longAt = slots.indexOf("uzun");
  return slots.map((slot, i) => {
    if (slot === "dinlenme") return "dinlenme";
    if (slot === "uzun") return "uzun";
    const beforeLong = i === (longAt + 6) % 7;
    if (walk) {
      if (slot === "kalite2" && ctx.index >= 2 && (ctx.yokusErisim || ctx.zemin !== "asfalt")) return "yokus";
      return "yuru_kos";
    }
    if (beforeLong && ctx.backToBack && (slot === "kolay" || slot === "kolay_denge" || slot === "kolay_kuvvet")) {
      return "orta_uzun";
    }
    if (preRace && (slot === "tempo" || slot === "kalite2")) return "kolay";
    if (slot === "tempo") {
      if (ctx.level === "baslangic" && ctx.index < ctx.walkUntil + 1) return "kolay";
      return "tempo";
    }
    if (slot === "kalite2") {
      if (ctx.phase.kind === "etap3" && !ctx.phase.taper && ctx.level !== "baslangic" && ctx.index % 3 !== 0) return "aralik";
      return "yokus";
    }
    return "kolay";
  });
}

function resolveRoles(slots: Slot[], tips: SeansTip[], ctx: WeekContext): string[] {
  const longAt = slots.indexOf("uzun");
  return slots.map((slot, i) => {
    if (tips[i] === "dinlenme") return "rest";
    if (tips[i] === "uzun") return "long";
    if (tips[i] === "orta_uzun") return "back";
    if (ctx.index === ctx.weeks - 2 && slot === "tempo" && tips[i] === "kolay") return "open";
    if (tips[i] === "tempo" || tips[i] === "aralik" || tips[i] === "yokus") return "quality";
    if (slot === "kolay_denge") return "balance";
    if (slot === "kolay_kuvvet") return "strength";
    if (ctx.index < ctx.walkUntil && i !== longAt && (i + ctx.index) % 2 === 0) return "strength";
    return "easy";
  });
}

function allocateKm(tips: SeansTip[], ctx: WeekContext): number[] {
  const cap = Math.max(3, ctx.weekdayCap);
  const preRace = ctx.index === ctx.weeks - 2;
  const ease = ctx.phase.toparlanma ? 0.65 : 1;
  const km = tips.map((tip) => {
    if (tip === "dinlenme" || tip === "yaris") return 0;
    if (tip === "uzun") return Math.max(ctx.index < ctx.walkUntil ? 2.5 : 3, ctx.longKm);
    if (tip === "orta_uzun") return Math.min(cap + 4, Math.max(4, ctx.longKm * 0.5));
    if (preRace && (tip === "tempo" || tip === "aralik" || tip === "yokus")) return Math.min(4, cap);
    if (tip === "tempo") return Math.min(cap, (ctx.phase.kind === "etap3" ? 9 : ctx.phase.kind === "etap2" ? 8 : 6.5) * ease);
    if (tip === "aralik") return Math.min(cap, 8 * ease);
    if (tip === "yokus") return Math.min(cap, (ctx.level === "baslangic" || ctx.index < ctx.walkUntil ? 4 : 6.5) * ease);
    return 0;
  });

  const flex = tips
    .map((tip, i) => (tip === "kolay" || tip === "yuru_kos" ? i : -1))
    .filter((i) => i >= 0);
  const locked = km.reduce((a, b) => a + b, 0);
  const remain = ctx.targetKm - locked;
  if (remain > 0 && flex.length) {
    const each = remain / flex.length;
    for (const i of flex) km[i] = Math.min(cap, each);
  }

  const shrinkOrder = ["kolay", "yuru_kos", "orta_uzun", "tempo", "aralik", "yokus", "uzun"] as const;
  let guard = 0;
  while (sum(km) > ctx.targetKm + 0.49 && guard++ < 80) {
    let changed = false;
    for (const tip of shrinkOrder) {
      const i = km.findIndex((n, idx) => tips[idx] === tip && n > (tip === "uzun" ? 2.5 : 2));
      if (i >= 0) {
        km[i] = Math.max(2, km[i] - 0.5);
        changed = true;
        break;
      }
    }
    if (!changed) break;
  }

  protectLongDay(km, tips, ctx.longKm);
  capLong(km, tips, ctx.longKm);
  return km.map((n) => (n <= 0 ? 0 : round1(n)));
}

function foldTiny(tips: SeansTip[], km: number[]) {
  const li = tips.indexOf("uzun");
  if (li < 0) return;
  tips.forEach((tip, i) => {
    if ((tip === "kolay" || tip === "yuru_kos") && km[i] > 0 && km[i] < 2) {
      km[i] = 0;
      tips[i] = "dinlenme";
    }
  });
}

function capLong(km: number[], tips: SeansTip[], longKm: number) {
  const li = tips.indexOf("uzun");
  if (li < 0) return;
  const cap = round1(Math.max(longKm, 0) + 0.5);
  if (km[li] > cap) km[li] = cap;
}

function protectLongDay(km: number[], tips: SeansTip[], longKm: number) {
  const li = tips.indexOf("uzun");
  if (li < 0) return;
  const donors = tips
    .map((tip, i) => ({ tip, i }))
    .filter((x) => x.i !== li && (x.tip === "kolay" || x.tip === "yuru_kos"));
  if (!donors.length) return;
  const limit = Math.max(longKm, km[li]);
  let guard = 0;
  while (guard++ < 20) {
    const donor = donors.reduce((best, d) => (km[d.i] > km[best.i] ? d : best));
    if (km[li] >= km[donor.i] - 0.05 || km[donor.i] <= 2 || km[li] >= limit + 0.05) break;
    km[donor.i] = round1(km[donor.i] - 0.5);
    km[li] = round1(km[li] + 0.5);
  }
}

function sum(values: number[]): number {
  return values.reduce((a, b) => a + b, 0);
}

function round1(n: number): number {
  return Math.round(n * 2) / 2;
}

function describe(
  tip: SeansTip,
  role: string,
  km: number,
  dayIndex: number,
  ctx: WeekContext,
): { baslik: string; sureDk: number | null; yogunluk: string; notlar: string } {
  if (tip === "dinlenme") {
    return {
      baslik: "Dinlenme",
      sureDk: null,
      yogunluk: "Tam dinlenme",
      notlar:
        "Bugün koşu yok. İstersen rahat bir yürüyüş, bisiklet veya yüzme yap; efor düşük kalsın. Kaçan bir seansı bugüne yükleme.",
    };
  }
  if (tip === "yaris") return raceDescribe(ctx);

  const bits: string[] = [];
  let baslik = "Kolay koşu";
  let yogunluk = ctx.pace.sayisal ? ctx.pace.satirlar[0]?.deger ?? "Rahat konuşma" : "RPE 3–4/10 · rahat konuşma";
  let sure = km > 0 ? Math.round(km * ctx.easyMin) : null;

  if (tip === "yuru_kos" || (tip === "uzun" && ctx.index < ctx.walkUntil)) {
    const pattern = walkPattern(ctx.index, ctx.phase.toparlanma);
    const minutes = Math.max(18, Math.round(km * 10));
    baslik = tip === "uzun" ? "Uzun yürü-koş" : "Yürü-koş";
    yogunluk = "Çok rahat · konuşma serbest";
    bits.push(patternText(pattern, minutes, tip === "uzun"));
    bits.push("Koşu parçalarında nefesin kesilmesin. Olmazsa yürümeye dön.");
    sure = minutes;
  } else if (tip === "uzun") {
    baslik = "Uzun koşu";
    yogunluk = "Rahat konuşma temposu";
    bits.push("İlk 15 dk daha da yavaş başla. Rahat konuşabildiğin tempoyu koru. Isınma niteliğindeki bu başlangıçtan sonra aynı rahatlıkta devam et.");
    bits.push(`Soğuma ${KITAP.sogumaDk[0]}–${KITAP.sogumaDk[1]} dk ve esneme.`);
    if (ctx.phase.hillBlock === 4) {
      bits.push("Bu uzun koşu inişli çıkışlı olsun. Düz yolda kalırsan tempoyu kısa fartleklerle dalgalandır. Beş haftalık yokuş örneğinin son adımı budur.");
    }
    if (ctx.zemin !== "asfalt" || ctx.ultra) {
      bits.push("Yokuşta adım kısalır; koşu ile yürüyüş arasındaki fark küçülürse tempolu yürü. İnişte dizler bükük, ayağın ortası, kısa adım.");
      const est = trailMinutes(km, ctx);
      if (est) {
        bits.push(`Süre hedefi yaklaşık ${formatSure(est * 0.9)}–${formatSure(est * 1.15)}. Mesafe veya süre, hangisi önce dolarsa o günü kapat.`);
        sure = Math.round(est);
      }
    }
    if (ctx.raceKm >= 100) bits.push("Koşuyu parçalara böl; her parçayı ayrı bir iş gibi bitir.");
    bits.push("Yarışta kullanacağın su ve yiyeceği bu koşuda dene. Yeni bir ürün deneme.");
  } else if (tip === "orta_uzun") {
    baslik = "Arka arkaya kolay uzun";
    yogunluk = "Çok rahat · yürüyüş serbest";
    bits.push("Planlı çift uzun gün: tempo konuşma temposunun da altında. Yarınki uzun koşunun yaklaşık yarısı. Bu, kaçan antrenmanın telafisi değildir.");
    if (ctx.zemin !== "asfalt") bits.push("Patikada süre, kilometreden daha önemli. Yokuşta yürü.");
  } else if (tip === "tempo") {
    baslik = ctx.index === ctx.weeks - 2 ? "Kısa açılma" : ctx.phase.toparlanma ? "Kısa tempolu" : "Tempolu koşu";
    const pct = ctx.phase.kind === "etap3" ? "%80–90" : ctx.phase.kind === "etap2" ? "%75–85" : "%70–80";
    yogunluk = `Maks. hızın ${pct}'i` + (ctx.pace.sayisal ? ` · ${ctx.pace.satirlar[1]?.deger ?? ""}` : " · RPE 6–7/10");
    bits.push(tempoText(km, ctx, pct));
    sure = Math.round(Math.min(ctx.weekdayCap * ctx.easyMin + 10, 20 + km * ctx.pace.tempoDkPerKm));
  } else if (tip === "aralik") {
    baslik = "Aralıklı koşu";
    yogunluk = "Maks. hızın %85–90'ı · RPE 8/10";
    bits.push(intervalText(ctx));
    sure = Math.round(25 + km * ctx.pace.tempoDkPerKm);
  } else if (tip === "yokus") {
    baslik = "Yokuş / güç";
    const beginner = ctx.level === "baslangic" || ctx.index < ctx.walkUntil;
    yogunluk = beginner ? "Kapasitenin yaklaşık %50'si" : "Gücün %70–80'i";
    bits.push(hillText(ctx, beginner));
    if (ctx.zemin !== "asfalt" || ctx.ultra) {
      bits.push("Çıkışta gövde dik, kollar yaklaşık 90°, kısa adım. İnişte diz bükük, topuğa değil ayağın ortasına bas, kısa adım.");
    }
    sure = Math.round(20 + km * ctx.easyMin);
  } else if (role === "open") {
    baslik = "Kısa açılma";
    yogunluk = "Çok rahat";
    bits.push("20–30 dk çok rahat koşu ve 4×20 sn açılma. Sert tempo ve yokuş serisi bu hafta yok.");
  } else {
    baslik = "Kolay koşu";
    bits.push("Konuşma temposu. Kesik nefese düşme. İlk 10 dk özellikle yavaş.");
    if (km >= 16) bits.push("Süre uzarsa koşuyu ikiye bölebilirsin; ikinci parça daha da rahat olsun.");
    if (ctx.phase.kind === "etap2" && !ctx.phase.toparlanma && !ctx.phase.taper && role === "easy") {
      bits.push("Son 10 dk içinde 6×1 dk biraz daha canlı, 1 dk rahat (kısa fartlek). Tempoyu yarış gibi zorlama.");
    }
  }

  if (role === "strength" || (ctx.trainDays <= 3 && tip === "yokus")) {
    baslik = baslik.includes("kuvvet") ? baslik : `${baslik} + kuvvet`;
    bits.push(`Ardından squat ${KITAP.squat} ve lunge ${KITAP.lunge}. 10 dk esneme. Ağrı varsa kuvveti bırak, dinlen ve uzmana danış.`);
  } else if (role === "balance") {
    baslik = "Kolay koşu + denge";
    bits.push(`Denge: ${DENGE[ctx.index % DENGE.length]}`);
  } else if (role === "shake") {
    baslik = "Açma koşusu";
    yogunluk = "Çok rahat";
    bits.length = 0;
    bits.push("20–30 dk çok rahat. 4×20 sn serbest açılma yeter. Yorulmak yok.");
  }

  if (ctx.barefoot && ctx.index < ctx.weeks - 3 && (role === "easy" || role === "strength" || tip === "yuru_kos") && dayIndex % 2 === 0) {
    const line = ctx.index < 4 ? BAREFOOT[ctx.index] : "Yalın ayak: 20–30 dk, yumuşak zemin, kısa adım. Zorunlu değil.";
    bits.push(line);
  }

  if (ctx.phase.toparlanma && (tip === "tempo" || tip === "aralik" || tip === "yokus")) {
    bits.push("Toparlanma haftası: tekrar sayısını yarıya indir, eforu zorlama.");
  }

  return {
    baslik,
    sureDk: sure,
    yogunluk,
    notlar: bits.join(" "),
  };
}

function walkPattern(week: number, recovery: boolean): { run: number; walk: number; continuous: boolean } {
  const table = [
    { run: 1, walk: 2, continuous: false },
    { run: 1, walk: 2, continuous: false },
    { run: 2, walk: 2, continuous: false },
    { run: 2, walk: 1.5, continuous: false },
    { run: 3, walk: 2, continuous: false },
    { run: 5, walk: 2, continuous: false },
    { run: 8, walk: 2, continuous: false },
    { run: 10, walk: 1, continuous: false },
  ];
  if (week >= table.length) return { run: 20, walk: 0, continuous: true };
  const row = table[recovery ? Math.max(0, week - 1) : week];
  return row;
}

function patternText(p: { run: number; walk: number; continuous: boolean }, minutes: number, long: boolean): string {
  const extra = long ? " Bu gün haftanın uzun günü; aynı ritim, biraz daha uzun." : "";
  if (p.continuous) return `${minutes} dk kesintisiz çok rahat koşu. Yetmezse 1 dk yürü, sonra devam et.${extra}`;
  const cycle = p.run + p.walk;
  const reps = Math.max(4, Math.round(minutes / cycle));
  const runLabel = Number.isInteger(p.run) ? `${p.run}` : String(p.run).replace(".", ",");
  const walkLabel = Number.isInteger(p.walk) ? `${p.walk}` : String(p.walk).replace(".", ",");
  return `${runLabel} dk koş + ${walkLabel} dk yürü × ${reps}.${extra}`;
}

function tempoText(km: number, ctx: WeekContext, pct: string): string {
  if (ctx.index === ctx.weeks - 2) {
    return "Yarış haftasına girerken sert tempo yok. 20–25 dk çok rahat koşu ve 4×20 sn açılma yeter.";
  }
  const warm = `Isınma ${KITAP.isinmaDk[0]}–${KITAP.isinmaDk[1]} dk çok rahat koşu ve açma.`;
  const cool = `Soğuma ${KITAP.sogumaDk[0]}–${KITAP.sogumaDk[1]} dk.`;
  if (ctx.phase.toparlanma || ctx.level === "baslangic") {
    return `${warm} Ardından 12–20 dk tempolu, maks. hızın ${pct}'i. Cümle kurabiliyorsan tempo doğrudur. ${cool}`;
  }
  if (ctx.phase.kind === "etap1" || ctx.phase.kind === "temel") {
    return `${warm} Ana bölüm 20 dk kesintisiz tempolu (maks. hızın %70–80'i). ${cool}`;
  }
  if (ctx.phase.kind === "etap3" && ctx.raceKm >= 42 && ctx.index % 2 === 1) {
    return `${warm} 3×2000 m, tekrar arası 3 dk çok rahat. Yoğunluk ${pct}. ${cool}`;
  }
  if (ctx.phase.kind === "etap3" && ctx.raceKm <= 10) {
    return `${warm} 6×(400 m hızlı + 100 m yavaş) veya 20 dk tempolu. Yoğunluk ${pct}. ${cool}`;
  }
  if (km >= 8 && ctx.index % 2 === 0) {
    const reps = ctx.weekdayCap < 8 ? 4 : 5;
    return `${warm} ${reps}×1000 m, ara 2 dk jog. Yoğunluk ${pct}. Süre yetmezse 20 dk kesintisiz tempoluya dön. ${cool}`;
  }
  const continuous = ctx.raceKm <= 10 ? "6K" : ctx.raceKm < 42 ? "8–10K" : "10–12K";
  return `${warm} ${continuous} tempolu veya 20 dk, hangisi süreye sığarsa. Yoğunluk ${pct}. ${cool}`;
}

function intervalText(ctx: WeekContext): string {
  if (ctx.index === ctx.weeks - 2) {
    return "Yarış haftasından önce aralık yok. 20–25 dk rahat koşu, sonunda 4×20 sn açılma.";
  }
  const warm = `Isınma ${KITAP.isinmaDk[0]}–${KITAP.isinmaDk[1]} dk.`;
  const cool = `Soğuma ${KITAP.sogumaDk[0]}–${KITAP.sogumaDk[1]} dk.`;
  const menu = [
    "6×(400 m hızlı + 100 m yavaş)",
    "8×400 m, ara 90 sn jog",
    "5×1000 m, ara 2 dk",
    "4×1500 m, ara 2–3 dk",
    "3×2000 m, ara 3 dk",
    "10×400 m, ara 90 sn",
  ];
  const pick = ctx.raceKm <= 10 ? menu[ctx.index % 2] : menu[ctx.index % menu.length];
  return `${warm} ${pick}. Hızlı tekrarlar maks. hızın %85–90'ı; ara çok rahat. ${cool}`;
}

function hillText(ctx: WeekContext, beginner: boolean): string {
  if (ctx.index === ctx.weeks - 2) {
    return "Yokuş serisi bu hafta yok. 20 dk rahat koşu; yokuşa çıkacaksan tempolu yürü, zorlama.";
  }
  const access = ctx.yokusErisim || ctx.zemin !== "asfalt";
  const place = access ? "yokuşta" : "merdivende veya yokuş simülasyonunda";
  const noHill = access ? "" : " Yokuş erişimin olmadığı için seri merdivenle yapılır.";
  if (ctx.phase.hillBlock !== null && !beginner) {
    const block = ctx.phase.hillBlock;
    const cut = ctx.phase.toparlanma;
    const sets = [
      cut ? "2×400 m, ara 1 dk" : "3×400 m, ara 1 dk",
      cut ? "2×600 m, ara 2 dk" : "4×600 m, ara 2 dk",
      cut ? "3×800 m, ara 2 dk" : "6×800 m, ara 2 dk",
      cut ? "2×1000 m, ara 3 dk" : "4×1000 m, ara 3 dk",
      "4×80 m rahat çıkış, teknik çalışma",
    ];
    const line = sets[Math.min(block, sets.length - 1)];
    return `Isınma 10–15 dk hafif koşu ve esneme. ${line}, ${place}, güç %70–80. İniş rahat.${noHill}`;
  }
  if (beginner || ctx.level === "baslangic") {
    if (ctx.index < 4) return `Isınma 10 dk hafif koşu ve esneme. 8×50 m ${place}, kapasitenin yaklaşık %50'si. İniş yürüyerek.${noHill}`;
    if (ctx.index < 8) return `Isınma 10 dk. 6×100 m ${place}, yaklaşık %50–60 güç. İniş yürüyerek.${noHill}`;
    return `Isınma 10–15 dk. 6×200 m ${place}, yaklaşık %70 güç. İniş rahat jog.${noHill}`;
  }
  const reps = ctx.phase.toparlanma ? "4×200 m" : "8×200 m";
  return `Isınma 10–15 dk hafif koşu ve esneme. ${reps} ${place}, %70–80 güç, iniş rahat. Daha uzun parkurda hızı düşür, tekrar sayısını koru.${noHill}`;
}

function trailMinutes(km: number, ctx: WeekContext): number | null {
  if (km <= 0) return null;
  const terrain = ctx.zemin === "dag" ? 1.55 : ctx.zemin === "patika" ? 1.35 : ctx.ultra ? 1.12 : 1;
  const vert = ctx.vertM ? ctx.vertM * 0.45 : 0;
  return km * ctx.easyMin * terrain + (vert / 100) * 10;
}

function raceDescribe(ctx: WeekContext): { baslik: string; sureDk: number | null; yogunluk: string; notlar: string } {
  const bits = [
    "Gereğinden hızlı başlama. Sürdürülebilir tempo kur; çıkışlarda tempolu yürü, düz ve inişte planlı aç.",
    "Isınma 15–20 dk. Yarışta deneyeceğin hiçbir şeyi ilk kez bugün deneme.",
  ];
  if (ctx.raceKm >= 21) {
    bits.push("Son 3–4 günde kalorinin yaklaşık %70–75'i karbonhidrat olsun. Kısa mesafede buna gerek olmayabilir; uzun mesafede işe yarar.");
  } else {
    bits.push("5–10K için ağır karbonhidrat yüklemesi şart değil. Yarıştan 2–3 saat önce küçük bir öğün: birkaç hurma, yarım muz veya bildiğin bir kahvaltı.");
  }
  if (ctx.raceKm >= 15) {
    bits.push("Yarış saatine yayılmış karbonhidrat hedefi 60–80 g/saat. Su susamadan, küçük yudumlarla. Terle tuz kaybediyorsan tuzlu atıştırmalık veya elektrolit kullan; bunu antrenmanda denemiş ol.");
  }
  if (ctx.raceKm >= 50) bits.push("İstasyonlarda gereğinden fazla oyalanma. Mesafeyi parçalara ayır.");
  if (ctx.altitude) bits.push("İrtifada tempo deniz seviyesine göre yaklaşık %20 daha yavaş olsun. Vücut ağırlığının yaklaşık %3'ü kadar sıvı kaybı ciddi zorlanmadır.");
  if (ctx.zemin !== "asfalt") bits.push("Teknik inişte yavaş başla, kademeli açıl. Dizler bükük, orta taban.");
  return {
    baslik: "Yarış",
    sureDk: null,
    yogunluk: ctx.altitude ? "Sürdürülebilir tempo · irtifada yaklaşık %20 daha yavaş" : "Sürdürülebilir yarış temposu",
    notlar: bits.join(" "),
  };
}

function weekTips(ctx: WeekContext, raceWeek: boolean): string[] {
  const tips: string[] = [];
  if (raceWeek) {
    tips.push("Yarış günü. Yeni ayakkabı, yeni jel, yeni tempo yok. Başlangıcı sabırlı kur.");
  } else if (ctx.phase.taper) {
    tips.push("Mesafe azalır, canlılık kalır. Yorucu bir antrenmanla özgüven arama.");
  } else if (ctx.phase.toparlanma) {
    tips.push("Toparlanma haftası. Mesafe düşer; bu kaçırılmış bir hafta değildir. Dinlenme, yüklenmenin parçasıdır.");
  } else if (ctx.index < ctx.walkUntil) {
    tips.push("Yürü-koş haftası. Koşu dakikaları rahat kalsın. Squatı ve lungu ağrısız yap; zorluyorsa bırak.");
  } else if (ctx.phase.kind === "etap3") {
    tips.push("Hız haftası: toplam kilometre düşerken tempolu işin payı artar. Sert günlerin arasına kolay gün koy.");
  } else if (ctx.phase.kind === "etap2") {
    tips.push("Güç köprüsü. Yokuş ve tempolu koşu, sonraki ayın hızlı işine hazırlık olsun.");
  } else {
    tips.push("Dayanıklılık haftası. Uzun koşu rahat konuşulacak kadar yavaşsa doğru tempodasın.");
  }

  const pool = [
    "Antrenmanı kaydet: kilometre, irtifa kazanımı, kısaca nasıl hissettiğin. Ölçmediğini geliştirmek zordur.",
    "Bugün yapılamayan seansı yarına ekleme. Kaçan gün kayıp sayılır; sonraki antrenman plana göre yapılır.",
    "Her seanstan sonra kendine sor: dünden iyi miyim? Değilsen tempoyu değil, dinlenmeyi artır.",
    "Yarışta yiyeceğin ve içeceğin her şeyi önce antrenmanda dene.",
    "Isınma 15–20 dk, soğuma 10–15 dk. Bunu kalite günlerinde atlama.",
    "Çıkışta fark kalmazsa tempolu yürü. İnişte acele etme; adım kısa, diz yumuşak kalsın.",
  ];
  tips.push(pool[ctx.index % pool.length]);

  if (ctx.altitude && ctx.index < 2) {
    tips.push("İrtifa nefesi: 4 sn al, 7 sn tut, 8 sn ver. 3 dk × 3 set, sabah ve akşam. İkinci hafta 5 dk'ya çıkabilir.");
  }
  if (ctx.altitude && ctx.kampWindow) {
    tips.push("Bu dönem yarıştan 2–3 hafta öncesi. İmkân varsa irtifa kampını bu pencereye koy: en az 2–3 gün, 2500 m'de 3 gün 3 gece iyi bir eşik.");
  }
  if (ctx.barefoot && ctx.index === Math.max(0, ctx.weeks - 4)) {
    tips.push("Yalın ayak çalışması bu haftadan sonra bırakılır. Yarışa son haftalarda yalın ayak koşu yok.");
  }
  if (ctx.backToBack) {
    tips.push("Bu hafta planlı bir arka arkaya uzun gün var. İkinci gün çok rahat; telafi koşusu değil.");
  }
  return tips.slice(0, 3);
}

export function isKampWindow(index: number, weeks: number, altitude: boolean, kamp: boolean): boolean {
  if (!altitude || !kamp) return false;
  const remaining = weeks - 1 - index;
  return remaining >= 2 && remaining <= 3;
}
