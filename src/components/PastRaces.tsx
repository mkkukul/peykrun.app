import { useEffect, useState } from "react";
import { itraProfilTemiz, itraUrlGecerli } from "../domain/itra";
import { formatSure } from "../domain/paces";
import { parseDecimal, parseSure } from "../domain/time";
import type { GecmisYaris, ItraProfil } from "../domain/types";
import { ClockDuration } from "./anim/ClockDuration";
import { MountainGain } from "./anim/MountainGain";
import { TrailDistance } from "./anim/TrailDistance";

interface Props {
  races: GecmisYaris[];
  itra: ItraProfil;
  onChange: (races: GecmisYaris[]) => void;
  onItra: (profil: ItraProfil) => void;
}

export function PastRaces({ races, itra, onChange, onItra }: Props) {
  const [ad, setAd] = useState("");
  const [tarih, setTarih] = useState("");
  const [mesafe, setMesafe] = useState("");
  const [dPlus, setDPlus] = useState("");
  const [sure, setSure] = useState("");
  const [puan, setPuan] = useState("");
  const [error, setError] = useState("");

  function add() {
    const name = ad.trim().replace(/\s+/g, " ");
    const km = parseDecimal(mesafe);
    if (name.length < 2) {
      setError("Yarışın adını yaz.");
      return;
    }
    if (km === null || km <= 0 || km > 400) {
      setError("Mesafe 0 ile 400 km arasında olmalı.");
      return;
    }
    const minutes = sure.trim() ? parseSure(sure, km) : null;
    if (sure.trim() && (minutes === null || minutes <= 0)) {
      setError("Süreyi 55:00 veya 5:30:00 gibi yaz.");
      return;
    }
    if (minutes && km > 0) {
      const pace = minutes / km;
      if (pace < 2.5 || pace > 15) {
        setError("Bu süre bu mesafeye göre gerçekçi durmuyor.");
        return;
      }
    }
    let climb: number | null = null;
    if (dPlus.trim()) {
      const n = parseDecimal(dPlus);
      if (n === null || n < 0 || n > 12000) {
        setError("D+ 0 ile 12000 m arasında olmalı.");
        return;
      }
      climb = Math.round(n);
    }
    let index: number | null = null;
    if (puan.trim()) {
      const n = Number(puan);
      if (!Number.isInteger(n) || n < 0 || n > 1000) {
        setError("ITRA puanı 0 ile 1000 arasında tam sayı olsun. Boş da bırakabilirsin.");
        return;
      }
      index = n;
    }
    const race: GecmisYaris = {
      id: newId(),
      ad: name,
      tarih,
      mesafeKm: km,
      dPlusM: climb,
      sureDakika: minutes,
      itra: index,
    };
    onChange([race, ...races]);
    setAd("");
    setTarih("");
    setMesafe("");
    setDPlus("");
    setSure("");
    setPuan("");
    setError("");
  }

  return (
    <section className="past" id="gecmis">
      <h3>Geçmiş yarışlarım</h3>
      <ItraFields itra={itra} onItra={onItra} />
      <p>
        Ad, tarih, mesafe, D+, bitiş süresi ve istersen ITRA puanını kendin yaz. Bu liste seviye ve tempo tahminine girer. ITRA
        sitesinden otomatik çekilmez.
      </p>
      <div className="grid">
        <label className="field">
          <span>Yarış adı</span>
          <input value={ad} maxLength={80} onChange={(event) => setAd(event.target.value)} />
        </label>
        <label className="field">
          <span>Tarih</span>
          <input type="date" value={tarih} onChange={(event) => setTarih(event.target.value)} />
        </label>
        <TrailDistance id="gecmis-km" label="Mesafe (km)" value={mesafe} onChange={setMesafe} compact max={100} />
        <MountainGain id="gecmis-d" label="İrtifa kazanımı D+" value={dPlus} onChange={setDPlus} compact />
        <ClockDuration id="gecmis-sure" label="Bitiş süresi" value={sure} onChange={setSure} km={parseDecimal(mesafe)} compact hint="55:00 veya 5:30:00" />
        <label className="field">
          <span>ITRA puanı</span>
          <input inputMode="numeric" value={puan} placeholder="isteğe bağlı" onChange={(event) => setPuan(event.target.value.replace(/[^\d]/g, "").slice(0, 4))} />
          <small>Puan saklanır ve listede görünür. Tempo formülüne katılmaz; seviye mesafe ve süreye göre kurulur.</small>
        </label>
      </div>
      {error ? <p className="form-error">{error}</p> : null}
      <button type="button" className="ghost" onClick={add}>
        Yarışı ekle
      </button>
      {races.length === 0 ? (
        <p className="fine">Henüz yarış eklemedin. Ekleyince en uzun mesafen ve süren programa temel olur.</p>
      ) : (
        <ul className="past-list">
          {races.map((race) => (
            <li key={race.id}>
              <div>
                <strong>{race.ad}</strong>
                <small>
                  {race.tarih || "tarih yok"} · {race.mesafeKm} km
                  {race.dPlusM != null ? ` · D+ ${race.dPlusM} m` : ""}
                  {race.sureDakika != null ? ` · ${formatSure(race.sureDakika)}` : ""}
                  {race.itra != null ? ` · ITRA ${race.itra}` : ""}
                </small>
              </div>
              <button type="button" className="ghost" onClick={() => onChange(races.filter((item) => item.id !== race.id))}>
                Sil
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ItraFields({ itra, onItra }: { itra: ItraProfil; onItra: (profil: ItraProfil) => void }) {
  const [url, setUrl] = useState(itra.url);
  const [puan, setPuan] = useState(itra.puan == null ? "" : String(itra.puan));
  const [error, setError] = useState("");

  useEffect(() => {
    setUrl(itra.url);
    setPuan(itra.puan == null ? "" : String(itra.puan));
  }, [itra.url, itra.puan]);

  function commit(nextUrl: string, nextPuan: string) {
    const result = itraProfilTemiz(nextUrl, nextPuan);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError("");
    onItra(result.value);
  }

  return (
    <div className="itra-box" data-testid="itra-profile">
      <div className="grid">
        <label className="field">
          <span>ITRA profil bağlantın</span>
          <input
            value={url}
            placeholder="https://itra.run/..."
            onChange={(event) => setUrl(event.target.value)}
            onBlur={() => commit(url, puan)}
          />
        </label>
        <label className="field">
          <span>ITRA performans puanın</span>
          <input
            inputMode="numeric"
            value={puan}
            placeholder="elle yaz"
            onChange={(event) => setPuan(event.target.value.replace(/[^\d]/g, "").slice(0, 4))}
            onBlur={() => commit(url, puan)}
          />
        </label>
      </div>
      <p className="fine">Bağlantıyı kendin yapıştırırsın. Sayfa açılmaz, yarışlar çekilmez. Yanındaki puan da elle yazılır ve tempo hesabına girmez.</p>
      {error ? <p className="form-error">{error}</p> : null}
      {itraUrlGecerli(itra.url) ? (
        <a className="go itra-link" href={itra.url} target="_blank" rel="noreferrer">
          ITRA profilim{itra.puan != null ? ` · ${itra.puan}` : ""}
        </a>
      ) : null}
    </div>
  );
}

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `y-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
