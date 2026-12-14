/* eslint-disable @typescript-eslint/no-explicit-any */
import React, {
  useState,
  useCallback,
  useMemo,
  useEffect,
  useRef,
} from "react";
import { usePresentationData } from "../../hooks/usePresentations";
import {
  createDefaultPresentation,
  createNewSlide,
} from "../../utils/presentation";
import { sanitizeSlideForEditor } from "../../utils/slideHelpers";
import type { Presentation } from "../../types/presentation";
import type { SlideKind, SlideType } from "../../types/slides";
import {
  PresentationContext,
  type PresentationContextType,
  type PresentationProviderProps,
} from "./PresentationContext";

interface SaveDataPayload {
  title: string;
  slides: SlideType[];
  currentSlideId: string | null;
  settings?: Presentation["settings"];
}

const filterValidSlides = (slides: SlideType[]): SlideType[] => {
  return slides.filter(
    (slide) => slide.question && slide.question.trim() !== "",
  );
};

const deleteSlideFromPresentation = (
  presentation: Presentation,
  slideId: string,
): Presentation => {
  const slideIndex = presentation.slides.findIndex(
    (slide) => slide.id === slideId,
  );

  const filteredSlides = presentation.slides.filter(
    (slide) => slide.id !== slideId,
  );
  const newSlides = filteredSlides.map((slide, index) => ({
    ...slide,
    position: index,
  }));

  let newCurrentSlideId = presentation.currentSlideId;

  if (presentation.currentSlideId === slideId) {
    if (newSlides.length === 0) {
      newCurrentSlideId = null;
    } else if (slideIndex >= newSlides.length) {
      newCurrentSlideId = newSlides[newSlides.length - 1].id;
    } else {
      newCurrentSlideId = newSlides[slideIndex]?.id || newSlides[0]?.id || null;
    }
  }

  return {
    ...presentation,
    slides: newSlides,
    currentSlideId: newCurrentSlideId,
  };
};

const AUTO_SAVE_DELAY = 1000;

