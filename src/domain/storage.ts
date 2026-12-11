import type { CourseStats } from "./gpx";
import type { DefterSatir, FormValues, GecmisYaris, ItraProfil, Plan, SeansTip } from "./types";
import { emptyForm } from "./validate";

const KEY = "peykrun.kayit.v1";

export interface Kayit {
  form: FormValues;
  plan: Plan | null;
  gecmis: GecmisYaris[];
  parkur: CourseStats | null;
  defter: DefterSatir[];
  itra: ItraProfil;
  savedAt: string;
}

export const bosItra = (): ItraProfil => ({ url: "", puan: null });

export function loadKayit(): Kayit | null {
  const raw = read();
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<Kayit>;
    if (!data || typeof data !== "object" || !data.form) return null;
    const plan = data.plan && Array.isArray(data.plan.haftalar) ? data.plan : null;
    return {
      form: { ...emptyForm(), ...data.form },
      plan,
      gecmis: Array.isArray(data.gecmis) ? data.gecmis.filter(gecerliYaris) : [],
      parkur: data.parkur && typeof data.parkur.mesafeKm === "number" ? data.parkur : null,
      defter: Array.isArray(data.defter) ? data.defter.filter(gecerliSatir).map(normalSatir) : [],
      itra: gecerliItra(data.itra) ? data.itra : bosItra(),
      savedAt: typeof data.savedAt === "string" ? data.savedAt : "",
    };
  } catch {
    return null;
  }
}

export function saveKayit(kayit: Omit<Kayit, "savedAt">): void {
  const store = bucket();
  if (!store) return;
  try {
    const payload: Kayit = { ...kayit, savedAt: new Date().toISOString() };
    store.setItem(KEY, JSON.stringify(payload));
  } catch {
    /* Private mode or a full disk: the page still works, it just won't remember. */
  }
}

export function clearKayit(): void {
  const store = bucket();
  if (!store) return;
  try {
    store.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

function gecerliYaris(race: GecmisYaris): race is GecmisYaris {
  return Boolean(race && typeof race.id === "string" && typeof race.ad === "string" && typeof race.mesafeKm === "number");
}

const TIPS = new Set<SeansTip>(["dinlenme", "yuru_kos", "kolay", "uzun", "orta_uzun", "tempo", "aralik", "yokus", "fartlek", "yaris"]);

function gecerliSatir(row: DefterSatir): row is DefterSatir {
  return Boolean(row && typeof row.tarih === "string" && TIPS.has(row.tip));
}

function normalSatir(row: DefterSatir): DefterSatir {
  const his = row.his;
  return {
    tarih: row.tarih,
    tip: row.tip,
    yapildi: Boolean(row.yapildi),
    km: typeof row.km === "number" ? row.km : null,
    dPlusM: typeof row.dPlusM === "number" ? row.dPlusM : null,
    sureDk: typeof row.sureDk === "number" ? row.sureDk : null,
    his: his === 1 || his === 2 || his === 3 || his === 4 || his === 5 ? his : null,
    agri: Boolean(row.agri),
    not: typeof row.not === "string" ? row.not : "",
    kaynak: row.kaynak === "dosya" || row.kaynak === "strava" ? row.kaynak : "manuel",
  };
}

function gecerliItra(value: ItraProfil | undefined): value is ItraProfil {
  return Boolean(value && typeof value.url === "string" && (value.puan === null || typeof value.puan === "number"));
}

function read(): string | null {
  const store = bucket();
  if (!store) return null;
  try {
    return store.getItem(KEY);
  } catch {
    return null;
  }
}

function bucket(): Storage | null {
  try {
    if (typeof localStorage === "undefined") return null;
    return localStorage;
  } catch {
    return null;
  }
}
