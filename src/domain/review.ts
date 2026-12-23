import { CATEGORIES, KINDS } from "./catalog";
import { DAY_NAMES, WEEK, clock, fromMin, span, toMin } from "./dates";
import type { Block, Config, Data, Mode, Series } from "./types";

/** Revisión de horarios. Compara persona por persona: nunca supone que todos coinciden. */
export type Slot = { from: number; to: number; label: string; kind: Block["kind"] };

const inMode = (b: Block, mode: Mode, member: string) => b.member === member && b.modes.includes(mode);

/** Bloques fijos de una persona en un día, incluida la parte que viene de la noche anterior. */
export function busy(blocks: Block[], mode: Mode, member: string, day: number): Slot[] {
  const out: Slot[] = [];
  for (const b of blocks) {
    if (!inMode(b, mode, member)) continue;
    const s = toMin(b.start), e = toMin(b.end), x = { label: b.label || KINDS[b.kind], kind: b.kind };
    if (b.days.includes(day)) out.push({ from: s, to: e > s ? e : 1440, ...x });
    if (e <= s && e > 0 && b.days.includes((day + 6) % 7)) out.push({ from: 0, to: e, ...x });
  }
  return out.sort((a, b) => a.from - b.from);
}

export type Clash = { member: string; day: number; with: string };
type Timed = Pick<Series, "title" | "members" | "start" | "dur">;

/** Con qué horario fijo choca una actividad, para cada persona que participa. */
export function clashes(a: Timed, day: number, mode: Mode, blocks: Block[]): Clash[] {
  const s = toMin(a.start), e = s + a.dur;
  return a.members.flatMap((member) =>
    busy(blocks, mode, member, day).filter((b) => s < b.to && b.from < e).map((b) => ({ member, day, with: `${b.label} (${clock(fromMin(b.from))} a ${clock(fromMin(b.to))})` })));
}

/** Ratos en que todas las personas indicadas están libres, según los horarios guardados. */
export function commonWindows(blocks: Block[], mode: Mode, day: number, members: string[], min = 30) {
  const taken = members.flatMap((m) => busy(blocks, mode, m, day)).sort((a, b) => a.from - b.from);
  const out: { from: number; to: number }[] = [];
  let t = 5 * 60;
  for (const b of [...taken, { from: 22 * 60, to: 1440 }]) {
    if (b.from - t >= min) out.push({ from: t, to: b.from });
    t = Math.max(t, b.to);
  }
  return out;
}

export const sleepMinutes = (blocks: Block[], mode: Mode, member: string, day: number) =>
  blocks.filter((b) => b.kind === "sueno" && inMode(b, mode, member) && b.days.includes(day)).reduce((t, b) => t + ((toMin(b.end) - toMin(b.start) + 1440) % 1440 || 1440), 0);

export type Finding = { level: "conflicto" | "aviso" | "confirmar"; title: string; detail: string };

const list = (days: number[]) => {
  const d = WEEK.filter((x) => days.includes(x));
  return d.length === 7 ? "todos los días" : d.map((x) => DAY_NAMES[x].toLowerCase()).join(", ");
};
function group<T>(rows: T[], key: (r: T) => string, day: (r: T) => number) {
  const m = new Map<string, number[]>();
  for (const r of rows) m.set(key(r), [...(m.get(key(r)) ?? []), day(r)]);
  return [...m].map(([k, days]) => [k, [...new Set(days)]] as [string, number[]]);
}

export function activeSeries(d: Data, mode: Mode, date: string) {
  return Object.values(d.series).filter((s) => !s.once && s.modes.includes(mode) && (!s.until || s.until >= date));
}

