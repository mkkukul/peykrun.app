import { parseSure } from "../../domain/time";

interface Props {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  km?: number | null;
  error?: string;
  hint?: string;
  required?: boolean;
  compact?: boolean;
}

export function ClockDuration({ id, label, value, onChange, km, error, hint, required, compact }: Props) {
  const minutes = parseSure(value, km) ?? 0;
  const hours = Math.floor(minutes / 60);
  const mins = minutes - hours * 60;
  const minuteAngle = (mins / 60) * 360;
  const hourAngle = ((hours % 12) + mins / 60) * 30;

  return (
    <label className={error ? "field bad" : "field"} htmlFor={id}>
      <span>
        {label}
        {required ? <i> zorunlu</i> : null}
      </span>
      <div className={compact ? "clock compact" : "clock"}>
        <svg viewBox="0 0 88 88" className="clock-svg" aria-hidden="true">
          <circle cx="44" cy="44" r="36" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <line key={deg} x1="44" y1="12" x2="44" y2="16" transform={`rotate(${deg} 44 44)`} />
          ))}
          <line className="hand hour" x1="44" y1="44" x2="44" y2="24" transform={`rotate(${hourAngle} 44 44)`} />
          <line className="hand minute" x1="44" y1="44" x2="44" y2="16" transform={`rotate(${minuteAngle} 44 44)`} />
          <circle cx="44" cy="44" r="2.4" />
        </svg>
        <span className="clock-caption">{minutes > 0 ? caption(minutes) : "süre"}</span>
      </div>
      <input id={id} value={value} placeholder="55:00" inputMode="text" autoComplete="off" onChange={(event) => onChange(event.target.value)} />
      {hint && !error ? <small>{hint}</small> : null}
      {error ? <em role="alert">{error}</em> : null}
    </label>
  );
}

function caption(minutes: number): string {
  const total = Math.round(minutes);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h <= 0) return `${m} dk`;
  if (m === 0) return `${h} sa`;
  return `${h} sa ${m} dk`;
}
