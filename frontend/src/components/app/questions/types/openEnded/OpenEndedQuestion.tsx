import React, { useState, useEffect, useMemo } from "react";
import { OpenEndedSubmissions } from "./OpenEndedSubmissions";
import { OpenEndedAnalysisDialog } from "./OpenEndedAnalysisDialog";
import {
  analyzeOpenEndedResponses,
  getLatestOpenEndedAnalysis,
} from "../../../../../services/themeAnalysisService";
import type { OpenEndedQuestionProps } from "../../../../../types/openEnded";
import type { OpenEndedAnalysis } from "../../../../../services/themeAnalysisService";
import { useOpenEnded } from "../../../../../hooks/useOpenEnded";
import { HideResponsesOverlay } from "@/components/commons/HideResponsesOverlay";
import { ViewMode } from "../../../../../types/slides";
import { MessageSquare } from "lucide-react";

interface OpenEndedQuestionWithExtendedProps extends OpenEndedQuestionProps {
  hideResponses?: boolean;
  mode?: ViewMode;
  sessionId?: string;
  presentationId?: string;
  onSubmission?: (text: string) => void;
}

export const OpenEndedQuestion: React.FC<
  OpenEndedQuestionWithExtendedProps
> = ({
  slide,
  hideResponses = false,
  mode = ViewMode.PRESENTER,
  sessionId,
  presentationId,
}) => {
  const { submissions, totalResponses, isCurrentSlide } = useOpenEnded({
    slide,
    isParticipant: false,
  });

  const [analysis, setAnalysis] = useState<OpenEndedAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isLoadingExisting, setIsLoadingExisting] = useState(false);

  const isPresenterMode = mode === ViewMode.PRESENTER || !!sessionId;
  const shouldShowResponses = isPresenterMode && !hideResponses;

  useEffect(() => {
    if (sessionId && slide.id && isPresenterMode) {
      setIsLoadingExisting(true);
      getLatestOpenEndedAnalysis(sessionId, slide.id)
        .then((data) => {
          if (data) {
            setAnalysis(data);
          }
        })
        .catch((error) => {
          console.error("Erro ao carregar análise existente:", error);
        })
        .finally(() => {
          setIsLoadingExisting(false);
        });
    }
  }, [sessionId, slide.id, isPresenterMode]);

  const responseTexts = useMemo(() => {
    return submissions
      .map((s) => s.text)
      .filter((text) => text && text.trim().length > 0);
  }, [submissions]);

  const handleAnalyze = async () => {
    if (responseTexts.length === 0) {
      setAnalysisError(
        "É necessário pelo menos 1 resposta para realizar a análise",
      );
      setTimeout(() => setAnalysisError(null), 3000);
      return;
    }

    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const result = await analyzeOpenEndedResponses({
        responses: responseTexts,
        sessionId: sessionId || undefined,
        presentationId: presentationId,
        slideId: slide.id,
      });
      setAnalysis(result);
    } catch (error) {
      console.error("Erro na análise:", error);
      setAnalysisError(
        error instanceof Error ? error.message : "Erro ao analisar respostas.",
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const shouldShowAnalysisButton =
    isPresenterMode && !hideResponses && totalResponses >= 1;
  const hasValidIds = !!sessionId || !!presentationId;

  const getOverlayMessage = () => {
    return "Respostas ocultas pelo apresentador";
  };

  return (
    <div className="w-full relative flex flex-col">
      <div className="flex-1 min-h-0">
        <HideResponsesOverlay
          visible={hideResponses}
          message={getOverlayMessage()}
        >
          {shouldShowResponses ? (
            <OpenEndedSubmissions
              submissions={submissions}
              maxLength={slide.settings?.maxLength || 500}
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-center text-neutral-500 py-6 sm:py-16 px-4 min-h-[8rem] sm:min-h-[14rem]">
              <div className="flex flex-col items-center gap-2 sm:gap-3">
                <MessageSquare className="h-6 w-6 sm:h-10 sm:w-10 text-neutral-300" />
                <p className="text-sm sm:text-lg font-semibold">
                  Respostas Ocultas
                </p>
                <p className="text-xs sm:text-sm text-gray-400 max-w-md">
                  {isPresenterMode
                    ? "As respostas estão ocultas pelo apresentador."
                    : "As respostas serão exibidas pelo apresentador."}
                </p>
              </div>
            </div>
          )}
        </HideResponsesOverlay>
      </div>

      {(shouldShowAnalysisButton && hasValidIds) ||
      (totalResponses === 0 && shouldShowResponses) ? (
        <div className="shrink-0 flex items-center justify-between gap-2 mt-2 sm:mt-3">
          <div className="min-w-0 flex-1">
            {totalResponses === 0 && shouldShowResponses && isCurrentSlide && (
              <span className="text-blue-600 animate-pulse px-2 py-0.5 sm:py-1 bg-blue-50 rounded text-[10px] sm:text-xs inline-flex items-center">
                <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-blue-500 rounded-full animate-ping mr-1.5 sm:mr-2"></span>
                Aguardando respostas...
              </span>
            )}
          </div>

          {shouldShowAnalysisButton && hasValidIds && !isLoadingExisting && (
            <div className="shrink-0">
              <OpenEndedAnalysisDialog
                analysis={analysis}
                isAnalyzing={isAnalyzing}
                onAnalyze={handleAnalyze}
                disabled={responseTexts.length === 0}
                responseCount={responseTexts.length}
                sessionId={sessionId || undefined}
                slideQuestion={slide.question}
              />
            </div>
          )}
        </div>
      ) : null}

      {analysisError && (
        <div
          className="
            absolute z-10
            left-2 right-2 top-2
            sm:left-4 sm:right-auto sm:top-auto sm:bottom-16
            bg-red-100 text-red-700 px-2 py-1.5 sm:px-3 sm:py-2 rounded shadow-md
            text-[10px] sm:text-sm text-center sm:text-left
            max-w-[calc(100vw-1rem)] sm:max-w-sm
          "
        >
          {analysisError}
        </div>
      )}
    </div>
  );
};

export default OpenEndedQuestion;