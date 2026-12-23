import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { claude } from "./export/file";
import { artifactBackend, type ClaudeDb } from "./storage/artifact";
import { localBackend } from "./storage/local";
import { Store } from "./storage/store";
import type { Backend } from "./storage/types";
import { checkAccess, serverBackend, type Access as Code } from "./storage/servidor";
import { Access } from "./ui/acceso";
import { StoreContext } from "./ui/context";
import "./styles.css";

/** Único lugar donde se decide dónde se guardan los datos. */
async function chooseBackend(): Promise<Backend | null> {
  const c = claude();
  if (!c?.use) return localBackend();
  const db = (await c.use("db")) as ClaudeDb | null;
  return db && artifactBackend(db);
}
const root = createRoot(document.getElementById("root")!);
const message = (t: string) => root.render(<main className="wait"><h1>{t}</h1></main>);
message("Abriendo la organización de la familia…");
const open = (b: Backend) => { const store = new Store(b); root.render(<StrictMode><StoreContext value={store}><App /></StoreContext></StrictMode>); };
/** Versión con clave familiar (se elige al compilar, con VITE_MODO=familia). */
const openWithKey = async () => { const code: Code = await checkAccess(); if (code === "ok") open(serverBackend()); else root.render(<Access code={code} done={() => open(serverBackend())} />); };
if (import.meta.env.VITE_MODO === "familia") void openWithKey();
else chooseBackend().then((b) => {
  // Sin base de datos no se guarda en silencio en otro lugar: se perderían cambios sin que la familia lo note.
  if (!b) return message("No se pudo abrir la información guardada. Inicia sesión en Claude y vuelve a abrir la página.");
  open(b);
}).catch((e) => { console.error(e); message("Este navegador no permite guardar información. Prueba fuera del modo incógnito."); });
