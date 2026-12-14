import React, { useState } from "react";
import { Plus, AlertCircle, Trash2, Settings2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../../../ui/card";
import { Label } from "../../../../ui/label";
import { Input } from "../../../../ui/input";
import { Button } from "../../../../ui/button";
import type { ScaleSlide } from "../../../../../types/scale";
import { ScaleRangeConfig } from "../../types/scale/ScaleRangeConfig";
import { Separator } from "../../../../ui/separator";

interface ScaleSidebarProps {
  slide: ScaleSlide;
  onUpdateSlide: (slide: ScaleSlide) => void;
}

export const ScaleSidebar: React.FC<ScaleSidebarProps> = ({
  slide,
  onUpdateSlide,
}) => {
  const [newOptionText, setNewOptionText] = useState("");

  const handleAddOption = () => {
    if (slide.options.length >= 8) return;

    const optionNumber = slide.options.length + 1;
    const defaultText = `Instrução ${optionNumber}`;

    const newOption = {
      id: `opt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      text: newOptionText.trim() || defaultText,
      value: 0,
      color: "#3b82f6",
    };

    const updatedSlide = {
      ...slide,
      options: [...slide.options, newOption],
    };

    onUpdateSlide(updatedSlide);
    setNewOptionText("");
  };

  const handleUpdateOption = (optionId: string, text: string) => {
    const updatedSlide = {
      ...slide,
      options: slide.options.map((opt) =>
        opt.id === optionId ? { ...opt, text } : opt,
      ),
    };
    onUpdateSlide(updatedSlide);
  };

  const handleDeleteOption = (optionId: string) => {
    if (slide.options.length <= 1) return;

    const updatedSlide = {
      ...slide,
      options: slide.options.filter((opt) => opt.id !== optionId),
    };
    onUpdateSlide(updatedSlide);
  };

  const handleScaleRangeChange = (updates: any) => {
    const updatedSlide = {
      ...slide,
      settings: {
        ...slide.settings,
        scaleRange: {
          ...slide.settings.scaleRange,
          ...updates,
        },
      },
    };
    onUpdateSlide(updatedSlide);
  };

  const hasManyOptions = slide.options.length >= 5;
  const reachedLimit = slide.options.length >= 8;

  return (
    <div className="flex h-full w-full min-h-0 group">
      <Card className="overflow-y-auto flex-1 min-h-0 transition-all">
        <CardHeader className="p-2">
          <Settings2 className="h-4 w-4 sm:h-5 sm:w-5 text-neutral-800 shrink-0" />
          <CardTitle className="flex gap-2 font-semibold text-neutral-800 text-sm sm:text-lg leading-tight">
            Configuração da Escala
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-6 pt-0 sm:pt-0">
          <div className="space-y-3">
            <Label className="text-neutral-700 text-xs sm:text-sm">
              Instruções
            </Label>

            <div className="space-y-2 max-h-48 sm:max-h-64 overflow-y-auto p-1">
              {slide.options.map((option) => (
                <div key={option.id} className="flex items-center gap-2">
                  <Input
                    value={option.text}
                    onChange={(e) =>
                      handleUpdateOption(option.id, e.target.value)
                    }
                    placeholder="Digite a instrução..."
                    className="flex-1 min-w-0 h-8 sm:h-9 text-xs sm:text-sm"
                  />
                  {slide.options.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteOption(option.id)}
                      className="shrink-0 h-8 w-8 sm:h-9 sm:w-9 text-gray-400 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>

            {hasManyOptions && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-2">
                <p className="text-amber-800 text-[10px] sm:text-xs text-justify flex items-center gap-2">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  Muitas opções podem dificultar a visualização. Considere usar
                  menos opções.
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Button
                onClick={handleAddOption}
                variant="outline"
                className="w-full gap-2 h-9 sm:h-10 text-xs sm:text-sm"
                disabled={reachedLimit}
              >
                <Plus className="h-4 w-4" />
                Adicionar instrução
              </Button>

              {reachedLimit && (
                <p className="text-[10px] sm:text-xs text-red-500 text-center">
                  Limite máximo de 8 opções atingido
                </p>
              )}
            </div>
          </div>

          <Separator className="my-3 sm:my-4" />

          <ScaleRangeConfig
            scaleRange={slide.settings.scaleRange}
            onRangeChange={handleScaleRangeChange}
          />
        </CardContent>
      </Card>
    </div>
  );
};