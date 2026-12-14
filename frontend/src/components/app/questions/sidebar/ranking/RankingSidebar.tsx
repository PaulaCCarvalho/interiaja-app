import React, { useState } from "react";
import { Plus, Settings2, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../../../ui/card";
import { Label } from "../../../../ui/label";
import { Input } from "../../../../ui/input";
import { Button } from "../../../../ui/button";
import type { RankingSlide } from "../../../../../types/slides";

interface RankingSidebarProps {
  slide: RankingSlide;
  onUpdateSlide: (slide: RankingSlide) => void;
}

export const RankingSidebar: React.FC<RankingSidebarProps> = ({
  slide,
  onUpdateSlide,
}) => {
  const [newItemText, setNewItemText] = useState("");

  const rankings = slide.rankings || [];

  const handleAddItem = () => {
    if (rankings.length >= 12) return;

    const itemNumber = rankings.length + 1;
    const defaultText = `Item ${itemNumber}`;

    const newItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      text: newItemText.trim() || defaultText,
      averagePosition: 0,
      totalVotes: 0,
    };

    const updatedSlide = {
      ...slide,
      rankings: [...rankings, newItem],
    };

    onUpdateSlide(updatedSlide);
    setNewItemText("");
  };

  const handleUpdateItem = (itemId: string, text: string) => {
    const updatedSlide = {
      ...slide,
      rankings: rankings.map((item) =>
        item.id === itemId ? { ...item, text } : item,
      ),
    };
    onUpdateSlide(updatedSlide);
  };

  const handleDeleteItem = (itemId: string) => {
    if (rankings.length <= 1) return;

    const updatedSlide = {
      ...slide,
      rankings: rankings.filter((item) => item.id !== itemId),
    };
    onUpdateSlide(updatedSlide);
  };

  const reachedLimit = rankings.length > 11;

  return (
    <div className="flex h-full w-full min-h-0 group">
      <Card className="overflow-y-auto flex-1 min-h-0 transition-all">
        <CardHeader className="p-2">
          <CardTitle className="flex gap-2 font-semibold text-neutral-800 text-sm sm:text-lg leading-tight">
            <Settings2 className="h-4 w-4 sm:h-5 sm:w-5 text-neutral-800 shrink-0" />
            Configuração do Ranking
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-6 pt-0 sm:pt-0">
          <div className="space-y-3 sm:space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-neutral-700 text-xs sm:text-sm">
                Itens para Classificar
              </Label>
              <span className="text-[10px] sm:text-xs text-gray-500">
                {rankings.length} itens
              </span>
            </div>

            <div className="space-y-2 max-h-48 sm:max-h-60 overflow-y-auto pr-1 sm:pr-2">
              {rankings.map((item) => (
                <div key={item.id} className="flex items-center gap-2">
                  <Input
                    value={item.text}
                    onChange={(e) => handleUpdateItem(item.id, e.target.value)}
                    placeholder="Digite o item..."
                    className="flex-1 min-w-0 h-8 sm:h-9 text-xs sm:text-sm"
                  />
                  {rankings.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteItem(item.id)}
                      className="shrink-0 h-8 w-8 sm:h-9 sm:w-9 text-gray-400 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>

            <div>
              <Button
                onClick={handleAddItem}
                variant="outline"
                className="w-full gap-2 h-9 sm:h-10 text-xs sm:text-sm"
                disabled={reachedLimit}
              >
                <Plus className="h-4 w-4" />
                Adicionar item
              </Button>
            </div>

            {reachedLimit && (
              <p className="text-[10px] sm:text-xs text-red-500 text-center">
                Limite máximo de itens atingido
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};