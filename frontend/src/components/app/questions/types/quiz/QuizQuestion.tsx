import React, { useEffect } from "react";
import {
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Users,
  Clock,
  AlertCircle,
  EyeOff,
} from "lucide-react";
import type { QuizSlide } from "../../../../../types/quiz";
import { Button } from "../../../../ui/button";
import { useQuiz } from "../../../../../hooks/useQuiz";
import { QuizStats } from "./QuizStats";
import { motion } from "motion/react";
import { HideResponsesOverlay } from "@/components/commons/HideResponsesOverlay";
import { websocketService } from "@/services/websocketService";

interface QuizQuestionProps {
  slide: QuizSlide;
  onMarkAnswered?: (questionId: string) => void;
  sessionId?: string;
  hideResponses?: boolean;
}

export const QuizQuestion: React.FC<QuizQuestionProps> = ({
  slide,
  onMarkAnswered,
  sessionId,
  hideResponses = false,
}) => {
  const quiz = useQuiz({
    slide,
    isParticipant: false,
    sessionId,
    onMarkAnswered,
  });

  const {
    unansweredQuestions,
    answeredQuestions,
    totalQuestions,
    pendingQuestions,
    answeredQuestionsCount,
    currentQuestion,
    currentQuestionIndex,
    handleMarkAnswered,
    handleNextQuestion,
    handlePreviousQuestion,
    isCurrentSlide,
    currentSessionId,
  } = quiz;

  useEffect(() => {
    if (!isCurrentSlide) return;

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (currentQuestion) {
          handleMarkAnswered(currentQuestion.id);
        }
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        handleNextQuestion();
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePreviousQuestion();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [currentQuestion, handleMarkAnswered, handleNextQuestion, handlePreviousQuestion, isCurrentSlide]);

  // Função para marcar pergunta como respondida via WebSocket
  const handleMarkAsAnswered = (questionId: string) => {
    if (!currentSessionId) {
      console.error("No session ID available");
      return;
    }
    
    websocketService.emit("mark_quiz_answered", {
      sessionId: currentSessionId,
      slideId: slide.id,
      questionId: questionId,
    });
    
    if (onMarkAnswered) {
      onMarkAnswered(questionId);
    }
  };

  const hasQuestions = totalQuestions > 0;
  const hasPendingQuestions = pendingQuestions > 0;

  const getOverlayMessage = () => {
    if (!hasQuestions) {
      return "Aguardando perguntas dos participantes";
    }
    if (!hasPendingQuestions) {
      return "Todas as perguntas foram respondidas";
    }
    return "Perguntas ocultas pelo apresentador";
  };

  const renderContent = () => {
    if (totalQuestions === 0) {
      return (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center h-64 space-y-4"
        >
          <MessageSquare className="w-16 h-16 text-purple-300" />
          <h3 className="text-2xl font-semibold text-purple-600">
            Aguardando perguntas
          </h3>
          <p className="text-gray-500 text-center max-w-md">
            As perguntas dos participantes aparecerão aqui em tempo real.
          </p>
          <div className="text-sm text-gray-400 mt-4 flex items-center gap-1">
            <AlertCircle className="w-4 h-4" />
            <span>Nenhuma pergunta recebida ainda</span>
          </div>
        </motion.div>
      );
    }

    if (pendingQuestions === 0) {
      return (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center h-64 space-y-4"
        >
          <CheckCircle className="w-16 h-16 text-green-500" />
          <h3 className="text-2xl font-semibold text-green-600">
            Todas as perguntas respondidas!
          </h3>
          <p className="text-gray-500">
            {answeredQuestionsCount} pergunta(s) respondida(s)
          </p>
        </motion.div>
      );
    }

    if (!currentQuestion) {
      return (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center h-64 space-y-4"
        >
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
          <p className="text-gray-500">Carregando perguntas...</p>
        </motion.div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Estatísticas */}
        <QuizStats
          totalQuestions={totalQuestions}
          answeredQuestions={answeredQuestionsCount}
          pendingQuestions={pendingQuestions}
        />

        {/* Pergunta atual */}
        <motion.div
          key={currentQuestion.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-linear-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-2xl p-6 shadow-lg"
        >
          {/* Header da pergunta */}
          <div className="flex justify-between items-start mb-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-purple-500" />
              <span className="text-sm font-medium text-purple-700">
                Pergunta #{currentQuestion.position || currentQuestionIndex + 1}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {slide.settings?.showParticipantName !== false && (
                <div className="flex items-center gap-1 text-sm text-purple-600 bg-purple-100 px-3 py-1 rounded-full">
                  <Users className="w-4 h-4" />
                  <span>{currentQuestion.participantName}</span>
                </div>
              )}

              <div className="flex items-center gap-1 text-sm text-purple-500">
                <Clock className="w-4 h-4" />
                <span>
                  {new Date(currentQuestion.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            </div>
          </div>

          {/* Pergunta */}
          <p className="text-xl leading-relaxed text-gray-800 mb-6">
            {currentQuestion.question}
          </p>

          {/* Ações */}
          <div className="flex justify-between items-center pt-4 border-t border-purple-200">
            <div className="text-sm text-purple-600">
              Pressione{" "}
              <kbd className="px-2 py-1 bg-purple-100 rounded border text-purple-700">
                Espaço
              </kbd>{" "}
              ou{" "}
              <kbd className="px-2 py-1 bg-purple-100 rounded border text-purple-700">
                Enter
              </kbd>{" "}
              para marcar como respondida
            </div>

            <div className="flex gap-3">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePreviousQuestion}
                  disabled={currentQuestionIndex === 0}
                  className="border-purple-300 text-purple-600 hover:bg-purple-100"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>

                <span className="text-sm text-purple-700 min-w-[60px] text-center">
                  {currentQuestionIndex + 1} / {pendingQuestions}
                </span>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNextQuestion}
                  disabled={currentQuestionIndex === pendingQuestions - 1}
                  className="border-purple-300 text-purple-600 hover:bg-purple-100"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>

              <Button
                onClick={() => handleMarkAsAnswered(currentQuestion.id)}
                className="bg-linear-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white flex items-center gap-2 shadow-md"
              >
                <CheckCircle className="w-4 h-4" />
                Respondida
              </Button>
            </div>
          </div>
        </motion.div>

        {/* Próximas perguntas */}
        {pendingQuestions > 1 && (
          <div className="bg-linear-to-br from-purple-50 to-pink-50 rounded-lg p-4 border border-purple-200">
            <h4 className="font-medium text-purple-700 mb-3">
              Próximas perguntas ({pendingQuestions - 1})
            </h4>
            <div className="space-y-2">
              {unansweredQuestions.slice(1, 4).map((question) => (
                <motion.div
                  key={question.id}
                  whileHover={{ scale: 1.02 }}
                  className="p-3 bg-white border border-purple-200 rounded-lg shadow-sm"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="text-sm text-gray-700 line-clamp-2">
                        {question.question}
                      </p>
                      <span className="text-xs text-purple-500">
                        {question.participantName}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Perguntas respondidas */}
        {answeredQuestions.length > 0 && (
          <div className="bg-green-50 rounded-lg p-4 border border-green-200">
            <h4 className="font-medium text-green-700 mb-3">
              Perguntas respondidas ({answeredQuestions.length})
            </h4>
            <div className="space-y-2">
              {answeredQuestions.slice(0, 3).map((question) => (
                <motion.div
                  key={question.id}
                  whileHover={{ scale: 1.01 }}
                  className="p-2 bg-white border border-green-200 rounded-lg flex items-center gap-2"
                >
                  <CheckCircle className="w-3 h-3 text-green-500" />
                  <span className="text-xs text-gray-500 truncate">
                    {question.participantName}: {question.question.substring(0, 50)}...
                  </span>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full h-full relative">
      <HideResponsesOverlay 
        visible={hideResponses && hasQuestions}
        message={getOverlayMessage()}
      >
        {renderContent()}
      </HideResponsesOverlay>

      {hideResponses && hasQuestions && hasPendingQuestions && (
        <div className="absolute bottom-4 right-4 z-20">
          <div className="bg-gray-800/80 backdrop-blur-sm text-white text-xs px-3 py-1.5 rounded-full flex items-center gap-2">
            <EyeOff className="w-3 h-3" />
            <span>
              {pendingQuestions} pergunta(s) aguardando
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuizQuestion;