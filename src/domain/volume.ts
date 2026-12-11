import { KITAP, levelIndex, scaledPeaks, specById, VARSAYILAN } from "./constants";
import type { AthleteInput, EtapKind, Level, PhaseInfo } from "./types";

export function roundHalf(n: number): number {
  return Math.round(n * 2) / 2;
}

export function classifyLevel(input: AthleteInput): Level {
  const { deneyim, haftalikKm, enUzunKosuKm, enUzunYarisKm } = input;
  if (deneyim === "hic") return "baslangic";
  if (deneyim === "yarisci") return haftalikKm < 20 ? "orta" : "ileri";
  if (deneyim === "2+") {
    if (haftalikKm >= 45 || enUzunYarisKm >= 42 || enUzunKosuKm >= 25) return "ileri";
    if (haftalikKm < 15 && enUzunKosuKm < 8 && enUzunYarisKm < 10) return "baslangic";
    return "orta";
  }
  if (deneyim === "6-24") {
    if (haftalikKm >= 60 || enUzunYarisKm >= 50) return "ileri";
    if (haftalikKm < 12 && enUzunKosuKm < 6 && enUzunYarisKm < 5) return "baslangic";
    return "orta";
  }
  if (haftalikKm >= 25 && enUzunKosuKm >= 10) return "orta";
  return "baslangic";
}

export function needsWalkRun(input: AthleteInput, level: Level): boolean {
  if (level !== "baslangic") return false;
  if (input.deneyim === "hic") return true;
  return input.haftalikKm < 8 && input.enUzunKosuKm < 4;
}

export function compressPhases(n: number): [number, number, number] {
  if (n >= 12) return [4, 4, 4];
  const raw = [4, 4, 4].map((w) => (w * n) / 12);
  const parts = raw.map((x) => Math.max(1, Math.floor(x)));
  let sum = parts[0] + parts[1] + parts[2];
  while (sum > n) {
    const order = [1, 0, 2];
    let changed = false;
    for (const i of order) {
      if (parts[i] > 1) {
        parts[i] -= 1;
        sum -= 1;
        changed = true;
        break;
      }
    }
    if (!changed) break;
  }
  const frac = raw.map((x, i) => x - Math.floor(raw[i]));
  while (sum < n) {
    let best = 2;
    let bestF = -1;
    for (let i = 0; i < 3; i++) {
      const bias = i === 2 ? 0.002 : i === 0 ? 0.001 : 0;
      const f = frac[i] + bias;
      if (f > bestF) {
        bestF = f;
        best = i;
      }
    }
    parts[best] += 1;
    frac[best] = -1;
    sum += 1;
    if (frac.every((f) => f < 0)) {
      frac[2] = 3;
      frac[0] = 2;
      frac[1] = 1;
    }
  }
  return [parts[0], parts[1], parts[2]];
}

function mixOf(kind: EtapKind): { d: number; h: number; g: number; ad: string } {
  if (kind === "etap2") return KITAP.etap[1];
  if (kind === "etap3") return KITAP.etap[2];
  return KITAP.etap[0];
}

function labelOf(kind: EtapKind): string {
  if (kind === "temel") return "Temel / dönüş";
  return mixOf(kind).ad;
}

export function taperWeeksFor(km: number, totalWeeks: number, preferred: number): number {
  let taper = preferred;
  if (km >= 80 && totalWeeks >= 12) taper = Math.max(taper, 3);
  else if (km >= 42 && totalWeeks >= 10) taper = Math.max(taper, 2);
  else if (km >= 30 && totalWeeks >= 8) taper = Math.max(taper, 2);
  const maxTaper = Math.max(1, totalWeeks - 3);
  return Math.min(taper, maxTaper);
}

export function buildPhases(weeks: number, taper: number, hillBlock: boolean): PhaseInfo[] {
  const base = weeks > 12 ? weeks - 12 : 0;
  const block = weeks - base;
  const [a, b, c] = compressPhases(block);
  const kinds: EtapKind[] = [
    ...Array.from({ length: base }, () => "temel" as const),
    ...Array.from({ length: a }, () => "etap1" as const),
    ...Array.from({ length: b }, () => "etap2" as const),
    ...Array.from({ length: c }, () => "etap3" as const),
  ];
  const taperStart = weeks - taper;
  const phases: PhaseInfo[] = kinds.map((kind, i) => {
    const mix = mixOf(kind);
    return {
      kind,
      taper: i >= taperStart,
      toparlanma: (i + 1) % VARSAYILAN.toparlanmaHer === 0 && i < taperStart,
      label: labelOf(kind),
      mix,
      mixEtiket: `Dayanıklılık %${mix.d} · Tempo %${mix.h} · Güç %${mix.g}`,
      hillBlock: null,
    };
  });

  if (hillBlock) {
    let end = -1;
    for (let i = 0; i < phases.length; i++) {
      if (phases[i].kind === "etap2" && !phases[i].taper && !phases[i].toparlanma) end = i;
    }
    if (end < 0) {
      for (let i = taperStart - 1; i >= 0; i--) {
        if (!phases[i].toparlanma) {
          end = i;
          break;
        }
      }
    }
    if (end >= 2) {
      const start = Math.max(0, end - 4);
      if (end - start >= 2) {
        for (let i = start; i <= end; i++) phases[i].hillBlock = i - start;
      }
    }
  }
  return phases;
}

