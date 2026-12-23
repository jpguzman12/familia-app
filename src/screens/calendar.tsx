import { useState } from "react";
import { DAY_SHORT, MONTHS, WEEK, addDays, iso, longDate, monday, parse, today, weekDates, weekday } from "../domain/dates";
import { busy } from "../domain/review";
import { expand, modeOn } from "../domain/schedule";
import { ofMember, progress } from "../domain/summary";
import { Icon, Seg, WeekNav } from "../ui/bits";
import { useData, useNav } from "../ui/context";
import { TimeGrid, type Column } from "../ui/time-grid";
import { dayKinds } from "./home";

const LEGEND = [["hogar", "Hogar"], ["estudio", "Estudio, lectura y orden"], ["terapia", "Terapia"], ["descanso", "Descanso y recreación"], ["familia", "Familia"], ["comida", "Comidas"]] as const;
type View = "dia" | "semana" | "mes";
export function Calendar() {
  const { data, config } = useData(), { week, day, setDay, open } = useNav();
  const [view, setView] = useState<View>("dia"), [who, setWho] = useState("");
  const members = who ? config.members.filter((m) => m.id === who) : config.members;
  const blocks = Object.values(data.blocks);
  const column = (date: string): Column => {
    const rows = expand(data, date, date);
    return { key: date, head: `${DAY_SHORT[weekday(date)]} ${parse(date).getDate()}`, sub: dayKinds(data, config, date).join(" y ") || "Libre", now: date === today(), rest: config.restDays.includes(weekday(date)),
      lanes: members.map((m) => ({ key: m.id, member: m, items: ofMember(rows, m.id), blocks: busy(blocks, modeOn(config, date), m.id, weekday(date)) })) };
  };
  const move = (n: number) => { if (view === "mes") { const d = parse(day); setDay(iso(new Date(d.getFullYear(), d.getMonth() + n, 1))); } else setDay(addDays(day, n)); };
  return (
    <div className="wrap page">
      <div className="head"><h1>Calendario</h1><button className="btn main" onClick={() => open({ type: "actividad", date: day, member: who || undefined })}><Icon name="mas" />Agregar actividad</button></div>
      <div className="filters">
        <Seg<View> label="Vista" value={view} options={[["dia", "Día"], ["semana", "Semana"], ["mes", "Mes"]]} onChange={setView} />
        <div className="seg" role="group" aria-label="Integrante"><button aria-pressed={!who} onClick={() => setWho("")}>Toda la familia</button>{config.members.map((m) => <button key={m.id} aria-pressed={who === m.id} onClick={() => setWho(m.id)}>{m.name}</button>)}</div>
      </div>
      {view === "semana" ? <WeekNav /> : <div className="weeknav"><button className="round" aria-label="Anterior" onClick={() => move(-1)}><Icon name="izq" /></button><strong>{view === "dia" ? longDate(day) : `${MONTHS[parse(day).getMonth()]} de ${parse(day).getFullYear()}`}</strong><button className="round" aria-label="Siguiente" onClick={() => move(1)}><Icon name="der" /></button>{day !== today() && <button className="btn small" onClick={() => setDay(today())}>Hoy</button>}
        {view === "dia" && <label className="jump">Ir a<input id="c-date" type="date" value={day} onChange={(e) => e.target.value && setDay(e.target.value)} /></label>}</div>}
      {view === "dia" && <TimeGrid columns={[column(day)]} minWidth={0} />}
      {view === "semana" && <TimeGrid columns={weekDates(week).map(column)} minWidth={who ? 760 : 1120} />}
      {view === "mes" && <Month day={day} who={who} pick={(d) => { setDay(d); setView("dia"); }} />}
      {view !== "mes" && <ul className="legend">{LEGEND.map(([c, t]) => <li key={c}><i className={`ev c-${c}`} />{t}</li>)}<li><i className="blk" />Trabajo, clases y sueño</li></ul>}
      <p className="meta">Las franjas grises son trabajo, clases y sueño, según lo guardado en Configuración. Toca una actividad para verla o cambiarla.</p>
    </div>
  );
}
function Month({ day, who, pick }: { day: string; who: string; pick(d: string): void }) {
  const { data, config } = useData(), d = parse(day), first = iso(new Date(d.getFullYear(), d.getMonth(), 1)), start = monday(first);
  const last = iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)), end = addDays(monday(last), 6);
  const rows = expand(data, start, end), days: string[] = [];
  for (let x = start; x <= end; x = addDays(x, 1)) days.push(x);
  return <div className="month">{WEEK.map((w) => <b key={w}>{DAY_SHORT[w]}</b>)}{days.map((x) => {
    const r = rows.filter((o) => o.date === x), p = progress(who ? ofMember(r, who) : r), once = r.filter((o) => !o.recurring && (!who || o.members.includes(who)));
    return <button key={x} className={`${x.slice(0, 7) !== day.slice(0, 7) ? "out" : ""} ${x === today() ? "now" : ""} ${config.restDays.includes(weekday(x)) ? "rest" : ""}`} aria-label={`${longDate(x)}: ${dayKinds(data, config, x).join(" y ") || "libre"}, ${p.done} de ${p.total} tareas`} onClick={() => pick(x)}>
      <strong>{parse(x).getDate()}</strong><span className="kinds">{dayKinds(data, config, x).join(" y ")}</span>{p.total > 0 && <span>{p.done}/{p.total}</span>}{once.slice(0, 2).map((o) => <em key={o.id}>{o.title}</em>)}</button>;
  })}</div>;
}
