import { KINDS } from "../domain/catalog";
import { clock, fromMin, toMin } from "../domain/dates";
import type { Slot } from "../domain/review";
import type { Member, Occurrence } from "../domain/types";
import { Icon } from "./bits";
import { useNav } from "./context";

export type Lane = { key: string; member: Member; items: Occurrence[]; blocks: Slot[] };
export type Column = { key: string; head: string; sub: string; now?: boolean; rest?: boolean; lanes: Lane[] };
const FROM = 3 * 60, TO = 22 * 60, PX = 1.25;
const top = (m: number) => (Math.max(FROM, m) - FROM) * PX;

/** Calendario por horas. Cada columna es un día y cada carril, una persona. */
export function TimeGrid({ columns, minWidth }: { columns: Column[]; minWidth: number }) {
  const { open } = useNav();
  const hours = Array.from({ length: (TO - FROM) / 60 }, (_, i) => FROM + i * 60);
  return (
    <div className="scroll grid-wrap" tabIndex={0} role="region" aria-label="Calendario por horas">
      <div className="tgrid" style={{ minWidth, gridTemplateColumns: `64px repeat(${columns.length}, minmax(0,1fr))` }}>
        <div />
        {columns.map((c) => <div key={c.key} className={`thead ${c.now ? "now" : ""} ${c.rest ? "rest" : ""}`}><strong>{c.head}</strong><small>{c.sub}</small>
          <div className="lanes">{c.lanes.map((l) => <span key={l.key} className={`lane-name m-${l.member.color}`}>{c.lanes.length > 1 && columns.length > 1 ? l.member.name[0] : l.member.name}</span>)}</div></div>)}
        <div className="hours" style={{ height: (TO - FROM) * PX }}>{hours.map((h) => <span key={h} style={{ top: top(h) }}>{clock(fromMin(h)).replace(":00", "")}</span>)}</div>
        {columns.map((c) => <div key={c.key} className={`tcol ${c.rest ? "rest" : ""}`} style={{ height: (TO - FROM) * PX }}>
          {c.lanes.map((l) => <div key={l.key} className="lane">
            {l.blocks.filter((b) => b.to > FROM && b.from < TO).map((b, i) => <div key={i} className={`blk k-${b.kind}`} style={{ top: top(b.from), height: (Math.min(TO, b.to) - Math.max(FROM, b.from)) * PX }} title={`${l.member.name}: ${b.label}, ${clock(fromMin(b.from))} a ${clock(fromMin(b.to))}`}><span>{b.label || KINDS[b.kind]}</span></div>)}
            {l.items.map((o) => <button key={o.id} className={`ev c-${o.cat} ${o.status}`} style={{ top: top(toMin(o.start)), height: Math.max(12, o.dur * PX - 1) }} title={`${o.title}, ${clock(o.start)}`} aria-label={`${l.member.name}: ${o.title}, ${clock(o.start)}`} onClick={() => open({ type: "actividad", occ: o })}><Icon name={o.cat} /><span>{o.title}</span></button>)}
          </div>)}
        </div>)}
      </div>
    </div>
  );
}
