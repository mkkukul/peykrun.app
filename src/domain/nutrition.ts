import { KITAP } from "./constants";

export interface BeslenmeSaat {
  saat: number;
  karbon: string;
  sivi: string;
}

export interface BeslenmePlan {
  saatler: BeslenmeSaat[];
  istasyonlar: string[];
  notlar: string[];
}

const GENEL_SIVI =
  "Genel öneri, kişiye göre değişir: birçok kaynaktaki temkinli aralık saatte yaklaşık 400–800 ml sıvıdır. Kitap mililitre vermez; susamadan, küçük yudumlarla su der.";

export function beslenmePlani(input: { saat: number; istasyonDakika: number | null; mesafeKm: number | null }): { ok: true; value: BeslenmePlan } | { ok: false; error: string } {
  if (!Number.isFinite(input.saat) || input.saat <= 0 || input.saat > 40) {
    return { ok: false, error: "Süreyi 1 ile 40 saat arasında yaz." };
  }
  const hours = Math.max(1, Math.round(input.saat));
  const kisa = input.mesafeKm != null && input.mesafeKm < 15;
  const [lo, hi] = KITAP.karbSaat;
  const karbon = kisa
    ? "Kısa yarışta birkaç hurma, yarım muz veya bildiğin bir kahve çoğu kişiye yeter."
    : `Yaklaşık ${lo}–${hi} g karbonhidrat. Jelle birlikte gerçek yiyecek de olur; yarışta yiyeceğin her şeyi antrenmanda dene.`;
  const saatler: BeslenmeSaat[] = Array.from({ length: hours }, (_, index) => ({
    saat: index + 1,
    karbon,
    sivi: index === 0 ? "İlk saatte de küçük yudumlar. " + GENEL_SIVI : "Küçük yudumlarla su. " + GENEL_SIVI,
  }));
  const istasyonlar: string[] = [];
  if (input.istasyonDakika && input.istasyonDakika >= 10 && input.istasyonDakika <= 180) {
    const count = Math.min(40, Math.max(1, Math.round((hours * 60) / input.istasyonDakika)));
    for (let n = 1; n <= count; n++) {
      istasyonlar.push(
        `İstasyon ${n}: karbonhidratını al, küçük bir yudum su iç, tuzlu atıştırmalığı daha önce antrenmanda denediysen kullan. Yeni bir ürünü burada açma.`,
      );
    }
  }
  const [gunA, gunB] = KITAP.karbYuklemeGun;
  const [yuzA, yuzB] = KITAP.karbYuklemeYuzde;
  const notlar = [
    kisa
      ? "5K ve 10K için ağır karbonhidrat yüklemesi gerekmez. Tanıdığın küçük bir öğün yeter."
      : `Yarı maraton ve üzerinde, son ${gunA}–${gunB} gün kalorinin yaklaşık %${yuzA}–${yuzB}'i karbonhidrat olabilir.`,
    "Yarıştan 2–3 saat önce bildiğin bir öğün: kompleks karbonhidrat ve az protein.",
    "Terle tuz gider. Uzun yarışta tuzlu atıştırmalık veya elektrolit kullan; önce antrenmanda dene.",
    GENEL_SIVI,
  ];
  return { ok: true, value: { saatler, istasyonlar, notlar } };
}
