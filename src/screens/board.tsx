import { useState } from "react";
import { CATEGORIES, CATEGORY_IDS, STATUS } from "../domain/catalog";
import { DAY_NAMES, DAY_SHORT, addDays, parse, today, weekDates, weekday } from "../domain/dates";
import { counts, expand } from "../domain/schedule";
import { ofMember, progress } from "../domain/summary";
import type { Category, Status } from "../domain/types";
import { ActivityCard } from "../ui/activity-card";
import { Bar, Icon, WeekNav } from "../ui/bits";
import { useData, useNav } from "../ui/context";

export function Board() {
  const { data, config } = useData(), { week, day, setDay, open } = useNav();
  const [who, setWho] = useState(""), [cat, setCat] = useState<Category | "">(""), [st, setSt] = useState<Status | "">("");
  const [scope, setScope] = useState<"tareas" | "todo">("todo");
  const rows = expand(data, week, addDays(week, 6));
  const mine = who ? ofMember(rows, who) : rows, p = progress(mine);
  const shown = mine.filter((o) => (!cat || o.cat === cat) && (!st || o.status === st) && (scope === "todo" || counts(o)) && (cat === "comida" || o.cat !== "comida"));
  const dates = weekDates(week), active = dates.includes(day) ? day : dates[0];
  return (
    <div className="wrap page">
      <div className="head"><h1>Tablero de tareas</h1><button className="btn main" onClick={() => open({ type: "actividad", date: active, member: who || undefined })}><Icon name="mas" />Agregar actividad</button></div>
      <WeekNav />
      <div className="filters">
        <div className="seg" role="group" aria-label="Filtrar por integrante"><button aria-pressed={!who} onClick={() => setWho("")}>Todos</button>{config.members.map((m) => <button key={m.id} aria-pressed={who === m.id} onClick={() => setWho(m.id)}>{m.name}</button>)}</div>
        <label>Tipo<select id="b-cat" value={cat} onChange={(e) => setCat(e.target.value as Category)}><option value="">Todos los tipos</option>{CATEGORY_IDS.map((c) => <option key={c} value={c}>{CATEGORIES[c].name}</option>)}</select></label>
        <label>Estado<select id="b-st" value={st} onChange={(e) => setSt(e.target.value as Status)}><option value="">Todos</option><option value="pendiente">Pendientes</option><option value="proceso">{STATUS.proceso}</option><option value="hecha">Cumplidas</option><option value="incumplida">No cumplidas</option></select></label>
        <label>Mostrar<select id="b-scope" value={scope} onChange={(e) => setScope(e.target.value as "tareas")}><option value="todo">Tareas y descanso</option><option value="tareas">Solo tareas</option></select></label>
      </div>
      <div className="progressline"><Bar pct={p.pct} label="Cumplimiento" color={config.members.find((m) => m.id === who)?.color} /><p><strong>{p.pct} %</strong> · {p.done} cumplidas, {p.missed} no cumplidas, {p.pending} pendientes</p>
        <p className="meta">Pendientes de la semana: {config.members.map((m) => { const q = progress(ofMember(rows, m.id)); return `${m.name} ${q.pending}`; }).join(" · ")}. Descanso y familia no se califican.</p></div>
      <div className="daytabs" role="group" aria-label="Día">{dates.map((x) => <button key={x} aria-pressed={x === active} className={x === today() ? "now" : ""} onClick={() => setDay(x)}><span>{DAY_SHORT[weekday(x)]}</span><strong>{parse(x).getDate()}</strong></button>)}</div>
      <div className="board">{dates.map((x) => {
        const list = shown.filter((o) => o.date === x), rest = config.restDays.includes(weekday(x));
        return <section key={x} className={`${x === active ? "active" : ""} ${x === today() ? "now" : ""} ${rest ? "rest" : ""}`}>
          <h2>{DAY_NAMES[weekday(x)]} {parse(x).getDate()}</h2>{rest && <p className="restnote">Día de descanso y familia</p>}
          {list.length ? <ul className="acts">{list.map((o) => <ActivityCard key={o.id} o={o} />)}</ul> : <p className="empty">{who || cat || st || scope === "tareas" ? "Nada con estos filtros." : "Sin actividades."}</p>}
        </section>;
      })}</div>
    </div>
  );
}
