/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useCallback, useEffect } from "react";
import { SliderViewer } from "../components/app/editor/SliderViewer";
import { SlideEditor } from "../components/app/editor/SlideEditor";
import { DynamicSidebar } from "../components/app/questions/sidebar/DynamicSidebar";
import { isMultipleChoiceSlide } from "../types/slides";
import type {
  ChartViewType,
  MultipleChoiceOption,
  MultipleChoiceSlide,
} from "../types/multipleChoice";
import { usePresentation } from "../contexts/presentation";
import { useParams } from "react-router-dom";

const PresentationEditor = () => {
  const [viewType, setViewType] = useState<ChartViewType>("bars");
  const [showPercentage, setShowPercentage] = useState(false);
  const { presentation, updateSlide } = usePresentation();
  const { presentationId } = useParams<{ presentationId: string }>();

  const currentSlide = presentation.slides.find(
    (slide) => slide.id === presentation.currentSlideId
  );

  useEffect(() => {
    if (currentSlide && isMultipleChoiceSlide(currentSlide)) {
      setShowPercentage(currentSlide.settings?.showAsPercentage || false);
      if (currentSlide.settings?.layout) {
        setViewType(currentSlide.settings.layout);
      }
    }
  }, [currentSlide?.id]);

  const handleUpdateSlide = useCallback((updatedSlide: any) => {
    updateSlide(updatedSlide);
  }, [updateSlide]);

  const handleAddOption = useCallback((optionText: string, color?: string) => {
    if (!currentSlide || !isMultipleChoiceSlide(currentSlide)) return;

    const newOption: MultipleChoiceOption = {
      id: `opt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      text: optionText,
      votes: 0,
      color: color || "#3b82f6",
    };

    const updatedSlide: MultipleChoiceSlide = {
      ...currentSlide,
      options: [...currentSlide.options, newOption],
    };

    updateSlide(updatedSlide);
  }, [currentSlide, updateSlide]);

  return (
    <div
      className="
    flex flex-col lg:flex-row
    lg:justify-center lg:items-stretch
    gap-2 lg:gap-4
    p-2 lg:p-4
    h-[calc(100dvh-56px)] sm:h-[calc(100dvh-64px)]
    lg:h-[91vh]
    lg:overflow-hidden
    w-full
  "
    >
      <div className="shrink-0 w-full lg:w-[120px] xl:w-[140px] lg:h-full">
        <SliderViewer />
      </div>

      <div className="flex-1 min-h-0 min-w-0 w-full flex">
        <SlideEditor
          viewType={viewType}
          showPercentage={showPercentage}
          mode="editor"
          presentationId={presentationId as string}
        />
      </div>

      <DynamicSidebar
        onUpdateSlide={handleUpdateSlide}
        viewType={viewType}
        setViewType={setViewType}
        showPercentage={showPercentage}
        setShowPercentage={setShowPercentage}
        onAddOption={handleAddOption}
      />
    </div>
  );
};

export { PresentationEditor };