export function review(d: Data, config: Config, mode: Mode, date: string): Finding[] {
  const blocks = Object.values(d.blocks), series = activeSeries(d, mode, date), out: Finding[] = [];
  const name = (id: string) => config.members.find((m) => m.id === id)?.name ?? id;
  const adults = config.members.filter((m) => m.adult), minors = config.members.filter((m) => !m.adult);

  // 1. Actividades encima de un horario fijo.
  const hits = series.flatMap((s) => s.days.flatMap((day) => clashes(s, day, mode, blocks).map((c) => ({ ...c, title: s.title }))));
  for (const [k, days] of group(hits, (h) => `${h.title}|${name(h.member)}|${h.with}`, (h) => h.day)) {
    const [title, who, what] = k.split("|");
    out.push({ level: "conflicto", title: `${title}: ${who} no está disponible`, detail: `Choca con ${what} (${list(days)}). Cambia la hora, los días o el responsable.` });
  }

  // 2. Dos actividades a la vez para la misma persona.
  const twice: { k: string; day: number }[] = [];
  for (const m of config.members) for (const day of WEEK) {
    const mine = series.filter((s) => s.members.includes(m.id) && s.days.includes(day)).sort((a, b) => toMin(a.start) - toMin(b.start));
    mine.forEach((a, i) => { for (const b of mine.slice(i + 1)) if (toMin(b.start) < toMin(a.start) + a.dur) twice.push({ k: `${a.title}|${b.title}|${m.name}`, day }); });
  }
  for (const [k, days] of group(twice, (t) => t.k, (t) => t.day)) {
    const [a, b, who] = k.split("|");
    out.push({ level: "conflicto", title: `${who} tiene dos actividades a la vez`, detail: `"${a}" y "${b}" se cruzan (${list(days)}).` });
  }

  // 3. Sueño.
  for (const m of config.members) {
    const need = m.adult ? 7 * 60 : 9 * 60;
    const nights = WEEK.map((day) => ({ day, min: sleepMinutes(blocks, mode, m.id, day) })).filter((n) => n.min < need);
    for (const [k, days] of group(nights, (n) => String(n.min), (n) => n.day))
      out.push({ level: m.adult ? "aviso" : "conflicto", title: `${m.name} duerme menos de ${need / 60} horas`, detail: `${k === "0" ? "No hay sueño registrado" : `Solo ${span(+k)}`} en la noche de ${list(days)}. ${m.adult ? "Protejan más tiempo de descanso." : "A los 13 años se recomiendan entre 9 y 10 horas."}` });
  }
  for (const m of minors) {
    const early = WEEK.filter((day) => busy(blocks, mode, m.id, day).some((b) => b.kind === "clases" && b.from < 6 * 60));
    if (early.length) {
      const first = Math.min(...early.flatMap((day) => busy(blocks, mode, m.id, day).filter((b) => b.kind === "clases").map((b) => b.from)));
      const wake = first - 45;
      out.push({ level: "aviso", title: `Entrar a las ${clock(fromMin(first))} obliga a ${m.name} a dormirse muy temprano`,
        detail: `Con 45 minutos para alistarse debe levantarse a las ${clock(fromMin(wake))}. Para dormir 9 horas necesita acostarse a las ${clock(fromMin(wake - 540))}, y para 10 horas, a las ${clock(fromMin(wake - 600))}. Confirmen si esa es la hora de entrada o la de levantarse, y cuánto dura el traslado: si entra más tarde, gana sueño y tiempo en familia.` });
    }
    // 4. Carga después de clases.
    const heavy = WEEK.map((day) => {
      const end = Math.max(0, ...busy(blocks, mode, m.id, day).filter((b) => b.kind === "clases").map((b) => b.to));
      return { day, min: end ? series.filter((s) => s.members.includes(m.id) && s.days.includes(day) && CATEGORIES[s.cat].counts && toMin(s.start) >= end).reduce((t, s) => t + s.dur, 0) : 0 };
    }).filter((x) => x.min > 150);
    for (const [k, days] of group(heavy, (h) => String(h.min), (h) => h.day))
      out.push({ level: "aviso", title: `${m.name} tiene mucha carga después de clases`, detail: `${span(+k)} de obligaciones (${list(days)}). Procuren no pasar de dos horas y media.` });
    // 5. Ratos sin un adulto disponible.
    const alone: { k: string; day: number }[] = [];
    for (const day of WEEK) {
      const cuts = [...new Set([0, 1440, ...config.members.flatMap((x) => busy(blocks, mode, x.id, day).flatMap((b) => [b.from, b.to]))])].sort((a, b) => a - b);
      let start = -1;
      for (let i = 0; i < cuts.length - 1; i++) {
        const at = cuts[i], on = (id: string, sleepToo: boolean) => busy(blocks, mode, id, day).some((b) => b.from <= at && at < b.to && (sleepToo || b.kind !== "sueno"));
        const lone = !on(m.id, true) && adults.length > 0 && adults.every((a) => on(a.id, false));
        if (lone && start < 0) start = at;
        if (start >= 0 && (!lone || i === cuts.length - 2)) { const end = lone ? cuts[i + 1] : at; if (end - start >= 30) alone.push({ k: `${clock(fromMin(start))} a ${clock(fromMin(end))}`, day }); start = -1; }
      }
    }
    for (const [k, days] of group(alone, (a) => a.k, (a) => a.day))
      out.push({ level: "confirmar", title: `¿Quién acompaña a ${m.name}?`, detail: `De ${k} (${list(days)}) los adultos figuran trabajando y ${m.name} está en casa. Definan un acompañante o un contacto cercano.` });
  }

  // 6. Reparto del hogar entre adultos.
  const load = adults.map((a) => ({ a, min: houseMinutes(series, a.id) })), total = load.reduce((t, l) => t + l.min, 0);
  for (const l of load) if (adults.length > 1 && total > 0 && l.min / total > 0.6)
    out.push({ level: "aviso", title: `${l.a.name} tiene la mayor parte del hogar`, detail: `${Math.round((100 * l.min) / total)} % del tiempo de los adultos. Pasen algunas tareas a la otra persona.` });

  // 7. Datos sin confirmar.
  for (const b of blocks) if (!b.confirmed && b.modes.includes(mode))
    out.push({ level: "confirmar", title: `${name(b.member)}: ${b.label || KINDS[b.kind]}`, detail: `${clock(b.start)} a ${clock(b.end)} (${list(b.days)}) es una propuesta. Ajústala en Horarios fijos y márcala como confirmada.` });
  return out;
}

export const houseMinutes = (rows: Series[], member: string) => rows.filter((s) => s.cat === "hogar" && s.members.includes(member)).reduce((t, s) => t + (s.dur * s.days.length) / s.members.length, 0);
