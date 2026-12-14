import React from "react";
import type { ScaleOption } from "../../../../../types/scale";
import { ScaleOptionItem } from "./ScaleOptionItem";
import { CHART_COLORS, COLOR_OPTIONS, COLORS_GRAPHICS } from "../../../../../types/textBox";

interface ScaleStatistics {
  slideId: string;
  slideType: string;
  totalResponses: number;
  options: Array<{
    id: string;
    text: string;
    average: number;
    distribution: Record<number, number>;
    totalResponses: number;
  }>;
}

export interface ScaleVisualizationProps {
  options: ScaleOption[];
  optionAverages: Record<string, number>;
  scaleRange: {
    min: number;
    max: number;
    minLabel: string;
    maxLabel: string;
  };
  statistics?: ScaleStatistics;
}

export const ScaleVisualization: React.FC<ScaleVisualizationProps> = ({
  options,
  optionAverages,
  scaleRange,
  statistics,
}) => {
  const containerSpacing = options.length > 6 ? "space-y-2" : "space-y-4";

  return (
    <div className={`w-full ${containerSpacing}`} style={{ overflow: 'visible' }}>
      {options.map((option, index) => {
        const optionStats = statistics?.options?.find(
          (o) => o.id === option.id
        );

        return (
          <ScaleOptionItem
            key={option.id}
            option={option}
            average={optionAverages[option.id] || 0}
            scaleRange={scaleRange}
            color={CHART_COLORS[index % CHART_COLORS.length]}
            totalOptions={options.length}
            distribution={optionStats?.distribution}
            totalResponses={optionStats?.totalResponses || 0}
          />
        );
      })}

      <div className="flex justify-between text-xs text-gray-500 mt-8 font-semibold">
        <div className="flex flex-col items-center">
          <span>{scaleRange?.minLabel ?? "Discordo fortemente"}</span>
          <span>({scaleRange?.min ?? 1})</span>
        </div>

        <div className="flex flex-col items-center">
          <span>{scaleRange?.maxLabel ?? "Concordo Fortemente"}</span>
          <span>({scaleRange?.max ?? 5})</span>
        </div>
      </div>
    </div>
  );
};