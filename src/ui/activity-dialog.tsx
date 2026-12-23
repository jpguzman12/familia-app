import { useState, type FormEvent } from "react";
import { create, duplicate, editFollowing, editOnce, removeFollowing, removeOnce, setComment, setStatus, type Draft } from "../domain/actions";
import { CATEGORIES, CATEGORY_IDS, MODES, STATUS } from "../domain/catalog";
import { DAY_SHORT, WEEK, clock, fromMin, isDate, isTime, longDate, monday, stamp, today, weekday } from "../domain/dates";
import { clashes, commonWindows } from "../domain/review";
import { expand, modeOn } from "../domain/schedule";
import type { Data, Mode, Occurrence, Op, Status } from "../domain/types";
import { validateDraft, type Errors } from "../domain/validate";
import { Field, Modal, Picks, Seg } from "./bits";
import { useData, useNav, useStore } from "./context";

export function ActivityDialog({ occ, date, member }: { occ?: Occurrence; date?: string; member?: string }) {
  const { data, config } = useData(), store = useStore(), { open } = useNav();
  const series = occ && data.series[occ.seriesId];
  const day0 = occ?.date ?? date ?? today();
  const [d, setD] = useState<Draft>(() => occ
    ? { title: occ.title, cat: occ.cat, members: occ.members, start: occ.start, dur: occ.dur, notes: occ.notes, date: occ.date, repeat: occ.recurring, modes: series?.modes ?? [], days: series?.days ?? [] }
    : { title: "", cat: "hogar", members: member ? [member] : [], start: "16:00", dur: 30, notes: "", date: day0, repeat: false, modes: [modeOn(config, day0)], days: [weekday(day0)] });
  const [scope, setScope] = useState<"una" | "siguientes">("una");
  const [errors, setErrors] = useState<Errors>({});
  const [status, setSt] = useState<Status>(occ?.status ?? "pendiente");
  const [weeks, setWeeks] = useState(1);
  const set = (p: Partial<Draft>) => { setD((x) => ({ ...x, ...p })); setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in p)))); };
  const [comment, setText] = useState(occ?.comment ?? ""), [savedText, setSavedText] = useState(occ?.comment ?? "");
  /** Guarda lo escrito si cambió: cerrar la ventana nunca lo pierde. */
  const saveComment = () => { if (occ && comment.trim() !== savedText) { void store.commit(setComment(occ, comment), "Quedó escrito"); setSavedText(comment.trim()); } };
  const close = () => { saveComment(); open(null); };
  /** Datos y resultado al momento de guardar, no los de cuando se abrió la ventana. */
  const finish = (make: (d: Data, o: Occurrence) => Op[], text: string) => {
    saveComment();
    const now = store.get().data, m = occ && now.weeks[monday(occ.origDate)]?.marks?.[occ.id];
    void store.commit(make(now, { ...occ!, status, doneAt: m?.at ?? null, comment: comment.trim() }), text);
    open(null);
  };
  const single = !!occ?.recurring && scope === "una";
  const draft: Draft = single ? { ...d, repeat: false } : d;

  function save(e: FormEvent) {
    e.preventDefault();
    const found = validateDraft(draft);
    setErrors(found);
    if (Object.keys(found).length) return;
    if (!occ) finish(() => create(draft), "Actividad agregada");
    else if (single) finish((n, o) => editOnce(n, o, draft), "Cambio guardado solo para este día");
    else finish((n, o) => o.recurring ? editFollowing(n, o, draft) : draft.repeat ? [...removeOnce(o), ...create(draft)] : editOnce(n, o, draft), "Cambios guardados");
  }

  // Disponibilidad: se revisa persona por persona y solo se avisa; la familia decide.
  const ok = isDate(d.date) && isTime(d.start) && d.members.length > 0 && d.dur > 0;
  const names = (id: string) => config.members.find((m) => m.id === id)?.name ?? id;
  const mode: Mode = ok ? modeOn(config, d.date) : "vacaciones", blocks = Object.values(data.blocks);
  const checkDays = draft.repeat ? d.days : ok ? [weekday(d.date)] : [];
  const checkModes = draft.repeat ? d.modes : [mode];
  const busy = ok ? [...new Set(checkModes.flatMap((m) => checkDays.flatMap((day) => clashes(d, day, m, blocks).map((c) => `${names(c.member)}: ${c.with}${draft.repeat ? `, ${DAY_SHORT[c.day].toLowerCase()}` : ""}`))))] : [];
  const crossed = ok && !draft.repeat ? expand(data, d.date, d.date).filter((o) => o.id !== occ?.id && o.members.some((m) => d.members.includes(m)) && o.start < fromMin(Math.min(1439, +d.start.slice(0, 2) * 60 + +d.start.slice(3) + d.dur)) && d.start < fromMin(+o.start.slice(0, 2) * 60 + +o.start.slice(3) + o.dur)) : [];
  const free = ok && !draft.repeat ? commonWindows(blocks, mode, weekday(d.date), d.members, Math.max(15, d.dur)) : [];

  return (
    <Modal title={occ ? "Detalle de la actividad" : "Nueva actividad"} onClose={close}>
      {occ && (
        <section className="statebox">
          <h3>¿Cómo salió?</h3>
          <Seg label="Estado" value={status} options={Object.entries(STATUS) as [Status, string][]} onChange={(v) => { setSt(v); void store.commit(setStatus(occ, v), `Estado: ${STATUS[v]}`); }} />
          {occ.doneAt && status === occ.status && <p className="meta">{STATUS[status]}. Registrado el {stamp(occ.doneAt)}</p>}
          <Field label="Escribe qué pasó (opcional)" hint={status === "incumplida" ? "Qué lo impidió y cómo lo resolverán. Hablen del hecho, no de la persona." : ""}><textarea id="f-comment" rows={3} maxLength={500} value={comment} placeholder={status === "incumplida" ? "Ejemplo: llegué tarde. La hago mañana a las 5." : "Ejemplo: la hicimos entre los dos."} onChange={(e) => setText(e.target.value)} /></Field>
          <div className="actions"><button type="button" className="btn main" onClick={close}>Listo</button></div>
        </section>
      )}
      {occ && <h3 className="cut">Cambiar la actividad</h3>}
      <form onSubmit={save} noValidate>
        {occ?.recurring && <><p className="lbl">¿Qué quieres cambiar?</p><Seg label="Alcance del cambio" value={scope} options={[["una", "Solo este día"], ["siguientes", "Este y los siguientes"]]} onChange={(v) => { setScope(v); set({ date: occ.date }); }} /></>}
        <Field label="Actividad" error={errors.title}><input id="f-title" value={d.title} maxLength={90} onChange={(e) => set({ title: e.target.value })} /></Field>
        <Field label="Tipo"><select id="f-cat" value={d.cat} onChange={(e) => set({ cat: e.target.value as Draft["cat"] })}>{CATEGORY_IDS.map((c) => <option key={c} value={c}>{CATEGORIES[c].name}</option>)}</select></Field>
        <Picks legend="Responsables o participantes" value={d.members} options={config.members.map((m) => [m.id, m.name] as const)} onChange={(members) => set({ members })} error={errors.members} />
        {!occ?.recurring && <label className="switch"><input id="f-repeat" type="checkbox" checked={d.repeat} onChange={(e) => set({ repeat: e.target.checked, modes: d.modes.length ? d.modes : [mode], days: d.days.length ? d.days : [weekday(d.date)] })} /><span>Repetir cada semana</span></label>}
        <div className="row">
          {(!occ?.recurring || single) && <Field label={draft.repeat ? "Desde" : "Fecha"} error={errors.date}><input id="f-date" type="date" value={d.date} onChange={(e) => set({ date: e.target.value })} /></Field>}
          <Field label="Hora" error={errors.start}><input id="f-start" type="time" value={d.start} onChange={(e) => set({ start: e.target.value })} /></Field>
          <Field label="Duración (min)" error={errors.dur}><input id="f-dur" type="number" inputMode="numeric" min={5} max={720} step={5} value={d.dur || ""} onChange={(e) => set({ dur: Math.round(Number(e.target.value)) })} /></Field>
        </div>
        {draft.repeat && <>
          <Picks legend="Días" value={d.days} options={WEEK.map((x) => [x, DAY_SHORT[x]] as const)} onChange={(days) => set({ days })} error={errors.days} />
          <Picks legend="¿En qué época?" value={d.modes} options={Object.entries(MODES) as [Mode, string][]} onChange={(modes) => set({ modes })} error={errors.modes} />
        </>}
        <Field label="Notas"><textarea id="f-notes" rows={2} maxLength={400} value={d.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
        {(busy.length > 0 || crossed.length > 0) && <div className="warn" role="status"><strong>Revisa la disponibilidad</strong><ul>{busy.slice(0, 5).map((b) => <li key={b}>{b}</li>)}{busy.length > 5 && <li>y {busy.length - 5} cruces más</li>}{crossed.map((o) => <li key={o.id}>Se cruza con "{o.title}", a las {clock(o.start)}</li>)}</ul><p>Puedes guardarla de todas formas.</p></div>}
        {ok && !draft.repeat && <div className="free"><p>{d.members.length > 1 ? "Ratos en que coinciden" : "Ratos disponibles"} el {longDate(d.date).toLowerCase()}, según los horarios guardados:</p>
          {free.length ? <div className="chips">{free.map((w) => <button type="button" key={w.from} onClick={() => set({ start: fromMin(w.from) })}>{clock(fromMin(w.from))} a {clock(fromMin(w.to))}</button>)}</div> : <p><strong>No hay un rato en común de esa duración.</strong> Prueba con otro día, menos tiempo o menos personas.</p>}</div>}
        <div className="actions"><button className="btn main" type="submit">{occ ? "Guardar cambios" : "Agregar actividad"}</button><button className="btn" type="button" onClick={close}>Cancelar</button></div>
      </form>
      {occ && <section className="more">
        <div className="row end"><Field label="Duplicar en las próximas"><select id="f-weeks" value={weeks} onChange={(e) => setWeeks(+e.target.value)}>{[1, 2, 3, 4, 6, 8].map((n) => <option key={n} value={n}>{n === 1 ? "1 semana" : `${n} semanas`}</option>)}</select></Field>
          <button className="btn" onClick={() => finish((_, o) => duplicate(o, weeks), "Actividad duplicada")}>Duplicar</button></div>
        <div className="actions"><button className="btn bad" onClick={() => finish((_, o) => removeOnce(o), "Actividad eliminada")}>{occ.recurring ? "Eliminar solo este día" : "Eliminar"}</button>
          {occ.recurring && <button className="btn bad" onClick={() => finish((n, o) => removeFollowing(n, o), "Se eliminó desde este día")}>Eliminar este y los siguientes</button>}</div>
      </section>}
    </Modal>
  );
}
