import { useEffect, useRef, useState } from "react";
import { trimKm } from "../domain/constants";
import { formatTrShort } from "../domain/dates";
import { focusWeekIndex, raceCountdown, todaySession } from "../domain/focus";
import { formatPace, formatSure } from "../domain/paces";
import type { Plan, Seans, SeansTip } from "../domain/types";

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

export function PlanView({ plan, onEdit }: { plan: Plan; onEdit: () => void }) {
  const [index, setIndex] = useState(() => focusWeekIndex(plan));
  const [pdfError, setPdfError] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    setIndex(focusWeekIndex(plan));
  }, [plan]);

  const week = plan.haftalar[index] ?? plan.haftalar[0];
  const today = todaySession(plan);
  const countdown = raceCountdown(plan.yarisTarihi);
  const maxLong = Math.max(...plan.haftalar.filter((item) => !item.gunler.some((g) => g.tip === "yaris")).map((item) => item.uzunKm));
  const maxKm = Math.max(...plan.haftalar.map((item) => item.kmToplam), 1);
  const maxVert = Math.max(...plan.haftalar.map((item) => item.irtifaHedefM ?? 0), 1);
  const hasVert = plan.haftalar.some((item) => (item.irtifaHedefM ?? 0) > 0);

  async function onPdf() {
    setBusy(true);
    setPdfError("");
    try {
      const { downloadPlanPdf } = await import("../domain/pdf");
      await downloadPlanPdf(plan);
    } catch {
      setPdfError("PDF oluşturulamadı. Sayfayı yenileyip tekrar dene.");
    } finally {
      setBusy(false);
    }
  }

  function go(next: number) {
    setIndex(Math.min(plan.haftalar.length - 1, Math.max(0, next)));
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

      <TodayCard plan={plan} today={today} countdown={countdown} onOpenWeek={setIndex} />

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
          <dd>{trimKm(plan.planlananPikKm)} km</dd>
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
          {plan.haftalar.map((item, i) => (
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
        <button type="button" className="ghost" onClick={() => setIndex(focusWeekIndex(plan))}>
          Bu hafta
        </button>
        <button type="button" className="ghost" onClick={() => go(index + 1)} disabled={index >= plan.haftalar.length - 1}>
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

function countHits(plan: Plan, query: string): number {
  const q = query.trim().toLocaleLowerCase("tr");
  const groups = [plan.ekler.isinma, plan.ekler.kuvvet, plan.ekler.denge, plan.ekler.beslenme, plan.ekler.irtifa ?? [], plan.ekler.yalinAyak ?? [], plan.ekler.sakatlik, plan.ekler.telafi, plan.ekler.defter];
  return groups.reduce((sum, lines) => sum + lines.filter((line) => line.toLocaleLowerCase("tr").includes(q)).length, 0);
}
