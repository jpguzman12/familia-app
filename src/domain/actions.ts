import { addDays, monday } from "./dates";
import { FAMILY, getConfig, modeEntryOn, occId } from "./schedule";
import type { Data, Mark, ModeEntry, Occurrence, Op, Override, Series, Status } from "./types";

/** Cada acción devuelve cambios; no guarda nada. Así se puede probar y deshacer. */
export const newId = (p = "a") => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const mark = (o: Pick<Occurrence, "seriesId" | "origDate">, m: Mark): Op => ({
  type: "merge", col: "weeks", id: monday(o.origDate), data: { marks: { [occId(o.seriesId, o.origDate)]: m } },
});

export const setStatus = (o: Occurrence, st: Status, now = new Date().toISOString()): Op[] => [mark(o, { st, at: st === "hecha" || st === "incumplida" ? now : null })];
export const setComment = (o: Occurrence, text: string): Op[] => [mark(o, { txt: text.trim() || null })];

export type Draft = Pick<Series, "title" | "cat" | "members" | "modes" | "days" | "start" | "dur"> & { notes: string; date: string; repeat: boolean };

const toSeries = (dr: Draft, id: string): Series => ({
  id, title: dr.title.trim(), cat: dr.cat, members: dr.members, start: dr.start, dur: dr.dur, notes: dr.notes.trim(), from: dr.date, until: null,
  modes: dr.repeat ? dr.modes : [], days: dr.repeat ? dr.days : [], once: dr.repeat ? null : dr.date,
});

export const create = (dr: Draft): Op[] => { const s = toSeries(dr, newId()); return [{ type: "set", col: "series", id: s.id, data: s }]; };

/** Cambia solo esta fecha. */
export function editOnce(d: Data, o: Occurrence, dr: Draft): Op[] {
  if (!o.recurring) return [{ type: "set", col: "series", id: o.seriesId, data: toSeries({ ...dr, repeat: false }, o.seriesId) }, ...moveMark(o, dr.date)];
  const s = d.series[o.seriesId];
  const ov: Override = { title: dr.title.trim(), cat: dr.cat, members: dr.members, start: dr.start, dur: dr.dur, notes: dr.notes.trim(), date: dr.date };
  return s ? [mark(o, { ov })] : [];
}
const moveMark = (o: Occurrence, date: string): Op[] =>
  date === o.origDate || (o.status === "pendiente" && !o.comment) ? [] : [mark({ seriesId: o.seriesId, origDate: date }, { st: o.status, at: o.doneAt, txt: o.comment || null })];

/** Cambia esta fecha y las siguientes. Lo anterior queda en la serie original: el historial no se altera. */
export function editFollowing(d: Data, o: Occurrence, dr: Draft): Op[] {
  const s = d.series[o.seriesId];
  if (!s || !dr.repeat) return s ? [...removeFollowing(d, o), ...create(dr)] : [];
  const cut = o.origDate;
  if (s.from >= cut) return [{ type: "set", col: "series", id: s.id, data: { ...toSeries(dr, s.id), from: s.from, until: s.until ?? null } }, ...clearOverrides(d, s.id, cut)];
  const next: Series = { ...toSeries(dr, newId()), from: cut, until: s.until ?? null };
  const ops: Op[] = [
    { type: "set", col: "series", id: s.id, data: { ...s, until: addDays(cut, -1) } },
    { type: "set", col: "series", id: next.id, data: next },
  ];
  // Conserva lo que ya estaba marcado desde esta fecha.
  eachMark(d, s.id, cut, (date, m) => { if (m.st || m.del || m.txt) ops.push(mark({ seriesId: next.id, origDate: date }, { st: m.st ?? null, at: m.at ?? null, txt: m.txt ?? null, del: m.del ?? null })); });
  return ops;
}
function eachMark(d: Data, seriesId: string, from: string, fn: (date: string, m: Mark) => void) {
  for (const w of Object.values(d.weeks)) for (const [id, m] of Object.entries(w.marks ?? {}))
    if (m && id.slice(0, -11) === seriesId && id.slice(-10) >= from) fn(id.slice(-10), m);
}
function clearOverrides(d: Data, seriesId: string, from: string): Op[] {
  const ops: Op[] = [];
  eachMark(d, seriesId, from, (date, m) => { if (m.ov) ops.push(mark({ seriesId, origDate: date }, { ov: null })); });
  return ops;
}

export const removeOnce = (o: Occurrence): Op[] => (o.recurring ? [mark(o, { del: true })] : [{ type: "del", col: "series", id: o.seriesId }]);
export function removeFollowing(d: Data, o: Occurrence): Op[] {
  const s = d.series[o.seriesId];
  if (!s) return [];
  return s.from >= o.origDate || s.once ? [{ type: "del", col: "series", id: s.id }] : [{ type: "set", col: "series", id: s.id, data: { ...s, until: addDays(o.origDate, -1) } }];
}

/** Copia la actividad, el mismo día, en las próximas `weeks` semanas. */
export const duplicate = (o: Occurrence, weeks: number): Op[] =>
  Array.from({ length: weeks }, (_, i) => create({ ...o, modes: [], days: [], repeat: false, date: addDays(o.date, 7 * (i + 1)) })[0]);

/** Aplica la modalidad desde `from`; las fechas anteriores conservan la suya. */
export function setMode(d: Data, change: Partial<Omit<ModeEntry, "from">>, from: string): Op[] {
  const c = getConfig(d);
  if (!c) return [];
  const { mode, vacationMonths } = modeEntryOn(c, from);
  return [{ type: "set", col: "config", id: FAMILY, data: { ...c, modeLog: [...c.modeLog.filter((e) => e.from < from), { mode, vacationMonths, ...change, from }] } }];
}
