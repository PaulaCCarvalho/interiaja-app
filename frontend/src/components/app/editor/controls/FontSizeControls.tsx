import { Minus, Plus } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../../ui/tooltip";
import { Button } from "../../../ui/button";

interface FontSizeControlsProps {
  fontSize: number;
  onDecrease: () => void;
  onIncrease: () => void;
}

export const FontSizeControls: React.FC<FontSizeControlsProps> = ({
  fontSize,
  onDecrease,
  onIncrease,
}) => (
  <div className="flex items-center gap-1">
    <Tooltip>
      <TooltipTrigger asChild>
        <Button size="sm" variant="outline" onClick={onDecrease}>
          <Minus className="h-2 w-2" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>Diminuir fonte</TooltipContent>
    </Tooltip>

    <span className="text-sm font-medium w-8 text-center">{fontSize}</span>

    <Tooltip>
      <TooltipTrigger asChild>
        <Button size="sm" variant="outline" onClick={onIncrease}>
          <Plus className="h-2 w-2" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>Aumentar fonte</TooltipContent>
    </Tooltip>
  </div>
);
