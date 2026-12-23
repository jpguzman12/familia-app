import { useCallback, useEffect, useMemo, useState } from "react";
import { monday, today, weekday } from "./domain/dates";
import { getConfig } from "./domain/schedule";
import { seedOps } from "./domain/seed";
import { restoreFile } from "./storage/restore";
import { Agreements } from "./screens/agreements";
import { Board } from "./screens/board";
import { Calendar } from "./screens/calendar";
import { Home } from "./screens/home";
import { MemberScreen } from "./screens/member";
import { Settings } from "./screens/settings";
import { Summary } from "./screens/summary";
import { ActivityDialog } from "./ui/activity-dialog";
import { Field, Icon } from "./ui/bits";
import { NavContext, useStore, useStoreState, type Dialog } from "./ui/context";
import { addDays } from "./domain/dates";

const hash = () => location.hash.slice(1) || "inicio";
export function App() {
  const store = useStore(), { data, ready, notice, toast } = useStoreState(), config = getConfig(data);
  const [view, setView] = useState(hash), [day, setDayRaw] = useState(today), [dialog, open] = useState<Dialog>(null);
  useEffect(() => { const f = () => { setView(hash()); scrollTo(0, 0); }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(store.dismiss, toast.bad ? 60_000 : 7_000); return () => clearTimeout(t); }, [toast, store]);
  // El día elegido define la semana: así todas las pantallas miran la misma.
  const setWeek = useCallback((w: string) => setDayRaw((d) => (w === monday(today()) ? today() : addDays(w, (weekday(d) + 6) % 7))), []);
  const nav = useMemo(() => ({ week: monday(day), setWeek, day, setDay: setDayRaw, go: (v: string) => { location.hash = v; }, open }), [day, setWeek]);
  if (!ready) return <main className="wait"><h1>Abriendo la organización de la familia…</h1>{notice && <p role="alert">{notice}</p>}</main>;
  if (!config) return <><Welcome />{toast?.bad && <div className="toast bad" role="alert"><span>{toast.text}</span></div>}</>;
  const tabs = [["inicio", "Inicio"], ["tablero", "Tablero"], ["calendario", "Calendario"], ...config.members.map((m) => [m.id, m.name]), ["acuerdos", "Acuerdos"], ["resumen", "Resumen"], ["ajustes", "Configuración"]];
  const screens: Record<string, React.ReactNode> = { tablero: <Board />, calendario: <Calendar />, acuerdos: <Agreements />, resumen: <Summary />, ajustes: <Settings /> };
  return (
    <NavContext value={nav}>
      <nav className="top" aria-label="Secciones"><div>{tabs.map(([id, t]) => <a key={id} href={`#${id}`} aria-current={view === id ? "page" : undefined} ref={(el) => { if (el && view === id) el.scrollIntoView({ block: "nearest", inline: "nearest" }); }}>{t}</a>)}</div></nav>
      {notice && <p className="notice" role="alert">{notice}</p>}
      <main>{screens[view] ?? (config.members.some((m) => m.id === view) ? <MemberScreen key={view} id={view} /> : <Home />)}</main>
      {dialog && <ActivityDialog key={dialog.occ?.id ?? "nueva"} {...dialog} />}
      {toast && <div className={`toast ${toast.bad ? "bad" : ""}`} role="status" key={toast.id}><span>{toast.text}</span>{toast.undo && <button onClick={() => { void store.commit(toast.undo!); store.dismiss(); }}>Deshacer</button>}{toast.retry && <button onClick={() => void store.commit(toast.retry!, "Guardado")}>Reintentar</button>}<button aria-label="Cerrar aviso" onClick={store.dismiss}><Icon name="x" /></button></div>}
    </NavContext>
  );
}
function Welcome() {
  const store = useStore(), { where } = useStoreState(), [name, setName] = useState("Nuestra familia"), [busy, setBusy] = useState(false);
  const start = (full: boolean) => { setBusy(true); void store.commit(seedOps(today(), name.trim() || "Nuestra familia", full)); };
  if (where === "familia") return <main className="wait"><h1>Traigamos sus horarios</h1><p>Elige la copia de seguridad que descargaste de la versión anterior. Trae las tareas, los horarios, los acuerdos y lo que ya marcaron.</p>
    <Field label="Copia de seguridad"><input id="w-file" type="file" accept=".json,application/json" onChange={(e) => { void restoreFile(store, e.target.files?.[0]); e.target.value = ""; }} /></Field>
    <div className="actions"><button className="btn" disabled={busy} onClick={() => start(false)}>Empezar en blanco</button></div></main>;
  return <main className="wait"><h1>Organicemos la casa entre todos</h1><p>Empieza con una propuesta para los tres. Después puedes cambiar cada tarea y cada horario.</p>
    <Field label="Nombre de la familia"><input id="w-name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} /></Field>
    <div className="actions"><button className="btn main" disabled={busy} onClick={() => start(true)}>Usar la organización sugerida</button><button className="btn" disabled={busy} onClick={() => start(false)}>Empezar en blanco</button></div></main>;
}
