import type { Data } from "../domain/types";
import { COLS, type Backend } from "./types";

export type Access = "ok" | "sin_sesion" | "falta_clave" | "falta_base" | "clave_incorrecta" | "muchos_intentos" | "sin_conexion" | "error_servidor";
const EVERY = 8000;
let free = false;
/** Sin clave en el servidor: cualquiera con el enlace entra. */
export const isFree = () => free;

async function call(path: string, method = "GET", body?: unknown): Promise<{ code: Access; data: { version?: string; data?: Data; libre?: boolean } }> {
  let r: Response;
  try { r = await fetch(path, { method, credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout(20_000), ...(body === undefined ? {} : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }) }); } catch { return { code: "sin_conexion", data: {} }; }
  const data = await r.json().catch(() => null);
  if (r.ok && data) { if ("libre" in data) free = data.libre; return { code: "ok", data }; }
  return { code: data?.code ?? "error_servidor", data: {} };
}
export const checkAccess = async () => (await call("/api/datos")).code;
export const enter = async (clave: string) => (await call("/api/entrar", "POST", { clave })).code;
export const leave = async () => (await call("/api/entrar", "DELETE")).code;

const TEXT: Partial<Record<Access, string>> = { sin_sesion: "la sesión terminó: recarga la página y escribe la clave", sin_conexion: "no hay conexión", error_servidor: "el servidor no respondió" };

/** Base de datos propia, detrás de la clave familiar. Consulta cambios cada pocos segundos mientras la página está a la vista. */
export function serverBackend(): Backend {
  let known = "", writing = 0, turn = 0, failures = 0, timer: ReturnType<typeof setTimeout> | undefined, look = () => {};
  const soon = (ms: number) => { clearTimeout(timer); timer = setTimeout(() => look(), ms); };
  return {
    where: "familia",
    start(on) {
      look = async () => {
        if (writing || (known && document.hidden)) return soon(EVERY);
        const mine = turn, { code, data } = await call(`/api/datos?v=${known}`);
        // Una respuesta pedida antes de guardar algo ya está vieja: se descarta y se vuelve a pedir.
        if (mine !== turn) return soon(300);
        if (code === "ok") {
          failures = 0;
          if (data.data) COLS.forEach((c) => on.data(c, data.data![c]));
          known = data.version!;
          on.ready();
        } else if (code === "sin_sesion") return on.error("La sesión terminó. Recarga la página y escribe la clave familiar.");
        else if (++failures >= 2) on.error("No hay conexión con los datos. Lo que ves puede estar desactualizado; seguimos intentando.");
        soon(EVERY);
      };
      look();
      document.addEventListener("visibilitychange", () => { if (!document.hidden) look(); });
      addEventListener("online", () => look());
    },
    write(op) { return this.writeAll!([op]); },
    async writeAll(ops) {
      writing++; turn++;
      try {
        for (let i = 0; ; i++) {
          const { code } = await call("/api/datos", "POST", { ops });
          if (code === "ok") return;
          // Repetir es seguro: cada cambio dice cómo queda el dato, no cuánto sumar.
          if (i >= 2 || !["sin_conexion", "error_servidor"].includes(code)) throw { code: TEXT[code] ?? code };
          await new Promise((r) => setTimeout(r, 700 * 2 ** i));
        }
      } finally { writing--; turn++; soon(300); }
    },
  };
}
