import { useRef, useState, type FormEvent } from "react";
import { newId, setMode } from "../domain/actions";
import { CATEGORIES, KINDS, MODES } from "../domain/catalog";
import { DAY_NAMES, DAY_SHORT, MONTHS, WEEK, addDays, clock, fromMin, span, today } from "../domain/dates";
import { activeSeries, commonWindows, review } from "../domain/review";
import { FAMILY, expand, modeEntryOn, modeOn } from "../domain/schedule";
import type { Block, BlockKind, Config, Mode } from "../domain/types";
import { validateBlock, type Errors } from "../domain/validate";
import { toBackup } from "../storage/backup";
import { restoreFile } from "../storage/restore";
import { isFree, leave } from "../storage/servidor";
import { saveFile } from "../export/file";
import { Cat, Field, Icon, Modal, Picks, Seg, Who } from "../ui/bits";
import { useData, useNav, useStore, useStoreState } from "../ui/context";
import { ModeSwitch } from "./home";
import { dayList } from "./member";

const LEVEL = { conflicto: "Conflicto", aviso: "Para tener en cuenta", confirmar: "Por confirmar" };
export function Settings() {
  const { data, config } = useData(), store = useStore(), { open } = useNav(), { where } = useStoreState();
  const [mode, setM] = useState<Mode>(modeOn(config, today())), [block, setBlock] = useState<Block | null>(null), file = useRef<HTMLInputElement>(null);
  const [together, setTogether] = useState(config.members.map((m) => m.id)), [q, setQ] = useState("");
  const blocks = Object.values(data.blocks), found = review(data, config, mode, today()), entry = modeEntryOn(config, today());
  const saveConfig = (p: Partial<Config>, text: string) => void store.commit([{ type: "set", col: "config", id: FAMILY, data: { ...config, ...p } }], text);
  const series = activeSeries(data, mode, today()).filter((s) => s.title.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => a.cat.localeCompare(b.cat) || a.title.localeCompare(b.title) || a.start.localeCompare(b.start));
  /** Abre la próxima fecha de una actividad que se repite, aunque sea de la otra temporada. */
  function openSeries(id: string) {
    for (let from = today(), i = 0; i < 56; i++, from = addDays(from, 7)) { const o = expand(data, from, addDays(from, 6)).find((x) => x.seriesId === id); if (o) return open({ type: "actividad", occ: o }); }
    store.say("No hay una próxima fecha para esta actividad.", true);
  }
  const backup = () => void (async () => { try { await saveFile(`familia-${today()}.json`, new Blob([toBackup(data)], { type: "application/json" })); store.say("Copia lista"); } catch { store.say("No se descargó la copia.", true); } })();
  return (
    <div className="wrap page">
      <h1>Configuración</h1>
      <div className="cols2">
        <section><h2>Familia</h2><Names config={config} save={saveConfig} /></section>
        <section><h2>Modalidad y descanso</h2><ModeSwitch />
          <Picks legend="Meses de vacaciones (cambio automático)" value={entry.vacationMonths} options={MONTHS.map((m, i) => [i + 1, m.slice(0, 3)] as const)} onChange={(v) => void store.commit(setMode(data, { vacationMonths: v.sort((a, b) => a - b) }, today()), "Meses actualizados")} />
          <Picks legend="Días de descanso y familia" value={config.restDays} options={WEEK.map((d) => [d, DAY_SHORT[d]] as const)} onChange={(restDays) => saveConfig({ restDays }, "Días de descanso actualizados")} />
          <p className="meta">Los cambios de modalidad valen desde hoy. Las semanas anteriores se conservan.</p></section>
      </div>
      <div className="band2"><Seg<Mode> label="Época que quieres ajustar" value={mode} options={Object.entries(MODES) as [Mode, string][]} onChange={setM} /><p className="meta">Elige la época para ver y ajustar sus horarios. Esto no cambia la modalidad activa.</p></div>
      <section><div className="head"><h2>Horarios fijos</h2><button className="btn main" onClick={() => setBlock({ id: newId("b"), member: config.members[0].id, kind: "trabajo", label: "", modes: [mode], days: [1, 2, 3, 4, 5], start: "08:00", end: "17:00", confirmed: true })}><Icon name="mas" />Agregar horario</button></div>
        <p className="meta">Trabajo, clases, sueño y traslados. Las actividades se comparan con estos horarios, persona por persona.</p>
        <div className="cols3">{config.members.map((m) => <div key={m.id}><h3><span className={`tag m-${m.color}`}>{m.name}</span></h3><ul className="plain">{blocks.filter((b) => b.member === m.id && b.modes.includes(mode)).map((b) => <li key={b.id}><button className="title" onClick={() => setBlock(b)}>{b.label || KINDS[b.kind]}</button><span>{dayList(b.days)}, {clock(b.start)} a {clock(b.end)}</span>{!b.confirmed && <span className="pill">Por confirmar</span>}</li>)}</ul></div>)}</div></section>
      <section><h2>¿Cuándo coinciden?</h2><Picks legend="Personas" value={together} options={config.members.map((m) => [m.id, m.name] as const)} onChange={setTogether} />
        {together.length ? <ul className="win">{WEEK.map((d) => { const w = commonWindows(blocks, mode, d, together); return <li key={d}><strong>{DAY_NAMES[d]}</strong><span>{w.length ? w.map((x) => `${clock(fromMin(x.from))} a ${clock(fromMin(x.to))}`).join(" · ") : "No coinciden media hora seguida"}</span></li>; })}</ul> : <p className="empty">Elige al menos una persona.</p>}<p className="meta">Se calcula con los horarios guardados, entre las 5 a. m. y las 10 p. m. No incluye traslados si no los agregan.</p></section>
      <section><h2>Revisión de horarios</h2>{found.length ? <ul className="find">{(["conflicto", "aviso", "confirmar"] as const).flatMap((l) => found.filter((f) => f.level === l)).map((f, i) => <li key={i} className={f.level}><span className="pill">{LEVEL[f.level]}</span><strong>{f.title}</strong><p>{f.detail}</p></li>)}</ul> : <p className="empty">No hay cruces ni datos por confirmar.</p>}</section>
      <section><div className="head"><h2>Actividades que se repiten</h2><button className="btn" onClick={() => open({ type: "actividad" })}><Icon name="mas" />Agregar actividad</button></div><Field label="Buscar"><input id="s-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Matemáticas, cena, descanso…" /></Field>
        <ul className="plain series">{series.map((s) => <li key={s.id}><button className="title" onClick={() => openSeries(s.id)}>{s.title}</button><span>{dayList(s.days)}, {clock(s.start)} · {span(s.dur)}</span><span className="tags"><Who ids={s.members} /><Cat cat={s.cat} /></span></li>)}</ul>{!series.length && <p className="empty">No se encontró "{q}". También puedes buscar por tipo en el tablero ({CATEGORIES.hogar.name}, {CATEGORIES.estudio.name}…).</p>}
        <p className="meta">Al abrir una, elige "Este y los siguientes" para cambiar la rutina completa.</p></section>
      <section><h2>Dónde se guarda</h2><p>{where === "familia" ? "Los datos quedan en la base de datos de la familia. Los cambios de un dispositivo aparecen en los demás en unos segundos. " + (isFree() ? "No hay clave: cualquier persona con el enlace puede ver y cambiar todo. Descarga una copia con frecuencia." : "Se entra con la clave familiar.") : where === "compartido" ? "Los datos quedan en la base de datos de esta página de Claude. Funciona en tres o más dispositivos a la vez: los cambios de uno aparecen en los demás. Cada dispositivo debe entrar a Claude con una cuenta que tenga acceso." : "Los datos quedan solo en este navegador. No se ven en otros dispositivos y se pierden si borras los datos de navegación o usas modo incógnito. Descarga una copia con frecuencia."}</p>
        <div className="actions"><button className="btn" onClick={backup}>Descargar copia de seguridad</button><button className="btn" onClick={() => file.current?.click()}>Restaurar una copia</button>{where === "familia" && !isFree() && <button className="btn" onClick={() => void leave().then((c) => (c === "ok" ? location.reload() : store.say("No se pudo salir. Revisa la conexión.", true)))}>Salir en este dispositivo</button>}<input ref={file} id="s-file" type="file" accept=".json,application/json" hidden onChange={(e) => { void restoreFile(store, e.target.files?.[0]); e.target.value = ""; }} /></div></section>
      {block && <BlockForm value={block} isNew={!data.blocks[block.id]} close={() => setBlock(null)} />}
    </div>
  );
}
function Names({ config, save }: { config: Config; save(p: Partial<Config>, t: string): void }) {
  const [family, setFamily] = useState(config.familyName), [names, setNames] = useState(config.members.map((m) => m.name));
  const bad = !family.trim() || names.some((n) => !n.trim());
  return <form onSubmit={(e) => { e.preventDefault(); if (!bad) save({ familyName: family.trim(), members: config.members.map((m, i) => ({ ...m, name: names[i].trim() })) }, "Nombres actualizados"); }}>
    <Field label="Nombre de la familia" error={family.trim() ? "" : "Escribe un nombre."}><input id="n-family" maxLength={40} value={family} onChange={(e) => setFamily(e.target.value)} /></Field>
    <div className="row">{config.members.map((m, i) => <Field key={m.id} label={`Integrante ${i + 1}`} error={names[i].trim() ? "" : "Escribe un nombre."}><input id={`n-${m.id}`} maxLength={20} value={names[i]} onChange={(e) => setNames(names.map((n, k) => (k === i ? e.target.value : n)))} /></Field>)}</div>
    <button className="btn main" disabled={bad}>Guardar nombres</button></form>;
}
function BlockForm({ value, isNew, close }: { value: Block; isNew: boolean; close(): void }) {
  const { config } = useData(), store = useStore(), [b, setB] = useState(value), [errors, setErrors] = useState<Errors>({});
  const set = (p: Partial<Block>) => setB((x) => ({ ...x, ...p }));
  const save = (e: FormEvent) => { e.preventDefault(); const f = validateBlock(b); setErrors(f); if (Object.keys(f).length) return; void store.commit([{ type: "set", col: "blocks", id: b.id, data: { ...b, label: b.label.trim() } }], "Horario guardado"); close(); };
  return <Modal title={isNew ? "Nuevo horario fijo" : "Editar horario fijo"} onClose={close}><form onSubmit={save} noValidate>
    <div className="row"><Field label="Persona"><select id="k-member" value={b.member} onChange={(e) => set({ member: e.target.value })}>{config.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
      <Field label="Tipo"><select id="k-kind" value={b.kind} onChange={(e) => set({ kind: e.target.value as BlockKind })}>{Object.entries(KINDS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Field></div>
    <Field label="Nombre (opcional)"><input id="k-label" maxLength={40} value={b.label} placeholder={KINDS[b.kind]} onChange={(e) => set({ label: e.target.value })} /></Field>
    <Picks legend={b.kind === "sueno" ? "Noches" : "Días"} value={b.days} options={WEEK.map((d) => [d, DAY_SHORT[d]] as const)} onChange={(days) => set({ days })} error={errors.days} />
    <div className="row"><Field label="Desde" error={errors.start}><input id="k-start" type="time" value={b.start} onChange={(e) => set({ start: e.target.value })} /></Field><Field label="Hasta" error={errors.end} hint={b.end < b.start ? "Termina al día siguiente." : ""}><input id="k-end" type="time" value={b.end} onChange={(e) => set({ end: e.target.value })} /></Field></div>
    <Picks legend="¿En qué época?" value={b.modes} options={Object.entries(MODES) as [Mode, string][]} onChange={(modes) => set({ modes })} error={errors.modes} />
    <label className="switch"><input id="k-ok" type="checkbox" checked={b.confirmed} onChange={(e) => set({ confirmed: e.target.checked })} /><span>Horario confirmado</span></label>
    <div className="actions"><button className="btn main">Guardar</button>{!isNew && <button type="button" className="btn bad" onClick={() => { void store.commit([{ type: "del", col: "blocks", id: b.id }], "Horario eliminado"); close(); }}>Eliminar</button>}</div></form></Modal>;
}
