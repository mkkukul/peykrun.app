import { VARSAYILAN } from "./constants";
import { formatPace, formatSure } from "./paces";
import type { AthleteInput, Tahmin } from "./types";

/** Planning default: about 1 km of flat effort per 100 m of climbing. Not a book rule. */
export const KM_PER_100M = 1;

export function eforKm(km: number, dPlusM: number): number {
  return Math.max(0, km) + (Math.max(0, dPlusM) / 100) * KM_PER_100M;
}

export function finishEstimate(input: Pick<AthleteInput, "mesafeKm" | "yukseltiM" | "performans">, inisM?: number | null): Tahmin | null {
  const perf = input.performans;
  if (!perf || perf.km <= 0 || perf.dakika <= 0 || input.mesafeKm <= 0) return null;
  const raceEffort = eforKm(input.mesafeKm, input.yukseltiM);
  const perfEffort = eforKm(perf.km, perf.dPlusM ?? 0);
  if (perfEffort <= 0) return null;
  const dakika = perf.dakika * Math.pow(raceEffort / perfEffort, VARSAYILAN.riegel);
  if (!Number.isFinite(dakika) || dakika <= 0) return null;
  const tempo = dakika / input.mesafeKm;
  const iniş =
    inisM != null && inisM > 0
      ? ` Dosyadaki iniş yaklaşık ${Math.round(inisM)} m; iniş süreye ayrı eklenmez, kontrollü inilir.`
      : " İniş kontrollü ve kısa adımlıdır; süreye ayrı bir iniş payı eklenmez.";
  return {
    eforKm: Math.round(raceEffort * 10) / 10,
    dakika,
    tempoDkPerKm: tempo,
    metin:
      `Efor mesafesi ${trim(raceEffort)} km (mesafe + her 100 m tırmanış için yaklaşık 1 km). ` +
      `Tahmini bitiş ${formatSure(dakika)}, ortalama tempo yaklaşık ${formatPace(tempo)}/km. ` +
      `Çıkışta tempo düz yola göre yavaşlar.${iniş} Bu bir tahmindir.`,
  };
}

function trim(n: number): string {
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}
