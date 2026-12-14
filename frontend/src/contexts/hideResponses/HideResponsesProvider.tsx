import React, { useState, useCallback, useEffect, ReactNode } from 'react';
import { HideResponsesContext } from './HideResponsesContext';

interface HideResponsesProviderProps {
  children: ReactNode;
}

export const HideResponsesProvider = ({ children }: HideResponsesProviderProps) => {
  const [currentPresentationId, setCurrentPresentationId] = useState<string | null>(null);
  const [hideResponses, setHideResponses] = useState(false);

  useEffect(() => {
    if (currentPresentationId) {
      const saved = localStorage.getItem(`presentation_hide_responses_${currentPresentationId}`);
      setHideResponses(saved === 'true');
    }
  }, [currentPresentationId]);

  const toggleHideResponses = useCallback(() => {
    setHideResponses(prev => {
      const newValue = !prev;
      if (currentPresentationId) {
        localStorage.setItem(`presentation_hide_responses_${currentPresentationId}`, String(newValue));
      }
      return newValue;
    });
  }, [currentPresentationId]);

  const setCurrentPresentation = useCallback((presentationId: string) => {
    setCurrentPresentationId(presentationId);
  }, []);

  return (
    <HideResponsesContext.Provider value={{ hideResponses, toggleHideResponses, setCurrentPresentation }}>
      {children}
    </HideResponsesContext.Provider>
  );
};