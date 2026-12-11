import { useState } from "react";
import { downloadText, googleCalendarUrl, programIcs, whatsappMetin, whatsappUrl } from "../domain/calendar";
import { formatISODate, calendarToday } from "../domain/dates";
import { encodeShare } from "../domain/share";
import { seansMetin, seansTcx } from "../domain/workoutFile";
import type { FormValues, GecmisYaris, ItraProfil, Plan, Seans } from "../domain/types";

export function ShareBar({ plan, form, gecmis, itra }: { plan: Plan; form: FormValues; gecmis: GecmisYaris[]; itra: ItraProfil }) {
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const today = formatISODate(calendarToday());

  function programLink() {
    const token = encodeShare({ form, gecmis, itra });
    return `${location.origin}${location.pathname}${location.search}#k=${token}`;
  }

  async function copyLink() {
    const url = programLink();
    setLink(url);
    try {
      await navigator.clipboard.writeText(url);
      setNote("Bağlantı kopyalandı. Açan kişi aynı formu görür.");
    } catch {
      setNote("Bağlantı aşağıda. Kopyalayıp gönderebilirsin.");
    }
  }

  function ics() {
    downloadText("peykrun-program.ics", programIcs(plan), "text/calendar");
  }

  async function image() {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#0a2a66";
    ctx.fillRect(0, 0, 1080, 1080);
    ctx.fillStyle = "#f57c00";
    ctx.fillRect(0, 0, 1080, 18);
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 84px Outfit, sans-serif";
    ctx.fillText("Peykrun", 72, 180);
    ctx.fillStyle = "#f57c00";
    ctx.fillRect(72, 210, 180, 8);
    ctx.fillStyle = "#e7eef8";
    ctx.font = "600 54px Barlow Condensed, sans-serif";
    ctx.fillText(plan.ad || "Koşu programı", 72, 320);
    ctx.font = "500 40px Outfit, sans-serif";
    const lines = [
      plan.mesafeEtiket,
      plan.parkurEtiket,
      `${plan.haftaSayisi} hafta · ${plan.seviyeEtiket}`,
      plan.yarisTarihi,
      plan.tahmin ? `Tahmini bitiş yaklaşık ${Math.round(plan.tahmin.dakika)} dk · tahmindir` : "",
    ].filter(Boolean);
    lines.forEach((line, index) => ctx.fillText(line, 72, 420 + index * 64));
    ctx.fillStyle = "#9eb6d6";
    ctx.font = "400 28px Outfit, sans-serif";
    ctx.fillText("Kemal Kukul'un yöntemiyle", 72, 980);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "peykrun-ozet.png";
    a.click();
    URL.revokeObjectURL(url);
  }

  function wa(kind: "bugun" | "hafta" | "link") {
    window.open(whatsappUrl(whatsappMetin(plan, kind, today, programLink())), "_blank", "noopener");
  }

  return (
    <div className="share-bar" data-testid="share-bar">
      <button type="button" className="ghost" onClick={ics}>
        Takvime aktar (.ics)
      </button>
      <button type="button" className="ghost" onClick={() => wa("bugun")}>
        WhatsApp · bugün
      </button>
      <button type="button" className="ghost" onClick={() => wa("hafta")}>
        WhatsApp · hafta
      </button>
      <button type="button" className="ghost" onClick={() => wa("link")}>
        WhatsApp · bağlantı
      </button>
      <button type="button" className="ghost" onClick={copyLink}>
        Program bağlantısı
      </button>
      <button type="button" className="ghost" onClick={image}>
        Özet görseli
      </button>
      {note ? <p className="fine">{note}</p> : null}
      {link ? (
        <label className="field">
          <span>Paylaşılacak adres</span>
          <input readOnly value={link} data-testid="share-url" onFocus={(event) => event.currentTarget.select()} />
        </label>
      ) : null}
    </div>
  );
}

export function sessionShare(plan: Plan, seans: Seans) {
  return {
    google: googleCalendarUrl(plan, seans),
    text: seansMetin(plan, seans),
    tcx: seansTcx(plan, seans),
  };
}
