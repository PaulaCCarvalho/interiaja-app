/* eslint-disable @typescript-eslint/no-explicit-any */
import React, {
  useCallback,
  memo,
  useState,
  useMemo,
  useEffect,
} from "react";
import { cn } from "../../../../../lib/utils";
import { analyzeWordCloudThemes } from "../../../../../services/themeAnalysisService";
import { WordCloudVisualization } from "./WordCloudVisualization";
import { ThemeAnalysisDialog } from "./ThemeAnalysisDialog";
import { useWordCloud } from "../../../../../hooks/useWordCloud";
import type {
  Word,
  WordCloudSlide,
  WordSubmission,
} from "../../../../../types/wordCloud";
import { calculateFontSize } from "../../../../../utils/wordcloud";
import { CHART_COLORS } from "../../../../../types/textBox";
import { ViewMode } from "../../../../../types/slides";
import { ChartNoAxesGantt, EyeOff } from "lucide-react";
import { HideResponsesOverlay } from "@/components/commons/HideResponsesOverlay";

interface WordCloudComponentProps {
  slide: WordCloudSlide;
  /** Tamanho LÓGICO do layout. Se omitido, usa tamanho adaptativo ao viewport. */
  width?: number;
  height?: number;
  onUpdateSlide?: (updatedSlide: WordCloudSlide) => void;
  isEditable?: boolean;
  className?: string;
  mode?: ViewMode;
  sessionId?: string;
  presentationId?: string;
  hideResponses?: boolean;
}

interface ThemeAnalysis {
  mainThemes: {
    theme: string;
    description: string;
    keywords: string[];
    prevalence: "alta" | "média" | "baixa";
  }[];
  insights: string[];
  recommendations: string[];
}

