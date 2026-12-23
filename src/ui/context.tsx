import { createContext, useContext, useSyncExternalStore } from "react";
import { getConfig } from "../domain/schedule";
import type { Config, Data, Occurrence } from "../domain/types";
import type { Store } from "../storage/store";

export type Dialog = { type: "actividad"; occ?: Occurrence; date?: string; member?: string } | null;
export type Nav = { week: string; setWeek(w: string): void; day: string; setDay(d: string): void; go(view: string): void; open(d: Dialog): void };

export const StoreContext = createContext<Store>(null!);
export const NavContext = createContext<Nav>(null!);
export const useStore = () => useContext(StoreContext);
export const useNav = () => useContext(NavContext);
export const useStoreState = () => { const s = useStore(); return useSyncExternalStore(s.subscribe, s.get); };
/** Datos y configuración. Solo se usa cuando la familia ya está configurada. */
export function useData(): { data: Data; config: Config } { const { data } = useStoreState(); return { data, config: getConfig(data)! }; }
