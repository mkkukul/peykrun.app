import type { ProfilePoint } from "../domain/gpx";

export function ElevationProfile({ points, label }: { points: ProfilePoint[]; label?: string }) {
  if (points.length < 2) return <p className="fine">Yükseklik noktası yok, profil çizilemedi.</p>;
  const minE = Math.min(...points.map((p) => p.ele));
  const maxE = Math.max(...points.map((p) => p.ele));
  const span = Math.max(20, maxE - minE);
  const maxKm = Math.max(points[points.length - 1]?.km ?? 1, 0.1);
  const w = 360;
  const h = 128;
  const xy = points.map((p) => {
    const x = (p.km / maxKm) * (w - 20) + 10;
    const y = 14 + (1 - (p.ele - minE) / span) * (h - 32);
    return [x, y] as const;
  });
  const line = xy.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  const fill = `${line} L${(w - 10).toFixed(1)} ${h - 10} L10 ${h - 10} Z`;

  return (
    <figure className="profile-fig">
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label ?? "Yükseklik profili"} data-testid="elevation-profile">
        <path d={fill} className="elev-fill" />
        <path d={line} className="elev-line" />
      </svg>
      <figcaption>
        {minE} m – {maxE} m · {maxKm.toLocaleString("tr-TR")} km
      </figcaption>
    </figure>
  );
}
