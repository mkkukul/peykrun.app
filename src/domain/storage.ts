import type { CourseStats } from "./gpx";
import type { FormValues, GecmisYaris, Plan } from "./types";
import { emptyForm } from "./validate";

const KEY = "peykrun.kayit.v1";

export interface Kayit {
  form: FormValues;
  plan: Plan | null;
  gecmis: GecmisYaris[];
  parkur: CourseStats | null;
  savedAt: string;
}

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
