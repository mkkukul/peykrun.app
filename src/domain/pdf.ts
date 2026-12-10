import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { formatTrDate, formatTrShort } from "./dates";
import { trimKm } from "./constants";
import type { Hafta, Plan, Seans } from "./types";

export interface FontFiles {
  regular: string;
  bold: string;
}

type Doc = jsPDF & { lastAutoTable?: { finalY: number } };

const INK: [number, number, number] = [16, 32, 58];
const NAVY: [number, number, number] = [11, 60, 140];
const DEEP: [number, number, number] = [10, 42, 102];
const ORANGE: [number, number, number] = [245, 124, 0];
const ORANGE_INK: [number, number, number] = [154, 78, 0];
const PAPER: [number, number, number] = [244, 247, 251];

let cached: FontFiles | null = null;

export async function loadBrowserFonts(): Promise<FontFiles> {
  if (cached) return cached;
  const base = import.meta.env.BASE_URL || "./";
  const [regular, bold] = await Promise.all([
    fetch(`${base}fonts/NotoSans-Regular.ttf`).then((res) => res.arrayBuffer()),
    fetch(`${base}fonts/NotoSans-Bold.ttf`).then((res) => res.arrayBuffer()),
  ]);
  cached = { regular: bufferToBase64(regular), bold: bufferToBase64(bold) };
  return cached;
}

export async function downloadPlanPdf(plan: Plan): Promise<void> {
  const fonts = await loadBrowserFonts();
  const doc = buildPdf(plan, fonts);
  doc.save(fileName(plan));
}

export function buildPdf(plan: Plan, fonts: FontFiles, compress = true): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4", compress }) as Doc;
  doc.addFileToVFS("NotoSans-Regular.ttf", fonts.regular);
  doc.addFont("NotoSans-Regular.ttf", "NotoSans", "normal");
  doc.addFileToVFS("NotoSans-Bold.ttf", fonts.bold);
  doc.addFont("NotoSans-Bold.ttf", "NotoSans", "bold");
  doc.setFont("NotoSans", "normal");

  cover(doc, plan);
  summary(doc, plan);
  for (const week of plan.haftalar) weekPage(doc, plan, week);
  appendix(doc, plan);
  stamp(doc);
  return doc;
}

function cover(doc: Doc, plan: Plan) {
  doc.setFillColor(...DEEP);
  doc.rect(0, 0, 210, 48, "F");
  doc.setFillColor(...ORANGE);
  doc.rect(0, 48, 210, 2.4, "F");
  doc.setFont("NotoSans", "bold");
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  doc.text("Peyk", 14, 20);
  const peykWidth = doc.getTextWidth("Peyk");
  doc.setTextColor(...ORANGE);
  doc.text("run", 14 + peykWidth, 20);
  doc.setTextColor(255, 255, 255);
  doc.setFont("NotoSans", "normal");
  doc.setFontSize(11);
  doc.text("Kemal Kukul'un yöntemiyle kişisel koşu programı", 14, 30);
  doc.setFontSize(13);
  doc.text(plan.ad, 14, 40);

  doc.setTextColor(...INK);
  let y = 58;
  doc.setFont("NotoSans", "bold");
  doc.setFontSize(12);
  doc.text("Sporcu ve yarış", 14, y);
  y += 6;
  const rows = [
    ["Mesafe", plan.mesafeEtiket],
    ["Parkur", plan.parkurEtiket],
    ["Yarış tarihi", formatTrDate(plan.yarisTarihi)],
    ["Seviye", plan.seviyeEtiket + (plan.walkRun ? " · yürü-koş başlangıcı" : "")],
    ["Süre", `${plan.haftaSayisi} hafta${plan.sikistirilmis ? " (12 haftadan kısa)" : ""}`],
    ["Antrenman günü", `${plan.antrenmanGunu} gün, ${plan.dinlenmeGunu} dinlenme`],
    ["Planlanan pik", `${trimKm(plan.planlananPikKm)} km`],
  ];
  if (plan.yukseltiM > 0) rows.push(["Yükselti", `${Math.round(plan.yukseltiM)} m`]);
  if (plan.maxIrtifaM > 0) rows.push(["En yüksek irtifa", `${Math.round(plan.maxIrtifaM)} m`]);

  autoTable(doc, {
    startY: y,
    theme: "plain",
    styles: { font: "NotoSans", fontSize: 10, textColor: INK, cellPadding: 1.4 },
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 48 } },
    body: rows,
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 8;

  if (plan.uyarilar.length) {
    doc.setFont("NotoSans", "bold");
    doc.setFontSize(12);
    doc.text("Dikkat", 14, y);
    y += 4;
    for (const uyari of plan.uyarilar) {
      const lines = doc.splitTextToSize(uyari.metin, 176);
      const h = lines.length * 4.4 + 4;
      if (y + h > 275) {
        doc.addPage();
        y = 18;
      }
      doc.setFillColor(255, 244, 232);
      doc.roundedRect(14, y, 182, h, 1.5, 1.5, "F");
      doc.setFillColor(...ORANGE);
      doc.rect(14, y, 1.6, h, "F");
      doc.setFont("NotoSans", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...INK);
      doc.text(lines, 18, y + 5);
      y += h + 2;
    }
  }

  y += 4;
  const note = doc.splitTextToSize(plan.ekler.yontemNotu, 182);
  doc.setFont("NotoSans", "normal");
  doc.setFontSize(9);
  doc.setTextColor(78, 92, 115);
  doc.text(note, 14, y);
}

