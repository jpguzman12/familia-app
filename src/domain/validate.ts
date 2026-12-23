import { isDate, isTime, toMin } from "./dates";
import type { Draft } from "./actions";
import type { Block } from "./types";

export type Errors = Record<string, string>;
export function validateDraft(d: Draft): Errors {
  const e: Errors = {};
  if (!d.title.trim()) e.title = "Escribe un nombre.";
  else if (d.title.trim().length > 80) e.title = "Usa máximo 80 letras.";
  if (!d.members.length) e.members = "Elige al menos una persona.";
  if (!isDate(d.date)) e.date = "Elige una fecha.";
  if (!isTime(d.start)) e.start = "Elige una hora.";
  if (!Number.isInteger(d.dur) || d.dur < 5 || d.dur > 720) e.dur = "Entre 5 y 720 minutos.";
  else if (!e.start && toMin(d.start) + d.dur > 1440) e.dur = "Debe terminar antes de la medianoche.";
  if (d.repeat && !d.days.length) e.days = "Elige al menos un día.";
  if (d.repeat && !d.modes.length) e.modes = "Elige al menos una modalidad.";
  return e;
}
export function validateBlock(b: Block): Errors {
  const e: Errors = {};
  if (!isTime(b.start)) e.start = "Elige una hora.";
  if (!isTime(b.end)) e.end = "Elige una hora.";
  else if (b.end === b.start) e.end = "Debe ser distinta a la de inicio.";
  if (!b.days.length) e.days = "Elige al menos un día.";
  if (!b.modes.length) e.modes = "Elige al menos una modalidad.";
  return e;
}
