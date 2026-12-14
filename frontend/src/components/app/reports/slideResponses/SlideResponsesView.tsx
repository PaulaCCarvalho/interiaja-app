/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { FlashcardResponsesView } from "./FlashcardResponsesView";
import { TextResponsesView } from "./TextResponsesView";
import { ScaleResponsesView } from "./ScaleResponsesView";
import { RankingResponsesView } from "./RankingResponsesView";
import { MultipleChoiceResponsesView } from "./MultipleChoiceResponsesView";
import type { SlideKind } from "../../../../types/slides";
import { api } from "../../../../lib/axiosConfig";
import type { 
  ParticipantResponse, 
  GroupedFlashcardResponse, 
  GroupedParticipantScale, 
} from "../../../../types/responses";
import { 
  isFlashcardResponse,
  isScaleResponse,
  isRankingResponse,
  isMultipleChoiceResponse,
} from "../../../../types/responses";
import { Skeleton } from "../../../ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "../../../ui/alert";
import { AlertCircle } from "lucide-react";
import type { ThemeAnalysis, OpenEndedAnalysis } from "../../../../services/themeAnalysisService";
import type { WordSubmission } from "../../../../types/wordCloud";
import { OpenEndedAnalysisDialog } from "../../questions/types/openEnded/OpenEndedAnalysisDialog";
import { ThemeAnalysisDialog } from "../../questions/types/wordCloud/ThemeAnalysisDialog";

interface SlideResponsesViewProps {
  sessionId: string;
  slideId: string;
  slideType: SlideKind;
  slideQuestion: string;
  correctOptionId?: string;
  scaleRange?: { min: number; max: number; minLabel?: string; maxLabel?: string };
}

function getResponseText(response: ParticipantResponse["response"]): string | null {
  if ("text" in response && typeof response.text === "string") {
    return response.text;
  }
  return null;
}

