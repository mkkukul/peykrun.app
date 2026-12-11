import { useRef, useState } from "react";

const RIDGE: [number, number][] = [
  [18, 148],
  [62, 132],
  [104, 120],
  [146, 102],
  [188, 82],
  [230, 60],
  [272, 40],
  [314, 24],
  [344, 16],
];

const DRAG_MAX = 6000;

const GEOM = (() => {
  const seg: { len: number; a: [number, number]; b: [number, number] }[] = [];
  let total = 0;
  for (let i = 1; i < RIDGE.length; i++) {
    const a = RIDGE[i - 1];
    const b = RIDGE[i];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    seg.push({ len, a, b });
    total += len;
  }
  return { seg, total };
})();

function pointAt(t: number): { x: number; y: number } {
  const clamped = Math.min(1, Math.max(0, t));
  let left = clamped * GEOM.total;
  for (const s of GEOM.seg) {
    if (left <= s.len || s === GEOM.seg[GEOM.seg.length - 1]) {
      const u = s.len === 0 ? 0 : Math.min(1, left / s.len);
      return { x: s.a[0] + (s.b[0] - s.a[0]) * u, y: s.a[1] + (s.b[1] - s.a[1]) * u };
    }
    left -= s.len;
  }
  const last = RIDGE[RIDGE.length - 1];
  return { x: last[0], y: last[1] };
}

function progressFromX(x: number): number {
  let walked = 0;
  for (const s of GEOM.seg) {
    const maxX = Math.max(s.a[0], s.b[0]);
    if (x <= maxX) {
      const span = s.b[0] - s.a[0] || 1;
      const u = Math.min(1, Math.max(0, (x - s.a[0]) / span));
      return (walked + s.len * u) / GEOM.total;
    }
    walked += s.len;
  }
  return 1;
}

interface Props {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  compact?: boolean;
}

export function MountainGain({ id, label, value, onChange, error, hint, compact }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState(false);
  const meters = value.trim() === "" ? 0 : Number(value.replace(",", "."));
  const shown = Number.isFinite(meters) && meters > 0 ? meters : 0;
  const t = Math.min(1, shown / DRAG_MAX);
  const runner = pointAt(t);
  const planted = shown >= DRAG_MAX;
  const ridge = RIDGE.map((p) => p.join(" ")).join(" L ");
  const climbed = ridgeThrough(t);

  function setFromClient(clientX: number) {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return;
    const x = ((clientX - rect.left) / rect.width) * 360;
    const next = Math.round((progressFromX(x) * DRAG_MAX) / 10) * 10;
    onChange(String(Math.min(DRAG_MAX, Math.max(0, next))));
  }

  function nudge(delta: number) {
    const next = Math.min(12000, Math.max(0, shown + delta));
    onChange(String(next));
  }

  return (
    <div className={error ? "field bad" : "field"}>
      <span id={`${id}-label`}>
        {label}
      </span>
      <div className={compact ? "mountain compact" : "mountain"}>
        <svg
          ref={svgRef}
          data-testid={compact ? undefined : "mountain-gain"}
          viewBox="0 0 360 168"
          className={dragging ? "mountain-svg dragging" : "mountain-svg"}
          role="slider"
          tabIndex={0}
          aria-labelledby={`${id}-label`}
          aria-valuemin={0}
          aria-valuemax={12000}
          aria-valuenow={shown}
          aria-valuetext={`${shown} metre irtifa kazanımı`}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            setDragging(true);
            setFromClient(event.clientX);
          }}
          onPointerMove={(event) => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
            setFromClient(event.clientX);
          }}
          onPointerUp={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
            setDragging(false);
          }}
          onKeyDown={(event) => {
            const step = event.shiftKey ? 100 : 20;
            if (event.key === "ArrowRight" || event.key === "ArrowUp") {
              event.preventDefault();
              nudge(step);
            } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
              event.preventDefault();
              nudge(-step);
            } else if (event.key === "PageUp") {
              event.preventDefault();
              nudge(500);
            } else if (event.key === "PageDown") {
              event.preventDefault();
              nudge(-500);
            } else if (event.key === "Home") {
              event.preventDefault();
              onChange("0");
            } else if (event.key === "End") {
              event.preventDefault();
              onChange(String(DRAG_MAX));
            }
          }}
        >
          <rect width="360" height="168" fill="var(--svg-bg)" />
          <path d={`M ${ridge} L 344 158 L 18 158 Z`} fill="var(--svg-fill)" />
          <path d={`M ${climbed} L ${runner.x.toFixed(1)} 158 L 18 158 Z`} fill="var(--svg-fill-2)" />
          <path d={`M ${ridge}`} fill="none" stroke="var(--svg-stroke)" strokeWidth="3" strokeLinejoin="round" />
          <g transform={`translate(344 16)`} className={planted ? "flag on" : "flag"}>
            <line x1="0" y1="0" x2="0" y2="18" stroke="var(--svg-stroke)" strokeWidth="2" />
            <path d="M0 0 L16 -2 L0 8 Z" fill={planted ? "var(--lime)" : "var(--svg-muted)"} />
          </g>
          <g className="runner" transform={`translate(${runner.x.toFixed(1)} ${runner.y.toFixed(1)})`}>
            <circle cx="0" cy="-10" r="4.2" fill="var(--svg-stroke)" />
            <path d="M0 -6 L0 2 M0 -2 L-6 2 M0 -2 L6 -6 M0 2 L-4 10 M0 2 L4 9" stroke="var(--lime)" strokeWidth="2" strokeLinecap="round" />
          </g>
        </svg>
        <label className="mountain-readout" htmlFor={id}>
          <strong>{shown.toLocaleString("tr-TR")}</strong>
          <span>m D+</span>
          <input
            id={id}
            inputMode="numeric"
            value={value}
            aria-label={`${label} metre`}
            placeholder="0"
            onChange={(event) => onChange(event.target.value.replace(/[^\d]/g, "").slice(0, 5))}
          />
        </label>
      </div>
      <small>{hint ?? "Koşucuyu sürükle, oklara bas ya da metre yaz. Tepeye çıkınca bayrak dikilir. 6000 m üstünü yazarak girebilirsin."}</small>
      {error ? <em role="alert">{error}</em> : null}
    </div>
  );
}

function ridgeThrough(t: number): string {
  const end = pointAt(t);
  const parts: string[] = [`${RIDGE[0][0]} ${RIDGE[0][1]}`];
  let walked = 0;
  const target = Math.min(1, Math.max(0, t)) * GEOM.total;
  for (const s of GEOM.seg) {
    if (walked + s.len >= target) break;
    parts.push(`${s.b[0]} ${s.b[1]}`);
    walked += s.len;
  }
  parts.push(`${end.x.toFixed(1)} ${end.y.toFixed(1)}`);
  return parts.join(" L ");
}
