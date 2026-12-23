import { setMode } from "../domain/actions";
import { MODES } from "../domain/catalog";
import { DAY_SHORT, MONTHS, addDays, clock, longDate, monday, parse, today, weekDates, weekday } from "../domain/dates";
import { busy } from "../domain/review";
import { expand, modeEntryOn, modeOn } from "../domain/schedule";
import { ofMember, progress } from "../domain/summary";
import type { Config, Data, Mode } from "../domain/types";
import { ActivityCard } from "../ui/activity-card";
import { Bar, Icon, Seg, WeekNav } from "../ui/bits";
import { useData, useNav, useStore } from "../ui/context";

/** Qué tipo de día es, según los horarios guardados. */
export function dayKinds(data: Data, config: Config, date: string) {
  if (config.restDays.includes(weekday(date))) return ["Descanso en familia"];
  const kinds = config.members.flatMap((m) => busy(Object.values(data.blocks), modeOn(config, date), m.id, weekday(date)).map((b) => b.kind));
  return [kinds.includes("trabajo") && "Laboral", kinds.includes("clases") && "Escolar"].filter(Boolean) as string[];
}

export function ModeSwitch() {
  const { data, config } = useData(), store = useStore(), entry = modeEntryOn(config, today()), mode = modeOn(config, today());
  const change = (m: Mode | "auto", text: string) => void store.commit(setMode(data, { mode: m }, today()), text);
  return (
    <div className="mode">
      <Seg label="Modalidad" value={mode} options={Object.entries(MODES) as [Mode, string][]} onChange={(m) => m !== mode && change(m, `Desde hoy: ${MODES[m].toLowerCase()}`)} />
      <p>{entry.mode === "auto" ? `Cambia sola según el mes. Vacaciones: ${entry.vacationMonths.map((m) => MONTHS[m - 1].toLowerCase()).join(", ") || "ningún mes"}.` : <>Elegida a mano. <button className="link" onClick={() => change("auto", "La modalidad vuelve a cambiar sola")}>Volver al cambio automático</button></>}</p>
    </div>
  );
}

export function Home() {
  const { data, config } = useData(), { week, go, setDay, open } = useNav(), now = today();
  const rows = expand(data, week, addDays(week, 6)), all = progress(rows), here = week === monday(now);
  const todays = expand(data, now, now).filter((o) => o.cat !== "comida");
  return (
    <>
      <section className="hero"><div className="wrap">
        <div className="hello"><h1>{config.familyName}</h1><p>{longDate(now)}</p><ModeSwitch /></div>
        <div className="score"><WeekNav />
          <p className="big"><strong>{all.done}</strong> de {all.total} tareas cumplidas</p>
          <Bar pct={all.pct} label="Avance de la semana" />
          <p>{all.pct} % de avance · {all.missed > 0 && `${all.missed} no cumplidas · `}{all.pending} pendientes{here ? "" : " en esta semana"}</p>
          <div className="actions"><button className="btn main" onClick={() => go("tablero")}>Abrir el tablero</button><button className="btn" onClick={() => go("acuerdos")}>Acuerdos familiares</button></div>
        </div>
      </div></section>
      <div className="wrap">
        <section className="people" aria-label="Integrantes">{config.members.map((m) => {
          const mine = ofMember(rows, m.id), p = progress(mine), t = clockNow();
          const next = ofMember(todays, m.id).find((o) => o.status !== "hecha" && o.start >= t);
          return <button key={m.id} className={`person m-${m.color}`} onClick={() => go(m.id)}><strong>{m.name}</strong><span>{p.done} de {p.total} tareas</span><Bar pct={p.pct} color={m.color} label={`Avance de ${m.name}`} /><span className="next">{next ? `Sigue: ${next.title}, ${clock(next.start)}` : "Nada más programado para hoy"}</span></button>;
        })}</section>
        <section><h2>Calendario de la semana</h2>
          <div className="scroll"><div className="days">{weekDates(week).map((date) => {
            const r = rows.filter((o) => o.date === date), p = progress(r), kinds = dayKinds(data, config, date);
            return <button key={date} className={`dayc ${date === now ? "now" : ""} ${config.restDays.includes(weekday(date)) ? "rest" : ""}`} onClick={() => { setDay(date); go("calendario"); }}>
              <strong>{DAY_SHORT[weekday(date)]} {parse(date).getDate()}</strong><span>{kinds.join(" y ") || "Libre"}</span>
              <span className="mini">{config.members.map((m) => { const q = progress(ofMember(r, m.id)); return <span key={m.id}>{m.name}<Bar pct={q.pct} color={m.color} label={`${m.name}, ${DAY_SHORT[weekday(date)]}`} /></span>; })}</span>
              <span>{p.total ? `${p.done} de ${p.total} hechas` : "Sin tareas"}</span></button>;
          })}</div></div>
        </section>
        <section><div className="head"><h2>Hoy</h2><button className="btn" onClick={() => open({ type: "actividad", date: now })}><Icon name="mas" />Agregar actividad</button></div>
          <div className="cols3">{config.members.map((m) => { const mine = ofMember(todays, m.id); return <div key={m.id}><h3><span className={`tag m-${m.color}`}>{m.name}</span></h3>{mine.length ? <ul className="acts">{mine.map((o) => <ActivityCard key={o.id} o={o} who={o.members.length > 1} />)}</ul> : <p className="empty">No hay actividades para hoy.</p>}</div>; })}</div>
        </section>
      </div>
    </>
  );
}
const clockNow = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
