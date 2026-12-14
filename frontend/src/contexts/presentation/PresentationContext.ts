/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import type { Presentation } from "../../types/presentation";
import type { SlideKind, SlideType } from "../../types/slides";

export interface PresentationContextType {
  presentation: Presentation;
  currentSlide: SlideType | null;

  addSlide: (type: SlideKind) => void;
  updateSlide: (updatedSlide: SlideType) => void;
  deleteSlide: (slideId: string) => void;
  duplicateSlide: (slideId: string) => void;
  reorderSlides: (fromIndex: number, toIndex: number) => void;

  setCurrentSlide: (slideId: string) => void;
  goToNextSlide: () => void;
  goToPreviousSlide: () => void;

  updatePresentationTitle: (title: string) => void;
  updatePresentationWithGeneratedSlides: (slides: any[], updateId?: string) => Promise<void>;
  toggleLive: () => void;
  resetPresentation: () => void;
  savePresentation: () => Promise<Presentation | undefined>;

  currentSlideIndex: number;
  totalSlides: number;
  canGoNext: boolean;
  canGoPrevious: boolean;
  isLoading: boolean;
  isSaving: boolean;

  handleVote: (slideId: string, optionId: string | string[]) => void;
  handleSubmission: (slideId: string, text: string) => void;
  handleScaleVote: (slideId: string, optionId: string, value: number) => void;
  handleRankingVote: (
    slideId: string,
    rankings: { itemId: string; position: number }[]
  ) => void;
}

export interface PresentationProviderProps {
  children: React.ReactNode;
  presentationId?: string;
  initialPresentation?: Partial<Presentation>;
}

export const PresentationContext = React.createContext<
  PresentationContextType | undefined
>(undefined);