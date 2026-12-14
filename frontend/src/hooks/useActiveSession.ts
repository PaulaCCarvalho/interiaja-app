import { useState, useEffect, useCallback } from "react";
import { api } from "../lib/axiosConfig";
import type { ActiveSession } from "../types/session";

export const useActiveSession = (presentationId: string | undefined) => {
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkActiveSession = useCallback(async () => {
    if (!presentationId) return;

    setIsLoading(true);
    setError(null);

    try {
      // Endpoint para verificar sessão ativa para esta apresentação
      const response = await api.get<ActiveSession | null>(
        `/sessions/active?presentationId=${presentationId}`,
      );

      setActiveSession(response.data || null);
    } catch (err) {
      console.error("Erro ao verificar sessão ativa:", err);
      setError(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setIsLoading(false);
    }
  }, [presentationId]);

  useEffect(() => {
    if (presentationId) {
      checkActiveSession();
    }
  }, [presentationId, checkActiveSession]);

  return {
    activeSession,
    isLoading,
    error,
    checkActiveSession,
  };
};
