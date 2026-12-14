import React from "react";
import type { ScaleOption } from "../../../../../types/scale";
import { CHART_COLORS } from "../../../../../types/textBox";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../../../../ui/tooltip";
import { getTextColor } from "../../../../../utils/colors";
import { ScrollArea } from "@/components/ui/scroll-area";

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

interface ScaleDistributionSliderViewProps {
  options: ScaleOption[];
  statistics: ScaleStatistics;
  scaleRange: {
    min: number;
    max: number;
    minLabel: string;
    maxLabel: string;
  };
}

export const ScaleDistributionSliderView: React.FC<
  ScaleDistributionSliderViewProps
> = ({ options, statistics, scaleRange }) => {
  const safeScaleRange = {
    min: scaleRange?.min ?? 1,
    max: scaleRange?.max ?? 5,
    minLabel: scaleRange?.minLabel ?? "Discordo fortemente",
    maxLabel: scaleRange?.maxLabel ?? "Concordo fortemente",
  };

  const rangeLength = safeScaleRange.max - safeScaleRange.min + 1;
  
  const scaleValues = rangeLength > 0 && rangeLength < 100
    ? Array.from({ length: rangeLength }, (_, i) => safeScaleRange.min + i)
    : [1, 2, 3, 4, 5];

  let maxVotes = 1;
  if (statistics?.options && Array.isArray(statistics.options)) {
    for (const option of statistics.options) {
      if (option?.distribution && typeof option.distribution === 'object') {
        const values = Object.values(option.distribution);
        if (values.length > 0) {
          const max = Math.max(...values);
          if (max > maxVotes) maxVotes = max;
        }
      }
    }
  }

  const getCircleSize = (votes: number) => {
    if (votes === 0) return 20;
    if (maxVotes === 0) return 20;
    const normalized = votes / maxVotes;
    return 20 + Math.min(normalized * 20, 40);
  };

  const getFontSizeClass = (circleSize: number) => {
    if (circleSize <= 24) return "text-xs";
    if (circleSize <= 32) return "text-sm";
    return "text-base";
  };

  if (!options || options.length === 0) {
    return (
      <div className="flex items-center justify-center h-40 text-gray-500">
        Nenhuma opção disponível
      </div>
    );
  }

  return (
    <ScrollArea className="max-h-[65vh] w-full mb-2">
      <div className="space-y-4 max-h-[65vh]">
        {options.map((option, index) => {
          if (!option) return null;

          const optionStats = statistics?.options?.find(
            (o) => o.id === option.id
          );
          
          const distribution = optionStats?.distribution || {};
          const totalOptionResponses = optionStats?.totalResponses || 0;
          const optionColor = CHART_COLORS[index % CHART_COLORS.length] || "#3b82f6";
          
          let textColor = "#ffffff";
          try {
            const colorResult = getTextColor(optionColor);
            textColor = colorResult || "#ffffff";
          } catch {
            textColor = "#ffffff";
          }

          return (
            <div
              key={option.id || `option-${index}`}
              className="py-4 px-6 bg-white rounded-md border border-neutral-300 shadow-sm"
            >
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-bold text-md">{index + 1})</span>
                  <div className="flex-1">
                    <h3 className="text-md font-semibold text-gray-900">
                      {option.text || "Opção sem texto"}
                    </h3>
                  </div>
                </div>
              </div>

              <div className="relative pt-10">
                <div className="h-1 bg-neutral-300 rounded-full"></div>

                <div className="absolute left-0 right-0 top-0 h-20">
                  {scaleValues.map((value, i) => {
                    const position = scaleValues.length > 1 
                      ? (i / (scaleValues.length - 1)) * 100 
                      : 50;
                    
                    const votes = distribution[value] || 0;
                    const circleSize = getCircleSize(votes);
                    const fontSizeClass = getFontSizeClass(circleSize);

                    return (
                      <TooltipProvider key={`${option.id}-${value}`}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div
                              className="absolute rounded-full border-2 border-neutral-300 shadow-xl cursor-pointer transition-all duration-200 hover:scale-110 flex items-center justify-center"
                              style={{
                                left: `${position}%`,
                                top: "50%",
                                transform: "translate(-50%, -50%)",
                                width: `${circleSize}px`,
                                height: `${circleSize}px`,
                                backgroundColor:
                                  votes === 0 ? "#f3f4f6" : optionColor,
                                color: votes === 0 ? "#9ca3af" : textColor,
                              }}
                            >
                              <span className={`font-bold ${fontSizeClass}`}>
                                {votes > 0 ? votes : ""}
                              </span>
                            </div>
                          </TooltipTrigger>

                          <TooltipContent>
                            <div className="text-center">
                              <div className="font-bold">Nota {value}</div>
                              <div>{votes} voto(s)</div>
                              {totalOptionResponses > 0 && (
                                <div className="text-xs text-gray-500">
                                  {((votes / totalOptionResponses) * 100).toFixed(1)}%
                                </div>
                              )}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-between mt-8">
                <div className="text-left">
                  <div className="text-sm font-medium text-gray-700">
                    {safeScaleRange.minLabel}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-gray-700">
                    {safeScaleRange.maxLabel}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
};