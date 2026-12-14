import MultipleChoiceQuestion from "../questions/types/multipleChoice/MultipleChoiceQuestion";
import { WordCloudComponent } from "../questions/types/wordCloud/WordCloudComponent";
import { SlideTextEditor } from "./SlideTextEditor";
import {
  isMultipleChoiceSlide,
  isOpenEndedSlide,
  isWordCloudSlide,
  isScaleSlide,
  isRankingSlide,
  isFlashcardSlide,
  isQuizSlide,
  ViewMode,
} from "../../../types/slides";
import { OpenEndedQuestion } from "../questions/types/openEnded/OpenEndedQuestion";
import { ScaleQuestion } from "../questions/types/scale/ScaleQuestion";
import RankingQuestion from "../questions/types/ranking/RankingQuestion";
import { FlashcardDisplay } from "../questions/types/flashcard/FlashcardDisplay";
import { Loader2 } from "lucide-react";
import type { ChartViewType } from "../../../types/multipleChoice";
import { usePresentation } from "../../../contexts/presentation";
import { useSession } from "../../../contexts/session/useSession";
import { useLocation } from "react-router-dom";

interface SlideEditorProps {
  viewType: ChartViewType;
  showPercentage: boolean;
  mode?: ViewMode;
  presentationId: string;
}

const SlideEditor = ({
  viewType,
  showPercentage,
  mode = ViewMode.EDITOR,
  presentationId,
}: SlideEditorProps) => {
  const {
    presentation,
    updateSlide,
    handleSubmission,
    handleScaleVote,
    handleRankingVote,
    isLoading,
  } = usePresentation();

  const { session } = useSession();

  const currentSlide = presentation.slides.find(
    (slide) => slide.id === presentation.currentSlideId,
  );

  const location = useLocation();

  const effectiveMode = ((): ViewMode => {
    if (location.pathname.includes("/presentation/edit/")) {
      return ViewMode.EDITOR;
    }

    return mode;
  })();

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full flex-1 text-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500 mb-4" />
        <h3 className="text-xl font-semibold text-gray-700 mb-2">
          Carregando apresentação...
        </h3>
        <p className="text-gray-500">
          Aguarde enquanto carregamos seus slides.
        </p>
      </div>
    );
  }

  if (!currentSlide) {
    return (
      <div className="flex flex-col items-center justify-center h-full flex-1 text-center p-8">
        {presentation.slides.length === 0 ? (
          <>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              Nenhum slide criado
            </h3>
            <p className="text-gray-500">
              Adicione um slide usando o painel lateral para começar a editar.
            </p>
          </>
        ) : (
          <>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              Selecione um slide para editar
            </h3>
            <p className="text-gray-500">
              Clique em um slide na lista à esquerda para começar a editar.
            </p>
          </>
        )}
      </div>
    );
  }

  const handleSubmissionInternal = (text: string) => {
    if (handleSubmission && currentSlide) {
      handleSubmission(currentSlide.id, text);
    }
  };

  const handleScaleVoteInternal = (optionId: string, value: number) => {
    if (handleScaleVote && currentSlide) {
      handleScaleVote(currentSlide.id, optionId, value);
    }
  };

  const handleRankingVoteInternal = (
    rankings: { itemId: string; position: number }[],
  ) => {
    if (handleRankingVote && currentSlide) {
      handleRankingVote(currentSlide.id, rankings);
    }
  };

  const renderSlideContent = () => {
    if (isMultipleChoiceSlide(currentSlide)) {
      return (
        <MultipleChoiceQuestion
          slide={currentSlide}
          viewType={viewType}
          showPercentage={showPercentage}
          mode={effectiveMode}
        />
      );
    }

    if (isWordCloudSlide(currentSlide)) {
      return (
        <WordCloudComponent
          slide={currentSlide}
          onUpdateSlide={updateSlide}
          isEditable={true}
          presentationId={presentationId}
          sessionId={session?.id}
          mode={ViewMode.EDITOR}
        />
      );
    }

    if (isOpenEndedSlide(currentSlide)) {
      return (
        <OpenEndedQuestion
          slide={currentSlide}
          onSubmission={handleSubmissionInternal}
          mode={ViewMode.EDITOR}
          sessionId={session?.id}
          presentationId={presentationId}
          hideResponses={false}
        />
      );
    }

    if (isScaleSlide(currentSlide)) {
      return (
        <ScaleQuestion
          slide={currentSlide}
          onVote={handleScaleVoteInternal}
          mode={ViewMode.EDITOR}
        />
      );
    }

    if (isRankingSlide(currentSlide)) {
      return (
        <RankingQuestion
          slide={currentSlide}
          onVote={handleRankingVoteInternal}
        />
      );
    }

    if (isFlashcardSlide(currentSlide)) {
      return (
        <FlashcardDisplay
          slide={currentSlide}
          mode={effectiveMode}
          onUpdateSlide={updateSlide}
          sessionId={session?.id}
        />
      );
    }

    if (isQuizSlide(currentSlide)) {
      return (
        <div className="flex flex-col items-center justify-center h-full space-y-4">
          <h3 className="font-bold text-2xl">Sem perguntas do público!</h3>
          <p>
            As perguntas recebidas aparecerão aqui para que você possa
            respondê-las uma a uma.
          </p>
        </div>
      );
    }

    return (
      <div className="flex items-center justify-center h-full">
        <p>Visualização não implementada para este tipo de slide</p>
      </div>
    );
  };

  return (
    <div
      className="
        overflow-y-auto p-2 md:p-4
        bg-white shadow-md
        flex flex-1 flex-col
        rounded-lg
        h-full min-h-0 min-w-0 w-full
        relative
      "
    >
      <div className="flex items-center justify-between mb-2 md:mb-4">
        <div className="flex-1 min-w-0">
          <SlideTextEditor />
        </div>
      </div>

      <div className="flex-1 min-h-0 min-w-0 relative flex items-start sm:items-center justify-center px-0 sm:px-2">
        {renderSlideContent()}
      </div>
    </div>
  );
};

export { SlideEditor };