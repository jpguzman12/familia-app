import { setStatus } from "../domain/actions";
import { STATUS } from "../domain/catalog";
import { clock, span, stamp } from "../domain/dates";
import type { Occurrence } from "../domain/types";
import { Cat, Icon, Who } from "./bits";
import { useNav, useStore } from "./context";

/** Una actividad con su casilla. Tocar el nombre abre el detalle para editarla. */
export function ActivityCard({ o, who = true }: { o: Occurrence; who?: boolean }) {
  const store = useStore(), { open } = useNav(), done = o.status === "hecha";
  return (
    <li className={`act ${o.status}`}>
      <label className="check"><input type="checkbox" checked={done} aria-label={`${o.title}, ${clock(o.start)}: ${done ? "desmarcar" : "marcar como cumplida"}`}
        onChange={() => void store.commit(setStatus(o, done ? "pendiente" : "hecha"), done ? "Volvió a pendiente" : `Cumplida: ${o.title}`)} /><span><Icon name="ok" /></span></label>
      <div>
        <button className="title" onClick={() => open({ type: "actividad", occ: o })}>{o.title}</button>
        <p className="meta">{clock(o.start)} · {span(o.dur)}</p>
        <p className="tags">{who && <Who ids={o.members} />}<Cat cat={o.cat} /></p>
        {o.status === "proceso" && <p className="state">{STATUS.proceso}</p>}
        {done && o.doneAt && <p className="state">Cumplida el {stamp(o.doneAt)}</p>}
        {o.status === "incumplida" && <p className="state missed">{STATUS.incumplida}</p>}
        {o.comment && <p className="comment">{o.comment}</p>}
        <button className="link write" aria-label={`${o.comment ? "Cambiar lo escrito" : "Escribir cómo salió"}: ${o.title}, ${clock(o.start)}`} onClick={() => open({ type: "actividad", occ: o })}>{o.comment ? "Cambiar lo escrito" : "Escribir cómo salió"}</button>
      </div>
    </li>
  );
}
