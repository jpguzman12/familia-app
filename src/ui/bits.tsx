import { useEffect, useRef, type ReactNode } from "react";
import { CATEGORIES } from "../domain/catalog";
import { addDays, monday, today, weekLabel } from "../domain/dates";
import type { Category, Member } from "../domain/types";
import { useData, useNav } from "./context";

const PATHS: Record<Category | "mas" | "izq" | "der" | "ok" | "x", string> = {
  hogar: "M4 11 12 4l8 7M6 10v10h12V10M10 20v-6h4v6", estudio: "M5 4h14v16H5zM9 8h6M9 12h6M9 16h3", lectura: "M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14",
  terapia: "M3 12h4l3-7 4 14 3-7h4", orden: "M4 6h16v5H4zM4 13h16v5H4zM10 8.500h4M10 15.500h4", recreacion: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8l4 3-1.500 4.500h-5L8 11z",
  libre: "M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z", descanso: "M20 14A8.500 8.500 0 1 1 10 4a7 7 0 0 0 10 10z",
  pareja: "M12 20S4 15 4 9.500A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.500C20 15 12 20 12 20z", familia: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 11a2.500 2.500 0 1 0 0-5M2 20c0-4 3-6 6-6s6 2 6 6M16 14c3 0 6 2 6 5",
  comida: "M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 3c-2 1-3 4-3 7h3zM17 10v11", mas: "M12 5v14M5 12h14", izq: "M15 5l-7 7 7 7", der: "M9 5l7 7-7 7", ok: "M5 12.500l5 5L19 7", x: "M6 6l12 12M18 6 6 18",
};
export const Icon = ({ name }: { name: keyof typeof PATHS }) => <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>;
export const Cat = ({ cat }: { cat: Category }) => <span className={`cat c-${cat}`}><Icon name={cat} />{CATEGORIES[cat].name}</span>;
export const Who = ({ ids }: { ids: string[] }) => { const { config } = useData(); return <span className="who">{config.members.filter((m) => ids.includes(m.id)).map((m) => <span key={m.id} className={`tag m-${m.color}`}>{m.name}</span>)}</span>; };

export const Bar = ({ pct, label, color }: { pct: number; label: string; color?: Member["color"] }) => (
  <div className={`bar ${color ? `m-${color}` : ""}`} role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>
);

export function WeekNav() {
  const { week, setWeek } = useNav();
  const now = monday(today());
  return (
    <div className="weeknav">
      <button className="round" aria-label="Semana anterior" onClick={() => setWeek(addDays(week, -7))}><Icon name="izq" /></button>
      <strong>{weekLabel(week)}</strong>
      <button className="round" aria-label="Semana siguiente" onClick={() => setWeek(addDays(week, 7))}><Icon name="der" /></button>
      {week !== now && <button className="btn small" onClick={() => setWeek(now)}>Ir a esta semana</button>}
    </div>
  );
}

export function Seg<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange(v: T): void }) {
  return <div className="seg" role="group" aria-label={label}>{options.map(([v, t]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{t}</button>)}</div>;
}

/** Grupo de casillas para elegir varios valores (personas, días, modalidades). */
export function Picks<T extends string | number>({ legend, value, options, onChange, error }: { legend: string; value: T[]; options: (readonly [T, string])[]; onChange(v: T[]): void; error?: string }) {
  return (
    <fieldset className="picks" aria-invalid={!!error || undefined}>
      <legend>{legend}</legend>
      <div>{options.map(([v, t]) => (
        <label key={v}><input type="checkbox" checked={value.includes(v)} onChange={(e) => onChange(e.target.checked ? [...value, v] : value.filter((x) => x !== v))} /><span>{t}</span></label>
      ))}</div>
      {error && <p className="err">{error}</p>}
    </fieldset>
  );
}
export const Field = ({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) => (
  <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}{error && <em className="err">{error}</em>}</label>
);

export function Modal({ title, onClose, children }: { title: string; onClose(): void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <header><h2>{title}</h2><button type="button" className="round" aria-label="Cerrar" onClick={onClose}><Icon name="x" /></button></header>
      {children}
    </dialog>
  );
}
