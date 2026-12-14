import React from "react";
import { Info } from "lucide-react";
import type { ScaleOption } from "../../../../../types/scale";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../../../../ui/tooltip";
import { getTextColor } from "../../../../../utils/colors";

export interface ScaleOptionItemProps {
  option: ScaleOption;
  average: number;
  scaleRange: {
    min: number;
    max: number;
    minLabel: string;
    maxLabel: string;
  };
  color: string;
  totalOptions: number;
  distribution?: Record<number, number>;
  totalResponses?: number;
}

export const ScaleOptionItem: React.FC<ScaleOptionItemProps> = ({
  option,
  average,
  scaleRange,
  color,
  totalOptions,
  distribution,
  totalResponses,
}) => {
  const safeScaleRange = {
    min: scaleRange?.min ?? 1,
    max: scaleRange?.max ?? 5,
    minLabel: scaleRange?.minLabel ?? "Discordo fortemente",
    maxLabel: scaleRange?.maxLabel ?? "Concordo fortemente",
  };

  const hasManyOptions = totalOptions > 5;

  const spacingClass = hasManyOptions ? "space-y-1" : "space-y-4 p-2";
  const textSizeClass = hasManyOptions ? "text-sm" : "text-base";
  const barHeightClass = hasManyOptions ? "h-1.5" : "h-2";
  const thumbSizeClass = hasManyOptions ? "w-7 h-7" : "w-8 h-8";
  const thumbTextSizeClass = hasManyOptions ? "text-sm" : "text-base";

  const safeAverage = typeof average === 'number' && !isNaN(average) ? average : 0;
  const safeTotalResponses = typeof totalResponses === 'number' && !isNaN(totalResponses) ? totalResponses : 0;
  
  const displayAverage = safeTotalResponses === 0 
    ? (safeScaleRange.min + safeScaleRange.max) / 2 
    : safeAverage;
  
  const rangeDiff = safeScaleRange.max - safeScaleRange.min;
  const positionPercentage = rangeDiff > 0 
    ? Math.min(100, Math.max(0, ((displayAverage - safeScaleRange.min) / rangeDiff) * 100))
    : 50;

  let textColor = "#ffffff";
  try {
    const colorResult = getTextColor(color);
    textColor = colorResult || "#ffffff";
  } catch {
    textColor = "#ffffff";
  }

  const getDistributionText = () => {
    if (!distribution || safeTotalResponses === 0) {
      return "Nenhum voto ainda";
    }

    const scaleValues = Array.from(
      { length: safeScaleRange.max - safeScaleRange.min + 1 },
      (_, i) => safeScaleRange.min + i,
    );

    return scaleValues
      .map((value) => {
        const votes = distribution[value] || 0;
        const percentage = safeTotalResponses > 0
          ? ((votes / safeTotalResponses) * 100).toFixed(1)
          : "0.0";
        return `Nota ${value}: ${votes} voto(s) (${percentage}%)`;
      })
      .join("\n");
  };

  return (
    <div className={`${spacingClass}`} style={{ overflow: 'visible' }}>
      <div className="text-start mb-3">
        <div className="flex items-center justify-between">
          <p
            className={`${textSizeClass} font-medium text-gray-800 leading-tight`}
          >
            {option?.text || "Opção sem texto"}
          </p>
          {distribution && safeTotalResponses > 0 && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <div className="space-y-1">
                    <div className="font-medium">Distribuição de votos:</div>
                    <pre className="text-xs whitespace-pre-line">
                      {getDistributionText()}
                    </pre>
                    <div className="text-xs text-gray-500 pt-1 border-t">
                      Total: {safeTotalResponses} voto(s)
                    </div>
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
        {safeTotalResponses > 0 && (
          <p className="text-xs text-gray-500 mt-1">
            {safeTotalResponses} resposta(s)
          </p>
        )}
        {safeTotalResponses === 0 && (
          <p className="text-xs text-gray-400 mt-1 italic">
            Sem votos ainda (pré-visualização)
          </p>
        )}
      </div>

      <div className="relative" style={{ overflow: 'visible' }}>
        <div className={`w-full bg-gray-200 rounded-full ${barHeightClass}`} />

        <div
          className={`absolute top-0 left-0 rounded-full ${barHeightClass}`}
          style={{
            width: `${positionPercentage}%`,
            backgroundColor: color || "#3b82f6",
            opacity: safeTotalResponses === 0 ? 0.4 : 1,
          }}
        />

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div
                className="absolute top-1/2 transform -translate-y-1/2 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
                style={{
                  left: `${positionPercentage}%`,
                  marginLeft: hasManyOptions ? "-14px" : "-18px",
                  zIndex: 10,
                  top: '50%',
                }}
              >
                <div className="relative">
                  <div
                    className={`${thumbSizeClass} rounded-full border-2 border-white shadow-lg flex items-center justify-center`}
                    style={{
                      backgroundColor: color || "#3b82f6",
                    }}
                  >
                    <span
                      className={`${thumbTextSizeClass} font-black`}
                      style={{ color: textColor }}
                    >
                      {safeTotalResponses > 0 ? safeAverage.toFixed(1) : "0.0"}
                    </span>
                  </div>
                </div>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <div className="text-center">
                {safeTotalResponses > 0 ? (
                  <>
                    <div className="font-bold">Média: {safeAverage.toFixed(1)}</div>
                    <div className="text-sm">
                      Baseado em {safeTotalResponses} voto(s)
                    </div>
                  </>
                ) : (
                  <div className="text-sm">Nenhum voto registrado ainda</div>
                )}
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );
};