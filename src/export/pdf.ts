import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { KINDS, MODES, STATUS } from "../domain/catalog";
import { DAY_NAMES, addDays, clock, fromMin, parse, span, weekDates, weekLabel, weekday } from "../domain/dates";
import { busy } from "../domain/review";
import { expand, modeOn } from "../domain/schedule";
import { ofMember, summarize } from "../domain/summary";
import type { Config, Data } from "../domain/types";

const INK: [number, number, number] = [43, 37, 64], SOFT: [number, number, number] = [255, 224, 138];
const head = { fillColor: SOFT, textColor: INK, fontStyle: "bold" as const };
const lastY = (doc: jsPDF) => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

/** Calendario de la semana para la nevera: una página por persona, con casillas para marcar a mano. */
export function calendarPdf(data: Data, config: Config, week: string): Blob {
  const doc = new jsPDF({ orientation: "landscape", format: "letter" }), rows = expand(data, week, addDays(week, 6)), days = weekDates(week);
  config.members.forEach((m, i) => {
    if (i) doc.addPage();
    doc.setTextColor(...INK).setFont("helvetica", "bold").setFontSize(16).text(`${config.familyName}: ${m.name}`, 10, 13);
    doc.setFont("helvetica", "normal").setFontSize(10).text(`Semana del ${weekLabel(week)}. ${MODES[modeOn(config, week)]}`, 10, 19);
    const cells = days.map((d) => {
      const fixed = busy(Object.values(data.blocks), modeOn(config, d), m.id, weekday(d)).filter((b) => b.kind !== "sueno").map((b) => ({ t: b.from, s: `${clock(fromMin(b.from))} a ${clock(fromMin(b.to))}\n${(b.label || KINDS[b.kind]).toUpperCase()}` }));
      const acts = ofMember(rows, m.id).filter((o) => o.date === d).map((o) => ({ t: +o.start.slice(0, 2) * 60 + +o.start.slice(3), s: `[${o.status === "hecha" ? "X" : "  "}] ${clock(o.start)}\n${o.title}` }));
      return [...fixed, ...acts].sort((a, b) => a.t - b.t).map((x) => x.s);
    });
    const max = Math.max(...cells.map((c) => c.length), 1);
    autoTable(doc, { startY: 23, margin: { left: 8, right: 8, bottom: 8 }, theme: "grid", headStyles: head, styles: { fontSize: 7.6, cellPadding: 1.1, textColor: INK, valign: "top" },
      head: [days.map((d) => `${DAY_NAMES[weekday(d)]} ${parse(d).getDate()}`)], body: Array.from({ length: max }, (_, r) => cells.map((c) => c[r] ?? "")), columnStyles: Object.fromEntries(days.map((_, k) => [k, { cellWidth: 37.600 }])), rowPageBreak: "avoid" });
  });
  return doc.output("blob");
}

export function summaryPdf(data: Data, config: Config, week: string): Blob {
  const doc = new jsPDF({ format: "letter" }), s = summarize(data, week, config.members.map((m) => m.id)), name = (id: string) => config.members.find((m) => m.id === id)?.name ?? id;
  const title = (t: string, y: number) => { if (y > 240) { doc.addPage(); y = 18; } doc.setTextColor(...INK).setFont("helvetica", "bold").setFontSize(12).text(t, 14, y); return y + 3; };
  doc.setTextColor(...INK).setFont("helvetica", "bold").setFontSize(18).text(`Resumen semanal: ${config.familyName}`, 14, 18);
  doc.setFont("helvetica", "normal").setFontSize(11).text(`Semana del ${weekLabel(week)}. ${MODES[modeOn(config, week)]}`, 14, 25)
    .text(`${s.all.total} tareas programadas, ${s.all.done} cumplidas, ${s.all.missed} no cumplidas y ${s.pending} sin marcar (${s.all.pct} %).`, 14, 32);
  autoTable(doc, { startY: 37, headStyles: head, styles: { textColor: INK }, head: [["Integrante", "Cumplidas", "Avance", "Hogar", "Descanso", "Familia"]],
    body: s.members.map((m) => [name(m.id), `${m.done} de ${m.total}`, `${m.pct} %`, span(Math.round(m.house)), span(m.rest.planned), span(m.family.planned)]) });
  const table = (t: string, rows: typeof s.achieved, none: string) => {
    const y = title(t, lastY(doc) + 10);
    autoTable(doc, { startY: y, headStyles: head, styles: { textColor: INK, fontSize: 9 }, head: [["Actividad", "Responsable", "Veces"]], body: rows.length ? rows.map((r) => [r.title, r.members.map(name).join(", "), `${r.done} de ${r.due}`]) : [[none, "", ""]] });
  };
  table("Lo que se cumplió", s.achieved, "Todavía sin registros");
  table("Lo que podemos mejorar", s.improve, "Nada por ahora");
  const pend = s.rows.filter((o) => o.status !== "hecha" && o.status !== "incumplida" && s.improve.some((g) => g.title === o.title)).slice(0, 40);
  if (pend.length) { const y = title("Pendientes para revisar juntos", lastY(doc) + 10); autoTable(doc, { startY: y, headStyles: head, styles: { textColor: INK, fontSize: 9 }, head: [["Día", "Actividad", "Responsable", "Estado"]], body: pend.map((o) => [`${DAY_NAMES[weekday(o.date)]} ${parse(o.date).getDate()}`, o.title, o.members.map(name).join(", "), STATUS[o.status]]) }); }
  if (s.log.length) { const y = title("Registro de la semana", lastY(doc) + 10); autoTable(doc, { startY: y, headStyles: head, styles: { textColor: INK, fontSize: 9 }, head: [["Día", "Actividad", "Responsable", "Resultado", "Lo que escribieron"]], columnStyles: { 4: { cellWidth: 62 } }, body: s.log.map((o) => [`${DAY_NAMES[weekday(o.date)]} ${parse(o.date).getDate()}`, o.title, o.members.map(name).join(", "), STATUS[o.status], o.comment]) }); }
  const note = data.weeks[week]?.note;
  if (note) { let y = title("Notas de la familia", lastY(doc) + 10) + 3; doc.setFont("helvetica", "normal").setFontSize(10); for (const l of doc.splitTextToSize(note, 185) as string[]) { if (y > 265) { doc.addPage(); y = 18; } doc.text(l, 14, y); y += 5; } }
  return doc.output("blob");
}
