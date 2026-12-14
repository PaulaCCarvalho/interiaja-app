/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect } from "react";
import { Plus, Settings2, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../../../ui/card";
import { Label } from "../../../../ui/label";
import { Button } from "../../../../ui/button";
import { Switch } from "../../../../ui/switch";
import { Input } from "../../../../ui/input";
import { Textarea } from "../../../../ui/textarea";
import type { FlashcardSlide } from "../../../../../types/slides";

interface FlashcardSidebarProps {
  slide: FlashcardSlide;
  onUpdateSlide: (slide: FlashcardSlide) => void;
}

export const FlashcardSidebar: React.FC<FlashcardSidebarProps> = ({
  slide,
  onUpdateSlide,
}) => {
  const [autoFlip, setAutoFlip] = useState(slide.settings?.autoFlip || false);
  const [flipDelay, setFlipDelay] = useState(slide.settings?.flipDelay || 3000);
  const [showFirst, setShowFirst] = useState<"front" | "back">(
    slide.settings?.showFirst || "front",
  );
  const [showStats, setShowStats] = useState(
    slide.settings?.showStats || false,
  );

  const [newFront, setNewFront] = useState("");
  const [newBack, setNewBack] = useState("");

  useEffect(() => {
    const updatedSlide = {
      ...slide,
      settings: {
        showFirst,
        autoFlip,
        flipDelay,
        showStats,
      },
    };
    onUpdateSlide(updatedSlide);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showFirst, autoFlip, flipDelay, showStats]);

  const handleAddFlashcard = () => {
    if (!newFront.trim() || !newBack.trim()) return;

    const newFlashcard = {
      front: newFront.trim(),
      back: newBack.trim(),
      stats: {
        totalViews: 0,
        correctAnswers: 0,
        wrongAnswers: 0,
      },
    };

    const updatedSlide = {
      ...slide,
      flashcards: [...slide.flashcards, newFlashcard],
    };

    onUpdateSlide(updatedSlide as any);
    setNewFront("");
    setNewBack("");
  };

  const handleClearAllFlashcards = () => {
    if (slide.flashcards.length === 0) return;

    const updatedSlide = {
      ...slide,
      flashcards: [],
    };
    onUpdateSlide(updatedSlide);
  };

  return (
    <div className="flex h-full w-full min-h-0 group">
      <Card className="overflow-y-auto flex-1 min-h-0 transition-all">
        <CardHeader className="p-3">
          <CardTitle className="flex items-center gap-2 font-semibold text-neutral-800 text-sm sm:text-lg leading-tight">
            <Settings2 className="h-4 w-4 sm:h-5 sm:w-5 text-neutral-800 shrink-0" />
            <span className="truncate">Gerenciar Flashcards</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 sm:space-y-6 p-3 sm:p-6 pt-0 sm:pt-0">
          <div className="space-y-3 sm:space-y-4">
            <h4 className="font-medium text-neutral-700 text-xs sm:text-sm">
              Criar Flashcard
            </h4>

            <div className="space-y-2 sm:space-y-3">
              <div className="space-y-1">
                <Label
                  htmlFor="front-content"
                  className="text-xs sm:text-sm text-neutral-800"
                >
                  Frente do Card
                </Label>
                <Textarea
                  id="front-content"
                  value={newFront}
                  onChange={(e) => setNewFront(e.target.value)}
                  placeholder="Digite o conteúdo da frente..."
                  className="min-h-16 sm:min-h-20 resize-none text-xs sm:text-sm"
                />
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="back-content"
                  className="text-xs sm:text-sm text-neutral-800"
                >
                  Verso do Card
                </Label>
                <Textarea
                  id="back-content"
                  value={newBack}
                  onChange={(e) => setNewBack(e.target.value)}
                  placeholder="Digite o conteúdo do verso..."
                  className="min-h-16 sm:min-h-20 resize-none text-xs sm:text-sm"
                />
              </div>

              <Button
                onClick={handleAddFlashcard}
                className="w-full h-9 sm:h-10 text-xs sm:text-sm"
                disabled={!newFront.trim() || !newBack.trim()}
              >
                <Plus className="w-4 h-4 mr-2" />
                Adicionar Flashcard
              </Button>
            </div>
          </div>

          <div className="space-y-3 sm:space-y-4 pt-3 sm:pt-4 border-t border-gray-200">
            <h4 className="font-medium text-neutral-700 text-xs sm:text-sm">
              Configurações de Exibição
            </h4>

            <div className="space-y-2">
              <Label className="text-xs sm:text-sm text-neutral-600">
                Mostrar primeiro
              </Label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={showFirst === "front" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setShowFirst("front")}
                  className="flex-1 h-8 sm:h-9 text-xs sm:text-sm"
                >
                  Frente
                </Button>
                <Button
                  type="button"
                  variant={showFirst === "back" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setShowFirst("back")}
                  className="flex-1 h-8 sm:h-9 text-xs sm:text-sm"
                >
                  Verso
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <Label
                htmlFor="show-stats"
                className="text-xs sm:text-sm text-neutral-600"
              >
                Mostrar estatísticas
              </Label>
              <Switch
                id="show-stats"
                checked={showStats}
                onCheckedChange={setShowStats}
              />
            </div>
          </div>

          <div className="space-y-3 sm:space-y-4 pt-3 sm:pt-4 border-t border-gray-200">
            <h4 className="font-medium text-neutral-700 text-xs sm:text-sm">
              Configurações de Animação
            </h4>

            <div className="flex items-center justify-between gap-2">
              <Label
                htmlFor="auto-flip"
                className="text-xs sm:text-sm text-neutral-600"
              >
                Virar automaticamente
              </Label>
              <Switch
                id="auto-flip"
                checked={autoFlip}
                onCheckedChange={setAutoFlip}
              />
            </div>

            {autoFlip && (
              <div className="space-y-2">
                <Label
                  htmlFor="flip-delay"
                  className="text-xs sm:text-sm text-neutral-600"
                >
                  Tempo para virar (ms)
                </Label>
                <Input
                  id="flip-delay"
                  type="number"
                  value={flipDelay}
                  onChange={(e) => setFlipDelay(Number(e.target.value))}
                  min="1000"
                  max="10000"
                  step="500"
                  className="h-8 sm:h-9 text-xs sm:text-sm"
                />
                <p className="text-[10px] sm:text-xs text-gray-500">
                  {flipDelay / 1000} segundos
                </p>
              </div>
            )}
          </div>

          {slide.flashcards.length > 0 && (
            <div className="space-y-3 sm:space-y-4 pt-3 sm:pt-4 border-t border-gray-200">
              <h4 className="font-medium text-neutral-700 text-xs sm:text-sm">
                Ações Rápidas
              </h4>
              <Button
                variant="outline"
                size="sm"
                onClick={handleClearAllFlashcards}
                className="w-full text-red-600 hover:text-red-700 hover:bg-red-50 h-8 sm:h-9 text-xs sm:text-sm"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Limpar Todos os Flashcards
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};