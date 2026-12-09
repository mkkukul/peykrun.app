import { useEffect, useState } from "react";
import { formatTrShort } from "../domain/dates";
import { trimKm } from "../domain/constants";
import type { Plan, Seans } from "../domain/types";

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

export function PlanView({ plan, onEdit }: { plan: Plan; onEdit: () => void }) {
  const [index, setIndex] = useState(0);
  const [pdfError, setPdfError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setIndex(0);
  }, [plan]);
  const week = plan.haftalar[index] ?? plan.haftalar[0];
  const maxLong = Math.max(
    ...plan.haftalar.filter((w) => !w.gunler.some((g) => g.tip === "yaris")).map((w) => w.uzunKm),
  );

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
          <dt>Yarış</dt>
          <dd>{formatTrShort(plan.yarisTarihi)}</dd>
        </div>
      </dl>

      <div className="phase-row">
        {uniquePhases(plan).map((phase) => (
          <span key={phase}>{phase}</span>
        ))}
      </div>

      <div className="week-bar" role="tablist" aria-label="Haftalar">
        {plan.haftalar.map((item, i) => (
          <button
            key={item.no}
            type="button"
            role="tab"
            aria-selected={i === index}
            className={i === index ? "on" : ""}
            onClick={() => setIndex(i)}
          >
            <strong>{item.no}</strong>
            <em>{trimKm(item.kmToplam)}</em>
          </button>
        ))}
      </div>

      <article className="week">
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
            {week.irtifaHedefM ? ` · irtifa hedefi ~${week.irtifaHedefM} m` : ""}
          </p>
        </header>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Gün</th>
                <th>Seans</th>
                <th>Mesafe / süre</th>
                <th>Tempo</th>
                <th>Not</th>
              </tr>
            </thead>
            <tbody>
              {week.gunler.map((seans) => (
                <tr key={seans.tarih} className={`tip-${seans.tip}`}>
                  <td data-label="Gün">
                    <strong>{seans.gun}</strong>
                    <small>{formatTrShort(seans.tarih)}</small>
                  </td>
                  <td data-label="Seans">
                    <span className="chip">{TIP_ETIKET[seans.tip]}</span>
                    {seans.baslik}
                  </td>
                  <td data-label="Mesafe / süre">{measure(seans)}</td>
                  <td data-label="Tempo">{seans.yogunluk}</td>
                  <td data-label="Not">{seans.notlar}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="tips">
          {week.ipuclari.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </article>

      <div className="pace-card">
        <h3>Tempo</h3>
        <p>{plan.pace.kitapNotu}</p>
        <ul>
          {plan.pace.satirlar.map((satir) => (
            <li key={satir.ad}>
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
        <Appendix title="Isınma ve soğuma" lines={plan.ekler.isinma} />
        <Appendix title="Kuvvet" lines={plan.ekler.kuvvet} />
        <Appendix title="Denge" lines={plan.ekler.denge} />
        <Appendix title="Beslenme ve sıvı" lines={plan.ekler.beslenme} />
        {plan.ekler.irtifa && <Appendix title="Yüksek irtifa" lines={plan.ekler.irtifa} />}
        {plan.ekler.yalinAyak && <Appendix title="Yalın ayak" lines={plan.ekler.yalinAyak} />}
        <Appendix title="Ağrı ve sakatlık" lines={plan.ekler.sakatlik} />
        <Appendix title="Kaçan antrenman" lines={plan.ekler.telafi} />
        <Appendix title="Antrenman defteri" lines={plan.ekler.defter} />
      </div>
      <p className="disclaimer">{plan.ekler.sorumluluk.join(" ")}</p>
      <p className="fine">{plan.ekler.yontemNotu}</p>
    </section>
  );
}

function uniquePhases(plan: Plan): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const week of plan.haftalar) {
    const label = week.etapEtiket.replace(" · yarışa iniş", "");
    if (!seen.has(label)) {
      seen.add(label);
      out.push(`${label} · ${week.mixEtiket}`);
    }
  }
  return out;
}

function measure(seans: Seans): string {
  if (seans.tip === "dinlenme") return "—";
  const bits: string[] = [];
  if (seans.mesafeKm) bits.push(`${trimKm(seans.mesafeKm)} km`);
  if (seans.sureDk) {
    bits.push(seans.sureDk >= 60 ? `${Math.floor(seans.sureDk / 60)} sa ${seans.sureDk % 60} dk` : `${seans.sureDk} dk`);
  }
  return bits.join(" · ") || "—";
}

function Appendix({ title, lines }: { title: string; lines: string[] }) {
  return (
    <details>
      <summary>{title}</summary>
      <ul>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </details>
  );
}
