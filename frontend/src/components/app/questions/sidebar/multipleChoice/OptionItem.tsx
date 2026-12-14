import React from "react";
import { Trash2 } from "lucide-react";
import { ColorPicker } from "../../../../app/editor/controls/ColorPicker";
import type { MultipleChoiceOption } from "../../../../../types/multipleChoice";
import { Input } from "../../../../ui/input";
import { Button } from "../../../../ui/button";
import { Checkbox } from "../../../../ui/checkbox";
import { CHART_COLORS } from "@/types/textBox";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface OptionItemProps {
  option: MultipleChoiceOption;
  onUpdate: (
    id: string,
    updates: { text?: string; color?: string; isCorrect?: boolean }
  ) => void;
  onDelete: (id: string) => void;
  isDeletable: boolean;
  isQuizMode?: boolean;
}

export const OptionItem: React.FC<OptionItemProps> = ({
  option,
  onUpdate,
  onDelete,
  isDeletable,
  isQuizMode = false,
}) => {
  const handleTextChange = (text: string) => {
    onUpdate(option.id, { text });
  };

  const handleColorChange = (color: string) => {
    onUpdate(option.id, { color });
  };

  const handleCorrectChange = (isCorrect: boolean) => {
    onUpdate(option.id, { isCorrect });
  };

  const currentColor = option.color && option.color.trim() !== ""
    ? option.color
    : "#3b82f6";

  return (
    <div className="flex items-center gap-2 group">
      {isQuizMode && (
        <div className="flex-shrink-0">
          <Checkbox
            checked={option.isCorrect || false}
            onCheckedChange={handleCorrectChange}
            className="h-4 w-4 data-[state=checked]:bg-green-600 data-[state=checked]:border-green-600"
          />
        </div>
      )}

      <div className="flex-shrink-0">
        <ColorPicker
          type="background"
          color={currentColor}
          onChange={handleColorChange}
          options={CHART_COLORS}
          isLabelVisible={false}
        />
      </div>

      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex-1 min-w-0">
              <Input
                value={option.text}
                onChange={(e) => handleTextChange(e.target.value)}
                placeholder="Digite a opção..."
                className="flex-1 min-w-0"
              />
            </div>
          </TooltipTrigger>
          <TooltipContent
            collisionPadding={8}
            className="max-w-[min(20rem,calc(100vw-1rem))] max-h-[calc(100vh-1rem)] overflow-y-auto whitespace-normal break-words"
          >
            <p>{option.text || "Nenhum texto inserido"}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {isDeletable && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => onDelete(option.id)}
          className="flex-shrink-0 h-9 w-9 text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
          title="Remover opção"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
};