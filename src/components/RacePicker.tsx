import { useMemo, useState } from "react";
import { filterRaces, findRace, type KatalogParkur } from "../domain/races2026";

interface Props {
  selectedId: string;
  onPick: (race: KatalogParkur) => void;
}

export function RacePicker({ selectedId, onPick }: Props) {
  const [query, setQuery] = useState("");
  const races = useMemo(() => filterRaces(query), [query]);
  const selected = selectedId ? findRace(selectedId) : undefined;

  return (
    <div className="race-picker">
      <label className="field" htmlFor="yaris-ara">
        <span>2026 Türkiye ultra ve patika listesi</span>
        <input
          id="yaris-ara"
          value={query}
          placeholder="Yarış, şehir veya mesafe ara"
          onChange={(event) => setQuery(event.target.value)}
        />
        <small>Ultra Trail Gazetesi 2026 sayısından. İrtifası yazılmayan parkur boş kalır; sen doldurursun.</small>
      </label>
      <ul className="race-list">
        {races.map((race) => (
          <li key={race.id}>
            <button type="button" className={race.id === selectedId ? "race on" : "race"} onClick={() => onPick(race)}>
              <strong>
                {race.yaris} · {race.parkur}
              </strong>
              <small>
                {race.yer} · {race.tarih} · {formatKm(race.km)} km
                {race.dPlus == null ? " · D+ yok" : ` · D+ ${race.dPlus.toLocaleString("tr-TR")} m`}
              </small>
            </button>
          </li>
        ))}
      </ul>
      {races.length === 0 && <p className="fine">Bu aramada parkur yok. Mesafe ve D+ değerini elle yazabilirsin.</p>}
      {selected && (
        <p className="race-note">
          Seçilen: {selected.yaris} {selected.parkur}. 2026 tarihi {selected.tarih}; senin yarış günün ayrı. Mesafe{" "}
          {formatKm(selected.km)} km
          {selected.dPlus == null ? ", irtifa kaynakta yok." : `, D+ ${selected.dPlus.toLocaleString("tr-TR")} m.`}
          {selected.not ? ` ${selected.not}` : ""}
        </p>
      )}
    </div>
  );
}

function formatKm(km: number): string {
  return Number.isInteger(km) ? String(km) : km.toLocaleString("tr-TR");
}
