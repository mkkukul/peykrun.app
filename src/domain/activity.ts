import { parseCourseXml } from "./gpx";

export interface ActivityOzet {
  tarih: string | null;
  mesafeKm: number;
  dPlusM: number | null;
  sureDk: number | null;
  kaynak: "gpx" | "fit";
}

const FIT_EPOCH = Date.UTC(1989, 11, 31) / 1000;

export function parseActivity(name: string, data: ArrayBuffer | Uint8Array | string): { ok: true; value: ActivityOzet } | { ok: false; error: string } {
  if (typeof data !== "string") {
    const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    if (looksFit(name, bytes)) return parseFit(bytes);
  }
  if (typeof data === "string") return parseGpxActivity(name, data);
  return { ok: false, error: "Bu dosya okunamadı. GPX veya FIT seç." };
}

function looksFit(name: string, bytes: Uint8Array): boolean {
  if (name.toLowerCase().endsWith(".fit")) return true;
  return bytes.length >= 12 && String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) === ".FIT";
}

function parseGpxActivity(name: string, text: string): { ok: true; value: ActivityOzet } | { ok: false; error: string } {
  const course = parseCourseXml(text, name.endsWith(".gpx") || name.endsWith(".kml") ? name : `${name}.gpx`);
  if (!course.ok) return course;
  const times = [...text.matchAll(/<time>\s*([^<]+)\s*<\/time>/gi)]
    .map((match) => Date.parse(match[1]))
    .filter((value) => Number.isFinite(value))
    .sort((a, b) => a - b);
  const sureDk = times.length >= 2 ? Math.max(1, Math.round((times[times.length - 1] - times[0]) / 60000)) : null;
  const tarih = times.length ? new Date(times[0]).toISOString().slice(0, 10) : null;
  return {
    ok: true,
    value: { tarih, mesafeKm: course.value.mesafeKm, dPlusM: course.value.dPlusM, sureDk, kaynak: "gpx" },
  };
}

function parseFit(bytes: Uint8Array): { ok: true; value: ActivityOzet } | { ok: false; error: string } {
  if (bytes.length < 14) return { ok: false, error: "FIT dosyası çok kısa." };
  const headerSize = bytes[0];
  if (headerSize < 12 || bytes.length < headerSize) return { ok: false, error: "FIT başlığı okunamadı." };
  const mark = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  if (mark !== ".FIT") return { ok: false, error: "Bu dosya FIT değil." };
  const dataSize = u32(bytes, 4, true);
  const end = Math.min(bytes.length, headerSize + dataSize);
  let i = headerSize;
  const defs = new Map<number, Def>();
  let best: ActivityOzet | null = null;

  while (i < end) {
    const header = bytes[i++];
    if (header & 0x80) {
      const local = (header >> 5) & 0x03;
      const def = defs.get(local);
      if (!def || i + def.total > bytes.length) break;
      const values = readFields(bytes, i, def);
      i += def.total;
      best = consider(best, def.global, values);
      continue;
    }
    const local = header & 0x0f;
    if (header & 0x40) {
      if (i + 5 > end) break;
      i += 1;
      const le = bytes[i++] === 0;
      const global = u16(bytes, i, le);
      i += 2;
      const count = bytes[i++];
      const fields: Field[] = [];
      let total = 0;
      if (i + count * 3 > end) break;
      for (let n = 0; n < count; n++) {
        const num = bytes[i++];
        const size = bytes[i++];
        i += 1;
        fields.push({ num, size });
        total += size;
      }
      if (header & 0x20) {
        const devCount = bytes[i++] ?? 0;
        i += devCount * 3;
      }
      defs.set(local, { global, fields, total, le });
    } else {
      const def = defs.get(local);
      if (!def || i + def.total > bytes.length) break;
      const values = readFields(bytes, i, def);
      i += def.total;
      best = consider(best, def.global, values);
    }
  }

  if (!best || best.mesafeKm <= 0) return { ok: false, error: "FIT içinde koşu mesafesi bulunamadı." };
  return { ok: true, value: best };
}

interface Field {
  num: number;
  size: number;
}
interface Def {
  global: number;
  fields: Field[];
  total: number;
  le: boolean;
}

function readFields(bytes: Uint8Array, offset: number, def: Def): Map<number, number> {
  const values = new Map<number, number>();
  let cursor = offset;
  for (const field of def.fields) {
    if (field.size === 1 || field.size === 2 || field.size === 4) {
      const value = field.size === 1 ? bytes[cursor] : field.size === 2 ? u16(bytes, cursor, def.le) : u32(bytes, cursor, def.le);
      const invalid = field.size === 1 ? 0xff : field.size === 2 ? 0xffff : 0xffffffff;
      if (value !== invalid) values.set(field.num, value);
    }
    cursor += field.size;
  }
  return values;
}

function consider(best: ActivityOzet | null, global: number, values: Map<number, number>): ActivityOzet | null {
  if (global !== 18 && global !== 19) return best;
  const distance = values.get(9);
  if (distance == null) return best;
  const km = distance / 100 / 1000;
  if (!(km > 0)) return best;
  const timer = values.get(8) ?? values.get(7);
  const ascent = values.get(22);
  const start = values.get(2);
  const next: ActivityOzet = {
    tarih: start != null ? new Date((FIT_EPOCH + start) * 1000).toISOString().slice(0, 10) : null,
    mesafeKm: Math.round(km * 100) / 100,
    dPlusM: ascent == null ? null : ascent,
    sureDk: timer == null ? null : Math.max(1, Math.round(timer / 1000 / 60)),
    kaynak: "fit",
  };
  if (!best || next.mesafeKm > best.mesafeKm) return next;
  return best;
}

function u16(bytes: Uint8Array, offset: number, le: boolean): number {
  return le ? bytes[offset] | (bytes[offset + 1] << 8) : (bytes[offset] << 8) | bytes[offset + 1];
}

function u32(bytes: Uint8Array, offset: number, le: boolean): number {
  const b = [bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]];
  return le ? b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] * 0x1000000) : b[3] | (b[2] << 8) | (b[1] << 16) | (b[0] * 0x1000000);
}
