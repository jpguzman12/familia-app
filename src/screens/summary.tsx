import { useEffect, useState } from "react";
import { addDays, clock, longDate, monday, span, today, weekDates, weekLabel } from "../domain/dates";
import { calendarPdf, summaryPdf } from "../export/pdf";
import { saveFile } from "../export/file";
import { CATEGORIES, STATUS } from "../domain/catalog";
import { history, progress, summarize } from "../domain/summary";
import { expand } from "../domain/schedule";
import { Bar, WeekNav, Who } from "../ui/bits";
import { useData, useNav, useStore } from "../ui/context";

export function Summary() {
  const { data, config } = useData(), { week, setWeek, open } = useNav(), store = useStore();
  const s = summarize(data, week, config.members.map((m) => m.id)), house = s.members.reduce((t, m) => t + m.house, 0), weeks = history(data);
  const name = (id: string) => config.members.find((m) => m.id === id)!;
  const pdf = (kind: string, make: () => Blob) => void (async () => { try { await saveFile(`${kind}-${week}.pdf`, make()); store.say("PDF listo"); } catch (e) { console.error(e); store.say("No se descargó el PDF. Si lo cancelaste, puedes intentarlo de nuevo.", true); } })();
  return (
    <div className="wrap page">
      <div className="head"><h1>Resumen semanal</h1><div className="actions"><button className="btn main" onClick={() => pdf("resumen", () => summaryPdf(data, config, week))}>Resumen en PDF</button><button className="btn" onClick={() => pdf("calendario", () => calendarPdf(data, config, week))}>Calendario en PDF</button></div></div>
      <WeekNav />
      <dl className="stats"><div><dt>Programadas</dt><dd>{s.all.total}</dd></div><div><dt>Cumplidas</dt><dd>{s.all.done}</dd></div><div><dt>No cumplidas</dt><dd>{s.all.missed}</dd></div><div><dt>Sin marcar</dt><dd>{s.pending}</dd></div><div><dt>Avance</dt><dd>{s.all.pct} %</dd></div></dl>
      <div className="cols2">
        <section><h2>Cómo va cada uno</h2><p className="meta">Cada persona tiene tareas distintas: esto no es una competencia.</p>{s.members.map((m) => <div key={m.id} className="mrow"><p><strong>{name(m.id).name}</strong><span>{m.done} de {m.total} · {m.pct} %</span></p><Bar pct={m.pct} color={name(m.id).color} label={`Avance de ${name(m.id).name}`} /></div>)}</section>
        <section><h2>Reparto del hogar</h2><p className="meta">Tiempo programado en tareas domésticas.</p>{house > 0 ? <><div className="split">{s.members.filter((m) => m.house > 0).map((m) => <i key={m.id} className={`m-${name(m.id).color}`} style={{ width: `${(100 * m.house) / house}%` }} />)}</div><ul className="plain">{s.members.map((m) => <li key={m.id}><strong>{name(m.id).name}</strong><span>{span(Math.round(m.house))} · {Math.round((100 * m.house) / house)} %</span></li>)}</ul></> : <p className="empty">Sin tareas del hogar esta semana.</p>}</section>
        <section><h2>Descanso y familia</h2><p className="meta">Tiempo reservado, y cuánto marcaron como disfrutado.</p><ul className="plain">{s.members.map((m) => <li key={m.id}><strong>{name(m.id).name}</strong><span>Descanso: {span(m.rest.planned)} ({span(m.rest.done)} disfrutados)</span><span>Familia: {span(m.family.planned)} ({span(m.family.done)} disfrutados)</span></li>)}</ul></section>
        <section><h2>Lo que se cumplió</h2>{s.achieved.length ? <ul className="plain">{s.achieved.map((g) => <li key={g.title}><strong>{g.title}</strong><Who ids={g.members} /></li>)}</ul> : <p className="empty">Aquí aparecerán las tareas que se cumplieron todas las veces.</p>}</section>
        <section><h2>Lo que podemos mejorar</h2>{s.improve.length ? <ul className="plain">{s.improve.map((g) => <li key={g.title}><strong>{g.title}</strong><span>{g.done} de {g.due} veces</span><Who ids={g.members} /></li>)}</ul> : <p className="empty">Nada pendiente de días anteriores.</p>}</section>
        <Note key={week} week={week} saved={data.weeks[week]?.note ?? ""} />
      </div>
      <section><h2>Registro de la semana</h2><p className="meta">Lo que marcaron y escribieron. Toca una actividad para corregirla, también en semanas anteriores.</p>
        {s.log.length ? weekDates(week).filter((d) => s.log.some((o) => o.date === d)).map((d) => <div key={d} className="logday"><h3>{longDate(d)}</h3><ul className="plain">{s.log.filter((o) => o.date === d).map((o) => <li key={o.id}><div className="logrow"><button className="title" onClick={() => open({ type: "actividad", occ: o })}>{o.title}</button><b className={`res ${o.status}`}>{STATUS[o.status]}</b></div><p className="tags"><Who ids={o.members} /><span className="meta">{clock(o.start)} · {CATEGORIES[o.cat].name}</span></p>{o.comment && <p className="comment">{o.comment}</p>}</li>)}</ul></div>) : <p className="empty">Todavía no hay nada registrado en esta semana.</p>}</section>
      <section><h2>Historial por semanas</h2><ul className="hist">{weeks.map((w) => { const p = progress(expand(data, w, addDays(w, 6))); return <li key={w}><button aria-current={w === week || undefined} onClick={() => setWeek(w)}><span>{weekLabel(w)}{w === monday(today()) ? " (actual)" : ""}<small>{p.done} cumplidas · {p.missed} no cumplidas · {p.pending} sin marcar</small></span><Bar pct={p.pct} label={`Avance del ${weekLabel(w)}`} /><strong>{p.pct} %</strong></button></li>; })}</ul>{weeks.length < 2 && <p className="meta">Al terminar esta semana quedará guardada aquí. Las tareas que se repiten volverán a empezar como pendientes.</p>}</section>
    </div>
  );
}
function Note({ week, saved }: { week: string; saved: string }) {
  const store = useStore(), [text, setText] = useState(saved), [base, setBase] = useState(saved);
  useEffect(() => { if (saved !== base) { setBase(saved); setText((t) => (t === base ? saved : t)); } }, [saved, base]);
  return <section><h2>Notas de la familia</h2><p className="meta">Qué funcionó, qué ajustamos y qué es lo prioritario para la próxima semana.</p><textarea id="w-note" aria-label="Notas de la semana" rows={5} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} /><button className="btn" disabled={text === saved} onClick={() => void store.commit([{ type: "merge", col: "weeks", id: week, data: { note: text } }], "Nota guardada")}>Guardar nota</button></section>;
}
