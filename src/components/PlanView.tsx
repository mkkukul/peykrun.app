import { useEffect, useMemo, useRef, useState } from "react";
import { trimKm } from "../domain/constants";
import { calendarToday, formatISODate, formatTrShort } from "../domain/dates";
import { focusWeekIndex, raceCountdown, todaySession } from "../domain/focus";
import { formatPace, formatSure } from "../domain/paces";
import { adaptPlan } from "../domain/adapt";
import { haftaNeden, seansNeden } from "../domain/neden";
import { downloadText } from "../domain/calendar";
import { defterBaslik, defterCsv } from "../domain/logExport";
import { parseActivity } from "../domain/activity";
import { parseDecimal, parseSure } from "../domain/time";
import type { DefterSatir, FormValues, GecmisYaris, ItraProfil, Plan, Seans, SeansTip } from "../domain/types";
import { ShareBar, sessionShare } from "./ShareBar";

const TIP_ETIKET: Record<Seans["tip"], string> = {
  dinlenme: "Dinlenme",
  yuru_kos: "Yürü-koş",
  kolay: "Kolay",
  uzun: "Uzun",
  orta_uzun: "Çift uzun",
  tempo: "Tempo",
  aralik: "Aralık",
  yokus: "Yokuş",
  fartlek: "Fartlek",
  yaris: "Yarış",
};

type ZoneId = "kolay" | "uzun" | "tempo" | "hiz" | "yokus" | "dinlenme" | "yaris";

const ZONES: { id: ZoneId; ad: string; aciklama: string }[] = [
  { id: "kolay", ad: "Kolay", aciklama: "Rahat konuşma" },
  { id: "uzun", ad: "Uzun", aciklama: "Konuşarak, daha uzun" },
  { id: "tempo", ad: "Tempo", aciklama: "Maks. hızın %70–90'ı" },
  { id: "hiz", ad: "Hızlı", aciklama: "Aralık ve fartlek" },
  { id: "yokus", ad: "Yokuş", aciklama: "Çıkış eforu, iniş kontrollü" },
  { id: "dinlenme", ad: "Dinlenme", aciklama: "Tam rest" },
  { id: "yaris", ad: "Yarış", aciklama: "Yarış günü" },
];

function zoneOf(tip: SeansTip): ZoneId {
  if (tip === "dinlenme") return "dinlenme";
  if (tip === "uzun" || tip === "orta_uzun") return "uzun";
  if (tip === "tempo") return "tempo";
  if (tip === "aralik" || tip === "fartlek") return "hiz";
  if (tip === "yokus") return "yokus";
  if (tip === "yaris") return "yaris";
  return "kolay";
}

