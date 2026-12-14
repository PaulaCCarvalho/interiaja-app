import React from "react";
import { MultipleChoiceQuestion } from "../questions/types/multipleChoice/MultipleChoiceQuestion";
import { WordCloudComponent } from "../questions/types/wordCloud/WordCloudComponent";
import { OpenEndedQuestion } from "../questions/types/openEnded/OpenEndedQuestion";
import { ScaleQuestion } from "../questions/types/scale/ScaleQuestion";
import RankingQuestion from "../questions/types/ranking/RankingQuestion";
import { FlashcardDisplay } from "../questions/types/flashcard/FlashcardDisplay";
import {
  isMultipleChoiceSlide,
  isOpenEndedSlide,
  isWordCloudSlide,
  isScaleSlide,
  isRankingSlide,
  isFlashcardSlide,
  isQuizSlide,
  type SlideType,
  ViewMode,
} from "../../../types/slides";
import type { ChartViewType } from "../../../types/multipleChoice";
import QuizQuestion from "../questions/types/quiz/QuizQuestion";
import QuizParticipant from "../participant/quiz/QuizParticipant";
import { useLocation, useParams } from "react-router-dom";
interface SlidePresentationProps {
  slide: SlideType;
  viewType?: ChartViewType;
  showPercentage?: boolean;
  isLive?: boolean;
  participantCount?: number;
  responseCount?: number;
  isParticipantView?: boolean;
  mode?: ViewMode;
  sessionId?: string;
  presentationId?: string;
  hideResponses?: boolean;
}

export const SlidePresentation: React.FC<SlidePresentationProps> = ({
  slide,
  viewType = "bars",
  showPercentage,
  isParticipantView = false,
  mode = ViewMode.PRESENTER,
  sessionId,
  presentationId,
  hideResponses = false,
}) => {
  const location = useLocation();
  const params = useParams<{ presentationId: string }>();

  const effectiveMode = ((): ViewMode => {
    if (location.pathname.includes("/presentation/edit/")) {
      return ViewMode.EDITOR;
    }
    return mode;
  })();

  const effectivePresentationId = presentationId || params.presentationId;

  const isFlash = isFlashcardSlide(slide);

  const effectiveShowPercentage = showPercentage !== undefined 
    ? showPercentage 
    : (isMultipleChoiceSlide(slide) && slide.settings?.showAsPercentage) || false;

  const renderSlideContent = () => {
    if (isMultipleChoiceSlide(slide)) {
      return (
        <MultipleChoiceQuestion
          slide={slide}
          viewType={slide.settings.layout || viewType}
          showPercentage={effectiveShowPercentage}
          mode={effectiveMode}
          hideResponses={hideResponses}
        />
      );
    }

    if (isWordCloudSlide(slide)) {
      return (
        <WordCloudComponent
          slide={slide}
          isEditable={false}
          mode={effectiveMode}
          sessionId={sessionId}
          presentationId={effectivePresentationId}
          hideResponses={hideResponses}
        />
      );
    }

    if (isOpenEndedSlide(slide)) {
      return (
        <OpenEndedQuestion 
          slide={slide} 
          mode={effectiveMode}
          sessionId={sessionId}
          presentationId={effectivePresentationId}
          hideResponses={hideResponses}
        />
      );
    }

    if (isScaleSlide(slide)) {
      return (
        <ScaleQuestion 
          slide={slide} 
          onVote={() => {}} 
          mode={effectiveMode}
          hideResponses={hideResponses}
        />
      );
    }

    if (isRankingSlide(slide)) {
      return (
        <RankingQuestion 
          slide={slide} 
          onVote={() => {}}
          hideResponses={hideResponses}
        />
      );
    }

    if (isFlashcardSlide(slide)) {
      return (
        <FlashcardDisplay
          slide={slide}
          mode={effectiveMode}
          sessionId={sessionId}
          hideResponses={hideResponses}
        />
      );
    }

    if (isQuizSlide(slide)) {
      if (mode === ViewMode.PARTICIPANT_MODE) {
        return <QuizParticipant slide={slide} onSubmit={() => {}} sessionId={sessionId} />;
      } else {
        return (
          <QuizQuestion 
            slide={slide} 
            hideResponses={hideResponses}
          />
        );
      }
    }

    return (
      <div className="flex items-center justify-center h-full">
        <p>Visualização não implementada para este tipo de slide</p>
      </div>
    );
  };

  return (
    <div className="w-full h-full bg-white flex flex-col min-h-0">
      <div className={`flex flex-1 flex-col items-center ${isFlash ? "" : "justify-center"} min-h-0 p-7 pb-12`}>
        {isFlash ? (
          <div className="flex justify-center shrink-0">
            <div
              className="inline-block p-3"
              style={{
                backgroundColor:
                  slide?.questionFormatting?.backgroundColor !== "transparent"
                    ? slide?.questionFormatting?.backgroundColor
                    : "transparent",
                borderRadius:
                  slide?.questionFormatting?.backgroundColor !== "transparent"
                    ? "8px"
                    : "0",
              }}
            >
              <h1
                className="break-words"
                style={{
                  color: slide.questionFormatting?.color || "#000000",
                  fontSize: `${slide.questionFormatting?.fontSize || 24}px`,
                  fontFamily:
                    slide.questionFormatting?.fontFamily || "Inter, sans-serif",
                  fontWeight: slide.questionFormatting?.fontWeight || "bold",
                  textAlign: slide.questionFormatting?.textAlign || "center",
                  lineHeight: "1.4",
                }}
              >
                {slide.question || ""}
              </h1>
            </div>
          </div>
        ) : null}

        <div className="flex flex-1 min-h-0 w-full overflow-hidden">
          <div className={`flex flex-1 min-h-0 w-full ${isFlash ? "items-start px-4 pt-8 pb-4" : "items-center justify-center px-4 py-4"} overflow-y-auto`}>
            <div className="w-full max-w-4xl mx-auto min-h-0">
              {!isFlash && (
                <div className="inline-block p-3 mb-6 w-full"
                  style={{
                    backgroundColor:
                      slide?.questionFormatting?.backgroundColor !== "transparent"
                        ? slide?.questionFormatting?.backgroundColor
                        : "transparent",
                    borderRadius:
                      slide?.questionFormatting?.backgroundColor !== "transparent"
                        ? "8px"
                        : "0",
                  }}
                >
                  <h1
                    className="break-words"
                    style={{
                      color: slide.questionFormatting?.color || "#000000",
                      fontSize: `${slide.questionFormatting?.fontSize || 24}px`,
                      fontFamily:
                        slide.questionFormatting?.fontFamily || "Inter, sans-serif",
                      fontWeight: slide.questionFormatting?.fontWeight || "bold",
                      textAlign: slide.questionFormatting?.textAlign || "center",
                      lineHeight: "1.4",
                    }}
                  >
                    {slide.question || ""}
                  </h1>
                </div>
              )}
              {renderSlideContent()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};