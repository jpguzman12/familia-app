import type { Col, Data, Op } from "../domain/types";

export const COLS: Col[] = ["config", "series", "blocks", "weeks", "agreements", "incidents"];
export const emptyData = (): Data => ({ config: {}, series: {}, blocks: {}, weeks: {}, agreements: {}, incidents: {} });

/** Lugar donde se guardan los datos. Para usar otra base de datos basta con escribir otra implementación. */
export interface Backend {
  /** Texto que explica a la familia dónde queda la información. */
  readonly where: "navegador" | "compartido" | "familia";
  start(on: { data(col: Col, docs: Record<string, unknown>): void; ready(): void; error(message: string): void }): void;
  write(op: Op): Promise<void>;
  /** Si existe, guarda varios cambios juntos: todos o ninguno. */
  writeAll?(ops: Op[]): Promise<void>;
}
