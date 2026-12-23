import { FAMILY } from "./schedule";
import type { Agreement, Block, Category, Config, Mode, Op, Series } from "./types";

/**
 * Organización sugerida para empezar. Todo se puede cambiar desde la aplicación.
 * `confirmed: true` solo en los horarios que la familia informó; lo demás es una propuesta por confirmar.
 */
const V: Mode[] = ["vacaciones"], E: Mode[] = ["escolar"], AMBAS: Mode[] = ["vacaciones", "escolar"];
const P = ["papa"], M = ["mama"], S = ["samuel"], PM = [...P, ...M], TODOS = [...PM, ...S];
const TODA = [1, 2, 3, 4, 5, 6, 0], LV = [1, 2, 3, 4, 5], LS = [1, 2, 3, 4, 5, 6];

export const seedConfig = (from: string, familyName = "Nuestra familia"): Config => ({
  familyName, restDays: [0], modeLog: [{ from, mode: "auto", vacationMonths: [12, 1] }],
  members: [
    { id: "papa", name: "Papá", color: "azul", adult: true },
    { id: "mama", name: "Mamá", color: "rosa", adult: true },
    { id: "samuel", name: "Samuel", color: "verde", adult: false },
  ],
});

type B = [member: string, kind: Block["kind"], label: string, modes: Mode[], days: number[], start: string, end: string, confirmed: boolean];
const blocks: B[] = [
  ["papa", "trabajo", "Trabajo", E, LV, "06:00", "18:00", true],
  ["papa", "trabajo", "Trabajo", E, [6], "06:00", "15:00", true],
  ["mama", "trabajo", "Trabajo", E, TODA, "05:30", "12:00", false],
  ["samuel", "clases", "Clases", E, LS, "05:00", "14:00", true],
  ["papa", "trabajo", "Trabajo", V, LV, "06:00", "18:00", false],
  ["papa", "trabajo", "Trabajo", V, [6], "06:00", "15:00", false],
  ["mama", "trabajo", "Trabajo", V, TODA, "05:30", "12:00", false],
  ["papa", "sueno", "Sueño", E, [0, 1, 2, 3, 4, 5], "20:30", "04:00", false],
  ["papa", "sueno", "Sueño", V, [0, 1, 2, 3, 4, 5], "21:00", "04:45", false],
  ["papa", "sueno", "Sueño del sábado", AMBAS, [6], "21:30", "06:30", false],
  ["mama", "sueno", "Sueño", AMBAS, TODA, "20:00", "04:15", false],
  ["samuel", "sueno", "Sueño", E, [0, 1, 2, 3, 4, 5], "19:15", "04:15", false],
  ["samuel", "sueno", "Sueño del sábado", E, [6], "20:30", "06:30", false],
  ["samuel", "sueno", "Sueño", V, TODA, "22:00", "08:00", false],
];

