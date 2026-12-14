import React from "react";
import { FlashcardEditor } from "./FlashcardEditor";
import { FlashcardPresenter } from "./FlashcardPresenter";
import { FlashcardPreview } from "./FlashcardPreview";
import { ViewMode, type FlashcardSlide } from "../../../../../types/slides";
import { FlashcardStatsViewer } from "./FlashcardViewer";
import { HideResponsesOverlay } from "@/components/commons/HideResponsesOverlay";

interface FlashcardDisplayProps {
  slide: FlashcardSlide;
  mode: ViewMode;
  onUpdateSlide?: (slide: FlashcardSlide) => void;
  sessionId?: string;
  hideResponses?: boolean;
}

export const FlashcardDisplay: React.FC<FlashcardDisplayProps> = ({
  slide,
  mode,
  onUpdateSlide,
  sessionId,
  hideResponses = false,
}) => {
  // Modo Editor (usado no PresentationEditor)
  if (mode === ViewMode.EDITOR) {
    return <FlashcardEditor slide={slide} onUpdateSlide={onUpdateSlide!} />;
  }

  // Modo Apresentador (usado no SessionManager com sessão ativa)
  if (mode === ViewMode.PRESENTER && sessionId) {
    return (
      <HideResponsesOverlay 
        visible={hideResponses}
        message="Interações dos participantes ocultas pelo apresentador"
      >
        <FlashcardPresenter slide={slide} sessionId={sessionId} />
      </HideResponsesOverlay>
    );
  }

  // Modo Visualização com estatísticas (acessado pelo ícone de gráfico)
  if (mode === ViewMode.STATS_VIEWER) {
    return (
      <HideResponsesOverlay 
        visible={hideResponses}
        message="Estatísticas ocultas pelo apresentador"
      >
        <FlashcardStatsViewer slide={slide} />
      </HideResponsesOverlay>
    );
  }

  // Modo Visualização simples (fallback/visualização rápida)
  return <FlashcardPreview slide={slide} />;
};