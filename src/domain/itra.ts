import type { ItraProfil } from "./types";

/** Accept only an https itra.run link. The page is never fetched. */
export function itraUrlGecerli(raw: string): boolean {
  const text = raw.trim();
  if (!text) return false;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  const host = url.hostname.toLowerCase();
  return host === "itra.run" || host.endsWith(".itra.run");
}

export function itraPuanGecerli(raw: string): number | null {
  if (!raw.trim()) return null;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0 || n > 1000) return null;
  return n;
}

export function itraProfilTemiz(url: string, puanRaw: string): { ok: true; value: ItraProfil } | { ok: false; error: string } {
  const trimmed = url.trim();
  if (trimmed && !itraUrlGecerli(trimmed)) {
    return { ok: false, error: "Bağlantı https://itra.run ile başlamalı. Başka bir adres saklanmaz." };
  }
  if (puanRaw.trim()) {
    const puan = itraPuanGecerli(puanRaw);
    if (puan === null) return { ok: false, error: "ITRA puanı 0 ile 1000 arasında tam sayı olsun. Boş da bırakabilirsin." };
    return { ok: true, value: { url: trimmed, puan } };
  }
  return { ok: true, value: { url: trimmed, puan: null } };
}
