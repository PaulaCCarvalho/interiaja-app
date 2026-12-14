/* eslint-disable @typescript-eslint/no-explicit-any */
import { Plus } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from "../../ui/popover";
import { InteractiveSlideOptions } from "../options/InteractiveSlideOptions";
import type { SlideKind, SlideType } from "../../../types/slides";
import { Button } from "../../ui/button";
import { useState, useCallback, useMemo, useEffect } from "react";
import { SlideThumbnail } from "./SlideThumbnail";
import { usePresentation } from "../../../contexts/presentation";
import { AlertDialogCustom } from "../../dialog/AlertDialog";
import { DragDropProvider, DragOverlay } from "@dnd-kit/react";
import { useSortable, isSortable } from "@dnd-kit/react/sortable";
import { motion, AnimatePresence } from "motion/react";
import type { DragEndEvent, DragStartEvent } from "@dnd-kit/dom";
import { useNavigate } from "react-router-dom";

interface SortableSlideItemProps {
  slide: SlideType;
  index: number;
  isActive: boolean;
  onClick: () => void;
  onDelete: (id: string) => void;
}

const SortableSlideItem = ({
  slide,
  index,
  isActive,
  onClick,
  onDelete,
}: SortableSlideItemProps) => {
  const { ref, isDragging } = useSortable({
    id: slide.id,
    index,
    type: "slide",
  });

  return (
    <div
      ref={ref}
      className={`
        cursor-grab active:cursor-grabbing
        ${isDragging ? "opacity-50 scale-105 z-50 shadow-2xl" : ""}
        transition-all duration-200
      `}
    >
      <SlideThumbnail
        slide={slide}
        isActive={isActive}
        onClick={onClick}
        onDelete={onDelete}
      />
    </div>
  );
};

const SliderViewer = () => {
  const {
    presentation,
    addSlide,
    setCurrentSlide,
    deleteSlide,
    reorderSlides,
    savePresentation,
    isSaving,
  } = usePresentation();

  const navigate = useNavigate();

  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [slideToDelete, setSlideToDelete] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const [items, setItems] = useState<SlideType[]>([]);

  const sortedSlides = useMemo(() => {
    return [...presentation.slides].sort(
      (a, b) => (a.position ?? 0) - (b.position ?? 0),
    );
  }, [presentation.slides]);

  useEffect(() => {
    setItems(sortedSlides);
  }, [sortedSlides]);

  const handleAddSlide = useCallback(
    (type: SlideKind) => {
      setIsPopoverOpen(false);
      addSlide(type);
    },
    [addSlide],
  );

  const handleOpenGeneratePage = useCallback(() => {
    setIsPopoverOpen(false);
    navigate(`/presentation/${presentation.id}/generate`);
  }, [navigate, presentation.id]);

  const handleDeleteClick = useCallback((slideId: string) => {
    setSlideToDelete(slideId);
    setDeleteDialogOpen(true);
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (slideToDelete) {
      deleteSlide(slideToDelete);
      setDeleteDialogOpen(false);
      setSlideToDelete(null);
    }
  }, [slideToDelete, deleteSlide]);

  const handleCancelDelete = useCallback(() => {
    setDeleteDialogOpen(false);
    setSlideToDelete(null);
  }, []);

  const handleCloseDialog = useCallback(() => {
    setDeleteDialogOpen(false);
    setSlideToDelete(null);
  }, []);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const { source } = (event as any).operation;
    if (source) {
      setActiveId(String(source.id));
    }
  }, []);

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      setActiveId(null);

      if ((event as any).canceled) return;

      const { source } = (event as any).operation;

      if (!isSortable(source)) return;

      const initialIndex = (source as any).initialIndex;
      const index = (source as any).index;

      if (initialIndex === index) return;

      setItems((currentItems) => {
        const newItems = [...currentItems];
        const [movedItem] = newItems.splice(initialIndex, 1);
        newItems.splice(index, 0, movedItem);
        return newItems;
      });

      reorderSlides(initialIndex, index);

      try {
        await savePresentation();
      } catch (error) {
        console.error("Erro ao salvar apresentação:", error);
      }
    },
    [reorderSlides, savePresentation],
  );

  const activeSlide = useMemo(
    () => sortedSlides.find((slide) => slide.id === activeId),
    [activeId, sortedSlides],
  );

  return (
    <>
      <div className="
        w-full
        flex flex-row md:flex-col
        items-center md:items-stretch
        gap-2
        md:h-full
        overflow-x-auto md:overflow-x-visible md:overflow-y-auto
        pr-0 md:pr-2
        rounded-lg
        shrink-0
      ">
        <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
          <PopoverTrigger asChild>
            <Button
              disabled={isSaving}
              title="Adicionar uma nova interação"
              className="shrink-0"
            >
              <Plus className="size-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="shadow-lg" align="start" side="right">
            <InteractiveSlideOptions
              onSelect={handleAddSlide}
              closePopover={() => setIsPopoverOpen(false)}
              onOpenGenerateContent={handleOpenGeneratePage}
            />
          </PopoverContent>
        </Popover>

        <div className="my-0 md:my-4 flex-1 min-w-0">
          <DragDropProvider
            onDragStart={handleDragStart as any}
            onDragEnd={handleDragEnd as any}
          >
            <AnimatePresence mode="wait">
              {items.length > 0 && (
                <motion.div
                  key="slide-list"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="
                    flex flex-row md:flex-col
                    gap-1 md:gap-0
                    space-y-0 md:space-y-1
                  "
                >
                  {items.map((slide, index) => (
                    <div
                      key={slide.id}
                      className="shrink-0 w-24 md:w-full"
                    >
                      <SortableSlideItem
                        slide={slide}
                        index={index}
                        isActive={slide.id === presentation.currentSlideId}
                        onClick={() => setCurrentSlide(slide.id)}
                        onDelete={handleDeleteClick}
                      />
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            <DragOverlay>
              {activeSlide && (
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  className="shadow-2xl rotate-2"
                >
                  <SlideThumbnail
                    slide={activeSlide}
                    isActive={false}
                    onClick={() => { }}
                    onDelete={() => { }}
                  />
                </motion.div>
              )}
            </DragOverlay>
          </DragDropProvider>
        </div>
      </div>

      <AlertDialogCustom
        isOpen={deleteDialogOpen}
        onClose={handleCloseDialog}
        type="warning"
        title="Excluir slide"
        message="Tem certeza que deseja excluir este slide? Esta ação não pode ser desfeita."
        confirmText="Excluir"
        cancelText="Cancelar"
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
        showCancel={true}
      />
    </>
  );
};

export { SliderViewer };