type A = [modes: Mode[], cat: Category, title: string, members: string[], days: number[], start: string, dur: number, notes?: string];
const activities: A[] = [
  // Vacaciones
  [V, "hogar", "Preparar el desayuno", M, [6], "05:00", 20, "Dejarlo listo para Samuel antes de empezar a trabajar."],
  [V, "hogar", "Preparar el almuerzo", M, LV, "12:10", 45],
  [V, "hogar", "Preparar el almuerzo", M, [6], "12:20", 45],
  [V, "descanso", "Descanso y recuperación", M, LV, "13:00", 45],
  [V, "descanso", "Descanso y recuperación", M, [6], "14:00", 75],
  [V, "hogar", "Limpiar el baño", M, [1], "15:20", 35, "Aseo a fondo. Guantes, ventana abierta y nunca mezclar cloro con otros productos."],
  [V, "hogar", "Lavar la ropa en lavadora", M, [2], "15:20", 15, "Día de lavado: ropa de diario y de trabajo."],
  [V, "hogar", "Doblar y guardar mi ropa", M, [3], "15:20", 10, "Si no se dobla hoy, se queda en la cesta de ropa limpia."],
  [V, "hogar", "Organizar la habitación de los adultos", M, [4], "15:20", 15],
  [V, "hogar", "Doblar y guardar mi ropa", M, [1], "16:00", 10, "Si no se dobla hoy, se queda en la cesta de ropa limpia."],
  [V, "hogar", "Tender la ropa", M, [2], "16:15", 20, "Extenderla el mismo día, apenas termine la lavadora."],
  [V, "descanso", "Tiempo personal", M, LV, "16:40", 75],
  [V, "comida", "Almuerzo", ["mama", "samuel"], LV, "13:45", 35],
  [V, "comida", "Almuerzo", ["mama", "samuel"], [6], "13:10", 35],
  [V, "orden", "Tender la cama", P, LS, "04:50", 5, "La tiende la última persona en levantarse."],
  [V, "hogar", "Preparar el desayuno", P, LV, "05:05", 20, "Dejarlo listo para que Samuel no tenga que usar la estufa."],
  [V, "hogar", "Doblar y guardar mi ropa", P, [1, 3], "05:30", 10, "Si no se dobla hoy, se queda en la cesta de ropa limpia."],
  [V, "hogar", "Organizar la habitación de los adultos", P, [2], "05:30", 15],
  [V, "hogar", "Preparar la cena", P, [6], "18:05", 25],
  [V, "hogar", "Preparar la cena", P, LV, "18:10", 30, "Sencilla, con lo adelantado el sábado."],
  [V, "hogar", "Sacar la basura", P, [1, 3, 5], "18:40", 10, "Solo se puede sacar de 6:00 a 7:00 p. m."],
  [V, "hogar", "Lavar y secar platos de la cena", P, LV, "19:15", 15],
  [V, "descanso", "Tiempo personal", P, LV, "20:00", 45],
  [V, "pareja", "Tiempo de pareja", PM, [1, 3, 5], "19:30", 30],
  [V, "comida", "Cena en familia", TODOS, LV, "18:50", 25],
  [V, "familia", "Juego o conversación en familia", TODOS, [2, 4], "19:30", 30],
  [V, "orden", "Tender la cama y ordenar mi habitación", S, LS, "08:05", 15],
  [V, "comida", "Desayuno", S, LS, "08:20", 25],
  [V, "hogar", "Lavar y secar platos del desayuno", S, LS, "08:45", 20, "Lavar, secar y guardar. Incluye las ollas."],
  [V, "hogar", "Barrer", S, LV, "09:05", 20],
  [V, "hogar", "Limpiar mi habitación", S, [6], "09:05", 30],
  [V, "hogar", "Trapear", S, LV, "09:25", 15],
  [V, "hogar", "Trapear el baño", S, [2, 3, 4, 5, 6], "09:40", 5, "Solo agua y el limpiador de pisos de siempre. Los productos fuertes son de los adultos."],
  [V, "hogar", "Doblar y guardar mi ropa", S, [1, 3], "09:45", 10, "Si no se dobla hoy, se queda en la cesta de ropa limpia."],
  [V, "estudio", "Matemáticas", S, LS, "10:00", 60],
  [V, "libre", "Tiempo libre", S, LS, "11:00", 125],
  [V, "hogar", "Lavar y secar platos del almuerzo", S, LV, "14:20", 25, "Lavar, secar y guardar. Incluye las ollas."],
  [V, "hogar", "Lavar y secar platos del almuerzo", S, [6], "13:45", 25, "Lavar, secar y guardar. Incluye las ollas."],
  [V, "terapia", "Terapia física", S, [0], "14:00", 60, "Sigue las indicaciones del profesional que la supervisa."],
  [V, "descanso", "Descanso después de almorzar", S, LV, "14:45", 15],
  [V, "descanso", "Descanso después de almorzar", S, [6], "14:15", 45],
  [V, "terapia", "Terapia física", S, LS, "15:00", 60, "Sigue las indicaciones del profesional que la supervisa."],
  [V, "lectura", "Lectura", S, LS, "16:00", 60],
  [V, "recreacion", "Actividad física o juego", S, LV, "17:00", 60, "Según lo que permita su terapia."],
  [V, "libre", "Tiempo libre", S, TODA, "20:00", 90, "La última media hora, sin pantallas."],
  // Temporada escolar
  [E, "hogar", "Barrer", M, [3], "04:30", 20],
  [E, "hogar", "Trapear", M, [3, 5], "04:50", 20],
  [E, "descanso", "Descanso y recuperación", M, LV, "13:00", 45],
  [E, "descanso", "Descanso y recuperación", M, [6], "12:15", 60],
  [E, "hogar", "Preparar el almuerzo", M, LV, "12:10", 45, "Queda listo antes del descanso; se calienta cuando llega Samuel."],
  [E, "hogar", "Preparar el almuerzo", M, [6], "13:20", 45],
  [E, "hogar", "Lavar y secar platos del almuerzo", M, [2, 4], "14:45", 15],
  [E, "hogar", "Lavar y secar platos del almuerzo", M, [6], "14:45", 15],
  [E, "hogar", "Lavar uniformes y ropa de diario", M, [1, 3, 5], "15:05", 15, "Día de lavado: uniforme, ropa de trabajo y medias. Ciclo corto."],
  [E, "hogar", "Doblar y guardar mi ropa", M, [2], "15:05", 10, "Si no se dobla hoy, se queda en la cesta de ropa limpia."],
  [E, "hogar", "Limpiar el baño", M, [1], "15:20", 35],
  [E, "hogar", "Tender uniformes y ropa", M, [1, 3, 5], "15:55", 20, "Extenderla el mismo día, apenas termine la lavadora."],
  [E, "descanso", "Tiempo personal", M, LV, "16:20", 75],
  [E, "hogar", "Preparar la cena", M, [1, 3, 5], "17:40", 35],
  [E, "hogar", "Preparar la cena", M, [6], "18:00", 30],
  [E, "comida", "Almuerzo", ["mama", "samuel"], LS, "14:15", 30],
  [E, "hogar", "Preparar el desayuno", P, LS, "04:10", 20],
  [E, "hogar", "Barrer", P, [1, 5], "04:30", 20],
  [E, "hogar", "Trapear", P, [1], "04:50", 20],
  [E, "hogar", "Lavar y secar platos del desayuno", P, LS, "05:10", 10],
  [E, "hogar", "Organizar la habitación de los adultos", P, [2, 4], "05:20", 15],
  [E, "hogar", "Doblar y guardar mi ropa", P, [2], "05:35", 10, "Si no se dobla hoy, se queda en la cesta de ropa limpia."],
  [E, "hogar", "Sacar la basura", P, [1, 3, 5], "18:05", 10, "Solo se puede sacar de 6:00 a 7:00 p. m."],
  [E, "hogar", "Preparar la cena", P, [2, 4], "18:05", 15, "Calentar lo adelantado el sábado."],
  [E, "hogar", "Lavar y secar platos de la cena", P, LV, "18:45", 15],
  [E, "descanso", "Tiempo personal", P, LV, "19:50", 40],
  [E, "pareja", "Tiempo de pareja", PM, LV, "19:20", 30],
  [E, "comida", "Cena en familia", TODOS, LV, "18:20", 25],
  [E, "comida", "Desayuno", S, LS, "04:30", 20],
  [E, "terapia", "Terapia física", S, [0], "09:00", 60, "Sigue las indicaciones del profesional que la supervisa."],
  [E, "orden", "Uniforme sucio a la cesta", S, LS, "14:05", 5, "Revisar los bolsillos."],
  [E, "hogar", "Lavar y secar platos del almuerzo", S, [1, 3, 5], "14:45", 15],
  [E, "hogar", "Doblar y guardar mi ropa", S, [6], "14:45", 10, "Si no se dobla hoy, se queda en la cesta de ropa limpia."],
  [E, "descanso", "Descanso después de clases", S, LS, "15:00", 45],
  [E, "terapia", "Terapia física", S, LS, "15:45", 60, "Sigue las indicaciones del profesional que la supervisa."],
  [E, "estudio", "Matemáticas", S, LV, "16:50", 30, "Media hora para no recargar la tarde. Se puede ampliar en Configuración."],
  [E, "hogar", "Limpiar mi habitación", S, [6], "16:50", 25],
  [E, "orden", "Ordenar mi habitación y mis cosas", S, LV, "17:20", 10, "Dejar listo el uniforme de mañana."],
  [E, "libre", "Tiempo libre o juego", S, LV, "17:30", 50],
  [E, "lectura", "Lectura", S, LV, "18:45", 30, "Lectura tranquila antes de dormir, sin pantallas."],
  [E, "lectura", "Lectura", S, [6], "19:30", 30],
  [E, "libre", "Tiempo libre", S, [6], "20:00", 30],
  // Las dos épocas
  [AMBAS, "descanso", "Descanso al llegar del trabajo", M, [0], "12:10", 45],
  [AMBAS, "descanso", "Siesta y recuperación", M, [0], "13:45", 60],
  [AMBAS, "descanso", "Tiempo personal", M, [6], "15:30", 120],
  [AMBAS, "descanso", "Descanso y tiempo personal", P, [0], "09:00", 135],
  [AMBAS, "descanso", "Descanso al llegar del trabajo", P, [6], "15:00", 45],
  [AMBAS, "hogar", "Lavar la ropa en lavadora", P, [6], "15:45", 10, "Día de lavado: sábanas, toallas y lo que falte."],
  [AMBAS, "hogar", "Adelantar comidas de la semana", P, [6], "15:55", 60],
  [AMBAS, "hogar", "Tender la ropa", P, [6], "16:55", 20, "Extenderla el mismo día, apenas termine la lavadora."],
  [AMBAS, "hogar", "Lavar y secar platos de la cena", P, [6], "19:05", 15],
  [AMBAS, "descanso", "Tiempo personal", P, [6], "20:00", 75],
  [AMBAS, "pareja", "Tiempo de pareja", PM, [6], "19:20", 40],
  [AMBAS, "comida", "Almuerzo en familia", TODOS, [0], "13:00", 40, "Día libre, sin turnos: algo sencillo, comprado o entre todos. Cada uno lava lo que usa."],
  [AMBAS, "familia", "Tarde en familia", TODOS, [0], "15:00", 180, "Elijan entre todos: parque, helado, fútbol, película o una salida. Es una hora propuesta: confírmenla según la disponibilidad de cada uno."],
  [AMBAS, "comida", "Cena en familia", TODOS, [0], "18:20", 25, "Día libre, sin turnos: algo sencillo, comprado o entre todos. Cada uno lava lo que usa."],
  [AMBAS, "comida", "Cena en familia", TODOS, [6], "18:35", 30],
  [AMBAS, "familia", "Revisar juntos la semana", TODOS, [0], "18:45", 15, "Celebrar lo que salió bien y elegir lo prioritario. No es para recuperar atrasos."],
  [AMBAS, "comida", "Desayuno", ["papa", "samuel"], [0], "08:30", 30, "Día libre, sin turnos: algo sencillo, comprado o entre todos. Cada uno lava lo que usa."],
  [AMBAS, "recreacion", "Deporte o juego con papá", ["papa", "samuel"], [6], "17:15", 45, "Según lo que permita la terapia de Samuel."],
  [AMBAS, "libre", "Lectura por gusto, si quiere", S, [0], "10:15", 60],
  [AMBAS, "libre", "Tiempo libre", S, [0], "11:15", 105],
];

