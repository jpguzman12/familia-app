import { CATEGORIES } from "./catalog";
import { addDays, monday, parse, toMin, weekday } from "./dates";
import type { Config, Data, Mark, Mode, Occurrence, Series } from "./types";

export const FAMILY = "familia";
export const getConfig = (d: Data): Config | undefined => d.config[FAMILY];

export function modeEntryOn(config: Config, date: string) {
  const log = [...config.modeLog].sort((a, b) => a.from.localeCompare(b.from));
  return log.filter((e) => e.from <= date).at(-1) ?? log[0];
}
export function modeOn(config: Config, date: string): Mode {
  const e = modeEntryOn(config, date);
  if (e.mode !== "auto") return e.mode;
  return e.vacationMonths.includes(parse(date).getMonth() + 1) ? "vacaciones" : "escolar";
}

export const occId = (seriesId: string, date: string) => `${seriesId}_${date}`;
export const markOf = (d: Data, seriesId: string, date: string): Mark | undefined => d.weeks[monday(date)]?.marks?.[occId(seriesId, date)] ?? undefined;

export function happensOn(s: Series, date: string, mode: Mode) {
  if (s.once) return s.once === date;
  return date >= s.from && (!s.until || date <= s.until) && s.days.includes(weekday(date)) && s.modes.includes(mode);
}

function build(s: Series, origDate: string, m?: Mark): Occurrence {
  const o = m?.ov ?? {};
  return {
    id: occId(s.id, origDate), seriesId: s.id, origDate, date: o.date ?? origDate, title: o.title ?? s.title, cat: o.cat ?? s.cat,
    members: o.members ?? s.members, start: o.start ?? s.start, dur: o.dur ?? s.dur, notes: o.notes ?? s.notes ?? "",
    status: m?.st ?? "pendiente", doneAt: m?.at ?? null, comment: m?.txt ?? "", recurring: !s.once,
  };
}

/** Actividades entre dos fechas. Se calculan cada vez; solo se guarda lo que cambió en una fecha concreta. */
export function expand(d: Data, from: string, to: string): Occurrence[] {
  const config = getConfig(d);
  if (!config) return [];
  const out: Occurrence[] = [];
  const all = Object.values(d.series);
  for (let date = from; date <= to; date = addDays(date, 1)) {
    const mode = modeOn(config, date);
    for (const s of all) {
      if (!happensOn(s, date, mode)) continue;
      const m = markOf(d, s.id, date);
      if (m?.del || (m?.ov?.date && (m.ov.date < from || m.ov.date > to))) continue;
      out.push(build(s, date, m));
    }
  }
  // Actividades que se movieron hasta aquí desde otra semana.
  for (const week of Object.values(d.weeks)) for (const [id, m] of Object.entries(week.marks ?? {})) {
    const moved = m?.ov?.date;
    if (!m || m.del || !moved || moved < from || moved > to) continue;
    const orig = id.slice(-10), s = d.series[id.slice(0, -11)];
    if (s && (orig < from || orig > to) && happensOn(s, orig, modeOn(config, orig))) out.push(build(s, orig, m));
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || toMin(a.start) - toMin(b.start) || a.title.localeCompare(b.title));
}

export const counts = (o: { cat: Occurrence["cat"] }) => CATEGORIES[o.cat].counts;
