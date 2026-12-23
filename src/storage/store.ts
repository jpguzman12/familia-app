import type { Col, Data, Op } from "../domain/types";
import { apply, inverse } from "./apply";
import { emptyData, type Backend } from "./types";

export type Toast = { id: number; text: string; undo?: Op[]; retry?: Op[]; bad?: boolean };
export type State = { data: Data; ready: boolean; notice: string; toast: Toast | null; where: Backend["where"] };

/** Estado de la aplicación. Muestra el cambio de inmediato y lo guarda después, en orden. */
export class Store {
  private state: State;
  private subs = new Set<() => void>();
  private queue: Promise<void> = Promise.resolve();
  private pending = 0;
  private late = new Map<Col, Record<string, unknown>>();
  private toastId = 0;

  constructor(private backend: Backend) {
    this.state = { data: emptyData(), ready: false, notice: "", toast: null, where: backend.where };
    backend.start({
      data: (col, docs) => {
        // Con cambios propios en camino, espera a terminar para no mostrar un dato viejo por un instante.
        if (this.pending) this.late.set(col, docs);
        else this.patch({ data: { ...this.state.data, [col]: docs } });
      },
      ready: () => this.patch({ ready: true, notice: "" }),
      error: (notice) => this.patch({ notice }),
    });
  }
  get = () => this.state;
  subscribe = (fn: () => void) => { this.subs.add(fn); return () => { this.subs.delete(fn); }; };
  private patch(p: Partial<State>) { this.state = { ...this.state, ...p }; this.subs.forEach((f) => f()); }

  commit = (ops: Op[], text?: string): Promise<void> => {
    if (!ops.length || !this.state.ready) return Promise.resolve();
    let data = this.state.data;
    const undo: Op[] = [];
    for (const op of ops) {
      undo.unshift(inverse(data, op));
      data = apply(data, op);
    }
    this.pending += ops.length;
    this.patch({ data, toast: text ? { id: ++this.toastId, text, undo } : this.state.toast });
    this.queue = this.queue.then(async () => {
      const failed: Op[] = [];
      let code = "";
      const lost = (e: unknown, list: Op[]) => { console.error("[guardar]", e); failed.push(...list); code = String((e as { code?: string } | null)?.code ?? "sin código"); };
      if (this.backend.writeAll) try { await this.backend.writeAll(ops); } catch (e) { lost(e, ops); }
      else for (const op of ops) try { await this.backend.write(op); } catch (e) { lost(e, [op]); }
      if (failed.length) {
        // No se deja en pantalla algo que no quedó guardado.
        let revert = this.state.data;
        for (const op of [...failed].reverse()) revert = apply(revert, undo[ops.length - 1 - ops.indexOf(op)]);
        this.patch({ data: revert, toast: { id: ++this.toastId, bad: true, retry: failed, text: `No se guardó el cambio (${code}).` } });
      }
      this.settle(ops.length);
    });
    return this.queue;
  };
  private settle(n: number) {
    this.pending -= n;
    if (this.pending || !this.late.size) return;
    const data = { ...this.state.data, ...Object.fromEntries(this.late) } as Data;
    this.late.clear();
    this.patch({ data });
  }
  say = (text: string, bad = false) => this.patch({ toast: { id: ++this.toastId, text, bad } });
  dismiss = () => this.patch({ toast: null });
}
