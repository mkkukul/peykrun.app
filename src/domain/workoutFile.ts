import type { Plan, Seans } from "./types";

export function seansMetin(plan: Plan, seans: Seans): string {
  const lines = [
    "Peykrun antrenman dosyası",
    `${plan.ad} · ${plan.mesafeEtiket}`,
    `${seans.tarih} · ${seans.gun}`,
    seans.baslik,
    seans.mesafeKm ? `Mesafe: ${seans.mesafeKm} km` : "",
    seans.sureDk ? `Süre: ${seans.sureDk} dk` : "",
    seans.yogunluk ? `Yoğunluk: ${seans.yogunluk}` : "",
    seans.notlar || "",
    "",
    "Garmin, Apple ve Coros için önce takvim (.ics) kullanılır.",
    "Bu metin dosyasını saate elle okutmak içindir. Koordinat uydurulmaz.",
    "TCX antrenman dosyası Garmin Connect'e aktarılabilir. Apple ve Coros için takvim veya bu metin yeter.",
  ];
  return lines.filter((line) => line !== "").join("\n");
}

/** Structured workout, not a GPS track. No invented coordinates. */
export function seansTcx(plan: Plan, seans: Seans): string {
  const seconds = Math.max(60, Math.round((seans.sureDk && seans.sureDk > 0 ? seans.sureDk : 45) * 60));
  const name = xml(`Peykrun ${seans.baslik}`);
  const notes = xml([plan.mesafeEtiket, seans.yogunluk, seans.notlar].filter(Boolean).join(". "));
  return `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2">
  <Workouts>
    <Workout Sport="Running">
      <Name>${name}</Name>
      <Notes>${notes}</Notes>
      <Step>
        <StepId>1</StepId>
        <Name>${name}</Name>
        <Duration><TimeSeconds>${seconds}</TimeSeconds></Duration>
        <Intensity>${seans.tip === "dinlenme" ? "Rest" : "Active"}</Intensity>
      </Step>
    </Workout>
  </Workouts>
</TrainingCenterDatabase>
`;
}

function xml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