export function PlanView({
  plan,
  form,
  gecmis,
  itra,
  defter,
  onDefter,
  onEdit,
}: {
  plan: Plan;
  form: FormValues;
  gecmis: GecmisYaris[];
  itra: ItraProfil;
  defter: DefterSatir[];
  onDefter: (rows: DefterSatir[]) => void;
  onEdit: () => void;
}) {
  const todayISO = formatISODate(calendarToday());
  const view = useMemo(() => adaptPlan(plan, defter, todayISO), [plan, defter, todayISO]);
  const shown = view.plan;
  const [index, setIndex] = useState(() => focusWeekIndex(shown));
  const [pdfError, setPdfError] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [fileNote, setFileNote] = useState("");
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    setIndex(focusWeekIndex(plan));
  }, [plan]);

  const week = shown.haftalar[index] ?? shown.haftalar[0];
  const today = todaySession(shown);
  const countdown = raceCountdown(shown.yarisTarihi);
  const maxLong = Math.max(...shown.haftalar.filter((item) => !item.gunler.some((g) => g.tip === "yaris")).map((item) => item.uzunKm));
  const maxKm = Math.max(...shown.haftalar.map((item) => item.kmToplam), 1);
  const maxVert = Math.max(...shown.haftalar.map((item) => item.irtifaHedefM ?? 0), 1);
  const hasVert = shown.haftalar.some((item) => (item.irtifaHedefM ?? 0) > 0);
  const due = shown.haftalar.flatMap((item) => item.gunler).filter((seans) => seans.tip !== "dinlenme" && seans.tarih <= todayISO);
  const doneCount = due.filter((seans) => defter.some((row) => row.tarih === seans.tarih && row.tip === seans.tip && row.yapildi)).length;
  const progress = due.length ? Math.round((100 * doneCount) / due.length) : 0;

  async function onPdf() {
    setBusy(true);
    setPdfError("");
    try {
      const { downloadPlanPdf } = await import("../domain/pdf");
      await downloadPlanPdf(shown);
    } catch {
      setPdfError("PDF oluşturulamadı. Sayfayı yenileyip tekrar dene.");
    } finally {
      setBusy(false);
    }
  }

  function go(next: number) {
    setIndex(Math.min(shown.haftalar.length - 1, Math.max(0, next)));
  }

  function writeRow(seans: Seans, patch: Partial<DefterSatir>) {
    const current = defter.find((row) => row.tarih === seans.tarih && row.tip === seans.tip);
    const base: DefterSatir = current ?? {
      tarih: seans.tarih,
      tip: seans.tip,
      yapildi: false,
      km: null,
      dPlusM: null,
      sureDk: null,
      his: null,
      agri: false,
      not: "",
      kaynak: "manuel",
    };
    const next = { ...base, ...patch, tarih: seans.tarih, tip: seans.tip };
    const index = defter.findIndex((row) => row.tarih === seans.tarih && row.tip === seans.tip);
    if (index < 0) onDefter([...defter, next]);
    else onDefter(defter.map((row, i) => (i === index ? next : row)));
  }

  return (
    <section className="plan" id="program">
      <div className="plan-hero">
        <div>
          <p className="eyebrow">Programın hazır</p>
          <h2>{plan.ad}</h2>
          <p>
            {plan.mesafeEtiket} · {plan.parkurEtiket} · {plan.seviyeEtiket}
            {plan.walkRun ? " · yürü-koş" : ""} · {plan.haftaSayisi} hafta
          </p>
        </div>
        <div className="plan-actions">
          <button type="button" className="go" onClick={onPdf} disabled={busy}>
            {busy ? "PDF hazırlanıyor…" : "PDF indir"}
          </button>
          <button type="button" className="ghost" onClick={onEdit}>
            Formu düzenle
          </button>
        </div>
      </div>
      {pdfError && <p className="form-error">{pdfError}</p>}
      <ShareBar plan={shown} form={form} gecmis={gecmis} itra={itra} />
      <AdaptNotice view={view} />

      <TodayCard plan={shown} today={today} countdown={countdown} onOpenWeek={setIndex} />

      {plan.uyarilar.length > 0 && (
        <ul className="warnings">
          {plan.uyarilar.map((uyari) => (
            <li key={uyari.kod}>{uyari.metin}</li>
          ))}
        </ul>
      )}

      <dl className="stats">
        <div>
          <dt>Pik hacim</dt>
          <dd>{trimKm(shown.planlananPikKm)} km</dd>
        </div>
        <div>
          <dt>En uzun antrenman</dt>
          <dd>{trimKm(maxLong)} km</dd>
        </div>
        <div>
          <dt>Antrenman / dinlenme</dt>
          <dd>
            {plan.antrenmanGunu} / {plan.dinlenmeGunu}
          </dd>
        </div>
        <div>
          <dt>Yarışa</dt>
          <dd>{countdown >= 0 ? `${countdown} gün` : "bitti"}</dd>
        </div>
      </dl>

      {plan.tahmin && (
        <article className="estimate-card" data-testid="finish-estimate">
          <h3>Parkur tahmini · tahmindir</h3>
          <p>
            Yaklaşık {formatSure(plan.tahmin.dakika)} · ortalama {formatPace(plan.tahmin.tempoDkPerKm)}/km · efor mesafesi{" "}
            {trimKm(plan.tahmin.eforKm)} km
            {plan.hedefSureDk ? ` · hedefin ${formatSure(plan.hedefSureDk)}` : ""}
          </p>
          <p>{plan.tahmin.metin}</p>
          <p className="fine">Antrenman tempoları düz mesafedeki sonuca göredir. Bu bitiş süresi tırmanışı ayrıca ekler ve bir tahmindir.</p>
        </article>
      )}

      <div className="chart-block">
        <div className="chart-head">
          <h3>Haftalık km ve D+</h3>
          <p className="fine">{hasVert ? "Mavi kilometre, turuncu irtifa hedefi. Bir haftaya dokununca o hafta açılır." : "Bu planda haftalık D+ hedefi yok; çubuklar kilometreyi gösterir."}</p>
        </div>
        <div className="week-chart" role="list" aria-label="Haftalık kilometre ve irtifa" data-testid="week-chart">
          {shown.haftalar.map((item, i) => (
            <button
              key={item.no}
              type="button"
              role="listitem"
              className={i === index ? "on" : ""}
              aria-current={i === index ? "true" : undefined}
              aria-label={`Hafta ${item.no}, ${trimKm(item.kmToplam)} km${item.irtifaHedefM ? `, D+ ${item.irtifaHedefM} metre` : ""}`}
              onClick={() => setIndex(i)}
            >
              <span className="bars">
                <span className="bar km" style={{ height: `${Math.max(8, (item.kmToplam / maxKm) * 100)}%` }} />
                {hasVert && <span className="bar vert" style={{ height: `${Math.max(4, ((item.irtifaHedefM ?? 0) / maxVert) * 100)}%` }} />}
              </span>
              <small>{item.no}</small>
            </button>
          ))}
        </div>
        <p className="zone-legend chart-legend">
          <span className="z-uzun">km</span>
          {hasVert && <span className="z-tempo">D+</span>}
        </p>
      </div>

      <ZoneLegend />

      <div className="week-nav">
        <button type="button" className="ghost" onClick={() => go(index - 1)} disabled={index === 0}>
          Önceki hafta
        </button>
        <button type="button" className="ghost" onClick={() => setIndex(focusWeekIndex(shown))}>
          Bu hafta
        </button>
        <button type="button" className="ghost" onClick={() => go(index + 1)} disabled={index >= shown.haftalar.length - 1}>
          Sonraki hafta
        </button>
      </div>

      <article
        className="week"
        data-testid="week-panel"
        onTouchStart={(event) => {
          touchX.current = event.changedTouches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          if (touchX.current == null) return;
          const dx = (event.changedTouches[0]?.clientX ?? touchX.current) - touchX.current;
          if (dx > 48) go(index - 1);
          if (dx < -48) go(index + 1);
          touchX.current = null;
        }}
      >
        <header>
          <h3>
            Hafta {week.no} · {week.odak}
          </h3>
          <p>
            {formatTrShort(week.baslangic)} – {formatTrShort(week.bitis)} · {week.etapEtiket}
            {week.toparlanma ? " · toparlanma" : ""}
          </p>
          <p className="mix">{week.mixEtiket}</p>
          <NedenList notes={haftaNeden(week)} />
          <p className="kmline">
            Antrenman {trimKm(week.kmAntrenman)} km
            {week.gunler.some((g) => g.tip === "yaris") ? ` + yarış ${trimKm(plan.mesafeKm)} km` : ` · toplam ${trimKm(week.kmToplam)} km`}
            {week.irtifaHedefM ? ` · haftalık D+ hedefi ~${week.irtifaHedefM} m` : ""}
          </p>
        </header>

        <ul className="sessions">
          {week.gunler.map((seans) => {
            const zone = zoneOf(seans.tip);
            const isToday = today?.seans.tarih === seans.tarih;
            return (
              <li key={seans.tarih} className={`session z-${zone}${isToday ? " is-today" : ""}`}>
                <header>
                  <strong>{seans.gun}</strong>
                  <time dateTime={seans.tarih}>{formatTrShort(seans.tarih)}</time>
                  <span className="chip">{TIP_ETIKET[seans.tip]}</span>
                </header>
                <p className="session-title">{seans.baslik}</p>
                <p>{measure(seans)}</p>
                <p className="zone-line">{seans.yogunluk}</p>
                {seans.notlar ? <p className="fine">{seans.notlar}</p> : null}
                <NedenList notes={seansNeden(seans.tip) ? [seansNeden(seans.tip)!] : []} />
                {seans.tip !== "dinlenme" && (
                  <SessionTools plan={shown} seans={seans} row={defter.find((item) => item.tarih === seans.tarih && item.tip === seans.tip)} onChange={(patch) => writeRow(seans, patch)} />
                )}
              </li>
            );
          })}
        </ul>

        <ul className="tips">
          {week.ipuclari.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </article>

      <CompareChart plan={plan} shown={shown} defter={defter} />
      <LogBook plan={shown} original={plan} defter={defter} progress={progress} fileNote={fileNote} onFile={setFileNote} onDefter={onDefter} />

      <div className="pace-card">
        <h3>Tempo bölgeleri</h3>
        <p>{plan.pace.kitapNotu}</p>
        <ul className="pace-zones">
          {plan.pace.satirlar.map((satir) => (
            <li key={satir.ad} className={paceClass(satir.ad)}>
              <strong>{satir.ad}.</strong> {satir.deger}
            </li>
          ))}
        </ul>
        <p className="fine">
          {plan.pace.sayisal
            ? "Dakika/km karşılıkları planlama ölçüsüdür. Kitaplarda tempo tablosu yoktur; orada rahat konuşma ve maks. hızın %70–90'ı vardır."
            : "Yarış sonucu girilmediği için dakika/km yazılmadı. Eforu konuşma testiyle ayarla."}
        </p>
      </div>

      <div className="appendices">
        <label className="field search-field" htmlFor="ek-ara">
          <span>Ek bilgilerde ara</span>
          <input id="ek-ara" value={query} placeholder="Isınma, sıvı, yokuş, dinlenme…" onChange={(event) => setQuery(event.target.value)} />
        </label>
        <Appendix title="Isınma ve soğuma" lines={plan.ekler.isinma} query={query} />
        <Appendix title="Kuvvet" lines={plan.ekler.kuvvet} query={query} />
        <Appendix title="Denge" lines={plan.ekler.denge} query={query} />
        <Appendix title="Beslenme ve sıvı" lines={plan.ekler.beslenme} query={query} />
        {plan.ekler.irtifa && <Appendix title="Yüksek irtifa" lines={plan.ekler.irtifa} query={query} />}
        {plan.ekler.yalinAyak && <Appendix title="Yalın ayak" lines={plan.ekler.yalinAyak} query={query} />}
        <Appendix title="Ağrı ve sakatlık" lines={plan.ekler.sakatlik} query={query} />
        <Appendix title="Kaçan antrenman" lines={plan.ekler.telafi} query={query} />
        <Appendix title="Antrenman defteri" lines={plan.ekler.defter} query={query} />
        {query.trim() && countHits(plan, query) === 0 && <p className="fine">Bu aramada ek not yok.</p>}
      </div>
      <p className="disclaimer">{plan.ekler.sorumluluk.join(" ")}</p>
      <p className="fine">{plan.ekler.yontemNotu}</p>
    </section>
  );
}