function useViewportLogicalSize(): { width: number; height: number } {
  const getSize = (vw: number) => {
    if (vw < 640) return { width: 400, height: 300 };
    if (vw < 1024) return { width: 600, height: 400 };
    return { width: 800, height: 400 };
  };

  const [size, setSize] = useState(() => {
    if (typeof window === "undefined") return { width: 800, height: 400 };
    return getSize(window.innerWidth);
  });

  useEffect(() => {
    const onResize = () => setSize(getSize(window.innerWidth));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return size;
}

export const WordCloudComponent: React.FC<WordCloudComponentProps> = memo(
  ({
    slide,
    width: widthProp,
    height: heightProp,
    onUpdateSlide,
    isEditable = false,
    className,
    mode = ViewMode.PRESENTER,
    sessionId,
    presentationId,
    hideResponses = false,
  }) => {
    const [themeAnalysis, setThemeAnalysis] = useState<ThemeAnalysis | null>(
      null,
    );
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisError, setAnalysisError] = useState<string | null>(null);

    const isPresenterMode = mode === ViewMode.PRESENTER;
    const wordCloudHook = useWordCloud(slide);

    const viewportSize = useViewportLogicalSize();

    useEffect(() => {
      if (!slide || !slide.id) {
        console.error("WordCloudComponent: slide inválido", slide);
      }
    }, [slide]);

    const {
      displayData = [],
      responseCount = 0,
      lastStats = null,
      wordCloudStats = null,
      settings = {
        fontSizes: [20, 60],
        rotation: 0,
        colors: CHART_COLORS,
        spiral: "rectangular",
      },
    } = wordCloudHook || {};

    const displayDataKey = useMemo(
      () =>
        displayData
          .map((w: any) => `${w.text}:${w.value}`)
          .sort()
          .join("|"),
      [displayData],
    );

    // eslint-disable-next-line react-hooks/exhaustive-deps
    const stableDisplayData = useMemo(() => displayData, [displayDataKey]);

    const showResults = isPresenterMode
      ? true
      : (slide.settings?.showResults ?? false);

    const submissions = useMemo(() => {
      try {
        if (wordCloudStats?.submissions) return wordCloudStats.submissions;
        if (lastStats?.submissions) return lastStats.submissions;
        if (!wordCloudHook.isSessionActive && slide.submissions)
          return slide.submissions;
        return [];
      } catch (error) {
        console.error("Erro ao processar submissions:", error);
        return [];
      }
    }, [
      wordCloudHook.isSessionActive,
      wordCloudStats,
      lastStats,
      slide.submissions,
    ]);

    const logicalWidth = widthProp ?? viewportSize.width;
    const logicalHeight = heightProp ?? viewportSize.height;

    const fontSizeMapper = useCallback(
      (word: { value: number }) => {
        const [minSize, maxSize] = settings.fontSizes;
        const isMobile = logicalWidth <= 400;
        const adjustedMin = isMobile ? Math.round(minSize * 0.85) : minSize;
        const adjustedMax = isMobile ? Math.round(maxSize * 0.85) : maxSize;
        return calculateFontSize(word.value, adjustedMin, adjustedMax);
      },
      [settings.fontSizes, logicalWidth],
    );

    const rotateWord = useCallback(
      (word: Word) => {
        if (word.isPhrase) return 0;
        if (settings.rotation === "random") {
          return Math.random() > 0.5 ? 0 : 90;
        }
        return typeof settings.rotation === "number" ? settings.rotation : 0;
      },
      [settings.rotation],
    );

    const handleWordClick = useCallback(
      (word: Word) => {
        if (!isEditable || !onUpdateSlide) return;

        const wordToRemove = submissions.find(
          (sub: WordSubmission) => sub.text === word.text,
        );

        if (wordToRemove) {
          onUpdateSlide({
            ...slide,
            submissions: submissions.filter(
              (sub) => sub.id !== wordToRemove.id,
            ),
          });
        }
      },
      [isEditable, onUpdateSlide, slide, submissions],
    );

    const handleWordMouseOver = useCallback(
      (event: React.MouseEvent<SVGElement | HTMLDivElement>) => {
        event.currentTarget.style.cursor = isEditable ? "pointer" : "default";
      },
      [isEditable],
    );

    const handleAnalyzeThemes = async (subs: WordSubmission[]) => {
      if (subs.length < 2) {
        setAnalysisError(
          "É necessário pelo menos 2 palavras para realizar a análise",
        );
        setTimeout(() => setAnalysisError(null), 3000);
        return;
      }

      setIsAnalyzing(true);
      setAnalysisError(null);

      try {
        const analysis = await analyzeWordCloudThemes({
          words: subs.map((s) => s.text),
          sessionId,
          presentationId,
          slideId: slide.id,
        });
        setThemeAnalysis(analysis);
      } catch (error) {
        setAnalysisError(
          error instanceof Error ? error.message : "Erro ao analisar temas.",
        );
      } finally {
        setIsAnalyzing(false);
      }
    };

    const hasDisplayData = stableDisplayData.length > 0;
    const hasSubmissions = submissions.length > 0;
    const shouldShowAnalysisButton =
      isPresenterMode && submissions.length >= 2;

    const normalizeSettings = (s: any): WordCloudSlide["settings"] => ({
      maxSubmissions: s?.maxSubmissions ?? Infinity,
      maxDisplayWords: s?.maxDisplayWords ?? Infinity,
      language: s?.language ?? "pt-BR",
      rotation: s?.rotation ?? "random",
      spiral: s?.spiral ?? "archimedean",
      fontSizes: s?.fontSizes ?? [32, 120],
      colors: CHART_COLORS,
      caseSensitive: s?.caseSensitive ?? false,
      showResults: s?.showResults ?? false,
    });

    if (!slide || !slide.id) {
      return <div>Slide inválido</div>;
    }

    const renderEmptyState = (
      icon: React.ReactNode,
      title: string,
      subtitle: string,
      showSpinner = false,
    ) => (
      <div className="text-center text-neutral-500 my-12 sm:my-40 px-4">
        <div className="flex flex-col items-center gap-3">
          {showSpinner ? (
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-400" />
          ) : (
            icon
          )}
          <p className="text-base sm:text-lg font-semibold">{title}</p>
          <p className="text-xs sm:text-sm text-gray-400 max-w-md">
            {subtitle}
          </p>
        </div>
      </div>
    );

    const renderContent = () => {
      if (!isPresenterMode && !showResults) {
        return hasSubmissions
          ? renderEmptyState(
            <EyeOff className="h-10 w-10 text-neutral-300" />,
            "Resultados Ocultos",
            "Ative o switch na barra lateral para visualizar os resultados.",
          )
          : renderEmptyState(
            <ChartNoAxesGantt className="h-10 w-10 text-neutral-300" />,
            "Aguardando Dados",
            "Adicione palavras ou ative o switch na barra lateral para visualizar os resultados.",
          );
      }

      if (!isPresenterMode && showResults && hasSubmissions && !hasDisplayData) {
        return renderEmptyState(
          null,
          "Processando palavras...",
          `${responseCount} resposta(s) recebida(s)`,
          true,
        );
      }

      if (!isPresenterMode && showResults && hasDisplayData) {
        return (
          <WordCloudVisualization
            displayData={stableDisplayData}
            width={logicalWidth}
            height={logicalHeight}
            fontSizeMapper={fontSizeMapper}
            rotateWord={rotateWord}
            slide={{
              ...slide,
              settings: normalizeSettings(settings),
            }}
            onWordClick={isEditable ? handleWordClick : undefined}
            onWordMouseOver={handleWordMouseOver}
          />
        );
      }

      if (isPresenterMode) {
        if (hasDisplayData) {
          return (
            <WordCloudVisualization
              displayData={stableDisplayData}
              width={logicalWidth}
              height={logicalHeight}
              fontSizeMapper={fontSizeMapper}
              rotateWord={rotateWord}
              slide={{
                ...slide,
                settings: normalizeSettings(settings),
              }}
              onWordClick={isEditable ? handleWordClick : undefined}
              onWordMouseOver={handleWordMouseOver}
            />
          );
        }

        if (hasSubmissions) {
          return renderEmptyState(
            null,
            "Processando palavras...",
            `${responseCount} resposta(s) recebida(s)`,
            true,
          );
        }

        return renderEmptyState(
          <ChartNoAxesGantt className="h-10 w-10 text-neutral-300" />,
          "Aguardando palavras",
          "Os participantes ainda não enviaram nenhuma palavra. Aguarde as respostas...",
        );
      }

      return null;
    };

    return (
      <div
        className={cn(
          "w-full h-full min-h-0 min-w-0 flex flex-col relative",
          className,
        )}
      >
        {/* Área da nuvem — relative para ancorar o botão no canto dela */}
        <div className="flex-1 min-h-0 min-w-0 relative bg-white overflow-hidden">
          <div className="w-full h-full flex items-center justify-center">
            <HideResponsesOverlay visible={hideResponses && hasDisplayData}>
              {renderContent()}
            </HideResponsesOverlay>
          </div>

          {shouldShowAnalysisButton && !hideResponses && (
            <div
              className="
            absolute z-20
            right-2 bottom-2
            sm:right-3 sm:bottom-3
          "
            >
              <ThemeAnalysisDialog
                themeAnalysis={themeAnalysis}
                isAnalyzing={isAnalyzing}
                onAnalyze={handleAnalyzeThemes}
                disabled={submissions.length < 2}
                submissions={submissions}
                sessionId={sessionId}
                isSaved={!!sessionId}
              />
            </div>
          )}

          {analysisError && (
            <div
              className="
            absolute z-10
            left-2 right-2 bottom-16
            sm:left-3 sm:right-auto sm:bottom-16 sm:max-w-sm
            bg-red-100 text-red-700 px-3 py-2 rounded shadow-md
            text-xs sm:text-sm text-center sm:text-left
            max-w-[calc(100vw-1rem)]
          "
            >
              {analysisError}
            </div>
          )}
        </div>
      </div>
    );
  },
);