import React from "react";
import { Send, AlertCircle, Info, RefreshCw } from "lucide-react";
import { Button } from "../../../ui/button";
import { useOpenEnded } from "../../../../hooks/useOpenEnded";
import type { OpenEndedSlide } from "../../../../types/openEnded";
import { SuccessCard } from "@/components/commons/SuccessCard";
import { useSlideTimer } from "@/hooks/useSlideTimer";

interface OpenEndedParticipantProps {
  slide: OpenEndedSlide;
  onSubmit: (text: string, responseTime?: number) => Promise<void> | void;
  participantCount?: number;
  isCurrentSlide?: boolean;
}

export const OpenEndedParticipant: React.FC<OpenEndedParticipantProps> = ({
  slide,
  onSubmit,
  participantCount,
  isCurrentSlide = true,
}) => {
  const { recordResponseTime } = useSlideTimer({
    slideId: slide.id,
    isCurrentSlide,
  });

  const {
    inputText,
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
    handleInputChange,
    handleSubmit,
    handleKeyPress,
    setInputText,
    setHasSubmitted,
    setShowSuccess,
  } = useOpenEnded({
    slide,
    isParticipant: true,
    onParticipantSubmit: async (text) => {
      const responseTime = recordResponseTime();
      await onSubmit(text, responseTime);
    },
  });

  const handleResetForNewResponse = () => {
    setInputText("");
    setHasSubmitted(false);
    setShowSuccess(false);
  };

  if (showSuccess && !isSubmitting) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <SuccessCard
          isVisible={true}
          variant="feedback"
          message="Resposta Enviada!"
          subtitle="Sua resposta foi registrada com sucesso"
          submittedValue={inputText}
          participantCount={participantCount}
          showWaitingMessage={true}
        />
      </div>
    );
  }

  if (hasSubmitted && !allowMultipleSubmissions && !showSuccess) {
    return (
      <div className="flex items-center justify-center">
        <SuccessCard
          isVisible={true}
          variant="feedback"
          message="Resposta Enviada!"
          subtitle="Você já respondeu a esta pergunta"
          participantCount={participantCount}
          showWaitingMessage={true}
        />
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="text-lg font-semibold text-gray-900 mb-2 text-center">
        {slide.question || ""}
      </div>

      {description && description.trim() && (
        <div className="text-sm text-gray-600 mb-4 text-center">
          {description}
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
                ${
                  hasSubmitted && !allowMultipleSubmissions
                    ? "opacity-60"
                    : ""
                }
                ${isSubmitting ? "animate-pulse" : ""}
                transition-all duration-300
                group hover:border-purple-400
                ${inputText.trim() ? "ring-2 ring-purple-200" : ""}
              `}
            >
              <textarea
                value={inputText}
                onChange={handleInputChange}
                onKeyDown={handleKeyPress}
                placeholder="Digite sua resposta aqui..."
                className={`
                  w-full px-4 py-4 text-base sm:text-lg bg-transparent 
                  placeholder:text-gray-400
                  resize-vertical focus:outline-none
                  disabled:cursor-not-allowed disabled:opacity-60
                  transition-all duration-300
                  min-h-[120px]
                `}
                disabled={
                  (hasSubmitted && !allowMultipleSubmissions) || isSubmitting
                }
                maxLength={maxLength}
                rows={6}
              />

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
                            100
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
                        Math.min((characterCount / maxLength) * 100, 100)
                      )}
                      %
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {isOverLimit && (
              <div className="mt-2 flex items-center text-red-600 text-sm">
                <AlertCircle className="h-4 w-4 mr-1 flex-shrink-0" />
                <span>Limite de caracteres excedido!</span>
              </div>
            )}

            {minLength > 0 &&
              characterCount > 0 &&
              characterCount < minLength && (
                <div className="mt-2 flex items-center text-yellow-600 text-sm">
                  <AlertCircle className="h-4 w-4 mr-1 flex-shrink-0" />
                  <span>Mínimo de {minLength} caracteres necessário</span>
                </div>
              )}
          </div>

          <div className="flex flex-col items-center space-y-4">
            <Button
              onClick={handleSubmit}
              disabled={!canSubmit}
              size="lg"
              className="w-full py-3 bg-linear-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  <span>Enviando...</span>
                </>
              ) : (
                <>
                  <Send className="h-5 w-5 mr-2" />
                  <span>Enviar Resposta</span>
                </>
              )}
            </Button>

            {isOverLimit && (
              <div className="flex items-center p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 animate-shake w-full">
                <AlertCircle className="h-4 w-4 mr-2 shrink-0" />
                <span className="text-sm font-medium">
                  Limite de caracteres excedido!
                </span>
              </div>
            )}

            {!inputText.trim() && isRequired && (
              <div className="flex items-center justify-center p-2 bg-red-50 border border-red-200 rounded-lg text-red-700 w-full">
                <AlertCircle className="h-3 w-3 mr-2 shrink-0" />
                <span className="text-xs">Esta pergunta é obrigatória</span>
              </div>
            )}

            {!inputText.trim() && !isRequired && (
              <div className="flex items-center justify-center p-3 bg-purple-50 border border-purple-200 rounded-lg text-purple-700 w-full">
                <Info className="h-4 w-4 mr-2" />
                <span className="text-xs sm:text-sm">
                  Digite sua resposta e clique em enviar para participar
                </span>
              </div>
            )}

            {inputText.trim() && !isMinLengthMet && (
              <div className="flex items-center justify-center p-2 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-700 w-full">
                <AlertCircle className="h-3 w-3 mr-2 shrink-0" />
                <span className="text-xs">
                  Sua resposta precisa ter pelo menos {minLength} caracteres
                </span>
              </div>
            )}

            {allowMultipleSubmissions && hasSubmitted && (
              <Button
                onClick={handleResetForNewResponse}
                variant="outline"
                className="w-full flex items-center justify-center gap-2 border-purple-200 text-purple-600 hover:bg-purple-50"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Enviar Nova Resposta</span>
              </Button>
            )}
          </div>

          {instructions && instructions.trim() && (
            <div className="mt-4 p-3 bg-purple-50 border border-purple-200 rounded-lg">
              <div className="flex items-start space-x-2">
                <Info className="h-4 w-4 text-purple-600 mt-0.5 shrink-0" />
                <div className="text-sm text-purple-700">{instructions}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OpenEndedParticipant;