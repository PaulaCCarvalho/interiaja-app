import React, { useState } from "react";
import type { ScaleQuestionProps } from "../../../../../types/scale";
import { useScale } from "../../../../../hooks/useScale";
import { ScaleVisualization } from "./ScaleVisualization";
import { Switch } from "../../../../ui/switch";
import { Label } from "../../../../ui/label";
import { ScaleDistributionSliderView } from "./ScaleDistribuitionView";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../../../../ui/tooltip";
import { HelpCircle } from "lucide-react";
import { HideResponsesOverlay } from "@/components/commons/HideResponsesOverlay";

interface ScaleQuestionWithHideProps extends ScaleQuestionProps {
  hideResponses?: boolean;
}

export const ScaleQuestion: React.FC<ScaleQuestionWithHideProps> = ({
  slide,
  onVote,
  mode,
  hideResponses = false,
}) => {
  const [showDetailedView, setShowDetailedView] = useState(false);

  const { statistics, optionAverages, totalResponses } = useScale({
    slide,
    isParticipant: false,
    onVote,
    mode,
  });

  const scaleRange = slide?.settings?.scaleRange || {
    min: 1,
    max: 5,
    minLabel: "Discordo fortemente",
    maxLabel: "Concordo fortemente",
  };

  const safeStatistics = statistics || {
    slideId: slide?.id || "",
    slideType: "SCALE",
    totalResponses: 0,
    options: (slide?.options || []).map((option) => ({
      id: option.id,
      text: option.text,
      average: 0,
      distribution: {},
      totalResponses: 0,
    })),
    scaleResponses: [],
  };

  const hasResponses = totalResponses > 0 || safeStatistics.totalResponses > 0;

  const getOverlayMessage = () => {
    return "Respostas ocultas pelo apresentador";
  };

  return (
    <div className="h-full min-h-0 w-full flex flex-col items-stretch justify-start sm:justify-center">
      <div className="flex-1 min-h-0 w-full mx-auto overflow-y-auto">
        <HideResponsesOverlay
          visible={hideResponses}
          message={getOverlayMessage()}
        >
          {showDetailedView ? (
            <ScaleDistributionSliderView
              options={slide?.options || []}
              statistics={safeStatistics}
              scaleRange={scaleRange}
            />
          ) : (
            <ScaleVisualization
              options={slide?.options || []}
              optionAverages={optionAverages || {}}
              scaleRange={scaleRange}
              statistics={safeStatistics}
            />
          )}
        </HideResponsesOverlay>
      </div>

      {!hideResponses && (
        <div className="flex flex-wrap items-center gap-2 justify-center px-2 py-3 sm:pb-4 shrink-0">
          <Switch
            id="detailed-view"
            checked={showDetailedView}
            onCheckedChange={setShowDetailedView}
          />
          <div className="flex items-center gap-2">
            <Label
              htmlFor="detailed-view"
              className="text-xs sm:text-sm font-light text-gray-600 cursor-pointer"
            >
              Visualização detalhada
            </Label>
          </div>

          {showDetailedView && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex items-center justify-center"
                    aria-label="Ajuda sobre a visualização detalhada"
                  >
                    <HelpCircle className="h-3.5 w-3.5 text-gray-400 hover:text-gray-600" />
                  </button>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <div className="space-y-2">
                    <p className="font-medium">Como interpretar:</p>
                    <ul className="text-sm space-y-1">
                      <li>• Cada círculo representa uma nota na escala</li>
                      <li>• O número dentro mostra quantos votos</li>
                      <li>• Tamanho proporcional à quantidade</li>
                      <li>• Triângulo preto mostra a média calculada</li>
                    </ul>
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
      )}

      {hasResponses && hideResponses && (
        <div className="text-center text-xs text-gray-400 mt-2 pb-3 sm:mt-4 sm:pb-4 px-2 shrink-0">
          <span className="inline-block px-2 py-1 bg-gray-100 rounded">
            {safeStatistics.totalResponses} resposta(s) recebida(s) - Ocultas pelo apresentador
          </span>
        </div>
      )}
    </div>
  );
};