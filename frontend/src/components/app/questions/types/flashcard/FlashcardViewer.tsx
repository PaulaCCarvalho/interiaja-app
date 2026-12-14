/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState } from "react";
import { ChevronLeft, ChevronRight, CheckCircle2, AlertCircle, HelpCircle, Eye } from "lucide-react";
import { Button } from "../../../../ui/button";
import { Card, CardContent } from "../../../../ui/card";
import type { FlashcardSlide } from "../../../../../types/slides";
import { ComprehensionLevel, type FlashcardWithStats } from "../../../../../types/flashcard";

interface FlashcardStatsViewerProps {
  slide: FlashcardSlide;
  initialCardIndex?: number;
}

export const FlashcardStatsViewer: React.FC<FlashcardStatsViewerProps> = ({ 
  slide, 
  initialCardIndex = 0 
}) => {
  const [currentCardIndex, setCurrentCardIndex] = useState(initialCardIndex);
  const [showBack, setShowBack] = useState(false);

  if (slide.flashcards.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-500">Nenhum flashcard disponível</p>
      </div>
    );
  }

  const currentCard = slide.flashcards[currentCardIndex];
  const canGoPrevious = currentCardIndex > 0;
  const canGoNext = currentCardIndex < slide.flashcards.length - 1;

  const handlePrevious = () => {
    setCurrentCardIndex((prev) => prev - 1);
    setShowBack(false);
  };

  const handleNext = () => {
    setCurrentCardIndex((prev) => prev + 1);
    setShowBack(false);
  };

  const getSuccessRate = (card: FlashcardWithStats) => {
    if (!card.stats || card.stats.totalViews === 0) return 0;
    return (card.stats.correctAnswers / card.stats.totalViews) * 100;
  };

  const getComprehensionIcon = (level?: string) => {
    switch (level) {
      case ComprehensionLevel.MASTERED:
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case ComprehensionLevel.REVIEW_BETTER:
        return <HelpCircle className="w-4 h-4 text-yellow-500" />;
      case ComprehensionLevel.REVIEW:
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return null;
    }
  };

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy >= 70) return "text-green-600";
    if (accuracy >= 40) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div className="w-full flex flex-col items-center space-y-6">
      {/* Card principal com estatísticas */}
      <Card className="w-full max-w-2xl">
        <CardContent className="p-6">
          {/* Cabeçalho com informações do card */}
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-500">
                Card {currentCardIndex + 1} de {slide.flashcards.length}
              </span>
              {currentCard.stats?.lastComprehensionLevel && (
                <div className="flex items-center gap-1">
                  {getComprehensionIcon(currentCard.stats.lastComprehensionLevel)}
                  <span className="text-xs text-gray-600">
                    {currentCard.stats.lastComprehensionLevel === ComprehensionLevel.MASTERED && "Dominado"}
                    {currentCard.stats.lastComprehensionLevel === ComprehensionLevel.REVIEW_BETTER && "Em progresso"}
                    {currentCard.stats.lastComprehensionLevel === ComprehensionLevel.REVIEW && "Revisar"}
                  </span>
                </div>
              )}
            </div>

            {currentCard.stats && (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 text-sm text-gray-500">
                  <Eye className="w-4 h-4" />
                  <span>{currentCard.stats.totalViews}</span>
                </div>
                <div className={`flex items-center gap-1 text-sm ${getAccuracyColor(getSuccessRate(currentCard as any))}`}>
                  <span>{getSuccessRate(currentCard as any).toFixed(0)}% acerto</span>
                </div>
              </div>
            )}
          </div>

          {/* Conteúdo do card */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="p-4 bg-linear-to-br from-blue-50 to-white rounded-lg border border-blue-200">
              <div className="text-xs font-semibold text-blue-600 mb-2 flex items-center gap-1">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                FRENTE
              </div>
              <p className="text-base text-gray-800">
                {currentCard.front || "Conteúdo não definido"}
              </p>
            </div>
            
            <div className="p-4 bg-gradient-to-br from-indigo-50 to-white rounded-lg border border-indigo-200">
              <div className="text-xs font-semibold text-indigo-600 mb-2 flex items-center gap-1">
                <span className="w-2 h-2 bg-indigo-500 rounded-full"></span>
                VERSO
              </div>
              <p className="text-base text-gray-800">
                {currentCard.back || "Conteúdo não definido"}
              </p>
            </div>
          </div>

          {/* Estatísticas detalhadas do card */}
          {currentCard.stats && (
            <div className="space-y-4">
              <h4 className="text-sm font-medium text-gray-700">Estatísticas de Compreensão</h4>
              
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-3 bg-red-50 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-red-500 mx-auto mb-1" />
                  <div className="text-xs text-gray-600">Revisar</div>
                  <div className="text-lg font-bold text-red-600">{currentCard.stats.wrongAnswers}</div>
                </div>
                
                <div className="text-center p-3 bg-yellow-50 rounded-lg">
                  <HelpCircle className="w-5 h-5 text-yellow-500 mx-auto mb-1" />
                  <div className="text-xs text-gray-600">Progresso</div>
                  <div className="text-lg font-bold text-yellow-600">
                    {currentCard.stats.totalViews - currentCard.stats.correctAnswers - currentCard.stats.wrongAnswers}
                  </div>
                </div>
                
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <CheckCircle2 className="w-5 h-5 text-green-500 mx-auto mb-1" />
                  <div className="text-xs text-gray-600">Dominado</div>
                  <div className="text-lg font-bold text-green-600">{currentCard.stats.correctAnswers}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <div className="text-xs text-gray-500 mb-1">Taxa de acerto</div>
                  <div className={`text-lg font-bold ${getAccuracyColor(getSuccessRate(currentCard as any))}`}>
                    {getSuccessRate(currentCard as any).toFixed(1)}%
                  </div>
                </div>
                
                {currentCard.stats.averageResponseTime && (
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <div className="text-xs text-gray-500 mb-1">Tempo médio</div>
                    <div className="text-lg font-bold text-gray-700">
                      {Math.round(currentCard.stats.averageResponseTime / 1000)}s
                    </div>
                  </div>
                )}
              </div>

              {currentCard.stats.lastViewed && (
                <div className="text-xs text-gray-400 text-center pt-2">
                  Última visualização: {new Date(currentCard.stats.lastViewed).toLocaleString()}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Navegação entre cards */}
      {slide.flashcards.length > 1 && (
        <div className="flex gap-4">
          <Button variant="outline" onClick={() => setShowBack(!showBack)} disabled>
            {/* Desabilitado pois mostramos frente e verso lado a lado */}
            Visualizar
          </Button>

          <Button variant="outline" onClick={handleNext} disabled={!canGoNext} className="flex items-center gap-2 flex-1">
            Próximo
            <ChevronRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      )}
    </div>
  );
};