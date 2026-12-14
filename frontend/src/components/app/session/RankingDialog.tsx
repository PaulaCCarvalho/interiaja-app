/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../ui/dialog";
import { ScrollArea } from "../../ui/scroll-area";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import {
  Trophy,
  Medal,
  Clock,
  CheckCircle,
  Loader2,
  Users,
  Award,
  Zap,
  BarChart3,
  RefreshCw,
  ExternalLink,
  XCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { api } from "@/lib/axiosConfig";

interface ResponseSummary {
  slideId: string;
  slideType: string;
  slideQuestion: string;
  responseTime: number | null;
  respondedAt: string;
  isCorrect: boolean;
  score: number;
}

interface ParticipantRanking {
  participantId: string;
  name: string;
  score: number;
  details: {
    totalResponses: number;
    correctAnswers: number;
    incorrectAnswers: number; 
    averageResponseTime: number;
    fastestResponseTime: number | null;
    lastResponseAt: string | null;
  };
  responses: ResponseSummary[];
}

interface RankingData {
  sessionId: string;
  participants: ParticipantRanking[];
  totalParticipants: number;
  generatedAt: string;
}

interface RankingDialogProps {
  sessionId: string;
  presentationId?: string;
  disabled?: boolean;
  onExitFullscreen?: () => void;
}

export const RankingDialog: React.FC<RankingDialogProps> = ({
  sessionId,
  presentationId,
  disabled = false,
  onExitFullscreen,
}) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [ranking, setRanking] = useState<RankingData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRanking = async () => {
    if (!sessionId) return;

    setIsLoading(true);
    setError(null);
    try {
      const response = await api.get(`/sessions/${sessionId}/ranking`);
      setRanking(response.data);
    } catch (err: any) {
      console.error("Erro ao buscar ranking:", err);
      setError(err.response?.data?.error || "Falha ao carregar o ranking.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchRanking();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, sessionId]);

  const handleGoToReports = () => {
    setOpen(false);

    if (onExitFullscreen) {
      onExitFullscreen();
    }

    setTimeout(() => {
      if (presentationId) {
        navigate(`/presentations/reports?presentationId=${presentationId}`);
      } else {
        navigate("/presentations/reports");
      }
    }, 100);
  };

  const handleRefresh = () => {
    fetchRanking();
  };

  const getMedalColor = (index: number) => {
    switch (index) {
      case 0:
        return "text-yellow-500";
      case 1:
        return "text-gray-400";
      case 2:
        return "text-amber-700";
      default:
        return "text-gray-300";
    }
  };

  const getMedalIcon = (index: number) => {
    switch (index) {
      case 0:
        return <Trophy className="h-5 w-5 fill-yellow-500 text-yellow-500" />;
      case 1:
        return <Medal className="h-5 w-5 fill-gray-400 text-gray-400" />;
      case 2:
        return <Medal className="h-5 w-5 fill-amber-700 text-amber-700" />;
      default:
        return (
          <span className="text-sm font-bold w-5 text-center">{index + 1}</span>
        );
    }
  };

  const formatTime = (seconds: number): string => {
    if (seconds < 0) return "0s";
    if (seconds < 60) return `${Math.round(seconds)}s`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.round(seconds % 60);
    return `${minutes}m ${remainingSeconds}s`;
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          disabled={disabled}
          className="h-8 w-8 rounded-full"
          title="Ver ranking da sessão"
        >
          <Award className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="min-w-[70vw] max-h-[85vh] bg-white rounded-2xl p-0 border-2 border-indigo-100 overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 rounded-t-2xl">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <motion.div
                  animate={{ rotate: [0, 10, -10, 0] }}
                  transition={{ duration: 4, repeat: Infinity }}
                >
                  <Trophy className="h-7 w-7 text-yellow-300 fill-yellow-300" />
                </motion.div>
                <DialogTitle className="text-2xl font-bold text-white">
                  Ranking da Sessão
                </DialogTitle>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRefresh}
                disabled={isLoading}
                className="text-white hover:bg-white/20"
              >
                <RefreshCw
                  className={cn("h-4 w-4 mr-1", isLoading && "animate-spin")}
                />
                Atualizar
              </Button>
            </div>
            <DialogDescription className="text-indigo-100 mt-2">
              Classificação dos participantes baseada em respostas, precisão e
              tempo.
            </DialogDescription>
          </DialogHeader>
        </div>

        <ScrollArea className="max-h-[calc(85vh-140px)]">
          <div className="p-6">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <Loader2 className="h-10 w-10 animate-spin text-indigo-600 mb-4" />
                <p className="text-gray-600">Calculando ranking...</p>
                <p className="text-xs text-gray-400 mt-2">
                  Isso pode levar alguns segundos.
                </p>
              </div>
            ) : error ? (
              <div className="text-center py-20">
                <p className="text-red-500 mb-4">Erro ao carregar o ranking.</p>
                <Button onClick={fetchRanking} variant="outline">
                  Tentar novamente
                </Button>
              </div>
            ) : ranking ? (
              <div className="space-y-6">
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-br from-blue-50 to-indigo-50 p-4 rounded-xl border border-blue-100 shadow-sm"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Users className="h-4 w-4 text-blue-500" />
                      <div className="text-xs text-blue-600 font-medium uppercase tracking-wide">
                        Participantes
                      </div>
                    </div>
                    <div className="text-3xl font-bold text-blue-700">
                      {ranking.totalParticipants}
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="bg-gradient-to-br from-emerald-50 to-green-50 p-4 rounded-xl border border-emerald-100 shadow-sm"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Zap className="h-4 w-4 text-emerald-500" />
                      <div className="text-xs text-emerald-600 font-medium uppercase tracking-wide">
                        Top Score
                      </div>
                    </div>
                    <div className="text-3xl font-bold text-emerald-700">
                      {ranking.participants[0]?.score || 0}
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="bg-gradient-to-br from-amber-50 to-orange-50 p-4 rounded-xl border border-amber-100 shadow-sm"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Clock className="h-4 w-4 text-amber-500" />
                      <div className="text-xs text-amber-600 font-medium uppercase tracking-wide">
                        Melhor Tempo Médio
                      </div>
                    </div>
                    <div className="text-3xl font-bold text-amber-700">
                      {formatTime(
                        Math.min(
                          ...ranking.participants.map(
                            (p) => p.details.averageResponseTime,
                          ),
                        ),
                      )}
                    </div>
                  </motion.div>
                </div>

                <div className="space-y-3">
                  <h4 className="font-semibold text-gray-800 text-lg flex items-center gap-2">
                    <Award className="h-5 w-5" />
                    Classificação Geral
                  </h4>
                  <AnimatePresence>
                    {ranking.participants.map((participant, index) => (
                      <motion.div
                        key={participant.participantId}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        exit={{ opacity: 0, x: 20 }}
                        className={cn(
                          "p-4 rounded-xl border shadow-sm transition-all",
                          index === 0
                            ? "bg-gradient-to-r from-yellow-50 to-amber-50 border-yellow-200"
                            : "bg-white border-gray-200 hover:shadow-md",
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4 flex-1">
                            <div
                              className={cn(
                                "w-8 flex justify-center",
                                getMedalColor(index),
                              )}
                            >
                              {getMedalIcon(index)}
                            </div>
                            <div>
                              <h5 className="font-semibold text-gray-900">
                                {participant.name}
                              </h5>
                              <div className="flex items-center gap-4 mt-1 text-xs text-gray-500">
                                <span className="flex items-center gap-1">
                                  <CheckCircle className="h-3 w-3 text-green-500" />
                                  {participant.details.correctAnswers} acertos
                                </span>
                                <span className="flex items-center gap-1">
                                  <XCircle className="h-3 w-3 text-red-500" />
                                  {participant.details.incorrectAnswers} erros
                                </span>
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {formatTime(
                                    participant.details.averageResponseTime,
                                  )}{" "}
                                  (médio)
                                </span>
                                <span className="flex items-center gap-1">
                                  <Zap className="h-3 w-3" />
                                  {participant.details.totalResponses} respostas
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <Badge
                              variant={index === 0 ? "default" : "secondary"}
                              className={cn(
                                "text-lg font-bold px-4 py-2",
                                index === 0 &&
                                  "bg-yellow-500 hover:bg-yellow-600",
                              )}
                            >
                              {participant.score}
                            </Badge>
                            <p className="text-[10px] text-gray-400 mt-1">
                              pontos
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 w-full bg-gray-100 rounded-full h-1.5">
                          <div
                            className="bg-indigo-500 h-1.5 rounded-full"
                            style={{
                              width: `${(participant.score / ranking.participants[0].score) * 100}%`,
                            }}
                          />
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                  <div className="text-xs text-gray-400">
                    Ranking gerado em:{" "}
                    {new Date(ranking.generatedAt).toLocaleTimeString()}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleGoToReports}
                    className="gap-2 text-indigo-600 border-indigo-200 hover:bg-indigo-50"
                  >
                    <BarChart3 className="h-4 w-4" />
                    Ver Relatórios Completos
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-20 text-gray-500">
                Nenhum dado de ranking disponível.
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