export const PresentationProvider: React.FC<PresentationProviderProps> = ({
  children,
  presentationId,
  initialPresentation,
}) => {
  const {
    presentation: apiPresentation,
    isLoading: apiLoading,
    updatePresentation,
  } = usePresentationData(presentationId);

  const [localPresentation, setLocalPresentation] = useState(() =>
    createDefaultPresentation(initialPresentation),
  );
  const localPresentationRef = useRef(localPresentation);
  const [hasSynced, setHasSynced] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isReplacingSlides, setIsReplacingSlides] = useState(false); // NOVA FLAG

  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef(localPresentation);
  const pendingChangesRef = useRef(false);
  const currentSlideIdRef = useRef<string | null>(
    localPresentation.currentSlideId,
  );

  const updatingRef = useRef(false);
  const lastUpdateIdRef = useRef<string>("");

  const hasUnsavedChanges = useCallback(() => {
    const current = localPresentationRef.current;
    const lastSaved = lastSavedRef.current;
    return JSON.stringify(current) !== JSON.stringify(lastSaved);
  }, []);

  const getDataToSave = useCallback((): SaveDataPayload => {
    const currentPresentation = localPresentationRef.current;

    const slidesToSave = isReplacingSlides
      ? filterValidSlides(currentPresentation.slides)
      : currentPresentation.slides;

    const slidesWithPositions = slidesToSave.map((slide, index) => ({
      id: slide.id,
      type: slide.type,
      theme: slide.theme,
      question: slide.question || "",
      questionFormatting: slide.questionFormatting,
      position: index,
      settings: slide.settings,
      ...(slide.type === "MULTIPLE_CHOICE" && {
        options: slide.options.map((opt) => ({
          id: opt.id,
          text: opt.text,
          color: opt.color,
          isCorrect: opt.isCorrect,
        })),
      }),
      ...(slide.type === "SCALE" &&
        "options" in slide &&
        slide.options && {
          options: slide.options.map((opt) => ({
            id: opt.id,
            text: opt.text,
            color: opt.color,
            value: opt.value,
          })),
        }),
      ...(slide.type === "FLASHCARD" &&
        "flashcards" in slide &&
        slide.flashcards && {
          flashcards: slide.flashcards.map((card) => ({
            id: card.id,
            front: card.front,
            back: card.back,
          })),
        }),
      ...(slide.type === "RANKING" &&
        "rankings" in slide &&
        slide.rankings && {
          rankings: slide.rankings.map((item) => ({
            id: item.id,
            text: item.text,
          })),
        }),
    }));

    return {
      title: currentPresentation.title,
      slides: slidesWithPositions as any,
      currentSlideId: currentSlideIdRef.current,
      settings: currentPresentation.settings,
    };
  }, [isReplacingSlides]);

  const performSave = useCallback(async () => {
    if (!presentationId || isSaving) {
      return;
    }

    if (!hasUnsavedChanges()) {
      pendingChangesRef.current = false;
      return;
    }

    setIsSaving(true);

    try {
      const dataToSave = getDataToSave();
      const result = await updatePresentation(dataToSave);

      if (result) {
        if (isReplacingSlides) {
          const validSlides = filterValidSlides(result.slides);
          const resultWithValidSlides = {
            ...result,
            slides: validSlides,
            currentSlideId: validSlides.length > 0 ? validSlides[0].id : null,
          };
          setLocalPresentation(resultWithValidSlides);
          localPresentationRef.current = resultWithValidSlides;
          lastSavedRef.current = resultWithValidSlides;
          currentSlideIdRef.current = resultWithValidSlides.currentSlideId;
        } else {
          const updatedPresentation = {
            ...localPresentationRef.current,
            updatedAt: result.updatedAt,
          };
          setLocalPresentation(updatedPresentation);
          localPresentationRef.current = updatedPresentation;
          lastSavedRef.current = updatedPresentation;
        }
        pendingChangesRef.current = false;
      }
    } catch (error) {
      console.error("Erro no auto-save:", error);
    } finally {
      setIsSaving(false);
    }
  }, [
    presentationId,
    updatePresentation,
    getDataToSave,
    hasUnsavedChanges,
    isSaving,
    isReplacingSlides,
  ]);

  const scheduleAutoSave = useCallback(() => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    pendingChangesRef.current = true;

    autoSaveTimerRef.current = setTimeout(() => {
      performSave();
      autoSaveTimerRef.current = null;
    }, AUTO_SAVE_DELAY);
  }, [performSave]);

  const cancelAutoSave = useCallback(() => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
  }, []);

  const updatePresentationState = useCallback(
    (updater: (prev: Presentation) => Presentation) => {
      setLocalPresentation((prev) => {
        const updated = {
          ...updater(prev),
          updatedAt: new Date().toISOString(),
        };

        localPresentationRef.current = updated;
        currentSlideIdRef.current = updated.currentSlideId;

        return updated;
      });

      cancelAutoSave();
      scheduleAutoSave();
    },
    [cancelAutoSave, scheduleAutoSave],
  );

  const updatePresentationWithGeneratedSlides = useCallback(
    async (generatedSlides: any[], updateId?: string) => {
      if (!presentationId) return;

      if (updatingRef.current) {
        return;
      }

      const validSlides = generatedSlides.filter(
        (slide: any) => slide.question && slide.question.trim() !== "",
      );

      if (validSlides.length === 0) {
        console.error("Nenhum slide válido para atualizar");
        throw new Error("Nenhum slide válido foi gerado");
      }

      const updateRequestId = updateId || `${Date.now()}-${Math.random()}`;

      if (
        lastUpdateIdRef.current &&
        updateRequestId < lastUpdateIdRef.current
      ) {
        return;
      }

      updatingRef.current = true;
      lastUpdateIdRef.current = updateRequestId;

      cancelAutoSave();
      try {
        const existingSlides = localPresentationRef.current.slides;
        const startPosition = existingSlides.length;

        const slidesWithCorrectPositions = validSlides.map((slide, index) => ({
          ...slide,
          position: startPosition + index,
        }));

        const updatedSlides = [
          ...existingSlides, 
          ...slidesWithCorrectPositions,
        ];

        const updatedPresentation = {
          ...localPresentationRef.current,
          slides: updatedSlides,
          currentSlideId: validSlides.length > 0 ? validSlides[0].id : null,
          updatedAt: new Date().toISOString(),
        };

        setLocalPresentation(updatedPresentation);
        localPresentationRef.current = updatedPresentation;
        currentSlideIdRef.current = updatedPresentation.currentSlideId;
        lastSavedRef.current = updatedPresentation;
        pendingChangesRef.current = false;

        const dataToSave = getDataToSave();
        const result = await updatePresentation(dataToSave);

        if (result) {
          const validResultSlides = filterValidSlides(result.slides);
          const finalPresentation = {
            ...result,
            slides: validResultSlides,
            currentSlideId:
              validResultSlides.length > 0
                ? validResultSlides[0]?.id || null
                : null,
          };

          setLocalPresentation(finalPresentation);
          localPresentationRef.current = finalPresentation;
          lastSavedRef.current = finalPresentation;
          currentSlideIdRef.current = finalPresentation.currentSlideId;
        }
      } catch (error) {
        console.error(
          `[${updateRequestId}] Erro ao salvar slides gerados:`,
          error,
        );
        throw error;
      } finally {
        updatingRef.current = false;
      }
    },
    [presentationId, cancelAutoSave, getDataToSave, updatePresentation],
  );

  const savePresentation = useCallback(async (): Promise<
    Presentation | undefined
  > => {
    if (!presentationId) return;

    cancelAutoSave();

    setIsSaving(true);

    try {
      const result = await updatePresentation(getDataToSave());

      if (result) {
        if (isReplacingSlides) {
          const validSlides = filterValidSlides(result.slides);
          const resultWithValidSlides = {
            ...result,
            slides: validSlides,
            currentSlideId: validSlides.length > 0 ? validSlides[0].id : null,
          };
          setLocalPresentation(resultWithValidSlides);
          localPresentationRef.current = resultWithValidSlides;
          lastSavedRef.current = resultWithValidSlides;
          currentSlideIdRef.current = resultWithValidSlides.currentSlideId;
        } else {
          const updatedPresentation = {
            ...localPresentationRef.current,
            updatedAt: result.updatedAt,
          };
          setLocalPresentation(updatedPresentation);
          localPresentationRef.current = updatedPresentation;
          lastSavedRef.current = updatedPresentation;
        }
        pendingChangesRef.current = false;
      }

      return result;
    } catch (error) {
      console.error("Erro no salvamento manual:", error);
      throw error;
    } finally {
      setIsSaving(false);
    }
  }, [
    presentationId,
    updatePresentation,
    getDataToSave,
    cancelAutoSave,
    isReplacingSlides,
  ]);

  useEffect(() => {
    if (apiPresentation && !hasSynced && !isReplacingSlides) {
      const slidesWithPositions = apiPresentation.slides
        .map(sanitizeSlideForEditor)
        .map((slide, index) => ({
          ...slide,
          position: slide.position ?? index,
        }));

      const presentationWithCurrentSlide = {
        ...apiPresentation,
        slides: slidesWithPositions,
        currentSlideId:
          apiPresentation.currentSlideId ||
          (slidesWithPositions.length > 0 ? slidesWithPositions[0].id : null),
      };

      setLocalPresentation(presentationWithCurrentSlide);
      localPresentationRef.current = presentationWithCurrentSlide;
      lastSavedRef.current = presentationWithCurrentSlide;
      currentSlideIdRef.current = presentationWithCurrentSlide.currentSlideId;
      setHasSynced(true);
    }
  }, [apiPresentation, hasSynced, isReplacingSlides]);

  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

  const presentation = localPresentation;

  const currentSlide = useMemo(() => {
    if (!presentation.currentSlideId) return null;
    return (
      presentation.slides.find(
        (slide) => slide.id === presentation.currentSlideId,
      ) || null
    );
  }, [presentation.currentSlideId, presentation.slides]);

  const currentSlideIndex = useMemo(() => {
    if (!currentSlide) return -1;
    return presentation.slides.findIndex(
      (slide) => slide.id === currentSlide.id,
    );
  }, [currentSlide, presentation.slides]);

  const totalSlides = presentation.slides.length;
  const canGoNext = currentSlideIndex < totalSlides - 1;
  const canGoPrevious = currentSlideIndex > 0;

  const isLoading = apiLoading || !hasSynced;

  const addSlide = useCallback(
    (type: SlideKind) => {
      const newSlide = createNewSlide(type);

      if (!newSlide.id || newSlide.id.startsWith("temp-")) {
        newSlide.id = `slide-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      }

      newSlide.question = newSlide.question || "";

      updatePresentationState((prev) => {
        const slideWithPosition = {
          ...newSlide,
          position: prev.slides.length,
        };

        return {
          ...prev,
          slides: [...prev.slides, slideWithPosition],
          currentSlideId: slideWithPosition.id,
        };
      });
    },
    [updatePresentationState],
  );

  const updateSlide = useCallback(
    (updatedSlide: SlideType) => {
      updatePresentationState((prev) => ({
        ...prev,
        slides: prev.slides.map((slide) =>
          slide.id === updatedSlide.id ? updatedSlide : slide,
        ),
      }));
    },
    [updatePresentationState],
  );

  const deleteSlide = useCallback(
    (slideId: string) => {
      updatePresentationState((prev) =>
        deleteSlideFromPresentation(prev, slideId),
      );
    },
    [updatePresentationState],
  );

  const duplicateSlide = useCallback(
    (slideId: string) => {
      updatePresentationState((prev) => {
        const slideToClone = prev.slides.find((slide) => slide.id === slideId);
        if (!slideToClone) return prev;

        const clonedSlide: SlideType = {
          ...slideToClone,
          id: `slide-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          question: `${slideToClone.question} (Cópia)`,
          position:
            slideToClone.position !== undefined
              ? slideToClone.position + 1
              : prev.slides.length,
        };

        const slideIndex = prev.slides.findIndex(
          (slide) => slide.id === slideId,
        );

        const newSlides = [
          ...prev.slides.slice(0, slideIndex + 1),
          clonedSlide,
          ...prev.slides.slice(slideIndex + 1),
        ].map((slide, index) => ({
          ...slide,
          position: index,
        }));

        return {
          ...prev,
          slides: newSlides,
          currentSlideId: clonedSlide.id,
        };
      });
    },
    [updatePresentationState],
  );

  const reorderSlides = useCallback(
    (fromIndex: number, toIndex: number) => {
      updatePresentationState((prev) => {
        const newSlides = [...prev.slides];
        const [movedSlide] = newSlides.splice(fromIndex, 1);
        newSlides.splice(toIndex, 0, movedSlide);

        const reorderedSlides = newSlides.map((slide, index) => ({
          ...slide,
          position: index,
        }));

        return {
          ...prev,
          slides: reorderedSlides,
        };
      });
    },
    [updatePresentationState],
  );

  const setCurrentSlide = useCallback(
    (slideId: string) => {
      currentSlideIdRef.current = slideId;
      updatePresentationState((prev) => ({
        ...prev,
        currentSlideId: slideId,
      }));
    },
    [updatePresentationState],
  );

  const goToNextSlide = useCallback(() => {
    if (!canGoNext) return;
    const nextIndex = currentSlideIndex + 1;
    const nextSlide = presentation.slides[nextIndex];
    if (nextSlide) {
      setCurrentSlide(nextSlide.id);
    }
  }, [canGoNext, currentSlideIndex, presentation.slides, setCurrentSlide]);

  const goToPreviousSlide = useCallback(() => {
    if (!canGoPrevious) return;
    const prevIndex = currentSlideIndex - 1;
    const prevSlide = presentation.slides[prevIndex];
    if (prevSlide) {
      setCurrentSlide(prevSlide.id);
    }
  }, [canGoPrevious, currentSlideIndex, presentation.slides, setCurrentSlide]);

  const updatePresentationTitle = useCallback(
    (title: string) => {
      updatePresentationState((prev) => ({
        ...prev,
        title: title.trim() || "Apresentação Sem Título",
      }));
    },
    [updatePresentationState],
  );

  const toggleLive = useCallback(() => {
    updatePresentationState((prev) => ({
      ...prev,
      isLive: !prev.isLive,
    }));
  }, [updatePresentationState]);

  const resetPresentation = useCallback(() => {
    const defaultPresentation = createDefaultPresentation(initialPresentation);
    setLocalPresentation(defaultPresentation);
    localPresentationRef.current = defaultPresentation;
    lastSavedRef.current = defaultPresentation;
    currentSlideIdRef.current = defaultPresentation.currentSlideId;
    setHasSynced(false);
    updatingRef.current = false;
    lastUpdateIdRef.current = "";
    setIsReplacingSlides(false);
  }, [initialPresentation]);

  const contextValue = useMemo(
    (): PresentationContextType => ({
      presentation,
      currentSlide,

      addSlide,
      updateSlide,
      deleteSlide,
      duplicateSlide,
      reorderSlides,

      setCurrentSlide,
      goToNextSlide,
      goToPreviousSlide,

      updatePresentationTitle,
      updatePresentationWithGeneratedSlides,
      toggleLive,
      resetPresentation,
      savePresentation,

      currentSlideIndex,
      totalSlides,
      canGoNext,
      canGoPrevious,
      isLoading,
      isSaving,

      handleVote: () => {},
      handleSubmission: () => {},
      handleScaleVote: () => {},
      handleRankingVote: () => {},
    }),
    [
      presentation,
      currentSlide,
      addSlide,
      updateSlide,
      deleteSlide,
      duplicateSlide,
      reorderSlides,
      savePresentation,
      updatePresentationWithGeneratedSlides,
      setCurrentSlide,
      goToNextSlide,
      goToPreviousSlide,
      updatePresentationTitle,
      toggleLive,
      resetPresentation,
      currentSlideIndex,
      totalSlides,
      canGoNext,
      canGoPrevious,
      isLoading,
      isSaving,
    ],
  );

  return (
    <PresentationContext.Provider value={contextValue}>
      {children}
    </PresentationContext.Provider>
  );
};
