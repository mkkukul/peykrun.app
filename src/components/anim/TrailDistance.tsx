interface Props {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  required?: boolean;
  max?: number;
  compact?: boolean;
}

export function TrailDistance({ id, label, value, onChange, error, hint, required, max = 160, compact }: Props) {
  const km = Number(value.replace(",", "."));
  const shown = Number.isFinite(km) && km > 0 ? km : 0;
  const scale = shown > max ? Math.ceil(shown / 10) * 10 : max;
  const t = Math.min(1, shown / scale);
  const x = 16 + t * 300;

  return (
    <label className={error ? "field bad" : "field"} htmlFor={id}>
      <span>
        {label}
        {required ? <i> zorunlu</i> : null}
      </span>
      <div className={compact ? "trail compact" : "trail"}>
        <svg viewBox="0 0 332 64" className="trail-svg" aria-hidden="true">
          <path d="M16 40 C 70 18, 120 50, 180 34 S 270 22, 316 28" className="trail-bed" />
          <path
            d="M16 40 C 70 18, 120 50, 180 34 S 270 22, 316 28"
            className="trail-fill"
            pathLength={100}
            strokeDasharray={100}
            strokeDashoffset={100 - t * 100}
          />
          <circle className="trail-dot" cx={x} cy={trailY(t)} r="5" />
        </svg>
        <span className="trail-readout">
          <strong>{shown ? shown.toLocaleString("tr-TR") : "0"}</strong> km
        </span>
      </div>
      <input
        id={id}
        inputMode="decimal"
        value={value}
        placeholder="0"
        onChange={(event) => onChange(event.target.value.replace(",", ".").replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1"))}
      />
      {hint && !error ? <small>{hint}</small> : null}
      {error ? <em role="alert">{error}</em> : null}
    </label>
  );
}

function trailY(t: number): number {
  const samples = [40, 28, 46, 34, 26, 28];
  const x = t * (samples.length - 1);
  const i = Math.min(samples.length - 2, Math.floor(x));
  const u = x - i;
  return samples[i] + (samples[i + 1] - samples[i]) * u;
}