const agreements: [string, string[]][] = [
  ["Cumplir las tareas que me corresponden o avisar a tiempo si no puedo", TODOS],
  ["Mantener ordenada mi habitación y recoger mis cosas", TODOS],
  ["Respetar los horarios acordados", TODOS],
  ["Usar bien el celular: sin celular en la mesa ni en la última media hora antes de dormir", TODOS],
  ["Colaborar con el hogar sin esperar a que lo haga siempre la misma persona", TODOS],
  ["Respetar el descanso de los demás", TODOS],
  ["Cumplir mis rutinas de estudio, terapia y lectura", S],
  ["Lavar lo de repostería por turnos entre papá y Samuel, solo cuando los dos estén en descanso", [...P, ...S]],
  ["Ropa sucia en la cesta de sucia y ropa limpia en la cesta de limpia hasta doblarla", TODOS],
  ["La última persona en levantarse tiende la cama, y cada uno extiende su toalla", TODOS],
  ["La losa que se lava también se seca y se guarda, y la ropa que se lava se extiende el mismo día", TODOS],
  ["El domingo es libre: descansamos y compartimos", TODOS],
  ["Hablar con respeto cuando algo no se cumplió", TODOS],
];

export function seedOps(from: string, familyName?: string, withSchedule = true): Op[] {
  const config: Op = { type: "set", col: "config", id: FAMILY, data: seedConfig(from, familyName) };
  if (!withSchedule) return [config];
  const n = (i: number) => String(i + 1).padStart(3, "0");
  return [
    ...blocks.map(([member, kind, label, modes, days, start, end, confirmed], i): Op => ({ type: "set", col: "blocks", id: `b${n(i)}`, data: { id: `b${n(i)}`, member, kind, label, modes, days, start, end, confirmed } satisfies Block })),
    ...activities.map(([modes, cat, title, members, days, start, dur, notes = ""], i): Op => ({ type: "set", col: "series", id: `s${n(i)}`, data: { id: `s${n(i)}`, title, cat, members, modes, days, once: null, start, dur, notes, from, until: null } satisfies Series })),
    ...agreements.map(([text, members], i): Op => ({ type: "set", col: "agreements", id: `c${n(i)}`, data: { id: `c${n(i)}`, text, members, active: true } satisfies Agreement })),
    config, // al final: su existencia indica que la carga quedó completa
  ];
}
