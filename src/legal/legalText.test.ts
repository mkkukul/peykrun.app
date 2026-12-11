import { describe, expect, it } from "vitest";
import {
  ACCEPT_LABEL,
  CHECKBOX_HEALTH,
  CHECKBOX_KVKK,
  CONTACT_EMAIL,
  CONSENT_KEY,
  LEGAL_VERSION,
  canAccept,
  contactMailto,
  createConsent,
  kvkkBasvuruSatiri,
  loadConsent,
  needsGate,
  parseConsent,
  saveConsent,
  scrollReachedEnd,
  veriSorumlusuSatiri,
} from "./legalText";

describe("yasal kapı", () => {
  it("kabul yoksa kapı açılır", () => {
    expect(needsGate(null)).toBe(true);
    expect(needsGate(parseConsent(null))).toBe(true);
    expect(needsGate(parseConsent("{" ))).toBe(true);
    expect(needsGate(parseConsent(JSON.stringify({ version: LEGAL_VERSION, acceptedAt: "2026-12-11T00:00:00.000Z", health: false, kvkk: true })))).toBe(true);
  });

  it("sürüm uyuşmazsa kapı yeniden açılır", () => {
    const old = parseConsent(JSON.stringify({ version: "0.9", acceptedAt: "2026-01-01T00:00:00.000Z", health: true, kvkk: true }));
    expect(old?.version).toBe("0.9");
    expect(needsGate(old)).toBe(true);
    expect(needsGate(old, "0.9")).toBe(false);
  });

  it("kabul akışı kaydı yazar ve kapıyı kapatır", () => {
    const now = new Date("2026-12-11T22:51:00.000Z");
    const consent = createConsent(now);
    expect(consent).toEqual({
      version: "1.0",
      acceptedAt: "2026-12-11T22:51:00.000Z",
      health: true,
      kvkk: true,
    });
    const memory = new Map<string, string>();
    const storage = {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memory.set(key, value);
      },
    };
    saveConsent(storage, consent);
    const raw = storage.getItem(CONSENT_KEY);
    expect(raw).toContain('"version":"1.0"');
    const loaded = loadConsent(storage);
    expect(loaded).toEqual(consent);
    expect(needsGate(loaded)).toBe(false);
    expect(canAccept(false, true, true)).toBe(false);
    expect(canAccept(true, true, false)).toBe(false);
    expect(canAccept(true, false, true)).toBe(false);
    expect(canAccept(true, true, true)).toBe(true);
  });

  it("kaydırma bitmeden kutular kapalı kalır, sığan metin hemen açılır", () => {
    expect(scrollReachedEnd(0, 200, 800)).toBe(false);
    expect(scrollReachedEnd(600, 200, 800)).toBe(true);
    expect(scrollReachedEnd(0, 400, 400)).toBe(true);
    expect(scrollReachedEnd(0, 401, 400)).toBe(true);
  });

  it("KVKK iletişim adresi verilen e-postadır ve mailto olur", () => {
    expect(CONTACT_EMAIL).toBe("perkrapp@gmail.com");
    expect(veriSorumlusuSatiri()).toBe("Veri sorumlusu: Kemal Kukul, iletişim: perkrapp@gmail.com");
    expect(kvkkBasvuruSatiri()).toBe("Başvurularınızı yukarıdaki e-posta adresine yapabilirsiniz.");
    expect(contactMailto()).toBe("mailto:perkrapp@gmail.com");
    expect(veriSorumlusuSatiri("")).toBe("Veri sorumlusu: Kemal Kukul");
    expect(kvkkBasvuruSatiri("")).toBe("Başvurularınız için iletişim adresi yakında bu sayfaya eklenecektir.");
    expect(contactMailto("")).toBeNull();
    expect(CHECKBOX_HEALTH.startsWith("Sağlık uyarısını")).toBe(true);
    expect(CHECKBOX_KVKK.startsWith("KVKK aydınlatma metnini")).toBe(true);
    expect(ACCEPT_LABEL).toBe("Kabul ediyorum ve devam et");
    expect(LEGAL_VERSION).toBe("1.0");
  });
});
