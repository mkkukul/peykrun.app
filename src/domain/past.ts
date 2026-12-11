import type { AthleteInput, GecmisYaris, Performans } from "./types";

/** Past races feed the longest-race figure and, when the form has no result, the pace anchor. */
export function applyPastRaces(input: AthleteInput, races: GecmisYaris[]): AthleteInput {
  if (!races.length) return input;
  const longest = races.reduce((max, race) => Math.max(max, race.mesafeKm), input.enUzunYarisKm);
  let performans = input.performans;
  if (!performans) {
    const picked = referenceRace(races);
    if (picked && picked.sureDakika != null) {
      const next: Performans = { km: picked.mesafeKm, dakika: picked.sureDakika };
      if (picked.dPlusM != null && picked.dPlusM > 0) next.dPlusM = picked.dPlusM;
      performans = next;
    }
  }
  return { ...input, enUzunYarisKm: longest, performans };
}

export function referenceRace(races: GecmisYaris[]): GecmisYaris | null {
  const usable = races.filter((race) => race.mesafeKm >= 1 && race.sureDakika != null && race.sureDakika > 0);
  const plausible = usable.filter((race) => {
    const pace = (race.sureDakika ?? 0) / race.mesafeKm;
    return pace >= 2.5 && pace <= 15;
  });
  const pool = plausible.length ? plausible : [];
  if (!pool.length) return null;
  return [...pool].sort((a, b) => b.mesafeKm - a.mesafeKm || b.tarih.localeCompare(a.tarih))[0];
}
