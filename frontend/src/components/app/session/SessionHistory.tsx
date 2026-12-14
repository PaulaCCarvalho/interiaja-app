import React, { useState, useEffect } from "react";
import {
  Calendar,
  Users,
  MessageSquare,
  Archive,
  RotateCcw,
} from "lucide-react";
import { api } from "../../../lib/axiosConfig";
import type { SessionData } from "../../../types/session";

interface SessionHistoryProps {
  presentationId: string;
}

export const SessionHistory: React.FC<SessionHistoryProps> = ({
  presentationId,
}) => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page] = useState(1);

  useEffect(() => {
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presentationId, page]);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const response = await api.get(
        `/presentations/${presentationId}/sessions/history?page=${page}`,
      );
      setSessions(response.data.sessions);
    } catch (error) {
      console.error("Erro ao carregar histórico:", error);
    } finally {
      setLoading(false);
    }
  };

  const restoreSession = async (sessionId: string) => {
    if (
      !confirm(
        "Restaurar esta sessão criará uma nova sessão baseada nela. Continuar?",
      )
    ) {
      return;
    }

    try {
      const response = await api.post(`/sessions/${sessionId}/restore`);
      // Redirecionar para a nova sessão
      window.location.href = `/presenter/${presentationId}?session=${response.data.id}`;
    } catch (error) {
      console.error("Erro ao restaurar sessão:", error);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Histórico de Sessões</h2>

      {loading ? (
        <div>Carregando...</div>
      ) : (
        <div className="space-y-3">
          {sessions.map((session: SessionData) => (
            <div
              key={session.id}
              className="bg-white rounded-lg shadow p-4 border"
            >
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-semibold
                      ${session.status === "ARCHIVED" ? "bg-blue-100 text-blue-700" : ""}
                      ${session.status === "CLOSED" ? "bg-gray-100 text-gray-700" : ""}
                    `}
                    >
                      {session.status === "ARCHIVED"
                        ? "📦 Arquivada"
                        : "🔒 Encerrada"}
                    </span>
                    <span className="text-xs text-gray-500">
                      Código: {session.code}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-4 mt-3">
                    <div className="flex items-center gap-1 text-sm">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      <span>{formatDate(session.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-1 text-sm">
                      <Users className="h-4 w-4 text-gray-400" />
                      <span>
                        {session.metadata?.totalParticipants || 0} participantes
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-sm">
                      <MessageSquare className="h-4 w-4 text-gray-400" />
                      <span>
                        {session.metadata?.totalResponses || 0} respostas
                      </span>
                    </div>
                  </div>

                  {session.metadata && (
                    <div className="mt-2 text-xs text-gray-500">
                      Duração: {session.metadata.duration} minutos | Apresentações:{" "}
                      {session.metadata.slidesWithResponses} com respostas
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => restoreSession(session.id)}
                    className="p-2 hover:bg-gray-100 rounded-full"
                    title="Restaurar sessão"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => {
                      /* Ver detalhes */
                    }}
                    className="p-2 hover:bg-gray-100 rounded-full"
                    title="Ver detalhes"
                  >
                    <Archive className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
