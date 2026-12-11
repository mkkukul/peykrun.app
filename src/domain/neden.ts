import { KITAP_KURALLARI, VARSAYILAN_KURALLAR } from "../content/kaynaklar";
import type { Hafta, SeansTip } from "./types";

export interface NedenNot {
  metin: string;
  kitap: boolean;
}

const SEANS: Partial<Record<SeansTip, string>> = {
  uzun: "T1",
  orta_uzun: "T1",
  tempo: "T2",
  aralik: "T2",
  yokus: "T3",
  dinlenme: "B7",
  yuru_kos: "yurukos",
};

export function haftaNeden(week: Hafta): NedenNot[] {
  const notes: NedenNot[] = [];
  if (week.etap === "etap1" || week.etap === "etap2" || week.etap === "etap3" || week.etap === "temel") {
    notes.push(note("B2"));
  }
  if (week.toparlanma) notes.push(note("toparlanma"));
  if (week.taper) notes.push(note("B12"));
  return notes.filter((item) => item.metin);
}

export function seansNeden(tip: SeansTip): NedenNot | null {
  const id = SEANS[tip];
  if (!id) return null;
  const found = note(id);
  return found.metin ? found : null;
}

function note(id: string): NedenNot {
  const book = KITAP_KURALLARI.find((row) => row.id === id);
  if (book) return { metin: book.metin, kitap: true };
  const fallback = VARSAYILAN_KURALLAR.find((row) => row.id === id);
  return { metin: fallback?.metin ?? "", kitap: false };
}
