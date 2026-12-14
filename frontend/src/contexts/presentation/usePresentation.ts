import { useContext } from "react";
import { PresentationContext, type PresentationContextType } from "./PresentationContext";

/**
 * Hook para acessar o contexto da apresentação
 *
 * @throws {Error} Se usado fora do PresentationProvider
 */
export const usePresentation = (): PresentationContextType => {
  const context = useContext(PresentationContext);

  if (!context) {
    throw new Error(
      "usePresentation deve ser usado dentro de um PresentationProvider. " +
        "Certifique-se de envolver seu componente com <PresentationProvider>."
    );
  }

  return context;
};