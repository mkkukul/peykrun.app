import { mesafeFromKm } from "./races2026";
import type { FormValues } from "./types";

export interface TrackPoint {
  lat: number;
  lon: number;
  ele: number | null;
}

export interface ProfilePoint {
  km: number;
  ele: number;
}

export interface CourseStats {
  dosyaAdi: string;
  format: "gpx" | "kml";
  mesafeKm: number;
  dPlusM: number;
  dMinusM: number;
  minEle: number | null;
  maxEle: number | null;
  profil: ProfilePoint[];
  nokta: number;
}

const ELE_THRESHOLD_M = 2;
const PROFILE_MAX = 140;

export function parseCourseXml(text: string, filename: string): { ok: true; value: CourseStats } | { ok: false; error: string } {
  const trimmed = text.replace(/^\uFEFF/, "").trim();
  if (!trimmed) return { ok: false, error: "Dosya boş görünüyor." };
  const lower = filename.toLowerCase();
  const looksKml = lower.endsWith(".kml") || /<kml[\s>]/i.test(trimmed);
  const looksGpx = lower.endsWith(".gpx") || /<gpx[\s>]/i.test(trimmed) || /<trkpt\b/i.test(trimmed);
  if (!looksGpx && !looksKml && !/<coordinates\b/i.test(trimmed) && !/<gx:coord\b/i.test(trimmed)) {
    return { ok: false, error: "Bu dosya GPX veya KML değil. Parkur dosyasını seç." };
  }

  const gpxPoints = extractGpxPoints(trimmed);
  const kmlPoints = extractKmlPoints(trimmed);
  const format: "gpx" | "kml" = gpxPoints.length >= 2 && (!looksKml || gpxPoints.length >= kmlPoints.length) ? "gpx" : "kml";
  const points = format === "gpx" && gpxPoints.length >= 2 ? gpxPoints : kmlPoints.length >= 2 ? kmlPoints : gpxPoints;
  if (points.length < 2) return { ok: false, error: "Parkurda en az iki nokta olmalı." };

  const stats = summarise(points, filename || "parkur", format);
  if (stats.mesafeKm <= 0) return { ok: false, error: "Mesafe hesaplanamadı. Noktaların enlem ve boylamı var mı, bir bak." };
  return { ok: true, value: stats };
}

export function applyCourseToForm(form: FormValues, stats: CourseStats): FormValues {
  const zemin = form.zemin === "asfalt" || form.zemin === "patika" || form.zemin === "dag" ? form.zemin : "patika";
  return {
    ...form,
    ...mesafeFromKm(stats.mesafeKm, zemin),
    yukselti: String(stats.dPlusM),
  };
}

function extractGpxPoints(xml: string): TrackPoint[] {
  const points: TrackPoint[] = [];
  const re = /<(?:trkpt|rtept)\b([^>]*)>([\s\S]*?)<\/(?:trkpt|rtept)>/gi;
  for (const match of xml.matchAll(re)) {
    const point = pointFromAttrs(match[1], match[2]);
    if (point) points.push(point);
  }
  return points;
}

function extractKmlPoints(xml: string): TrackPoint[] {
  const points: TrackPoint[] = [];
  for (const match of xml.matchAll(/<coordinates\b[^>]*>([\s\S]*?)<\/coordinates>/gi)) {
    points.push(...tuples(match[1]));
  }
  for (const match of xml.matchAll(/<gx:coord\b[^>]*>\s*([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)(?:\s+([+-]?\d+(?:\.\d+)?))?\s*<\/gx:coord>/gi)) {
    const lon = Number(match[1]);
    const lat = Number(match[2]);
    const ele = match[3] == null ? null : Number(match[3]);
    if (Number.isFinite(lat) && Number.isFinite(lon)) {
      points.push({ lat, lon, ele: ele != null && Number.isFinite(ele) ? ele : null });
    }
  }
  return points;
}

function tuples(text: string): TrackPoint[] {
  const points: TrackPoint[] = [];
  for (const token of text.trim().split(/\s+/)) {
    if (!token) continue;
    const [lonS, latS, eleS] = token.split(",");
    const lat = Number(latS);
    const lon = Number(lonS);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const ele = eleS == null || eleS === "" ? null : Number(eleS.replace(",", "."));
    points.push({ lat, lon, ele: ele != null && Number.isFinite(ele) ? ele : null });
  }
  return points;
}

function pointFromAttrs(attrs: string, body: string): TrackPoint | null {
  const lat = attr(attrs, "lat");
  const lon = attr(attrs, "lon");
  if (lat === null || lon === null) return null;
  const eleMatch = /<ele>\s*([+-]?\d+(?:[.,]\d+)?)\s*<\/ele>/i.exec(body);
  const ele = eleMatch ? Number(eleMatch[1].replace(",", ".")) : null;
  return { lat, lon, ele: ele != null && Number.isFinite(ele) ? ele : null };
}

function attr(attrs: string, name: string): number | null {
  const match = new RegExp(`${name}\\s*=\\s*["']([^"']+)["']`, "i").exec(attrs);
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isFinite(n) ? n : null;
}

function summarise(points: TrackPoint[], dosyaAdi: string, format: "gpx" | "kml"): CourseStats {
  let mesafe = 0;
  let up = 0;
  let down = 0;
  let ref: number | null = null;
  let minEle: number | null = null;
  let maxEle: number | null = null;
  const profil: ProfilePoint[] = [];

  let prev: TrackPoint | null = null;
  for (const point of points) {
    if (prev) mesafe += haversineKm(prev, point);
    if (point.ele != null) {
      minEle = minEle == null ? point.ele : Math.min(minEle, point.ele);
      maxEle = maxEle == null ? point.ele : Math.max(maxEle, point.ele);
      if (ref == null) ref = point.ele;
      else {
        const delta = point.ele - ref;
        if (delta >= ELE_THRESHOLD_M) {
          up += delta;
          ref = point.ele;
        } else if (delta <= -ELE_THRESHOLD_M) {
          down += -delta;
          ref = point.ele;
        }
      }
      profil.push({ km: round2(mesafe), ele: Math.round(point.ele) });
    }
    prev = point;
  }

  return {
    dosyaAdi,
    format,
    mesafeKm: round2(mesafe),
    dPlusM: Math.round(up),
    dMinusM: Math.round(down),
    minEle: minEle == null ? null : Math.round(minEle),
    maxEle: maxEle == null ? null : Math.round(maxEle),
    profil: downsample(profil, PROFILE_MAX),
    nokta: points.length,
  };
}

function haversineKm(a: TrackPoint, b: TrackPoint): number {
  const R = 6371;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

function rad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function downsample(items: ProfilePoint[], max: number): ProfilePoint[] {
  if (items.length <= max) return items;
  const out: ProfilePoint[] = [];
  const step = (items.length - 1) / (max - 1);
  for (let i = 0; i < max; i++) out.push(items[Math.round(i * step)]);
  return out;
}