function TodayCard({
  plan,
  today,
  countdown,
  onOpenWeek,
}: {
  plan: Plan;
  today: ReturnType<typeof todaySession>;
  countdown: number;
  onOpenWeek: (index: number) => void;
}) {
  const countdownText =
    countdown > 1 ? `Yarışa ${countdown} gün` : countdown === 1 ? "Yarış yarın" : countdown === 0 ? "Yarış bugün" : "Yarış günü geçti";
  if (!today) {
    const upcoming = plan.haftalar[0]?.gunler.find((seans) => seans.tip !== "dinlenme") ?? plan.haftalar[0]?.gunler[0];
    return (
      <article className="today-card" data-testid="today-card">
        <p className="eyebrow">Bugünün antrenmanı</p>
        <h3>{countdown < 0 ? "Bu programın yarışı geçti" : "Program henüz bugüne denk gelmiyor"}</h3>
        {upcoming && countdown >= 0 && (
          <p>
            İlk iş: {upcoming.gun} · {upcoming.baslik}
          </p>
        )}
        <p className="countdown">{countdownText}</p>
      </article>
    );
  }
  return (
    <article className="today-card" data-testid="today-card">
      <p className="eyebrow">Bugünün antrenmanı</p>
      <h3>{today.seans.baslik}</h3>
      <p>
        <span className={`chip z-${zoneOf(today.seans.tip)}`}>{TIP_ETIKET[today.seans.tip]}</span>
        {today.seans.gun} · {measure(today.seans)}
      </p>
      <p>{today.seans.yogunluk}</p>
      {today.seans.notlar ? <p className="fine">{today.seans.notlar}</p> : null}
      <p className="countdown">{countdownText}</p>
      <button type="button" className="ghost" onClick={() => onOpenWeek(today.weekIndex)}>
        Bu haftayı aç
      </button>
    </article>
  );
}

