import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { applyCourseToForm, parseCourseXml } from "./gpx";
import { emptyForm } from "./validate";

describe("parkur dosyası", () => {
  it("örnek GPX mesafesini, D+ ve D− değerini çıkarır", () => {
    const xml = readFileSync("public/samples/ornek-parkur.gpx", "utf8");
    const parsed = parseCourseXml(xml, "ornek-parkur.gpx");
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.value.mesafeKm).toBeCloseTo(20, 1);
    expect(parsed.value.dPlusM).toBe(900);
    expect(parsed.value.dMinusM).toBe(760);
    expect(parsed.value.profil.length).toBeGreaterThan(5);
    expect(parsed.value.format).toBe("gpx");
  });

  it("KML coordinates satırını okur", () => {
    const kml = `<?xml version="1.0"?>
      <kml><Document><Placemark><LineString><coordinates>
        29.0,41.0,100 29.01,41.01,180 29.02,41.02,140
      </coordinates></LineString></Placemark></Document></kml>`;
    const parsed = parseCourseXml(kml, "parkur.kml");
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.value.mesafeKm).toBeGreaterThan(1);
    expect(parsed.value.dPlusM).toBe(80);
    expect(parsed.value.dMinusM).toBe(40);
    expect(parsed.value.format).toBe("kml");
  });

  it("dosya mesafe ve D+ alanlarını doldurur", () => {
    const xml = readFileSync("public/samples/ornek-parkur.gpx", "utf8");
    const parsed = parseCourseXml(xml, "ornek-parkur.gpx");
    if (!parsed.ok) throw new Error("gpx");
    const next = applyCourseToForm({ ...emptyForm(), zemin: "patika" }, parsed.value);
    expect(next.yukselti).toBe("900");
    expect(next.mesafe).toBe("patika-15-30");
    expect(Number(next.patikaKm)).toBeCloseTo(20, 0);
  });
});
