/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState } from "react";
import { Trash2, Edit3, Eye, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "../../../../ui/button";
import { Card, CardContent } from "../../../../ui/card";
import { Badge } from "../../../../ui/badge";
import type { FlashcardSlide } from "../../../../../types/slides";
import type { FlashcardWithStats } from "../../../../../types/flashcard";

interface FlashcardEditorProps {
  slide: FlashcardSlide;
  onUpdateSlide: (slide: FlashcardSlide) => void;
}

export const FlashcardEditor: React.FC<FlashcardEditorProps> = ({
  slide,
  onUpdateSlide,
}) => {
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [previewCardId, setPreviewCardId] = useState<string | null>(null);
  const [showStatsCardId] = useState<string | null>(null);

  const handleUpdateFlashcard = (
    cardId: string,
    front: string,
    back: string,
  ) => {
    const updatedSlide = {
      ...slide,
      flashcards: slide.flashcards.map((card) =>
        card.id === cardId ? { ...card, front, back } : card,
      ),
    };
    onUpdateSlide(updatedSlide);
    setEditingCardId(null);
  };

  const handleDeleteFlashcard = (cardId: string) => {
    const updatedSlide = {
      ...slide,
      flashcards: slide.flashcards.filter((card) => card.id !== cardId),
    };
    onUpdateSlide(updatedSlide);
  };

  const getSuccessRate = (card: FlashcardWithStats) => {
    if (!card.stats || card.stats.totalViews === 0) return 0;
    return (card.stats.correctAnswers / card.stats.totalViews) * 100;
  };

  const getCardColor = (successRate: number) => {
    if (successRate >= 80) return "bg-green-100 text-green-800";
    if (successRate >= 60) return "bg-yellow-100 text-yellow-800";
    return "bg-red-100 text-red-800";
  };

  const togglePreview = (cardId: string) => {
    setPreviewCardId(previewCardId === cardId ? null : cardId);
  };

  const truncateText = (text: string, maxLength: number = 80) => {
    if (!text) return "";
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + "...";
  };

  return (
    <div className="w-full h-full flex flex-col space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 flex-1">
        {slide.flashcards.map((card, index) => (
          <Card
            key={card.id}
            className="relative hover:shadow-lg transition-shadow py-0"
          >
            <CardContent className="p-4">
              <div className="flex justify-between items-center mb-3">
                <Badge variant="secondary">Card {index + 1}</Badge>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      setEditingCardId(
                        editingCardId === card.id ? null : card.id,
                      )
                    }
                    title="Editar"
                  >
                    <Edit3 className="w-4 h-4" />
                  </Button>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteFlashcard(card.id)}
                    title="Excluir"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {card.stats && showStatsCardId === card.id && (
                <div className="mb-2 p-2 rounded-sm border border-gray-200">
                  <div className="flex justify-between items-center text-xs mb-2">
                    <span className="font-medium text-gray-700">
                      Taxa de acerto:
                    </span>
                    <span className="font-bold">
                      {getSuccessRate(card as any).toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                    <div
                      className={`h-2 rounded-full transition-all duration-500 ${
                        getCardColor(getSuccessRate(card as any)).split(" ")[0]
                      }`}
                      style={{ width: `${getSuccessRate(card as any)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs">
                    <div className="flex items-center gap-1">
                      <span className="text-green-600 font-medium">
                        ✓ {card.stats.correctAnswers}
                      </span>
                      <span className="text-gray-400">•</span>
                      <span className="text-red-600 font-medium">
                        ✗ {card.stats.wrongAnswers}
                      </span>
                    </div>
                    <div className="flex gap-1 items-center text-blue-600 font-medium">
                      <Eye className="h-3 w-3" />
                      {card.stats.totalViews}
                    </div>
                  </div>
                </div>
              )}

              {!editingCardId && (
                <div className="space-y-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => togglePreview(card.id)}
                    className="w-full justify-between text-xs font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-50"
                  >
                    <span>Visualizar Conteúdo</span>
                    {previewCardId === card.id ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </Button>

                  {previewCardId === card.id && (
                    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm transition-all duration-200">
                      <div className="p-3 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xs font-semibold text-gray-600">
                            FRENTE
                          </span>
                        </div>
                        <p className="text-xs text-gray-800 pl-1 leading-relaxed min-h-12 flex items-start">
                          {card.front || (
                            <span className="text-gray-400 italic text-xs">
                              Adicione o conteúdo da frente
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="p-3 bg-gradient-to-r from-gray-50 to-white">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xs font-semibold text-gray-600">
                            VERSO
                          </span>
                        </div>
                        <p className="text-xs text-gray-800 pl-1 leading-relaxed min-h-12 flex items-start">
                          {card.back || (
                            <span className="text-gray-400 italic text-xs">
                              Adicione o conteúdo do verso
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  )}

                  {previewCardId !== card.id && (
                    <div className="rounded-md border border-gray-200">
                      <div>
                        <div className="border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white pb-2 rounded-md p-2">
                          <span className="text-xs font-semibold text-gray-700">
                            Frente:
                          </span>
                          <p className="text-xs text-gray-700 mt-1 line-clamp-2">
                            {truncateText(card.front) || (
                              <span className="text-gray-400 italic">
                                Vazio
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="bg-gradient-to-r from-gray-50 to-white rounded-md p-2">
                          <span className="text-xs font-semibold text-gray-700">
                            Verso:
                          </span>
                          <p className="text-xs text-gray-700 mt-1 line-clamp-2">
                            {truncateText(card.back) || (
                              <span className="text-gray-400 italic">
                                Vazio
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {editingCardId === card.id && (
                <div className="space-y-1">
                  <div>
                    <label className="text-xs text-gray-500">Frente:</label>
                    <textarea
                      value={card.front}
                      onChange={(e) => {
                        const updatedCards = slide.flashcards.map((c) =>
                          c.id === card.id
                            ? { ...c, front: e.target.value }
                            : c,
                        );
                        onUpdateSlide({ ...slide, flashcards: updatedCards });
                      }}
                      className="w-full h-20 p-2 border border-gray-300 rounded-sm text-xs resize-none"
                      placeholder="Digite o conteúdo da frente..."
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">Verso:</label>
                    <textarea
                      value={card.back}
                      onChange={(e) => {
                        const updatedCards = slide.flashcards.map((c) =>
                          c.id === card.id ? { ...c, back: e.target.value } : c,
                        );
                        onUpdateSlide({ ...slide, flashcards: updatedCards });
                      }}
                      className="w-full h-20 p-2 border border-gray-300 rounded-sm text-xs resize-none"
                      placeholder="Digite o conteúdo do verso..."
                    />
                  </div>
                  <div className="flex justify-between gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingCardId(null)}
                      className="flex-1"
                    >
                      Cancelar
                    </Button>
                    <Button
                      size="sm"
                      onClick={() =>
                        handleUpdateFlashcard(card.id, card.front, card.back)
                      }
                      className="flex-1"
                    >
                      Salvar
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default FlashcardEditor;
