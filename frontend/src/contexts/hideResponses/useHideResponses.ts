import { useContext } from 'react';
import { HideResponsesContext } from './HideResponsesContext';

export const useHideResponses = () => {
  const context = useContext(HideResponsesContext);
  if (!context) {
    throw new Error('useHideResponses must be used within HideResponsesProvider');
  }
  return context;
};