function summary(doc: Doc, plan: Plan) {
  doc.addPage();
  heading(doc, "Haftalık özet", 16);
  autoTable(doc, {
    startY: 24,
    head: [["Hafta", "Tarih", "Etap", "Km", "Uzun", "Odak"]],
    body: plan.haftalar.map((week) => [
      String(week.no),
      `${formatTrShort(week.baslangic)} – ${formatTrShort(week.bitis)}`,
      week.toparlanma ? `${week.etapEtiket} · toparlanma` : week.etapEtiket,
      trimKm(week.kmToplam),
      week.gunler.some((g) => g.tip === "yaris") ? "yarış" : trimKm(week.uzunKm),
      week.odak,
    ]),
    styles: { font: "NotoSans", fontSize: 8, textColor: INK, cellPadding: 1.5 },
    headStyles: { fillColor: NAVY, textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: PAPER },
    margin: { left: 14, right: 14, bottom: 16 },
  });

  const y = (doc.lastAutoTable?.finalY ?? 40) + 8;
  if (y < 250) {
    doc.setFont("NotoSans", "normal");
    doc.setFontSize(9);
    doc.setTextColor(78, 92, 115);
    const paceLines = [
      "Tempo dili: " + plan.pace.kitapNotu,
      ...plan.pace.satirlar.map((s) => `${s.ad}: ${s.deger}`),
      plan.pace.sayisal ? "Dakika/km satırları planlama ölçüsüdür; kitaplarda tempo tablosu yoktur." : "Sayısal tempo yazılmadı; eforu konuşma testiyle ayarla.",
    ];
    let cursor = y;
    for (const line of paceLines) {
      const wrapped = doc.splitTextToSize(line, 182);
      if (cursor + wrapped.length * 4 > 280) break;
      doc.text(wrapped, 14, cursor);
      cursor += wrapped.length * 4 + 1;
    }
  }
}

