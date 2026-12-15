import { createContext, useContext, useMemo, useReducer, useState, type Dispatch, type ReactNode } from "react";

import { initialState, reducer, type Action, type AppState, type Author } from "./orders";

interface StoreValue {
  state: AppState;
  dispatch: Dispatch<Action>;
  role: Author;
  setRole: (role: Author) => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [role, setRole] = useState<Author>("customer");
  const value = useMemo(() => ({ state, dispatch, role, setRole }), [state, role]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside StoreProvider");
  return value;
}

export function nowTime(): string {
  return new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}