export interface VolumeInput {
  weeks: number;
  peak: number;
  start: number;
  minWeek: number;
}

/** Ideal training-km targets. Race distance is not included. */
export function buildVolumeTargets(phases: PhaseInfo[], input: VolumeInput): number[] {
  const { weeks, peak, start, minWeek } = input;
  const fracs = new Array<number>(weeks).fill(0.7);
  const groups: Record<EtapKind, number[]> = { temel: [], etap1: [], etap2: [], etap3: [] };
  phases.forEach((p, i) => {
    if (p.taper || p.toparlanma) return;
    groups[p.kind].push(i);
  });
  assignLerp(fracs, [...groups.temel, ...groups.etap1], 0.6, 0.86);
  assignLerp(fracs, groups.etap2, 0.9, 1);
  assignLerp(fracs, groups.etap3, 0.92, 0.78);

  const km = new Array<number>(weeks).fill(0);
  let lastBuild = 0;

  for (let i = 0; i < weeks; i++) {
    const phase = phases[i];
    if (i === weeks - 1) {
      km[i] = roundHalf(Math.min(8, Math.max(3, peak * 0.06)));
      continue;
    }
    if (phase.taper) {
      const fromEnd = weeks - 1 - i;
      const f = fromEnd === 1 ? 0.58 : 0.7;
      const raw = Math.min(peak * f, lastBuild > 0 ? lastBuild * (fromEnd === 1 ? 0.72 : 0.85) : peak * f);
      const v = roundHalf(Math.max(minWeek * 0.65, raw));
      km[i] = lastBuild > 0 ? Math.min(v, roundHalf(lastBuild * 0.9)) : v;
      lastBuild = km[i];
      continue;
    }
    if (phase.toparlanma && lastBuild > 0) {
      km[i] = roundHalf(Math.max(minWeek * 0.6, lastBuild * (1 - VARSAYILAN.toparlanmaKesinti)));
      continue;
    }

    const target = Math.min(peak, Math.max(minWeek * 0.7, peak * fracs[i]));
    let v: number;
    if (lastBuild <= 0) {
      const baseline = start > 0 ? Math.min(start, peak) : minWeek;
      if (baseline <= target) v = baseline;
      else v = Math.max(target, Math.min(baseline, baseline * 0.9));
      v = Math.min(peak, v);
    } else {
      const cap = Math.max(lastBuild * (1 + VARSAYILAN.artis), lastBuild + 0.5);
      v = Math.min(target, cap);
      if (phase.kind === "etap3") v = Math.min(v, lastBuild * 0.94);
      if (v > lastBuild * 1.1 + 0.05) v = lastBuild * 1.1;
    }
    v = roundHalf(Math.min(peak, Math.max(minWeek * 0.55, v)));
    if (lastBuild > 0 && v > lastBuild * 1.1 + 0.26) {
      const down = roundHalf(v - 0.5);
      v = down > lastBuild ? down : roundHalf(Math.min(v, lastBuild + 0.5));
    }
    km[i] = v;
    lastBuild = km[i];
  }
  return km;
}

function assignLerp(out: number[], idxs: number[], a: number, b: number) {
  if (idxs.length === 0) return;
  if (idxs.length === 1) {
    out[idxs[0]] = (a + b) / 2;
    return;
  }
  idxs.forEach((idx, n) => {
    out[idx] = a + ((b - a) * n) / (idxs.length - 1);
  });
}

export function longCeiling(input: AthleteInput, level: Level): number {
  const spec = specById(input.mesafe);
  const idx = levelIndex(level);
  if (input.mesafe === "diger" || input.mesafe === "patika-15-30" || input.mesafe === "160K+") {
    return scaledPeaks(input.mesafeKm).uzun[idx];
  }
  return spec.uzunTavan[idx];
}

