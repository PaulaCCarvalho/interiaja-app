import { useRef, type FC } from "react";
import type { MultipleChoiceQuestionProps } from "../../../../../types/multipleChoice";
import { useMultipleChoice } from "../../../../../hooks/useMultipleChoice";
import { ChartRenderer } from "./chartRenderers/ChartRenderer";
import type { ViewMode } from "../../../../../types/slides";
import { HideResponsesOverlay } from "@/components/commons/HideResponsesOverlay";

interface MultipleChoiceQuestionWithUpdateProps
  extends MultipleChoiceQuestionProps {
  forceUpdate?: number;
  mode: ViewMode;
  hideResponses?: boolean;
}

export const MultipleChoiceQuestion: FC<
  MultipleChoiceQuestionWithUpdateProps
> = ({
  slide,
  viewType,
  showPercentage,
  mode,
  forceUpdate = 0,
  hideResponses = false,
}) => {
  const renderCount = useRef(0);
  renderCount.current += 1;

  const { surveyData, maxCount, isAnimating, responseCount } =
    useMultipleChoice(slide, mode);

  const displayTotal = surveyData.totalVotes;

  return (
    <div className="w-full h-full min-h-0 min-w-0 flex flex-col">
      <div className="flex-1 min-h-0 min-w-0 flex items-start sm:items-center justify-center">
        <HideResponsesOverlay visible={hideResponses}>
          <ChartRenderer
            key={`chart-${slide.id}-${displayTotal}-${forceUpdate}-${responseCount}`}
            viewType={viewType}
            surveyData={surveyData}
            maxCount={maxCount}
            isAnimating={isAnimating}
            selectedOption={null}
            showPercentage={showPercentage}
            mode={mode}
          />
        </HideResponsesOverlay>
      </div>
    </div>
  );
};

export default MultipleChoiceQuestion;