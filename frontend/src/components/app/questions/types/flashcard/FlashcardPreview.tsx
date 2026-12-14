import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../../../../ui/button";
import { Card, CardContent } from "../../../../ui/card";
import type { FlashcardSlide } from "../../../../../types/slides";

interface FlashcardPreviewProps {
  slide: FlashcardSlide;
  initialCardIndex?: number;
}

export const FlashcardPreview: React.FC<FlashcardPreviewProps> = ({ 
  slide, 
  initialCardIndex = 0 
}) => {
  const [currentCardIndex, setCurrentCardIndex] = useState(initialCardIndex);
  const [isFlipped, setIsFlipped] = useState(false);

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
    setIsFlipped(false);
  };

  const handleNext = () => {
    setCurrentCardIndex((prev) => prev + 1);
    setIsFlipped(false);
  };

  return (
    <div className="w-full flex flex-col items-center space-y-6">
      {/* Indicador de progresso */}
      <div className="text-sm text-gray-500">
        Card {currentCardIndex + 1} de {slide.flashcards.length}
      </div>

      {/* Card com efeito flip */}
      <div className="w-full max-w-2xl perspective-1000">
        <div
          className={`relative w-full h-96 cursor-pointer transition-transform duration-500 transform-style-preserve-3d ${
            isFlipped ? "rotate-y-180" : ""
          }`}
          onClick={() => setIsFlipped(!isFlipped)}
        >
          {/* Frente */}
          <div className="absolute inset-0 backface-hidden">
            <Card className="w-full h-full bg-gradient-to-br from-white to-gray-50 border-2 border-gray-200">
              <CardContent className="p-8 h-full flex flex-col">
                <div className="text-sm font-semibold text-gray-400 mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                  FRENTE
                </div>
                <div className="flex-1 flex items-center justify-center">
                  <p className="text-2xl text-gray-800 text-center font-medium">
                    {currentCard.front || "Conteúdo da frente não definido"}
                  </p>
                </div>
                <div className="text-sm text-gray-400 text-center mt-4">
                  Clique para ver o verso
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Verso */}
          <div className="absolute inset-0 backface-hidden rotate-y-180">
            <Card className="w-full h-full bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200">
              <CardContent className="p-8 h-full flex flex-col">
                <div className="text-sm font-semibold text-blue-400 mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 bg-indigo-500 rounded-full"></span>
                  VERSO
                </div>
                <div className="flex-1 flex items-center justify-center">
                  <p className="text-2xl text-gray-800 text-center font-medium">
                    {currentCard.back || "Conteúdo do verso não definido"}
                  </p>
                </div>
                <div className="text-sm text-gray-400 text-center mt-4">
                  Clique para ver a frente
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Navegação */}
      {slide.flashcards.length > 1 && (
        <div className="flex gap-4">
          <Button variant="outline" onClick={() => setIsFlipped(!isFlipped)}>
            {isFlipped ? "Mostrar Frente" : "Mostrar Verso"}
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