import { createContext } from 'react';

export interface HideResponsesContextType {
  hideResponses: boolean;
  toggleHideResponses: () => void;
  setCurrentPresentation: (presentationId: string) => void;
}

export const HideResponsesContext = createContext<HideResponsesContextType | undefined>(undefined);