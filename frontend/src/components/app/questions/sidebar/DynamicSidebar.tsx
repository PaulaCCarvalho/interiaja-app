import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Settings2, ArrowLeft } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { MultipleChoiceSidebar } from "./multipleChoice/MultipleChoiceSidebar";
import { WordCloudSidebar } from "./wordCloud/WordCloudSidebar";
import {
  isFlashcardSlide,
  isMultipleChoiceSlide,
  isRankingSlide,
  isScaleSlide,
  isWordCloudSlide,
  type SlideType,
} from "../../../../types/slides";
import { ScaleSidebar } from "./scale/ScaleSidebar";
import { RankingSidebar } from "./ranking/RankingSidebar";
import { FlashcardSidebar } from "./flashcard/FlashcardSidebar";
import { usePresentation } from "../../../../contexts/presentation";

interface DynamicSidebarProps {
  onUpdateSlide: (updatedSlide: SlideType) => void;
  viewType?: "bars" | "donut" | "pie" | "dots";
  setViewType?: (viewType: "bars" | "donut" | "pie" | "dots") => void;
  showPercentage?: boolean;
  setShowPercentage?: (show: boolean) => void;
  onAddOption?: (text: string, color?: string) => void;
  maxWords?: number;
  setMaxWords?: (max: number) => void;
}

export const DynamicSidebar: React.FC<DynamicSidebarProps> = (props) => {
  const { presentation } = usePresentation();
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const currentSlide = presentation.slides.find(
    (slide) => slide.id === presentation.currentSlideId,
  );

  useEffect(() => {
    setIsOpen(false);
  }, [presentation.currentSlideId]);

  useEffect(() => {
    if (!isOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen]);

  const handleUpdateSlide = (updatedSlide: SlideType) => {
    props.onUpdateSlide(updatedSlide);
  };

  const commonProps = { onUpdateSlide: handleUpdateSlide };

  const renderSidebarContent = () => {
    if (!currentSlide) return null;

    if (isMultipleChoiceSlide(currentSlide)) {
      return (
        <MultipleChoiceSidebar
          slide={currentSlide}
          {...commonProps}
          viewType={props.viewType || "bars"}
          setViewType={props.setViewType || (() => {})}
          showPercentage={props.showPercentage || false}
          setShowPercentage={props.setShowPercentage || (() => {})}
          onAddOption={props.onAddOption || (() => {})}
        />
      );
    }
    if (isWordCloudSlide(currentSlide)) {
      return (
        <WordCloudSidebar
          slide={currentSlide}
          {...commonProps}
          maxWords={props.maxWords}
          setMaxWords={props.setMaxWords}
        />
      );
    }
    if (isScaleSlide(currentSlide)) {
      return <ScaleSidebar slide={currentSlide} {...commonProps} />;
    }
    if (isRankingSlide(currentSlide)) {
      return <RankingSidebar slide={currentSlide} {...commonProps} />;
    }
    if (isFlashcardSlide(currentSlide)) {
      return <FlashcardSidebar slide={currentSlide} {...commonProps} />;
    }

    return null;
  };

  const content = renderSidebarContent();

  const hasSidebar = content !== null;

  if (!hasSidebar) {
    return null;
  }

  return (
    <>
      <div className="hidden lg:flex w-[28%] h-full min-h-0 rounded-lg shrink-0">
        {content}
      </div>

      {mounted &&
        createPortal(
          <>
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="
                lg:hidden
                fixed bottom-5 right-5 z-[60]
                h-14 w-14 rounded-full
                bg-blue-600 text-white
                shadow-xl shadow-black/30
                flex items-center justify-center
                active:scale-95 transition-transform
                touch-manipulation
              "
              aria-label="Abrir configurações do slide"
            >
              <Settings2 className="h-6 w-6" />
            </button>

            <AnimatePresence>
              {isOpen && (
                <motion.div
                  key="mobile-sidebar-overlay"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="lg:hidden fixed inset-0 z-[70] bg-black/40"
                  onClick={() => setIsOpen(false)}
                >
                  <motion.div
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    exit={{ y: "100%" }}
                    transition={{ type: "spring", damping: 28, stiffness: 300 }}
                    onClick={(e) => e.stopPropagation()}
                    className="absolute inset-0 bg-white flex flex-col overflow-hidden"
                  >
                    <div className="flex items-center shrink-0 px-1 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsOpen(false)}
                        className="
                          flex items-center gap-1
                          px-2 py-2
                          rounded-md
                          text-sm font-medium
                          text-neutral-700
                          hover:bg-neutral-100
                          active:bg-neutral-200
                          transition-colors
                          touch-manipulation
                        "
                        aria-label="Voltar"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Voltar</span>
                      </button>
                    </div>

                    <div className="flex-1 min-h-0 overflow-hidden">
                      {content}
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </>,
          document.body,
        )}
    </>
  );
};