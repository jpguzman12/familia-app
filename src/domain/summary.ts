import { REST } from "./catalog";
import { addDays, monday, today } from "./dates";
import { counts, expand } from "./schedule";
import type { Data, Occurrence } from "./types";

export type Progress = { total: number; done: number; missed: number; pending: number; pct: number };
export const progress = (rows: Occurrence[]): Progress => {
  const r = rows.filter(counts), done = r.filter((o) => o.status === "hecha").length;
  const missed = r.filter((o) => o.status === "incumplida").length;
  return { total: r.length, done, missed, pending: r.length - done - missed, pct: r.length ? Math.round((100 * done) / r.length) : 0 };
};
export const ofMember = (rows: Occurrence[], id: string) => rows.filter((o) => o.members.includes(id));
const minutes = (rows: Occurrence[]) => rows.reduce((t, o) => t + o.dur, 0);
const time = (rows: Occurrence[]) => ({ planned: minutes(rows), done: minutes(rows.filter((o) => o.status === "hecha")) });

export function summarize(d: Data, mon: string, members: string[], now = today()) {
  const rows = expand(d, mon, addDays(mon, 6)), all = progress(rows);
  const byTitle = new Map<string, { title: string; members: Set<string>; due: number; done: number }>();
  for (const o of rows.filter(counts)) {
    const g = byTitle.get(o.title) ?? { title: o.title, members: new Set<string>(), due: 0, done: 0 };
    o.members.forEach((m) => g.members.add(m));
    if (o.status === "hecha") g.done++;
    if (o.date < now || o.status === "hecha" || o.status === "incumplida") g.due++; // lo de hoy y lo que viene aún no cuenta como pendiente
    byTitle.set(o.title, g);
  }
  const groups = [...byTitle.values()].filter((g) => g.due > 0).map((g) => ({ ...g, members: [...g.members] }));
  return {
    rows, all, pending: all.pending,
    log: rows.filter((o) => o.status === "hecha" || o.status === "incumplida" || o.comment),
    members: members.map((id) => {
      const mine = ofMember(rows, id);
      return { id, ...progress(mine), house: mine.filter((o) => o.cat === "hogar").reduce((t, o) => t + o.dur / o.members.length, 0), rest: time(mine.filter((o) => REST.includes(o.cat))), family: time(mine.filter((o) => o.cat === "familia")) };
    }),
    achieved: groups.filter((g) => g.done === g.due),
    improve: groups.filter((g) => g.done < g.due).sort((a, b) => a.done / a.due - b.done / b.due),
  };
}

/** Semanas desde que se empezó a usar la aplicación hasta la actual, de la más reciente a la más antigua. */
export function history(d: Data, now = today()) {
  const starts = Object.values(d.series).map((s) => s.once ?? s.from).concat(Object.keys(d.weeks)).sort();
  if (!starts.length) return [];
  const out: string[] = [];
  for (let w = monday(now); w >= monday(starts[0]) && out.length < 260; w = addDays(w, -7)) out.push(w);
  return out;
}