export function buildLongTargets(opts: {
  volumes: number[];
  phases: PhaseInfo[];
  ceiling: number;
  raceKm: number;
  seedKm: number;
  walkRun: boolean;
  trainDays: number;
}): number[] {
  const { volumes, phases, ceiling, raceKm, seedKm, walkRun, trainDays } = opts;
  const out: number[] = [];
  let prev = 0;
  const shareCap = trainDays <= 3 ? 0.48 : trainDays === 4 ? 0.4 : 0.36;

  for (let i = 0; i < volumes.length; i++) {
    if (i === volumes.length - 1) {
      out.push(raceKm);
      continue;
    }
    const phase = phases[i];
    const weekKm = volumes[i];
    const fraction = trainDays <= 3 ? 0.42 : raceKm >= 50 ? 0.32 : 0.3;
    let target = Math.min(ceiling, Math.max(walkRun ? 3 : 5, weekKm * fraction));
    target = Math.min(target, weekKm * shareCap);

    if (prev <= 0) {
      if (seedKm > 0) target = Math.min(ceiling, weekKm * shareCap, Math.max(target, Math.min(seedKm, weekKm * shareCap)));
      else target = Math.min(target, walkRun ? 4 : 8);
    } else if (phase.toparlanma) {
      target = Math.min(target, prev * 0.8);
    } else if (phase.taper) {
      target = Math.min(target, prev * 0.75, ceiling * 0.7);
    } else if (phase.kind === "etap3") {
      target = Math.min(target, Math.max(prev * 0.95, prev - 1));
    } else {
      const cap = Math.min(weekKm * shareCap, ceiling, Math.max(prev * 1.1, prev + 0.5));
      const nudge = Math.min(cap, Math.max(prev, prev * 1.06));
      target = Math.min(cap, Math.max(target, nudge));
    }

    if (i === volumes.length - 2) {
      if (raceKm >= 42 || ceiling >= 28) target = Math.min(target, KITAP.yarisOncesiUzunKm);
      else target = Math.min(target, Math.max(4, raceKm * 0.65));
    }

    target = roundHalf(Math.max(walkRun ? 2 : 3, Math.min(ceiling, target)));
    if (prev > 0 && !phase.toparlanma && !phase.taper && target > prev * 1.1 + 0.26) {
      target = roundHalf(Math.min(target, Math.max(prev * 1.1, prev + 0.5)));
    }
    out.push(target);
    if (!phase.toparlanma) prev = target;
  }
  return out;
}

export interface PeakResult {
  peak: number;
  tablePeak: number;
  minWeek: number;
  start: number;
  dayCapHit: boolean;
  timeCapHit: boolean;
}

export function computePeak(opts: {
  input: AthleteInput;
  level: Level;
  trainDays: number;
  easyMinPerKm: number;
  walkRun: boolean;
}): PeakResult {
  const { input, level, trainDays, easyMinPerKm, walkRun } = opts;
  const idx = levelIndex(level);
  const scaled =
    input.mesafe === "diger" || input.mesafe === "patika-15-30" || input.mesafe === "160K+"
      ? scaledPeaks(input.mesafeKm)
      : null;
  const spec = specById(input.mesafe);
  let table = scaled ? scaled.pik[idx] : spec.pik[idx];
  if (input.hedef === "bitirmek" && level !== "ileri") table *= VARSAYILAN.bitirmeHacimCarpan;
  if (input.yas > 50 || input.saglik) table *= VARSAYILAN.hacimCarpanYasVeyaSaglik;

  const dayCap = ({ 3: 45, 4: 68, 5: 95, 6: 145 } as const)[trainDays as 3 | 4 | 5 | 6];
  const weekday = Math.max(3, input.gunlukSureDk / easyMinPerKm);
  const longCap = scaled ? scaled.uzun[idx] : spec.uzunTavan[idx];
  const timeCap = weekday * Math.max(1, trainDays - 1) + longCap;

  let peak = table;
  const dayCapHit = peak > dayCap;
  const timeCapHit = timeCap < table * 0.82;
  peak = Math.min(peak, dayCap, timeCap);
  const floor = walkRun ? 12 : level === "baslangic" ? 14 : 18;
  peak = roundHalf(Math.max(floor, peak));

  const start = input.haftalikKm > 0 ? Math.min(input.haftalikKm, peak) : walkRun ? 8 : level === "baslangic" ? 12 : 20;
  const minWeek = walkRun ? 6 : level === "ileri" ? 16 : level === "orta" ? 12 : 8;

  return { peak, tablePeak: roundHalf(table), minWeek, start, dayCapHit, timeCapHit };
}
