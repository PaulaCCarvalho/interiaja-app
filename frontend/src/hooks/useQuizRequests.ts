import { useRef, useCallback } from 'react';
import { websocketService } from '../services/websocketService';

export const useQuizRequests = () => {
    const requestTimersRef = useRef<Record<string, NodeJS.Timeout>>({});
    const lastRequestRef = useRef<Record<string, number>>({});
    const isRequestingRef = useRef<Record<string, boolean>>({});
    
    const getAllQuizQuestions = useCallback((
        sessionId: string, 
        slideId: string, 
        force = false
    ) => {
        const requestKey = `${sessionId}-${slideId}`;
        const now = Date.now();
        const lastRequest = lastRequestRef.current[requestKey] || 0;
        
        if (isRequestingRef.current[requestKey]) {
            return;
        }
        
        if (!force && now - lastRequest < 30000) {
            return;
        }
        
        if (requestTimersRef.current[requestKey]) {
            clearTimeout(requestTimersRef.current[requestKey]);
        }
        
        isRequestingRef.current[requestKey] = true;
        
        requestTimersRef.current[requestKey] = setTimeout(() => {
            websocketService.getAllQuizQuestions({ sessionId, slideId });
            lastRequestRef.current[requestKey] = Date.now();
            
            setTimeout(() => {
                isRequestingRef.current[requestKey] = false;
            }, 5000);
        }, force ? 0 : 500);
        
    }, []);
    
    const cleanup = useCallback(() => {
        Object.values(requestTimersRef.current).forEach(timer => {
            clearTimeout(timer);
        });
        requestTimersRef.current = {};
        isRequestingRef.current = {};
    }, []);
    
    return {
        getAllQuizQuestions,
        cleanup
    };
};