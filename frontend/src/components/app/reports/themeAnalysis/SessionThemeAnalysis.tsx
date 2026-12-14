import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Brain, Sparkles, TrendingUp, Lightbulb, ChevronDown, ChevronUp } from "lucide-react";
import { api } from "../../../../lib/axiosConfig";
import { Card, CardContent, CardHeader, CardTitle } from "../../../ui/card";
import { Badge } from "../../../ui/badge";
import { Button } from "../../../ui/button";
import { Skeleton } from "../../../ui/skeleton";
import { cn } from "../../../../lib/utils";

interface ThemeAnalysis {
  id: string;
  mainThemes: Array<{
    theme: string;
    description: string;
    keywords: string[];
    prevalence: "alta" | "média" | "baixa";
  }>;
  insights: string[];
  recommendations: string[];
  wordsAnalyzed: number;
  createdAt: string;
}

interface SessionThemeAnalysisProps {
  sessionId: string;
  slideId: string;
  slideQuestion: string;
}

export function SessionThemeAnalysis({ sessionId, slideId }: SessionThemeAnalysisProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const { data: analysis, isLoading, error } = useQuery({
    queryKey: ["theme-analysis", sessionId, slideId],
    queryFn: async () => {
      const response = await api.get(`/theme-analysis/session/${sessionId}/slide/${slideId}/latest`);
      return response.data as ThemeAnalysis;
    },
    enabled: !!sessionId && !!slideId && isExpanded,
  });

  const getPrevalenceColor = (prevalence: string) => {
    switch (prevalence) {
      case "alta":
        return "bg-green-100 text-green-800";
      case "média":
        return "bg-yellow-100 text-yellow-800";
      case "baixa":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getPrevalenceText = (prevalence: string) => {
    switch (prevalence) {
      case "alta":
        return "ALTA";
      case "média":
        return "MÉDIA";
      case "baixa":
        return "BAIXA";
      default:
        return prevalence.toUpperCase();
    }
  };

  if (!analysis && !isLoading && !error && !isExpanded) {
    return null;
  }

  return (
    <Card className="mt-4">
      <CardHeader className="py-3 cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-purple-600" />
            <CardTitle className="text-sm font-medium">Análise temática automatizadas das nuvens de palavras</CardTitle>
            <Badge variant="outline" className="text-xs">
              {analysis ? "Análise disponível" : "Clique para carregar"}
            </Badge>
          </div>
          <Button variant="ghost" size="sm">
            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent className="pt-0">
          {isLoading && (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          )}

          {error && (
            <div className="text-center py-4 text-muted-foreground">
              <p>Não foi possível carregar a análise temática.</p>
              <p className="text-sm">Tente novamente mais tarde.</p>
            </div>
          )}

          {analysis && (
            <div className="space-y-4">
              <div className="text-xs text-muted-foreground mb-2">
                Análise baseada em {analysis.wordsAnalyzed} palavras | 
                Criada em {new Date(analysis.createdAt).toLocaleDateString("pt-BR")}
              </div>

              {analysis.mainThemes && analysis.mainThemes.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="h-4 w-4 text-primary" />
                    <h4 className="font-semibold text-sm">Temas Principais</h4>
                  </div>
                  <div className="space-y-3">
                    {analysis.mainThemes.map((theme, idx) => (
                      <div key={idx} className="p-3 border rounded-lg bg-white">
                        <div className="flex justify-between items-start mb-2">
                          <h5 className="font-bold text-sm">{theme.theme}</h5>
                          <Badge className={cn("text-xs", getPrevalenceColor(theme.prevalence))}>
                            {getPrevalenceText(theme.prevalence)}
                          </Badge>
                        </div>
                        <p className="text-xs text-gray-600 mb-2">{theme.description}</p>
                        <div className="flex flex-wrap gap-1">
                          {theme.keywords.map((keyword, kidx) => (
                            <Badge key={kidx} variant="outline" className="text-xs">
                              {keyword}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {analysis.insights && analysis.insights.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Lightbulb className="h-4 w-4 text-amber-600" />
                    <h4 className="font-semibold text-sm">Insights</h4>
                  </div>
                  <div className="space-y-2">
                    {analysis.insights.map((insight, idx) => (
                      <div key={idx} className="p-2 bg-amber-50 border border-amber-200 rounded-lg text-xs">
                        {insight}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {analysis.recommendations && analysis.recommendations.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="h-4 w-4 text-blue-600" />
                    <h4 className="font-semibold text-sm">Recomendações</h4>
                  </div>
                  <div className="space-y-2">
                    {analysis.recommendations.map((rec, idx) => (
                      <div key={idx} className="p-2 bg-blue-50 border border-blue-200 rounded-lg text-xs">
                        {rec}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}