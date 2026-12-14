import { createContext, useContext } from "react";
import type { SessionContextType } from "./SessionContextTypes";

export const SessionContext = createContext<SessionContextType | undefined>(
  undefined
);

export const useSession = (): SessionContextType => {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error("useSession deve ser usado dentro de um SessionProvider");
  }
  return context;
};