function weekPage(doc: Doc, plan: Plan, week: Hafta) {
  doc.addPage();
  doc.setFillColor(...DEEP);
  doc.rect(0, 0, 210, 16, "F");
  doc.setFillColor(...ORANGE);
  doc.rect(0, 16, 210, 1.2, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("NotoSans", "bold");
  doc.setFontSize(12);
  doc.text(`Hafta ${week.no}  ·  ${week.odak}`, 14, 10.5);
  doc.setTextColor(...INK);
  doc.setFont("NotoSans", "normal");
  doc.setFontSize(9);
  const sub = `${formatTrDate(week.baslangic)} – ${formatTrDate(week.bitis)}   ·   ${week.etapEtiket}   ·   ${week.mixEtiket}`;
  doc.text(doc.splitTextToSize(sub, 182), 14, 22);
  let y = 32;
  if (week.toparlanma || week.taper) {
    doc.setTextColor(...ORANGE_INK);
    doc.text(week.taper ? "Yarışa iniş: mesafe azalır." : "Toparlanma: mesafe bilinçli olarak düşük.", 14, y);
    y += 5;
    doc.setTextColor(...INK);
  }
  doc.text(
    `Antrenman ${trimKm(week.kmAntrenman)} km${week.gunler.some((g) => g.tip === "yaris") ? ` + yarış ${trimKm(plan.mesafeKm)} km` : ""}` +
      (week.irtifaHedefM ? `   ·   Önerilen irtifa kazanımı ~${week.irtifaHedefM} m` : ""),
    14,
    y,
  );

  autoTable(doc, {
    startY: y + 3,
    head: [["Gün", "Seans", "Mesafe / süre", "Tempo", "Not"]],
    body: week.gunler.map((seans) => [
      `${seans.gun}\n${formatTrShort(seans.tarih)}`,
      seans.baslik,
      measure(seans),
      seans.yogunluk,
      seans.notlar,
    ]),
    styles: { font: "NotoSans", fontSize: 7.5, textColor: INK, cellPadding: 1.6, valign: "top" },
    headStyles: { fillColor: NAVY, textColor: 255, fontStyle: "bold" },
    columnStyles: {
      0: { cellWidth: 24 },
      1: { cellWidth: 28 },
      2: { cellWidth: 24 },
      3: { cellWidth: 32 },
      4: { cellWidth: 74 },
    },
    margin: { left: 14, right: 14, bottom: 16 },
  });

  let cursor = (doc.lastAutoTable?.finalY ?? 200) + 6;
  doc.setFont("NotoSans", "bold");
  doc.setFontSize(9);
  if (cursor > 270) {
    doc.addPage();
    cursor = 18;
  }
  doc.text("Bu haftanın notları", 14, cursor);
  cursor += 4;
  doc.setFont("NotoSans", "normal");
  for (const tip of week.ipuclari) {
    const lines = doc.splitTextToSize("• " + tip, 182);
    if (cursor + lines.length * 4 > 284) {
      doc.addPage();
      cursor = 18;
    }
    doc.text(lines, 14, cursor);
    cursor += lines.length * 4 + 1;
  }
}

function appendix(doc: Doc, plan: Plan) {
  const blocks: Array<[string, string[]]> = [
    ["Isınma ve soğuma", plan.ekler.isinma],
    ["Kuvvet", plan.ekler.kuvvet],
    ["Denge föyü", plan.ekler.denge],
    ["Beslenme ve sıvı", plan.ekler.beslenme],
  ];
  if (plan.ekler.irtifa) blocks.push(["Yüksek irtifa", plan.ekler.irtifa]);
  if (plan.ekler.yalinAyak) blocks.push(["Yalın ayak", plan.ekler.yalinAyak]);
  blocks.push(
    ["Ağrı ve sakatlık", plan.ekler.sakatlik],
    ["Kaçan antrenman", plan.ekler.telafi],
    ["Antrenman defteri", plan.ekler.defter],
    ["Sorumluluk", plan.ekler.sorumluluk],
  );

  doc.addPage();
  let y = 16;
  for (const [title, lines] of blocks) {
    doc.setFont("NotoSans", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...INK);
    if (y > 250) {
      doc.addPage();
      y = 16;
    }
    doc.text(title, 14, y);
    y += 5;
    doc.setFont("NotoSans", "normal");
    doc.setFontSize(9);
    for (const line of lines) {
      const wrapped = doc.splitTextToSize("• " + line, 182);
      if (y + wrapped.length * 4 > 284) {
        doc.addPage();
        y = 16;
      }
      doc.text(wrapped, 14, y);
      y += wrapped.length * 4 + 1.2;
    }
    y += 3;
  }
}

function stamp(doc: Doc) {
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont("NotoSans", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(90, 104, 128);
    doc.text("Peykrun  ·  Ağrı ve sakatlıkta dinlen, uzmana danış. Tıbbi tavsiye değildir.", 14, 292);
    doc.text(`${i} / ${pages}`, 196, 292, { align: "right" });
  }
}

function heading(doc: Doc, text: string, y: number) {
  doc.setFont("NotoSans", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...INK);
  doc.text(text, 14, y);
}

function measure(seans: Seans): string {
  if (seans.tip === "dinlenme") return "—";
  const bits: string[] = [];
  if (seans.mesafeKm) bits.push(`${trimKm(seans.mesafeKm)} km`);
  if (seans.sureDk) bits.push(seans.sureDk >= 60 ? `${Math.floor(seans.sureDk / 60)} sa ${seans.sureDk % 60} dk` : `${seans.sureDk} dk`);
  return bits.join("\n") || "—";
}

function fileName(plan: Plan): string {
  const slug = plan.ad
    .toLocaleLowerCase("tr")
    .replace(/[^a-z0-9çğıöşüı]+/gi, "-")
    .replace(/^-|-$/g, "");
  return `Peykrun-${slug || "program"}-plan.pdf`;
}

function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}
