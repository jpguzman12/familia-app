import type { Store } from "./store";
import { fromBackup } from "./backup";

export async function restoreFile(store: Store, file?: File) {
  if (!file) return;
  try { const ops = fromBackup(await file.text(), store.get().data); if (ops.length) await store.commit(ops, "Copia restaurada"); else store.say("La copia es igual a lo que ya tienes."); }
  catch (e) { store.say(e instanceof Error ? e.message : "No se pudo leer el archivo.", true); }
}
