import type { BlockKind, Category, Mode } from "./types";

/** `counts`: entra en el porcentaje de cumplimiento. El descanso y la familia se muestran, pero nunca se califican. */
export const CATEGORIES: Record<Category, { name: string; counts: boolean }> = {
  hogar: { name: "Hogar", counts: true },
  estudio: { name: "Estudio", counts: true },
  lectura: { name: "Lectura", counts: true },
  terapia: { name: "Terapia física", counts: true },
  orden: { name: "Orden personal", counts: true },
  recreacion: { name: "Recreación", counts: false },
  libre: { name: "Tiempo libre", counts: false },
  descanso: { name: "Descanso", counts: false },
  pareja: { name: "Pareja", counts: false },
  familia: { name: "Familia", counts: false },
  comida: { name: "Comidas", counts: false },
};
export const CATEGORY_IDS = Object.keys(CATEGORIES) as Category[];
export const REST: Category[] = ["descanso", "libre", "pareja", "recreacion"];

export const KINDS: Record<BlockKind, string> = { trabajo: "Trabajo", clases: "Clases", sueno: "Sueño", traslado: "Traslado", otro: "Otro" };
export const MODES: Record<Mode, string> = { vacaciones: "Vacaciones", escolar: "Temporada escolar" };
export const STATUS = { pendiente: "Pendiente", proceso: "En proceso", hecha: "Cumplida", incumplida: "No se cumplió" } as const;

export const ACTIONS = [
  "Recuperar la responsabilidad en un horario acordado",
  "Reducir por unos días el tiempo de celular (solo si el acuerdo era sobre su uso)",
  "Revisar en familia qué impidió cumplir",
  "Establecer un nuevo compromiso",
];