export function SlideResponsesView({ 
  sessionId, 
  slideId, 
  slideType,
  slideQuestion,
  correctOptionId,
  scaleRange 
}: SlideResponsesViewProps) {
  const [themeAnalysis, setThemeAnalysis] = useState<ThemeAnalysis | null>(null);
  const [isAnalyzingTheme, setIsAnalyzingTheme] = useState(false);
  const [openEndedAnalysis, setOpenEndedAnalysis] = useState<OpenEndedAnalysis | null>(null);
  const [isAnalyzingOpenEnded, setIsAnalyzingOpenEnded] = useState(false);
  
  const { data: responses, isLoading, error } = useQuery({
    queryKey: ["slide-responses", sessionId, slideId],
    queryFn: async () => {
      const response = await api.get(`/reports/sessions/${sessionId}/slides/${slideId}/responses`);
      return response.data as ParticipantResponse[];
    },
  });

  const getWordSubmissions = (): WordSubmission[] => {
    if (!responses) return [];
    
    return responses.flatMap((r) => {
      const text = getResponseText(r.response);
      if (!text) return [];

      return [{
        id: r.id,
        text,
        participantId: r.participantId,
        participantName: r.participantName,
        timestamp: r.timestamp,
        count: 1,
      }];
    });
  };

  const getOpenEndedTexts = (): string[] => {
    if (!responses) return [];
    
    return responses.flatMap((r) => {
      const text = getResponseText(r.response);
      return text ? [text] : [];
    });
  };

  const handleAnalyzeThemes = async (submissions: WordSubmission[]) => {
    setIsAnalyzingTheme(true);
    setThemeAnalysis(null);
    try {
      const words = submissions.map(s => s.text);
      const response = await api.post("/theme-analysis/analyze", {
        words,
        sessionId,
        presentationId: undefined,
        slideId,
      });
      setThemeAnalysis(response.data);
    } catch (error) {
      console.error("Erro ao analisar temas:", error);
    } finally {
      setIsAnalyzingTheme(false);
    }
  };

  const handleAnalyzeOpenEnded = async () => {
    const texts = getOpenEndedTexts();
    if (texts.length === 0) return;

    setIsAnalyzingOpenEnded(true);
    setOpenEndedAnalysis(null);
    try {
      const response = await api.post("/theme-analysis/analyze-open-ended", {
        responses: texts,
        sessionId,
        presentationId: undefined,
        slideId,
      });
      setOpenEndedAnalysis(response.data);
    } catch (error) {
      console.error("Erro ao analisar respostas abertas:", error);
    } finally {
      setIsAnalyzingOpenEnded(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Erro</AlertTitle>
        <AlertDescription>
          Não foi possível carregar as respostas deste slide.
        </AlertDescription>
      </Alert>
    );
  }

  if (!responses || responses.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Nenhuma resposta para este slide
      </div>
    );
  }

  const renderResponses = () => {
    switch (slideType) {
      case "FLASHCARD": {
        const flashcardResponses = responses.filter(isFlashcardResponse);
        
        if (flashcardResponses.length === 0) {
          return (
            <div className="text-center py-8 text-muted-foreground">
              Nenhuma resposta de flashcard para este slide
            </div>
          );
        }
        
        const groupedByFlashcard = flashcardResponses.reduce((acc, response) => {
          const flashcardId = response.response.flashcardId;
          const flashcard = response.response.flashcard;
          
          if (!acc[flashcardId]) {
            acc[flashcardId] = {
              flashcardId,
              flashcardFront: flashcard?.front || "Frente não disponível",
              flashcardBack: flashcard?.back || "Verso não disponível",
              responses: [],
            };
          }
          
          acc[flashcardId].responses.push({
            participantId: response.participantId,
            participantName: response.participantName,
            isAnonymous: response.isAnonymous,
            comprehensionLevel: response.response.comprehensionLevel,
            responseTime: response.response.responseTime,
            timestamp: response.timestamp,
          });
          
          return acc;
        }, {} as Record<string, GroupedFlashcardResponse>);
        
        return <FlashcardResponsesView data={Object.values(groupedByFlashcard)} />;
      }

      case "OPEN_ENDED":
      case "QUIZ": {
        const openEndedTexts = getOpenEndedTexts();
        
        return (
          <div className="space-y-4">
            <TextResponsesView responses={responses} />
            
            {slideType === "OPEN_ENDED" && (
              <div className="flex justify-end pt-2 border-t">
                <OpenEndedAnalysisDialog
                  analysis={openEndedAnalysis}
                  isAnalyzing={isAnalyzingOpenEnded}
                  onAnalyze={handleAnalyzeOpenEnded}
                  disabled={openEndedTexts.length === 0}
                  responseCount={openEndedTexts.length}
                  sessionId={sessionId}
                  slideQuestion={slideQuestion}
                />
              </div>
            )}
          </div>
        );
      }

      case "WORD_CLOUD": {
        const wordSubmissions = getWordSubmissions();
        
        return (
          <div className="space-y-4">
            {/* Contador de palavras */}
            <div className="text-sm text-gray-500 px-1">
              {wordSubmissions.length} {wordSubmissions.length === 1 ? 'palavra enviada' : 'palavras enviadas'}
            </div>
            
            <TextResponsesView responses={responses} />
            
            <div className="flex justify-end pt-2 border-t">
              <ThemeAnalysisDialog
                themeAnalysis={themeAnalysis}
                isAnalyzing={isAnalyzingTheme}
                onAnalyze={handleAnalyzeThemes}
                disabled={wordSubmissions.length < 2}
                submissions={wordSubmissions}
                sessionId={sessionId}
                addAbsolute={false}
              />
            </div>
          </div>
        );
      }

      case "SCALE": {
        const scaleResponses = responses.filter(isScaleResponse);
        
        if (scaleResponses.length === 0) {
          return (
            <div className="text-center py-8 text-muted-foreground">
              Nenhuma resposta de escala para este slide
            </div>
          );
        }
        
        const groupedByParticipant = scaleResponses.reduce((acc, response) => {
          const participantId = response.participantId;
          
          if (!acc[participantId]) {
            acc[participantId] = {
              participantId,
              participantName: response.participantName,
              isAnonymous: response.isAnonymous,
              responses: [],
            };
          }
          
          acc[participantId].responses.push({
            optionId: response.response.optionId,
            optionText: response.response.option?.text || "Opção",
            value: response.response.value,
            timestamp: response.timestamp,
          });
          
          return acc;
        }, {} as Record<string, GroupedParticipantScale>);
        
        return <ScaleResponsesView data={Object.values(groupedByParticipant)} scaleRange={scaleRange} />;
      }

      case "RANKING": {
        const rankingResponses = responses.filter(isRankingResponse);
        
        if (rankingResponses.length === 0) {
          return (
            <div className="text-center py-8 text-muted-foreground">
              Nenhuma resposta de ranking para este slide
            </div>
          );
        }
        
        return <RankingResponsesView responses={rankingResponses as any} />;
      }

      case "MULTIPLE_CHOICE": {
        const multipleChoiceResponses = responses.filter(isMultipleChoiceResponse);
        
        if (multipleChoiceResponses.length === 0) {
          return (
            <div className="text-center py-8 text-muted-foreground">
              Nenhuma resposta de múltipla escolha para este slide
            </div>
          );
        }
        
        return <MultipleChoiceResponsesView 
          responses={multipleChoiceResponses} 
          correctOptionId={correctOptionId} 
        />;
      }

      default:
        return (
          <div className="text-center py-8 text-muted-foreground">
            Tipo de slide não suportado para visualização de respostas
          </div>
        );
    }
  };

  return (
    <div className="space-y-4">
      {renderResponses()}
    </div>
  );
}