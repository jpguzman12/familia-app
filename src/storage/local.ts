import type { Data } from "../domain/types";
import { apply } from "./apply";
import { COLS, emptyData, type Backend } from "./types";

const KEY = "familia-app:v1";

/** Guarda en este navegador. No se comparte con otros dispositivos. */
export function localBackend(storage: Storage = localStorage): Backend {
  let data = emptyData();
  const read = () => { const raw = storage.getItem(KEY); data = raw ? { ...emptyData(), ...(JSON.parse(raw) as Data) } : emptyData(); };
  return {
    where: "navegador",
    start(on) {
      const send = () => COLS.forEach((c) => on.data(c, data[c]));
      try { read(); } catch { on.error("No se pudo leer lo guardado en este navegador. Restaura una copia de seguridad o revisa si estás en modo incógnito."); return; }
      send(); on.ready();
      if (typeof window !== "undefined") window.addEventListener("storage", (e) => { if (e.key === KEY) try { read(); send(); } catch { /* conserva lo que ya se ve */ } });
    },
    async write(op) {
      read(); // otra pestaña pudo haber guardado algo
      data = apply(data, op);
      storage.setItem(KEY, JSON.stringify(data));
    },
  };
}
