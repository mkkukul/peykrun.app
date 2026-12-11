/** Race-time parser.
 *
 * "55:00" is 55 minutes (mm:ss). "5:30:00" and "3:45:00" are hours:minutes:seconds.
 * Two fields are ambiguous. With a distance, the reading whose pace sits in a
 * human running range is kept. Without one, a first field of 10 or more is
 * minutes ("55:00") and a smaller first field is hours ("3:45" → 3 sa 45 dk).
 */

export interface SureCandidate {
  dakika: number;
  kind: "plain" | "hms" | "mmss" | "hhmm";
}

const PACE_MIN = 2.5;
const PACE_MAX = 15;

export function parseDecimal(raw: string): number | null {
  const t = raw.trim().replace(",", ".");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function sureCandidates(raw: string): SureCandidate[] {
  const t = raw.trim();
  if (!t) return [];
  if (!t.includes(":")) {
    const n = parseDecimal(t);
    return n !== null && n > 0 ? [{ dakika: n, kind: "plain" }] : [];
  }
  const bits = t.split(":").map((part) => part.trim().replace(",", "."));
  if (bits.some((part) => part === "" || !Number.isFinite(Number(part)) || Number(part) < 0)) return [];
  const nums = bits.map(Number);
  if (nums.length === 3) {
    const [h, m, s] = nums;
    if (m >= 60 || s >= 60) return [];
    const dakika = h * 60 + m + s / 60;
    return dakika > 0 ? [{ dakika, kind: "hms" }] : [];
  }
  if (nums.length === 2) {
    const [a, b] = nums;
    if (b >= 60) return [];
    const mmss = a + b / 60;
    const hhmm = a * 60 + b;
    const out: SureCandidate[] = [];
    if (mmss > 0) out.push({ dakika: mmss, kind: "mmss" });
    if (hhmm > 0 && Math.abs(hhmm - mmss) > 1e-9) out.push({ dakika: hhmm, kind: "hhmm" });
    return out;
  }
  return [];
}

export function parseSure(raw: string, km?: number | null): number | null {
  const list = sureCandidates(raw);
  if (!list.length) return null;
  if (list.length === 1) return list[0].dakika;
  const distance = km != null && km > 0 ? km : null;
  if (distance) {
    const ranked = list.map((c) => {
      const pace = c.dakika / distance;
      const ok = pace >= PACE_MIN && pace <= PACE_MAX;
      const gap = ok ? 0 : pace < PACE_MIN ? PACE_MIN - pace : pace - PACE_MAX;
      return { c, ok, gap, pace };
    });
    const good = ranked.filter((row) => row.ok);
    if (good.length === 1) return good[0].c.dakika;
    if (good.length > 1) {
      good.sort((a, b) => Math.abs(a.pace - 6) - Math.abs(b.pace - 6));
      return good[0].c.dakika;
    }
    ranked.sort((a, b) => a.gap - b.gap);
    return ranked[0].c.dakika;
  }
  const mmss = list.find((c) => c.kind === "mmss");
  const hhmm = list.find((c) => c.kind === "hhmm");
  if (mmss && hhmm) {
    const first = Number(raw.trim().split(":")[0]);
    return first >= 10 ? mmss.dakika : hhmm.dakika;
  }
  return list[0].dakika;
}
