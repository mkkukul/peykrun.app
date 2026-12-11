import { eforKm } from "./estimate";
import { formatPace, formatSure } from "./paces";

export interface PaceSonuc {
  km: number;
  dakika: number;
  tempo: number;
  eforKm: number | null;
  eforTempo: number | null;
  metin: string;
}

/** Fill the missing one of distance, time and pace. Effort-km uses the same +1 km / 100 m D+ default. */
export function hesaplaTempo(input: { km: number | null; dakika: number | null; tempo: number | null; dPlusM: number | null }): { ok: true; value: PaceSonuc } | { ok: false; error: string } {
  let { km, dakika, tempo } = input;
  const present = [km, dakika, tempo].filter((value) => value != null && value > 0).length;
  if (present < 2) return { ok: false, error: "Mesafe, süre ve tempodan ikisini doldur." };
  if (km == null || km <= 0) {
    if (dakika && tempo) km = dakika / tempo;
  } else if (dakika == null || dakika <= 0) {
    if (km && tempo) dakika = km * tempo;
  } else if (tempo == null || tempo <= 0) {
    if (km && dakika) tempo = dakika / km;
  }
  if (km == null || dakika == null || tempo == null || km <= 0 || dakika <= 0 || tempo <= 0) {
    return { ok: false, error: "Hesap için iki pozitif değer gerek." };
  }
  if (tempo < 2 || tempo > 20) return { ok: false, error: "Tempo dakikada 2 ile 20 km arasında durmalı. Sayıları bir daha bak." };
  const climb = input.dPlusM != null && input.dPlusM > 0 ? input.dPlusM : 0;
  const effort = climb > 0 ? Math.round(eforKm(km, climb) * 10) / 10 : null;
  const eforTempo = effort ? dakika / effort : null;
  const metin =
    effort && eforTempo
      ? `Tempo ${formatPace(tempo)}/km, süre ${formatSure(dakika)}. Efor mesafesi ${effort} km; aynı sürede efor temposu yaklaşık ${formatPace(eforTempo)}/km. Her 100 m tırmanış için yaklaşık 1 km eklenir. Bu bir tahmindir.`
      : `Tempo ${formatPace(tempo)}/km, süre ${formatSure(dakika)}.`;
  return { ok: true, value: { km, dakika, tempo, eforKm: effort, eforTempo, metin } };
}
