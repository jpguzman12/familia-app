import type { Op } from "./types";
import { FAMILY } from "./schedule";

/** Reemplaza a seed.ts en la versión con clave: el código de la página se puede leer sin entrar, así que no debe llevar datos de la familia. */
export const seedOps = (from: string, familyName = "Nuestra familia"): Op[] => [{ type: "set", col: "config", id: FAMILY, data: {
  familyName, restDays: [0], modeLog: [{ from, mode: "auto", vacationMonths: [12, 1] }],
  members: [{ id: "papa", name: "Papá", color: "azul", adult: true }, { id: "mama", name: "Mamá", color: "rosa", adult: true }, { id: "hijo", name: "Hijo", color: "verde", adult: false }],
} }];
