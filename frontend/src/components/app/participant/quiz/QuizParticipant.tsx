import React from "react";
import {
  Send,
  AlertCircle,
  Info,
  RefreshCw,
  MessageSquare,
  MessageCircleQuestionMark,
} from "lucide-react";
import { Button } from "../../../ui/button";
import { useQuiz } from "../../../../hooks/useQuiz";
import type { QuizSlide } from "../../../../types/quiz";
import { SuccessCard } from "@/components/commons/SuccessCard";
import { useSlideTimer } from "@/hooks/useSlideTimer";

interface QuizParticipantProps {
  slide: QuizSlide;
  onSubmit: (question: string, responseTime?: number) => Promise<void> | void;
  sessionId?: string;
  participantCount?: number;
  isCurrentSlide?: boolean;
}

export const QuizParticipant: React.FC<QuizParticipantProps> = ({
  slide,
  onSubmit,
  sessionId,
  participantCount,
  isCurrentSlide = true,
}) => {
  const { recordResponseTime } = useSlideTimer({
    slideId: slide.id,
    isCurrentSlide,
  });

  const {
    questionInput,
    setQuestionInput,
    characterCount,
    hasSubmitted,
    isSubmitting,
    showSuccess,
    maxLength,
    minLength,
    isRequired,
    allowMultipleSubmissions,
    description,
    instructions,
    isOverLimit,
    isNearLimit,
    isMinLengthMet,
    canSubmit,
    handleSubmitQuestion,
    handleResetForNewResponse,
  } = useQuiz({
    slide,
    isParticipant: true,
    onQuestionSubmit: async (question: string, responseTime?: number) => {
      const finalResponseTime = responseTime ?? recordResponseTime();

      if (onSubmit) {
        await onSubmit(question, finalResponseTime);
      }
    },
    sessionId,
  });

  const adaptedHandleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && canSubmit) {
      e.preventDefault();
      handleSubmitQuestion();
    }
  };

  if (showSuccess && !isSubmitting) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <SuccessCard
          isVisible={true}
          variant="wordcloud"
          message="Pergunta Enviada!"
          subtitle="Sua pergunta foi enviada ao professor com sucesso"
          submittedValue={questionInput}
          participantCount={participantCount}
          showWaitingMessage={true}
        />
      </div>
    );
  }

  // Se já enviou e não permite múltiplas submissões, mostra mensagem de aguardo
  if (hasSubmitted && !allowMultipleSubmissions && !showSuccess) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <SuccessCard
          isVisible={true}
          variant="wordcloud"
          message="Pergunta Enviada!"
          subtitle="Você já enviou uma pergunta. Aguarde a resposta do professor."
          participantCount={participantCount}
          showWaitingMessage={true}
        />
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Cabeçalho com ícone e descrição */}
      <div className="flex items-center justify-center gap-3 mb-4">
        <div className="p-1 bg-linear-to-r from-purple-50 to-pink-50 rounded-full">
          <MessageCircleQuestionMark className="h-6 w-6 text-purple-600" />
        </div>
        <div className="text-lg font-semibold text-gray-900 text-center">
          {description || "Envie sua pergunta ao professor"}
        </div>
      </div>

      {/* Instruções */}
      {instructions && instructions.trim() && (
        <div className="mb-6 p-4 bg-purple-50 border border-purple-200 rounded-xl text-center mx-4">
          <div className="flex items-start justify-center gap-2">
            <Info className="h-4 w-4 text-purple-500 mt-0.5 shrink-0" />
            <div className="text-sm text-purple-700">{instructions}</div>
          </div>
        </div>
      )}

      <div className="p-4 sm:p-6">
        <div className="space-y-6">
          <div className="space-y-3">
            <div
              className={`
                relative overflow-hidden rounded-lg border-2 
                ${
                  isOverLimit
                    ? "border-red-500"
                    : isNearLimit
                      ? "border-yellow-500"
                      : "border-gray-300"
                }
                ${hasSubmitted && !allowMultipleSubmissions ? "opacity-60" : ""}
                ${isSubmitting ? "animate-pulse" : ""}
                transition-all duration-300
                group hover:border-purple-400
                ${questionInput.trim() ? "ring-2 ring-purple-200" : ""}
              `}
            >
              <textarea
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                onKeyDown={adaptedHandleKeyPress}
                placeholder="Digite sua pergunta aqui... (Pressione Enter para enviar)"
                className={`
                  w-full px-4 py-4 text-base sm:text-lg bg-transparent 
                  placeholder:text-gray-400
                  resize-vertical focus:outline-none
                  disabled:cursor-not-allowed disabled:opacity-60
                  transition-all duration-300
                  min-h-[140px]
                `}
                disabled={
                  (hasSubmitted && !allowMultipleSubmissions) || isSubmitting
                }
                maxLength={maxLength}
                rows={6}
              />

              {/* Barra de progresso */}
              <div className="px-4 pb-3 pt-2 border-t border-gray-100 bg-gray-50/50">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <span
                      className={`text-sm font-medium ${
                        isOverLimit
                          ? "text-red-600"
                          : isNearLimit
                            ? "text-yellow-600"
                            : "text-gray-700"
                      }`}
                    >
                      {characterCount}
                    </span>
                    <span className="text-sm text-gray-400">/</span>
                    <span className="text-sm text-gray-500">{maxLength}</span>
                  </div>

                  <div className="flex items-center space-x-2 flex-1 sm:max-w-[200px]">
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all duration-500 ease-out ${
                          isOverLimit
                            ? "bg-red-500"
                            : isNearLimit
                              ? "bg-yellow-500"
                              : "bg-purple-500"
                        }`}
                        style={{
                          width: `${Math.min(
                            (characterCount / maxLength) * 100,
                            100,
                          )}%`,
                        }}
                      />
                    </div>
                    <span
                      className={`text-xs font-medium ${
                        isOverLimit
                          ? "text-red-600"
                          : isNearLimit
                            ? "text-yellow-600"
                            : "text-gray-500"
                      }`}
                    >
                      {Math.round(
                        Math.min((characterCount / maxLength) * 100, 100),
                      )}
                      %
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Avisos de limite */}
            {isOverLimit && (
              <div className="mt-2 flex items-center text-red-600 text-sm">
                <AlertCircle className="h-4 w-4 mr-1 shrink-0" />
                <span>Limite de caracteres excedido!</span>
              </div>
            )}

            {minLength > 0 &&
              characterCount > 0 &&
              characterCount < minLength && (
                <div className="mt-2 flex items-center text-yellow-600 text-sm">
                  <AlertCircle className="h-4 w-4 mr-1 shrink-0" />
                  <span>
                    Mínimo de {minLength} caracteres necessário para uma boa
                    pergunta
                  </span>
                </div>
              )}
          </div>

          {/* Botão de envio */}
          <div className="flex flex-col items-center space-y-4">
            <Button
              onClick={handleSubmitQuestion}
              disabled={!canSubmit}
              size="lg"
              className="w-full py-3 bg-linear-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  <span>Enviando...</span>
                </>
              ) : (
                <>
                  <Send className="h-5 w-5 mr-2" />
                  <span>Enviar Pergunta</span>
                </>
              )}
            </Button>

            {/* Mensagens de validação */}
            {isOverLimit && (
              <div className="flex items-center p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 animate-shake w-full">
                <AlertCircle className="h-4 w-4 mr-2 shrink-0" />
                <span className="text-sm font-medium">
                  Limite de caracteres excedido!
                </span>
              </div>
            )}

            {!questionInput.trim() && isRequired && (
              <div className="flex items-center justify-center p-2 bg-red-50 border border-red-200 rounded-lg text-red-700 w-full">
                <AlertCircle className="h-3 w-3 mr-2 shrink-0" />
                <span className="text-xs">Esta pergunta é obrigatória</span>
              </div>
            )}

            {!questionInput.trim() && !isRequired && (
              <div className="flex items-center justify-center p-3 bg-purple-50 border border-purple-200 rounded-lg text-purple-700 w-full">
                <Info className="h-4 w-4 mr-2" />
                <span className="text-xs sm:text-sm">
                  Digite sua pergunta e clique em enviar para participar
                </span>
              </div>
            )}

            {questionInput.trim() && !isMinLengthMet && (
              <div className="flex items-center justify-center p-2 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-700 w-full">
                <AlertCircle className="h-3 w-3 mr-2 shrink-0" />
                <span className="text-xs">
                  Sua pergunta precisa ter pelo menos {minLength} caracteres
                </span>
              </div>
            )}

            {/* Botão para múltiplas perguntas */}
            {allowMultipleSubmissions && hasSubmitted && (
              <Button
                onClick={handleResetForNewResponse}
                variant="outline"
                className="w-full flex items-center justify-center gap-2 border-purple-200 text-purple-600 hover:bg-purple-50"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Enviar Nova Pergunta</span>
              </Button>
            )}
          </div>

          {/* Como funciona - caixa de informações */}
          <div className="mt-6 p-4 bg-linear-to-r from-gray-50 to-purple-50 rounded-xl border border-gray-200">
            <div className="space-y-2">
              <h4 className="font-medium text-gray-700 flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-purple-500" />
                Como funciona:
              </h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-purple-400 mt-1.5"></div>
                  <span>
                    Suas perguntas aparecem em tempo real para o professor
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-purple-400 mt-1.5"></div>
                  <span>O professor pode responder sua pergunta ao vivo</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-purple-400 mt-1.5"></div>
                  <span>Pressione Enter para enviar rapidamente</span>
                </li>
                {allowMultipleSubmissions && (
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5"></div>
                    <span>Você pode enviar várias perguntas</span>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuizParticipant;
