import React from "react";
import { Input } from "../../../../ui/input";
import { Label } from "../../../../ui/label";

interface ScaleRangeConfigProps {
  scaleRange: {
    min: number;
    max: number;
    minLabel: string;
    maxLabel: string;
  };
  onRangeChange: (
    updates: Partial<{
      min: number;
      max: number;
      minLabel: string;
      maxLabel: string;
    }>
  ) => void;
}

export const ScaleRangeConfig: React.FC<ScaleRangeConfigProps> = ({
  scaleRange,
  onRangeChange,
}) => {
  return (
    <div className="space-y-4">
      <Label className="text-neutral-700">Dimensões</Label>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="min-value">Valor Mínimo</Label>
          <Input
            id="min-value"
            type="number"
            value={scaleRange?.min || 1}
            onChange={(e) => onRangeChange({ min: Number(e.target.value) })}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="max-value">Valor Máximo</Label>
          <Input
            id="max-value"
            type="number"
            value={scaleRange?.max || 5}
            onChange={(e) => onRangeChange({ max: Number(e.target.value) })}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="min-label">Label Mínimo</Label>
          <Input
            id="min-label"
            value={scaleRange?.minLabel || "Discordo fortemente"}
            onChange={(e) => onRangeChange({ minLabel: e.target.value })}
            placeholder="Ex: Discordo fortemente"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="max-label">Label Máximo</Label>
          <Input
            id="max-label"
            value={scaleRange?.maxLabel || "Concordo fortemente"}
            onChange={(e) => onRangeChange({ maxLabel: e.target.value })}
            placeholder="Ex: Concordo fortemente"
          />
        </div>
      </div>
    </div>
  );
};
