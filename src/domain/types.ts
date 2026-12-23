/** Modelo de datos. No depende de React ni de dónde se guarda la información. */
export type Mode = "vacaciones" | "escolar";
export type Category =
  | "hogar" | "estudio" | "lectura" | "terapia" | "orden"
  | "recreacion" | "libre" | "descanso" | "pareja" | "familia" | "comida";
export type Status = "pendiente" | "proceso" | "hecha" | "incumplida";
export type BlockKind = "trabajo" | "clases" | "sueno" | "traslado" | "otro";
export type MemberColor = "azul" | "rosa" | "verde" | "morado" | "naranja";

export type Member = { id: string; name: string; color: MemberColor; adult: boolean };

/** Modalidad vigente desde una fecha. Guardar el historial evita que un cambio de hoy altere semanas pasadas. */
export type ModeEntry = { from: string; mode: "auto" | Mode; vacationMonths: number[] };

export type Config = { familyName: string; members: Member[]; modeLog: ModeEntry[]; restDays: number[] };

/** Horario fijo de una persona: trabajo, clases, sueño… Puede cruzar la medianoche. */
export type Block = {
  id: string; member: string; kind: BlockKind; label: string; modes: Mode[]; days: number[];
  start: string; end: string; confirmed: boolean;
};

/** Actividad. Con `once` ocurre un solo día; sin él se repite en `days` durante `modes`, entre `from` y `until`. */
export type Series = {
  id: string; title: string; cat: Category; members: string[]; modes: Mode[]; days: number[];
  once?: string | null; start: string; dur: number; notes?: string; from: string; until?: string | null;
};

export type Override = Partial<Pick<Series, "title" | "cat" | "members" | "start" | "dur" | "notes">> & { date?: string };
/** Lo que pasó con una actividad en una fecha concreta. */
export type Mark = { st?: Status | null; at?: string | null; ov?: Override | null; /** Lo que la familia escribió sobre cómo salió. */ txt?: string | null; del?: boolean | null };
export type WeekDoc = { marks?: Record<string, Mark | null>; note?: string };

export type Agreement = { id: string; text: string; members: string[]; active: boolean };
export type Incident = {
  id: string; date: string; agreement: string; members: string[]; what: string; why: string;
  action: string; commitment: string; review: string; resolved: boolean;
};

export type Data = {
  config: Record<string, Config>;
  series: Record<string, Series>;
  blocks: Record<string, Block>;
  weeks: Record<string, WeekDoc>;
  agreements: Record<string, Agreement>;
  incidents: Record<string, Incident>;
};
export type Col = keyof Data;

export type Occurrence = {
  id: string; seriesId: string; origDate: string; date: string; title: string; cat: Category; members: string[];
  start: string; dur: number; notes: string; status: Status; doneAt: string | null; comment: string; recurring: boolean;
};

/** Cambio de datos. `merge` combina campos, para que dos dispositivos no se pisen al marcar tareas distintas. */
export type Op =
  | { type: "set"; col: Col; id: string; data: object }
  | { type: "merge"; col: Col; id: string; data: object }
  | { type: "del"; col: Col; id: string };
