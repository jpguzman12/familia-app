import { useState, type FormEvent } from "react";
import { newId } from "../domain/actions";
import { ACTIONS } from "../domain/catalog";
import { addDays, isDate, longDate, today } from "../domain/dates";
import type { Agreement, Incident } from "../domain/types";
import { Field, Icon, Modal, Picks, Who } from "../ui/bits";
import { useData, useStore } from "../ui/context";

export function Agreements() {
  const { data } = useData(), store = useStore();
  const [edit, setEdit] = useState<Agreement | null>(null), [log, setLog] = useState<Incident | null>(null);
  const list = Object.values(data.agreements), logs = Object.values(data.incidents).sort((a, b) => b.date.localeCompare(a.date));
  const blank = (): Incident => ({ id: newId("i"), date: today(), agreement: list[0]?.id ?? "", members: [], what: "", why: "", action: ACTIONS[2], commitment: "", review: addDays(today(), 7), resolved: false });
  return (
    <div className="wrap page">
      <div className="head"><h1>Acuerdos familiares</h1><button className="btn main" onClick={() => setEdit({ id: newId("c"), text: "", members: [], active: true })}><Icon name="mas" />Nuevo acuerdo</button></div>
      <p className="lead">El tiempo en familia y el cariño no se ganan ni se pierden: el domingo familiar se mantiene aunque haya pendientes.</p>
      <ul className="agree">{list.map((a) => <li key={a.id} className={a.active ? "" : "off"}><p>{a.text}</p><Who ids={a.members} />{!a.active && <span className="meta">En pausa</span>}<button className="btn small" aria-label={`Editar: ${a.text}`} onClick={() => setEdit(a)}>Editar</button></li>)}</ul>
      {!list.length && <p className="empty">Todavía no hay acuerdos. Escriban el primero entre todos.</p>}
      <div className="head"><h2>Lo que no salió como esperábamos</h2><button className="btn" onClick={() => setLog(blank())}><Icon name="mas" />Registrar</button></div>
      <p className="meta">Para entender qué pasó y mejorar. La aplicación no aplica consecuencias: las decide la familia, con calma y en proporción.</p>
      {logs.length ? <ul className="logs">{logs.map((i) => <li key={i.id} className={i.resolved ? "done" : ""}>
        <label className="check"><input type="checkbox" checked={i.resolved} aria-label={i.resolved ? "Volver a abrir" : "Marcar como resuelto"} onChange={() => void store.commit([{ type: "set", col: "incidents", id: i.id, data: { ...i, resolved: !i.resolved } }], i.resolved ? "Quedó abierto de nuevo" : "Resuelto")} /><span><Icon name="ok" /></span></label>
        <div><button className="title" onClick={() => setLog(i)}>{i.what}</button><p className="tags"><Who ids={i.members} /><span className="meta">{longDate(i.date)}{data.agreements[i.agreement] ? ` · ${data.agreements[i.agreement].text}` : ""}</span></p>
          {i.why && <p><b>Qué lo impidió:</b> {i.why}</p>}<p><b>Acción de mejora:</b> {i.action}</p>{i.commitment && <p><b>Nuevo compromiso:</b> {i.commitment}</p>}<p className="meta">{i.resolved ? "Resuelto" : `Revisar el ${longDate(i.review).toLowerCase()}`}</p></div></li>)}</ul> : <p className="empty">Nada registrado. Ojalá se quede así un buen rato.</p>}
      {edit && <AgreementForm value={edit} isNew={!data.agreements[edit.id]} close={() => setEdit(null)} />}
      {log && <IncidentForm value={log} isNew={!data.incidents[log.id]} close={() => setLog(null)} />}
    </div>
  );
}
function AgreementForm({ value, isNew, close }: { value: Agreement; isNew: boolean; close(): void }) {
  const { config } = useData(), store = useStore(), [a, setA] = useState(value), [tried, setTried] = useState(false);
  const bad = { text: !a.text.trim() ? "Escribe el acuerdo." : "", members: !a.members.length ? "Elige al menos una persona." : "" };
  const save = (e: FormEvent) => { e.preventDefault(); setTried(true); if (bad.text || bad.members) return; void store.commit([{ type: "set", col: "agreements", id: a.id, data: { ...a, text: a.text.trim() } }], "Acuerdo guardado"); close(); };
  return <Modal title={isNew ? "Nuevo acuerdo" : "Editar acuerdo"} onClose={close}><form onSubmit={save} noValidate>
    <Field label="Acuerdo" error={tried ? bad.text : ""} hint="Mejor en positivo: lo que sí vamos a hacer."><textarea id="g-text" rows={3} maxLength={240} value={a.text} onChange={(e) => setA({ ...a, text: e.target.value })} /></Field>
    <Picks legend="Quiénes se comprometen" value={a.members} options={config.members.map((m) => [m.id, m.name] as const)} onChange={(members) => setA({ ...a, members })} error={tried ? bad.members : ""} />
    <label className="switch"><input id="g-active" type="checkbox" checked={a.active} onChange={(e) => setA({ ...a, active: e.target.checked })} /><span>Acuerdo vigente</span></label>
    <div className="actions"><button className="btn main">Guardar</button>{!isNew && <button type="button" className="btn bad" onClick={() => { void store.commit([{ type: "del", col: "agreements", id: a.id }], "Acuerdo eliminado"); close(); }}>Eliminar</button>}</div></form></Modal>;
}
function IncidentForm({ value, isNew, close }: { value: Incident; isNew: boolean; close(): void }) {
  const { data, config } = useData(), store = useStore(), [i, setI] = useState(value), [tried, setTried] = useState(false);
  const [other, setOther] = useState(!ACTIONS.includes(value.action));
  const set = (p: Partial<Incident>) => setI((x) => ({ ...x, ...p }));
  const bad = { what: !i.what.trim() ? "Cuenta brevemente qué pasó." : "", members: !i.members.length ? "Elige al menos una persona." : "", action: !i.action.trim() ? "Escribe la acción." : "", date: !isDate(i.date) ? "Elige una fecha." : "", review: !isDate(i.review) || i.review < i.date ? "Debe ser igual o posterior." : "" };
  const err = (k: keyof typeof bad) => (tried ? bad[k] : "");
  const save = (e: FormEvent) => { e.preventDefault(); setTried(true); if (Object.values(bad).some(Boolean)) return; void store.commit([{ type: "set", col: "incidents", id: i.id, data: { ...i, what: i.what.trim() } }], "Registro guardado"); close(); };
  return <Modal title={isNew ? "Registrar un acuerdo no cumplido" : "Editar registro"} onClose={close}><form onSubmit={save} noValidate>
    <Field label="Acuerdo"><select id="i-agr" value={i.agreement} onChange={(e) => set({ agreement: e.target.value })}><option value="">Otro</option>{Object.values(data.agreements).map((a) => <option key={a.id} value={a.id}>{a.text}</option>)}</select></Field>
    <Picks legend="A quién corresponde" value={i.members} options={config.members.map((m) => [m.id, m.name] as const)} onChange={(members) => set({ members })} error={err("members")} />
    <Field label="Qué pasó" error={err("what")} hint="Describe el hecho, no a la persona."><textarea id="i-what" rows={2} maxLength={300} value={i.what} onChange={(e) => set({ what: e.target.value })} /></Field>
    <Field label="Qué lo impidió"><textarea id="i-why" rows={2} maxLength={300} value={i.why} onChange={(e) => set({ why: e.target.value })} /></Field>
    <Field label="Acción de mejora"><select id="i-act" value={other ? "otra" : i.action} onChange={(e) => { const o = e.target.value === "otra"; setOther(o); set({ action: o ? "" : e.target.value }); }}>{ACTIONS.map((a) => <option key={a}>{a}</option>)}<option value="otra">Otra acción</option></select></Field>
    {other && <Field label="¿Cuál?" error={err("action")}><input id="i-other" maxLength={200} value={i.action} onChange={(e) => set({ action: e.target.value })} /></Field>}
    <Field label="Nuevo compromiso"><textarea id="i-com" rows={2} maxLength={300} value={i.commitment} onChange={(e) => set({ commitment: e.target.value })} /></Field>
    <div className="row"><Field label="Fecha" error={err("date")}><input id="i-date" type="date" value={i.date} onChange={(e) => set({ date: e.target.value })} /></Field><Field label="Revisar juntos el" error={err("review")}><input id="i-rev" type="date" value={i.review} onChange={(e) => set({ review: e.target.value })} /></Field></div>
    <div className="actions"><button className="btn main">Guardar</button>{!isNew && <button type="button" className="btn bad" onClick={() => { void store.commit([{ type: "del", col: "incidents", id: i.id }], "Registro eliminado"); close(); }}>Eliminar</button>}</div></form></Modal>;
}
