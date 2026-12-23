import { CATEGORIES, KINDS } from "../domain/catalog";
import { DAY_SHORT, WEEK, addDays, clock, fromMin, longDate, parse, span, toMin, weekDates, weekday } from "../domain/dates";
import { activeSeries, busy, sleepMinutes } from "../domain/review";
import { counts, expand, modeOn } from "../domain/schedule";
import { ofMember, progress, summarize } from "../domain/summary";
import type { Category } from "../domain/types";
import { ActivityCard } from "../ui/activity-card";
import { Bar, Cat, Icon, WeekNav } from "../ui/bits";
import { useData, useNav, useStore } from "../ui/context";
import { setStatus } from "../domain/actions";

const HABITS: Category[] = ["estudio", "terapia", "lectura"];
export const dayList = (days: number[]) => (days.length === 7 ? "Todos los días" : WEEK.filter((d) => days.includes(d)).map((d) => DAY_SHORT[d]).join(", "));

export function MemberScreen({ id }: { id: string }) {
  const { data, config } = useData(), { week, day, setDay, open, go } = useNav(), store = useStore();
  const m = config.members.find((x) => x.id === id)!;
  const dates = weekDates(week), date = dates.includes(day) ? day : dates[0], mode = modeOn(config, date), blocks = Object.values(data.blocks);
  const rows = ofMember(expand(data, week, addDays(week, 6)), id), p = progress(rows), info = summarize(data, week, [id]).members[0];
  const fixed = busy(blocks, mode, id, weekday(date));
  const line = [...rows.filter((o) => o.date === date).map((o) => ({ at: toMin(o.start), o, b: null })), ...fixed.map((b) => ({ at: b.from, o: null, b }))].sort((a, b) => a.at - b.at);
  const habits = HABITS.filter((c) => rows.some((o) => o.cat === c));
  const plan = activeSeries(data, mode, date).filter((s) => s.members.includes(id) && counts(s));
  const titles = [...new Set(plan.map((s) => s.title))];
  return (
    <>
      <section className={`phead m-${m.color}`}><div className="wrap"><div><h1>{m.name}</h1><p>{p.done} de {p.total} tareas de la semana · {p.pct} %</p><Bar pct={p.pct} color={m.color} label={`Avance de ${m.name}`} /></div>
        <dl><div><dt>Sueño esta noche</dt><dd>{span(sleepMinutes(blocks, mode, id, weekday(date)))}</dd></div><div><dt>Descanso y tiempo propio</dt><dd>{span(info.rest.planned)} en la semana</dd></div><div><dt>Tiempo en familia</dt><dd>{span(info.family.planned)} en la semana</dd></div></dl></div></section>
      <div className="wrap page">
        <div className="head"><WeekNav /><button className="btn main" onClick={() => open({ type: "actividad", date, member: id })}><Icon name="mas" />Agregar actividad</button></div>
        <div className="daytabs always" role="group" aria-label="Día">{dates.map((x) => <button key={x} aria-pressed={x === date} onClick={() => setDay(x)}><span>{DAY_SHORT[weekday(x)]}</span><strong>{parse(x).getDate()}</strong></button>)}</div>
        <div className="cols2">
          <section><h2>{longDate(date)}</h2><ul className="acts line">{line.map((l, i) => l.o ? <ActivityCard key={l.o.id} o={l.o} who={l.o.members.length > 1} /> : <li key={i} className="fixed"><strong>{l.b!.label || KINDS[l.b!.kind]}</strong><span>{l.b!.from === 0 ? `Hasta las ${clock(fromMin(l.b!.to))}` : l.b!.to === 1440 ? `Desde las ${clock(fromMin(l.b!.from))}` : `${clock(fromMin(l.b!.from))} a ${clock(fromMin(l.b!.to))}`}</span></li>)}</ul></section>
          <div>
            {habits.length > 0 && <section><h2>Rutina de la semana</h2><div className="habits">{habits.map((c) => <div key={c}><Cat cat={c} /><div>{dates.map((x) => { const o = rows.find((r) => r.cat === c && r.date === x); return o ? <button key={x} aria-pressed={o.status === "hecha"} className={o.status} aria-label={`${CATEGORIES[c].name}, ${longDate(x)}${o.status === "incumplida" ? ", no se cumplió" : ""}`} onClick={() => void store.commit(setStatus(o, o.status === "hecha" ? "pendiente" : "hecha"), o.status === "hecha" ? "Volvió a pendiente" : `Cumplida: ${o.title}`)}>{DAY_SHORT[weekday(x)][0]}</button> : <i key={x} aria-hidden="true">–</i>; })}</div></div>)}</div><p className="meta">Un día sin marcar no es una falta: sirve para conversar qué ajustar.</p></section>}
            <section><h2>Responsabilidades habituales</h2>{titles.length ? <ul className="plain">{titles.map((t) => { const s = plan.filter((x) => x.title === t); return <li key={t}><strong>{t}</strong><span>{s.map((x) => `${dayList(x.days)}, ${clock(x.start)} (${span(x.dur)})`).join(" · ")}</span></li>; })}</ul> : <p className="empty">Sin responsabilidades en esta época.</p>}</section>
            <section><h2>Horarios fijos</h2><ul className="plain">{blocks.filter((b) => b.member === id && b.modes.includes(mode)).map((b) => <li key={b.id}><strong>{b.label || KINDS[b.kind]}</strong><span>{dayList(b.days)}, {clock(b.start)} a {clock(b.end)}{b.confirmed ? "" : " · por confirmar"}</span></li>)}</ul><button className="btn" onClick={() => go("ajustes")}>Cambiar horarios</button></section>
          </div>
        </div>
      </div>
    </>
  );
}
