import { bosItra } from "./storage";
import type { FormValues, GecmisYaris, ItraProfil } from "./types";
import { emptyForm } from "./validate";

export interface SharePaket {
  form: FormValues;
  gecmis: GecmisYaris[];
  itra: ItraProfil;
}

export function encodeShare(paket: SharePaket): string {
  const json = JSON.stringify({ v: 1, f: paket.form, g: paket.gecmis, i: paket.itra });
  return base64url(json);
}

export function decodeShare(token: string): SharePaket | null {
  try {
    const json = fromBase64url(token);
    const data = JSON.parse(json) as { v?: number; f?: Partial<FormValues>; g?: GecmisYaris[]; i?: ItraProfil };
    if (!data || data.v !== 1 || !data.f || typeof data.f !== "object") return null;
    const gecmis = Array.isArray(data.g) ? data.g.filter((race) => race && typeof race.id === "string" && typeof race.mesafeKm === "number") : [];
    const itra = data.i && typeof data.i.url === "string" ? { url: data.i.url, puan: typeof data.i.puan === "number" ? data.i.puan : null } : bosItra();
    return { form: { ...emptyForm(), ...data.f }, gecmis, itra };
  } catch {
    return null;
  }
}

export function shareTokenFromHash(hash: string): string | null {
  const text = hash.startsWith("#") ? hash.slice(1) : hash;
  const params = new URLSearchParams(text);
  const token = params.get("k");
  return token || null;
}

function base64url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (const byte of bytes) bin += String.fromCharCode(byte);
  const b64 = typeof btoa === "function" ? btoa(bin) : Buffer.from(bytes).toString("base64");
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64url(token: string): string {
  const b64 = token.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((token.length + 3) % 4);
  const bin = typeof atob === "function" ? atob(b64) : Buffer.from(b64, "base64").toString("binary");
  const bytes = Uint8Array.from(bin, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
