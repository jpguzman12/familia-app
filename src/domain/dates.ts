/** Fechas locales como "AAAA-MM-DD" y horas como "HH:MM". */
const pad = (n: number) => String(n).padStart(2, "0");
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => iso(new Date());
export const parse = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const weekday = (s: string) => parse(s).getDay();
export const monday = (s: string) => addDays(s, -((weekday(s) + 6) % 7));
export const weekDates = (mon: string) => Array.from({ length: 7 }, (_, i) => addDays(mon, i));
export const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(parse(s)) === s;

export const WEEK = [1, 2, 3, 4, 5, 6, 0];
export const DAY_NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
export const DAY_SHORT = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
export const MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

export const isTime = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
export const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
export const fromMin = (n: number) => { const v = ((n % 1440) + 1440) % 1440; return `${pad(Math.floor(v / 60))}:${pad(v % 60)}`; };
export const clock = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? "a. m." : "p. m."}`; };
export const span = (min: number) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h && m ? `${h} h ${m} min` : h ? `${h} h` : `${m} min`; };
export const shortDate = (s: string) => `${parse(s).getDate()} ${MONTHS[parse(s).getMonth()].slice(0, 3).toLowerCase()}`;
export const longDate = (s: string) => `${DAY_NAMES[weekday(s)]} ${parse(s).getDate()} de ${MONTHS[parse(s).getMonth()].toLowerCase()}`;
export const weekLabel = (mon: string) => `${shortDate(mon)} al ${shortDate(addDays(mon, 6))} de ${parse(addDays(mon, 6)).getFullYear()}`;
export const stamp = (isoTime: string) => { const d = new Date(isoTime); return `${shortDate(iso(d))}, ${clock(`${pad(d.getHours())}:${pad(d.getMinutes())}`)}`; };
