import { usePresentation } from "../../../contexts/presentation";
import type { TextFormatting } from "../../../types/textBox";
import ResizableTextBox from "./text/ResizableTextBox";

export const SlideTextEditor = () => {
  const { presentation, updateSlide } = usePresentation();

  const currentSlide = presentation.slides.find(
    (slide) => slide.id === presentation.currentSlideId
  );

  if (!currentSlide) return null;
  const defaultFormatting: TextFormatting = {
    fontSize: 24,
    fontFamily: "Inter, sans-serif",
    fontWeight: "normal",
    textAlign: "center",
    color: "#000000",
    backgroundColor: "transparent",
  };

  const safeSlide = {
    ...currentSlide,
    questionFormatting: currentSlide.questionFormatting || defaultFormatting,
  };

  const handleFormattingChange = (
    updatedFormatting: Partial<TextFormatting>
  ) => {
    const updatedSlide = {
      ...safeSlide,
      questionFormatting: {
        ...safeSlide.questionFormatting,
        ...updatedFormatting,
      },
    };

    updateSlide(updatedSlide);
  };

  const handleQuestionChange = (text: string) => {
    const updatedSlide = {
      ...safeSlide,
      question: text,
    };

    updateSlide(updatedSlide);
  };

  return (
    <div className="w-full flex items-center relative">
      <ResizableTextBox
        slide={safeSlide}
        onQuestionChange={handleQuestionChange}
        onFormattingChange={handleFormattingChange}
      />
    </div>
  );
};