function ZoneLegend() {
  return (
    <ul className="zone-legend" aria-label="Tempo bölgeleri">
      {ZONES.map((zone) => (
        <li key={zone.id} className={`z-${zone.id}`}>
          <strong>{zone.ad}</strong>
          <span>{zone.aciklama}</span>
        </li>
      ))}
    </ul>
  );
}

function paceClass(name: string): string {
  const n = name.toLocaleLowerCase("tr");
  if (n.includes("yokuş")) return "z-yokus";
  if (n.includes("tempo")) return "z-tempo";
  if (n.includes("hız")) return "z-hiz";
  if (n.includes("irtifa")) return "z-yokus";
  return "z-kolay";
}

function measure(seans: Seans): string {
  if (seans.tip === "dinlenme") return "Dinlenme";
  const bits: string[] = [];
  if (seans.mesafeKm) bits.push(`${trimKm(seans.mesafeKm)} km`);
  if (seans.sureDk) bits.push(seans.sureDk >= 60 ? `${Math.floor(seans.sureDk / 60)} sa ${seans.sureDk % 60} dk` : `${seans.sureDk} dk`);
  return bits.join(" · ") || "—";
}

function Appendix({ title, lines, query }: { title: string; lines: string[]; query: string }) {
  const q = query.trim().toLocaleLowerCase("tr");
  const shown = q ? lines.filter((line) => line.toLocaleLowerCase("tr").includes(q) || title.toLocaleLowerCase("tr").includes(q)) : lines;
  if (!shown.length) return null;
  return (
    <details open={Boolean(q)}>
      <summary>
        {title}
        {q ? ` · ${shown.length}` : ""}
      </summary>
      <ul>
        {shown.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </details>
  );
}

function AdaptNotice({ view }: { view: ReturnType<typeof adaptPlan> }) {
  if (!view.notlar.length && !view.ayniMetin && !view.agri && view.kacan.length === 0) return null;
  return (
    <article className="adapt-notice" data-testid="adapt-notice">
      <h3>Programdaki değişiklik</h3>
      {view.agri && (
        <p>
          Ağrı işaretledin. Antrenmanı kes ve dinlen. Ağrı sürerse bir doktora veya fizyoterapiste danış. Yaklaşan antrenmanların hacmi, sitedeki güvenlik
          uygulamasıyla yaklaşık %20 azaltıldı.
        </p>
      )}
      {view.kacan.length > 0 && (
        <p>
          {view.kacan.length} seans işaretsiz kaldı. Kaçan seans ertesi güne eklenmez. Sonraki antrenman plana göre yapılır.
          {view.kacan.slice(0, 3).map((item) => ` ${formatTrShort(item.tarih)} ${item.baslik}.`)}
        </p>
      )}
      {view.ayniMetin && <p>{view.ayniMetin}</p>}
      {view.notlar.length > 0 && (
        <ul>
          {view.notlar.map((note) => (
            <li key={note.haftaNo}>
              Hafta {note.haftaNo}: {trimKm(note.onceKm)} km → {trimKm(note.sonraKm)} km. {note.neden}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

function NedenList({ notes }: { notes: { metin: string; kitap: boolean }[] }) {
  if (!notes.length) return null;
  return (
    <details className="why">
      <summary>Neden böyle?</summary>
      {notes.map((note) => (
        <p key={note.metin}>
          <small>{note.kitap ? "Kitaptan" : "Planlama notu"}</small> {note.metin}
        </p>
      ))}
    </details>
  );
}

function SessionTools({ plan, seans, row, onChange }: { plan: Plan; seans: Seans; row: DefterSatir | undefined; onChange: (patch: Partial<DefterSatir>) => void }) {
  const share = sessionShare(plan, seans);
  return (
    <div className="session-tools">
      <label className="check">
        <input type="checkbox" checked={Boolean(row?.yapildi)} onChange={(event) => onChange({ yapildi: event.target.checked, kaynak: row?.kaynak ?? "manuel" })} />
        Yaptım
      </label>
      <a href={share.google} target="_blank" rel="noreferrer">
        Google Takvim'e ekle
      </a>
      <button type="button" className="ghost" onClick={() => downloadText(`peykrun-${seans.tarih}.txt`, share.text, "text/plain")}>
        Metin
      </button>
      <button type="button" className="ghost" onClick={() => downloadText(`peykrun-${seans.tarih}.tcx`, share.tcx, "application/vnd.garmin.tcx+xml")}>
        TCX
      </button>
      <details>
        <summary>Deftere yaz</summary>
        <div className="grid">
          <label className="field">
            <span>Km</span>
            <input inputMode="decimal" value={row?.km ?? ""} onChange={(event) => onChange({ km: parseDecimal(event.target.value), yapildi: true })} />
          </label>
          <label className="field">
            <span>D+</span>
            <input inputMode="decimal" value={row?.dPlusM ?? ""} onChange={(event) => onChange({ dPlusM: event.target.value.trim() ? Math.round(parseDecimal(event.target.value) ?? 0) : null, yapildi: true })} />
          </label>
          <label className="field">
            <span>Süre</span>
            <input placeholder="55:00" value={row?.sureDk ? formatSure(row.sureDk) : ""} onChange={(event) => onChange({ sureDk: parseSure(event.target.value, row?.km ?? seans.mesafeKm), yapildi: true })} />
          </label>
          <label className="field">
            <span>Not</span>
            <input value={row?.not ?? ""} maxLength={240} onChange={(event) => onChange({ not: event.target.value })} />
          </label>
        </div>
        <div className="feel">
          <span>His</span>
          {([1, 2, 3, 4, 5] as const).map((n) => (
            <button key={n} type="button" className={row?.his === n ? "ghost on" : "ghost"} onClick={() => onChange({ his: n })}>
              {n}
            </button>
          ))}
        </div>
        <label className="check">
          <input type="checkbox" checked={Boolean(row?.agri)} onChange={(event) => onChange({ agri: event.target.checked })} />
          Ağrı var
        </label>
      </details>
    </div>
  );
}

function CompareChart({ plan, shown, defter }: { plan: Plan; shown: Plan; defter: DefterSatir[] }) {
  const max = Math.max(...plan.haftalar.map((week) => week.kmAntrenman), 1);
  return (
    <div className="chart-block" data-testid="compare-chart">
      <div className="chart-head">
        <h3>Planlanan ve yapılan</h3>
        <p className="fine">Mavi özgün plan, yeşil deftere yazdığın kilometre. Yaptım işaretli ve km boşsa o seansın planlanan km'si sayılır.</p>
      </div>
      <div className="week-chart compare">
        {plan.haftalar.map((week, i) => {
          const actual = actualOf(week, defter);
          const adapted = shown.haftalar[i]?.kmAntrenman ?? week.kmAntrenman;
          return (
            <div key={week.no} className="compare-col">
              <span className="bars">
                <span className="bar km" style={{ height: `${Math.max(4, (week.kmAntrenman / max) * 100)}%` }} />
                <span className="bar done" style={{ height: `${Math.max(actual > 0 ? 4 : 0, (actual / max) * 100)}%` }} />
              </span>
              <small>
                {week.no}
                {Math.abs(adapted - week.kmAntrenman) >= 0.4 ? `→${trimKm(adapted)}` : ""}
              </small>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function actualOf(week: Plan["haftalar"][number], defter: DefterSatir[]): number {
  return week.gunler.reduce((sum, seans) => {
    if (seans.tip === "dinlenme") return sum;
    const row = defter.find((item) => item.tarih === seans.tarih && item.tip === seans.tip);
    if (!row?.yapildi) return sum;
    return sum + (row.km == null ? seans.mesafeKm ?? 0 : row.km);
  }, 0);
}

function LogBook({
  plan,
  original,
  defter,
  progress,
  fileNote,
  onFile,
  onDefter,
}: {
  plan: Plan;
  original: Plan;
  defter: DefterSatir[];
  progress: number;
  fileNote: string;
  onFile: (note: string) => void;
  onDefter: (rows: DefterSatir[]) => void;
}) {
  async function onUpload(file: File | null) {
    if (!file) return;
    const lower = file.name.toLowerCase();
    const data = lower.endsWith(".fit") ? new Uint8Array(await file.arrayBuffer()) : await file.text();
    const parsed = parseActivity(file.name, data);
    if (!parsed.ok) {
      onFile(parsed.error);
      return;
    }
    const match = plan.haftalar.flatMap((week) => week.gunler).find((seans) => seans.tip !== "dinlenme" && parsed.value.tarih && seans.tarih === parsed.value.tarih);
    if (!match) {
      onFile(`Dosya ${parsed.value.mesafeKm} km okundu${parsed.value.tarih ? `, tarih ${parsed.value.tarih}` : ""}. Bu tarih programdaki bir antrenmana denk gelmiyor; km'yi ilgili seansa elle yaz.`);
      return;
    }
    const next: DefterSatir = {
      tarih: match.tarih,
      tip: match.tip,
      yapildi: true,
      km: parsed.value.mesafeKm,
      dPlusM: parsed.value.dPlusM,
      sureDk: parsed.value.sureDk,
      his: null,
      agri: false,
      not: file.name,
      kaynak: "dosya",
    };
    const index = defter.findIndex((row) => row.tarih === next.tarih && row.tip === next.tip);
    onDefter(index < 0 ? [...defter, next] : defter.map((row, i) => (i === index ? { ...row, ...next, his: row.his, agri: row.agri } : row)));
    onFile(`${file.name}: ${parsed.value.mesafeKm} km, ${match.gun} gününe yazıldı.`);
  }

  return (
    <section id="defter-yazdir" data-testid="training-log">
      <h3>Antrenman defteri</h3>
      <p>
        Bugüne kadar {progress}% işaretlendi. {defterBaslik(plan, defter)}
      </p>
      <div className="submit-row no-print">
        <button type="button" className="ghost" onClick={() => downloadText("peykrun-defter.csv", defterCsv(original, defter), "text/csv;charset=utf-8")}>
          Excel (CSV)
        </button>
        <button type="button" className="ghost" onClick={() => window.print()}>
          PDF / yazdır
        </button>
        <label className="ghost file-btn">
          GPX veya FIT yükle
          <input
            type="file"
            accept=".gpx,.fit,.kml,application/gpx+xml"
            data-testid="activity-file"
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              void onUpload(file);
              event.target.value = "";
            }}
          />
        </label>
      </div>
      {fileNote ? <p className="fine">{fileNote}</p> : null}
      <table className="log-table">
        <thead>
          <tr>
            <th>Tarih</th>
            <th>Seans</th>
            <th>Km</th>
            <th>His</th>
            <th>Ağrı</th>
          </tr>
        </thead>
        <tbody>
          {defter.map((row) => (
            <tr key={`${row.tarih}-${row.tip}`}>
              <td>{formatTrShort(row.tarih)}</td>
              <td>{row.tip}</td>
              <td>{row.km ?? "—"}</td>
              <td>{row.his ?? "—"}</td>
              <td>{row.agri ? "evet" : "hayır"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function countHits(plan: Plan, query: string): number {
  const q = query.trim().toLocaleLowerCase("tr");
  const groups = [plan.ekler.isinma, plan.ekler.kuvvet, plan.ekler.denge, plan.ekler.beslenme, plan.ekler.irtifa ?? [], plan.ekler.yalinAyak ?? [], plan.ekler.sakatlik, plan.ekler.telafi, plan.ekler.defter];
  return groups.reduce((sum, lines) => sum + lines.filter((line) => line.toLocaleLowerCase("tr").includes(q)).length, 0);
}
