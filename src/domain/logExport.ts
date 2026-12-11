import { formatTrShort } from "./dates";
import type { DefterSatir, Plan } from "./types";

export function defterCsv(plan: Plan, rows: DefterSatir[]): string {
  const header = ["Tarih", "Hafta", "Seans", "Plan km", "Yapildi", "Km", "D+", "Sure dk", "His", "Agri", "Not", "Kaynak"];
  const lines = [header.join(";")];
  for (const week of plan.haftalar) {
    for (const seans of week.gunler) {
      if (seans.tip === "dinlenme") continue;
      const row = rows.find((item) => item.tarih === seans.tarih && item.tip === seans.tip);
      lines.push(
        [
          seans.tarih,
          String(week.no),
          csv(seans.baslik),
          seans.mesafeKm ?? "",
          row?.yapildi ? "evet" : "hayir",
          row?.km ?? "",
          row?.dPlusM ?? "",
          row?.sureDk ?? "",
          row?.his ?? "",
          row?.agri ? "evet" : "hayir",
          csv(row?.not ?? ""),
          row?.kaynak ?? "",
        ].join(";"),
      );
    }
  }
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

export function defterBaslik(plan: Plan, rows: DefterSatir[]): string {
  const done = rows.filter((row) => row.yapildi).length;
  return `${plan.ad} antrenman defteri · ${formatTrShort(plan.uretimTarihi)} · ${done} kayıt`;
}

function csv(value: string): string {
  if (/[;"\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}
