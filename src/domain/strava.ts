export interface StravaAyar {
  workerUrl: string;
  clientId: string;
}

export interface StravaKosu {
  id: number;
  ad: string;
  tarih: string;
  km: number;
  dPlusM: number | null;
  sureDk: number | null;
}

export function stravaAcik(ayar: StravaAyar | null): ayar is StravaAyar {
  if (!ayar) return false;
  if (!/^\d{3,12}$/.test(ayar.clientId.trim())) return false;
  try {
    const url = new URL(ayar.workerUrl.trim());
    return url.protocol === "https:" || url.hostname === "localhost" || url.hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

export function stravaGirisAdresi(ayar: StravaAyar, donus: string): string {
  const url = new URL("/authorize", ayar.workerUrl.trim());
  url.searchParams.set("return", donus);
  return url.toString();
}
