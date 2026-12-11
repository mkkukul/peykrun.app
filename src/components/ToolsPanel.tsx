import { useEffect, useState } from "react";
import { VIDEOLAR } from "../content/videolar";
import { formatPace, formatSure } from "../domain/paces";
import { hesaplaTempo } from "../domain/paceCalc";
import { beslenmePlani } from "../domain/nutrition";
import { stravaAcik, stravaGirisAdresi, type StravaAyar, type StravaKosu } from "../domain/strava";
import { parseDecimal, parseSure } from "../domain/time";
import type { Plan } from "../domain/types";

const TOKEN_KEY = "peykrun.strava";

export function ToolsPanel({ plan, onStrava }: { plan: Plan | null; onStrava: (runs: StravaKosu[]) => void }) {
  return (
    <section className="panel tools" id="araclar">
      <h2>Araçlar</h2>
      <Videos />
      <PaceTool />
      <Nutrition plan={plan} />
      <Watches />
      <StravaBox onStrava={onStrava} />
    </section>
  );
}

function Videos() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div data-testid="videos">
      <h3>Kemal Kukul videoları</h3>
      <p className="fine">Başlıklar YouTube'dan alındı. Instagram bağlantısının başlığı gelmediği için nötr duruyor. Video, tıklayınca açılır.</p>
      <ul className="video-list">
        {VIDEOLAR.map((video) => (
          <li key={video.id}>
            <strong>{video.baslik}</strong>
            <small>{video.kaynak}</small>
            {video.embed && open === video.id ? (
              <iframe title={video.baslik} src={video.embed} loading="lazy" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen />
            ) : null}
            {video.embed ? (
              <button type="button" className="ghost" onClick={() => setOpen(open === video.id ? null : video.id)}>
                {open === video.id ? "Kapat" : "Burada oynat"}
              </button>
            ) : null}
            <a href={video.url} target="_blank" rel="noreferrer">
              Bağlantıyı aç
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PaceTool() {
  const [km, setKm] = useState("");
  const [sure, setSure] = useState("");
  const [tempo, setTempo] = useState("");
  const [dPlus, setDPlus] = useState("");
  const [out, setOut] = useState("");
  const [error, setError] = useState("");

  function calc() {
    const distance = parseDecimal(km);
    const minutes = sure.trim() ? parseSure(sure, distance) : null;
    const pace = parseDecimal(tempo);
    const climb = dPlus.trim() ? parseDecimal(dPlus) : null;
    const result = hesaplaTempo({ km: distance, dakika: minutes, tempo: pace, dPlusM: climb });
    if (!result.ok) {
      setError(result.error);
      setOut("");
      return;
    }
    setError("");
    setKm(String(Math.round(result.value.km * 100) / 100));
    setSure(formatSure(result.value.dakika));
    setTempo(formatPace(result.value.tempo));
    setOut(result.value.metin);
  }

  return (
    <div data-testid="pace-calc">
      <h3>Tempo hesaplayıcı</h3>
      <p className="fine">Mesafe, süre ve tempodan ikisini yaz. Boş kalan dolar. D+ efor kilometresine, her 100 m için yaklaşık 1 km olarak eklenir. Tahmindir.</p>
      <div className="grid">
        <label className="field">
          <span>Mesafe (km)</span>
          <input value={km} inputMode="decimal" onChange={(event) => setKm(event.target.value)} />
        </label>
        <label className="field">
          <span>Süre</span>
          <input value={sure} placeholder="55:00" onChange={(event) => setSure(event.target.value)} />
        </label>
        <label className="field">
          <span>Tempo (dk/km)</span>
          <input value={tempo} inputMode="decimal" placeholder="5.5" onChange={(event) => setTempo(event.target.value)} />
        </label>
        <label className="field">
          <span>D+ (m)</span>
          <input value={dPlus} inputMode="decimal" onChange={(event) => setDPlus(event.target.value)} />
        </label>
      </div>
      <button type="button" className="ghost" onClick={calc}>
        Hesapla
      </button>
      {error ? <p className="form-error">{error}</p> : null}
      {out ? <p data-testid="pace-result">{out}</p> : null}
    </div>
  );
}

function Nutrition({ plan }: { plan: Plan | null }) {
  const suggested = plan?.tahmin ? String(Math.max(1, Math.round(plan.tahmin.dakika / 60))) : "";
  const [saat, setSaat] = useState(suggested);
  const [istasyon, setIstasyon] = useState("");
  const [error, setError] = useState("");
  const [planText, setPlanText] = useState<ReturnType<typeof beslenmePlani> | null>(null);

  function build() {
    const hours = Number(saat.replace(",", "."));
    const gap = istasyon.trim() ? Number(istasyon) : null;
    const result = beslenmePlani({ saat: hours, istasyonDakika: gap, mesafeKm: plan?.mesafeKm ?? null });
    setPlanText(result);
    setError(result.ok ? "" : result.error);
  }

  return (
    <div data-testid="nutrition">
      <h3>Yarış günü beslenmesi</h3>
      <p className="fine">Karbonhidrat aralığı kitaptaki 60–80 g/saat notudur. Sıvı mililitresi kitapta yoktur; aşağıdaki ml aralığı genel öneridir, kişiye göre değişir.</p>
      <div className="grid">
        <label className="field">
          <span>Yarış süresi (saat)</span>
          <input value={saat} inputMode="decimal" onChange={(event) => setSaat(event.target.value)} />
        </label>
        <label className="field">
          <span>İstasyon aralığı (dakika)</span>
          <input value={istasyon} inputMode="numeric" placeholder="boş bırakılabilir" onChange={(event) => setIstasyon(event.target.value)} />
        </label>
      </div>
      <button type="button" className="ghost" onClick={build}>
        Saat saat plan
      </button>
      {error ? <p className="form-error">{error}</p> : null}
      {planText && planText.ok ? (
        <div data-testid="nutrition-plan">
          <ol>
            {planText.value.saatler.map((row) => (
              <li key={row.saat}>
                <strong>Saat {row.saat}.</strong> {row.karbon} {row.sivi}
              </li>
            ))}
          </ol>
          {planText.value.istasyonlar.length > 0 && (
            <ul>
              {planText.value.istasyonlar.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
          <ul>
            {planText.value.notlar.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function Watches() {
  return (
    <div data-testid="watch-help">
      <h3>Garmin, Apple, Coros</h3>
      <p>
        Üçü için de önce programın .ics dosyasını takvime ekle. Saat takvimi görür. Her seansın kartında Google Takvim bağlantısı, bir metin dosyası ve bir TCX antrenman dosyası var.
      </p>
      <p className="fine">TCX, Garmin Connect'e aktarılabilen bir antrenman tarifidir; parkur koordinatı içermez. Apple ve Coros için takvim veya metin dosyasını kullan. Doğrudan saat bağlantısı bu sürümde yok.</p>
    </div>
  );
}

function StravaBox({ onStrava }: { onStrava: (runs: StravaKosu[]) => void }) {
  const [ayar, setAyar] = useState<StravaAyar | null>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(location.hash.replace(/^#/, ""));
    const access = params.get("strava_access");
    if (access) {
      localStorage.setItem(
        TOKEN_KEY,
        JSON.stringify({ access, refresh: params.get("strava_refresh") || "", expires: Number(params.get("strava_expires") || 0) }),
      );
      history.replaceState(null, "", location.pathname + location.search);
      setNote("Strava bağlandı. Koşuları deftere alabilirsin.");
    }
    fetch(`${import.meta.env.BASE_URL}strava.json`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data: StravaAyar | null) => setAyar(data))
      .catch(() => setAyar(null));
  }, []);

  async function pull() {
    if (!ayar || !stravaAcik(ayar)) return;
    const raw = localStorage.getItem(TOKEN_KEY);
    if (!raw) {
      setNote("Önce Strava'yı bağla.");
      return;
    }
    let token = JSON.parse(raw) as { access: string; refresh: string; expires: number };
    if (token.expires && token.expires * 1000 < Date.now() + 60_000) {
      const refreshed = await fetch(new URL("/refresh", ayar.workerUrl).toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: token.refresh }),
      });
      if (!refreshed.ok) {
        setNote("Oturum yenilenemedi. Bağlantıyı bir daha dene.");
        return;
      }
      const next = (await refreshed.json()) as { access_token: string; refresh_token: string; expires_at: number };
      token = { access: next.access_token, refresh: next.refresh_token, expires: next.expires_at };
      localStorage.setItem(TOKEN_KEY, JSON.stringify(token));
    }
    const response = await fetch(new URL("/activities", ayar.workerUrl).toString(), {
      headers: { Authorization: `Bearer ${token.access}` },
    });
    if (!response.ok) {
      setNote("Koşular alınamadı.");
      return;
    }
    const runs = (await response.json()) as StravaKosu[];
    onStrava(runs);
    setNote(`${runs.length} koşu geldi. Tarih programa denk gelirse deftere yazıldı.`);
  }

  const ready = stravaAcik(ayar);
  return (
    <div data-testid="strava-box">
      <h3>Strava</h3>
      {ready ? (
        <div className="submit-row">
          <a className="go" href={stravaGirisAdresi(ayar, location.origin + location.pathname)}>
            Strava'yı bağla
          </a>
          <button type="button" className="ghost" onClick={pull}>
            Son koşuları deftere al
          </button>
          <button
            type="button"
            className="ghost"
            onClick={() => {
              localStorage.removeItem(TOKEN_KEY);
              setNote("Bu tarayıcıdaki Strava bağlantısı silindi.");
            }}
          >
            Bağlantıyı kaldır
          </button>
        </div>
      ) : (
        <p data-testid="strava-soon">
          <button type="button" className="ghost" disabled>
            Yakında
          </button>{" "}
          Strava bağlantısı, ücretsiz Cloudflare Worker adresi ve uygulama numarası `strava.json` içine yazılınca açılır. Kurulum `strava-worker/README.md` dosyasında.
        </p>
      )}
      {note ? <p className="fine">{note}</p> : null}
    </div>
  );
}
