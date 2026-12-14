import React from "react";
import {
  AlertCircle,
  HelpCircle,
  CheckCircle2,
  Loader2,
  ChevronRight,
  RotateCw,
  TrendingUp,
  Eye,
  Award,
} from "lucide-react";
import { useFlashcard } from "../../../../hooks/useFlashcard";
import type { FlashcardSlide } from "../../../../types/slides";
import { Button } from "../../../ui/button";
import { ComprehensionLevel } from "../../../../types/flashcard";

interface FlashcardParticipantProps {
  slide: FlashcardSlide;
  sessionId?: string;
  participantId?: string;
  isPresenterView?: boolean;
  disabledButtons?: boolean;
}

export const FlashcardParticipant: React.FC<FlashcardParticipantProps> = ({
  slide,
  sessionId,
  participantId,
  disabledButtons,
}) => {
  const {
    currentCard,
    currentCardIndex,
    isFlipped,
    setIsFlipped,
    isSubmitting,
    lastResponse,
    error,
    goToNextCard,
    handleReview,
    handleReviewBetter,
    handleMastered,
    resetCard,
    hasVotedForCurrentCard,
  } = useFlashcard({
    slide,
    isParticipant: true,
    sessionId,
    participantId,
  });

  if (!currentCard) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 text-lg">Nenhum flashcard disponível</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      {/* Cabeçalho com progresso e estatísticas */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="text-sm text-gray-500 flex items-center gap-2">
            <Eye className="w-4 h-4" />
            <span>
              Card {currentCardIndex + 1} de {slide.flashcards.length}
            </span>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={resetCard}
            disabled={!isFlipped && !lastResponse}
          >
            <RotateCw className="w-4 h-4 mr-2" />
            Reset
          </Button>
        </div>
      </div>

      {/* Card principal com altura dinâmica */}
      <div className="relative">
        {/* Indicador de resposta anterior */}
        {lastResponse && lastResponse.cardId === currentCard.id && (
          <div
            className={`absolute -top-4 left-1/2 transform -translate-x-1/2 z-10 px-4 py-2 rounded-full text-white font-medium flex items-center gap-2 ${
              lastResponse.comprehensionLevel === ComprehensionLevel.MASTERED
                ? "bg-green-500"
                : lastResponse.comprehensionLevel === ComprehensionLevel.REVIEW_BETTER
                  ? "bg-yellow-500"
                  : "bg-red-500"
            }`}
          >
            {lastResponse.comprehensionLevel === ComprehensionLevel.MASTERED && (
              <>
                <Award className="w-4 h-4" />
                <span className="text-xs">Dominado!</span>
              </>
            )}
            {lastResponse.comprehensionLevel === ComprehensionLevel.REVIEW_BETTER && (
              <>
                <TrendingUp className="w-4 h-4" />
                <span className="text-xs">Em progresso</span>
              </>
            )}
            {lastResponse.comprehensionLevel === ComprehensionLevel.REVIEW && (
              <>
                <RotateCw className="w-4 h-4" />
                <span className="text-xs">Revisar novamente</span>
              </>
            )}
          </div>
        )}

        {/* Card com efeito 3D - altura automática baseada no conteúdo */}
        <div
          className="relative min-h-[400px] cursor-pointer perspective-1000"
          onClick={() => !isSubmitting && setIsFlipped(!isFlipped)}
        >
          <div
            className={`relative w-full transition-transform duration-500 transform-style-preserve-3d ${
              isFlipped ? "rotate-y-180" : ""
            }`}
            style={{ minHeight: "inherit" }}
          >
            {/* Frente */}
            <div
              className={`absolute inset-0 backface-hidden ${
                isFlipped ? "opacity-0 pointer-events-none" : "opacity-100"
              }`}
              style={{ position: "absolute", width: "100%", height: "100%" }}
            >
              <div className="w-full h-full bg-gradient-to-br from-white to-gray-50 border-2 border-gray-200 rounded-xl p-8 flex flex-col shadow-lg overflow-auto">
                <div className="text-sm font-semibold text-gray-400 mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                  FRENTE
                </div>
                <div className="flex-1 flex items-center justify-center">
                  <p className="text-2xl text-gray-800 text-center font-medium break-words whitespace-pre-wrap">
                    {currentCard.front}
                  </p>
                </div>
                <div className="text-sm text-gray-400 text-center mt-4">
                  Clique para ver o verso
                </div>
              </div>
            </div>

            {/* Verso */}
            <div
              className={`absolute inset-0 backface-hidden rotate-y-180 ${
                isFlipped ? "opacity-100" : "opacity-0 pointer-events-none"
              }`}
              style={{ position: "absolute", width: "100%", height: "100%" }}
            >
              <div className="w-full h-full bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl p-8 flex flex-col shadow-lg overflow-auto">
                <div className="text-sm font-semibold text-blue-400 mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 bg-indigo-500 rounded-full"></span>
                  VERSO
                </div>
                <div className="flex-1 flex items-center justify-center">
                  <p className="text-2xl text-gray-800 text-center font-medium break-words whitespace-pre-wrap">
                    {currentCard.back}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Loading overlay */}
        {isSubmitting && (
          <div className="absolute inset-0 bg-white bg-opacity-75 rounded-xl flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          </div>
        )}
      </div>

      {/* Botões de resposta em três níveis - Mostrar apenas se NÃO tiver votado neste card */}
      {isFlipped && !isSubmitting && !hasVotedForCurrentCard && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-6">
          <Button
            onClick={handleReview}
            variant="outline"
            className="h-auto py-4 border-2 border-red-300 bg-red-200 hover:bg-red-100 hover:border-red-600 group flex flex-col items-center gap-1"
            disabled={isSubmitting || disabledButtons}
          >
            <AlertCircle className="w-6 h-6 text-red-500 group-hover:text-red-600" />
            <span className="text-sm font-medium text-red-600 group-hover:text-red-700">
              Não entendi!
            </span>
            <span className="text-xs text-gray-500">Preciso revisar</span>
          </Button>

          <Button
            onClick={handleReviewBetter}
            variant="outline"
            className="h-auto py-4 border-2 border-yellow-300 bg-yellow-200 hover:bg-yellow-100 hover:border-yellow-600 group flex flex-col items-center gap-1"
            disabled={isSubmitting || disabledButtons}
          >
            <HelpCircle className="w-6 h-6 text-yellow-500 group-hover:text-yellow-600" />
            <span className="text-sm font-medium text-yellow-600 group-hover:text-yellow-700">
              Entendi, mas...
            </span>
            <span className="text-xs text-gray-500">
              Preciso revisar melhor
            </span>
          </Button>

          <Button
            onClick={handleMastered}
            variant="outline"
            className="h-auto py-4 border-2 border-green-300 bg-green-200 hover:bg-green-100 hover:border-green-600 group flex flex-col items-center gap-1"
            disabled={isSubmitting || disabledButtons}
          >
            <CheckCircle2 className="w-6 h-6 text-green-500 group-hover:text-green-600" />
            <span className="text-sm font-medium text-green-600 group-hover:text-green-700">
              Já entendi!
            </span>
            <span className="text-xs text-gray-500">Tenho bem memorizadas</span>
          </Button>
        </div>
      )}

      {/* Mensagem após votar */}
      {hasVotedForCurrentCard && (
        <div className="text-start py-2 border-1 px-2 rounded-lg bg-green-50 border-green-600 text-green-600 font-medium flex items-center justify-center gap-2">
          <CheckCircle2 className="w-6 h-6" />
          <span className="text-sm">
            Resposta registrada! Você pode navegar para outros cards.
          </span>
        </div>
      )}

      {/* Navegação - SEMPRE DISPONÍVEL */}
      <div className="flex justify-between items-center mt-8">
        <Button
          onClick={goToNextCard}
          variant="outline"
          className="flex items-center gap-2 flex-1"
          disabled={slide.flashcards.length <= 1 || isSubmitting}
        >
          Próximo
          <ChevronRight className="w-4 h-4 ml-2" />
        </Button>
      </div>

      {/* Mensagem de erro */}
      {error && (
        <div className="text-red-500 text-sm text-center mt-4 flex items-center justify-center gap-2">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}
    </div>
  );
};

export default FlashcardParticipant;
