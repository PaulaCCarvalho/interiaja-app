import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { 
  Brain, Sparkles, TrendingUp, Lightbulb, ChevronDown, ChevronRight, 
  Calendar, MessageSquare, Presentation, Zap, Target, 
  Star, History, AlertCircle, 
  ClockFading
} from "lucide-react";
import { motion } from "motion/react";
import { api } from "../../../../lib/axiosConfig";
import { Card, CardContent } from "../../../ui/card";
import { Badge } from "../../../ui/badge";
import { Skeleton } from "../../../ui/skeleton";
import { cn } from "../../../../lib/utils";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../../ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../ui/select";
import { ScrollArea } from "../../../ui/scroll-area";
import { Separator } from "../../../ui/separator";

interface ThemeAnalysis {
  id: string;
  sessionId: string;
  slideId: string;
  sessionCode: string;
  presentationTitle: string;
  presentationId: string;
  slideQuestion: string;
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
  isLatest: boolean;
  version: number;
}

interface GroupedAnalysis {
  slideId: string;
  sessionId: string;
  sessionCode: string;
  slideQuestion: string;
  latestAnalysis: ThemeAnalysis;
  history: ThemeAnalysis[];
}

interface PresentationGroup {
  presentationId: string;
  presentationTitle: string;
  analyses: GroupedAnalysis[];
}

export function ThemeAnalysesTab() {
  const [selectedPresentationId, setSelectedPresentationId] = useState<string>("all");
  const [expandedPresentations, setExpandedPresentations] = useState<Set<string>>(new Set());
  const [expandedAnalyses, setExpandedAnalyses] = useState<Set<string>>(new Set());
  const [expandedHistory, setExpandedHistory] = useState<Set<string>>(new Set());

  const { data: allAnalyses, isLoading } = useQuery({
    queryKey: ["theme-analyses", "all"],
    queryFn: async () => {
      const response = await api.get("/theme-analysis/all");
      return response.data as ThemeAnalysis[];
    },
  });

  const groupedData = useMemo(() => {
    if (!allAnalyses) return [];

    const presentationMap = new Map<string, PresentationGroup>();
    
    allAnalyses.forEach((analysis) => {
      if (!presentationMap.has(analysis.presentationId)) {
        presentationMap.set(analysis.presentationId, {
          presentationId: analysis.presentationId,
          presentationTitle: analysis.presentationTitle,
          analyses: [],
        });
      }
      
      const presentation = presentationMap.get(analysis.presentationId)!;
      
      const key = `${analysis.slideId}-${analysis.sessionId}`;
      let group = presentation.analyses.find(g => `${g.slideId}-${g.sessionId}` === key);
      
      if (!group) {
        group = {
          slideId: analysis.slideId,
          sessionId: analysis.sessionId,
          sessionCode: analysis.sessionCode,
          slideQuestion: analysis.slideQuestion,
          latestAnalysis: analysis,
          history: [],
        };
        presentation.analyses.push(group);
      }
      
      if (analysis.isLatest) {
        group.latestAnalysis = analysis;
      }
      group.history.push(analysis);
    });

    const presentations = Array.from(presentationMap.values());
    presentations.forEach(presentation => {
      presentation.analyses.sort((a, b) => 
        new Date(b.latestAnalysis.createdAt).getTime() - new Date(a.latestAnalysis.createdAt).getTime()
      );
    });

    presentations.sort((a, b) => 
      new Date(b.analyses[0]?.latestAnalysis.createdAt).getTime() - 
      new Date(a.analyses[0]?.latestAnalysis.createdAt).getTime()
    );

    return presentations;
  }, [allAnalyses]);

  const filteredPresentations = useMemo(() => {
    if (selectedPresentationId === "all") return groupedData;
    return groupedData.filter(p => p.presentationId === selectedPresentationId);
  }, [groupedData, selectedPresentationId]);

  const presentationOptions = useMemo(() => {
    return groupedData.map(p => ({
      id: p.presentationId,
      title: p.presentationTitle,
    }));
  }, [groupedData]);

  const togglePresentation = (presentationId: string) => {
    setExpandedPresentations(prev => {
      const newSet = new Set(prev);
      if (newSet.has(presentationId)) {
        newSet.delete(presentationId);
      } else {
        newSet.add(presentationId);
      }
      return newSet;
    });
  };

  const toggleAnalysis = (analysisKey: string) => {
    setExpandedAnalyses(prev => {
      const newSet = new Set(prev);
      if (newSet.has(analysisKey)) {
        newSet.delete(analysisKey);
      } else {
        newSet.add(analysisKey);
      }
      return newSet;
    });
  };

  const toggleHistory = (analysisKey: string) => {
    setExpandedHistory(prev => {
      const newSet = new Set(prev);
      if (newSet.has(analysisKey)) {
        newSet.delete(analysisKey);
      } else {
        newSet.add(analysisKey);
      }
      return newSet;
    });
  };

  const getPrevalenceColor = (prevalence: string) => {
    switch (prevalence) {
      case "alta":
        return "bg-gradient-to-r from-emerald-500 to-green-500 text-white";
      case "média":
        return "bg-gradient-to-r from-amber-500 to-orange-500 text-white";
      case "baixa":
        return "bg-gradient-to-r from-slate-400 to-gray-500 text-white";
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

  const renderAnalysisContent = (analysis: ThemeAnalysis, showVersionBadge = false) => (
    <div className="space-y-6">
      {showVersionBadge && (
        <div className="flex justify-end">
          <Badge variant="outline" className="text-xs bg-gray-100 border-gray-200">
            <History className="h-3 w-3 mr-1" />
            Versão {analysis.version} • {new Date(analysis.createdAt).toLocaleDateString("pt-BR")}
          </Badge>
        </div>
      )}

      {analysis.mainThemes && analysis.mainThemes.length > 0 && (
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-gradient-to-r from-purple-100 to-pink-100 rounded-lg">
              <TrendingUp className="h-5 w-5 text-purple-600" />
            </div>
            <h4 className="font-bold text-gray-900 text-lg">Temas Principais</h4>
          </div>

          <div className="grid gap-4">
            {analysis.mainThemes.map((theme, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                whileHover={{ scale: 1.01 }}
                className="p-5 border-2 rounded-xl bg-white shadow-md hover:shadow-lg transition-all duration-300 border-purple-100"
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-2">
                    <Star className="h-5 w-5 text-amber-400 fill-amber-400" />
                    <h5 className="font-bold text-xl text-gray-900">
                      {theme.theme}
                    </h5>
                  </div>
                  <span
                    className={cn(
                      "px-3 py-1 rounded-full text-xs font-bold shadow-sm",
                      getPrevalenceColor(theme.prevalence),
                    )}
                  >
                    {getPrevalenceText(theme.prevalence)}
                  </span>
                </div>

                <p className="text-gray-600 mb-4">
                  {theme.description}
                </p>

                <div className="space-y-2">
                  <div className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                    <Target className="h-3 w-3" />
                    Palavras-chave:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {theme.keywords.map((keyword, keywordIdx) => (
                      <span
                        key={keywordIdx}
                        className="px-3 py-1.5 bg-gradient-to-r from-purple-50 to-pink-50 text-purple-700 rounded-full text-sm font-medium border border-purple-200"
                      >
                        {keyword}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {analysis.insights && analysis.insights.length > 0 && (
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-gradient-to-r from-amber-100 to-orange-100 rounded-lg">
              <Lightbulb className="h-5 w-5 text-amber-600" />
            </div>
            <h4 className="font-bold text-gray-900 text-lg">Insights</h4>
          </div>

          <div className="grid gap-3">
            {analysis.insights.map((insight, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="p-4 bg-gradient-to-r from-amber-50 to-orange-50 border-l-4 border-amber-400 rounded-r-xl shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-0.5">
                    <Zap className="h-4 w-4 text-amber-500" />
                  </div>
                  <p className="text-gray-700 leading-relaxed">
                    {insight}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {analysis.recommendations && analysis.recommendations.length > 0 && (
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-gradient-to-r from-blue-100 to-cyan-100 rounded-lg">
              <Sparkles className="h-5 w-5 text-blue-600" />
            </div>
            <h4 className="font-bold text-gray-900 text-lg">Recomendações</h4>
          </div>

          <div className="grid gap-3">
            {analysis.recommendations.map((recommendation, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="p-4 bg-gradient-to-r from-blue-50 to-cyan-50 border-l-4 border-blue-400 rounded-r-xl shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-0.5">
                    <ChevronRight className="h-4 w-4 text-blue-500" />
                  </div>
                  <p className="text-gray-700 leading-relaxed">
                    {recommendation}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!allAnalyses || allAnalyses.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="text-center py-16">
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 bg-gradient-to-r from-purple-100 to-pink-100 rounded-full">
              <Brain className="h-12 w-12 text-purple-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-700 mb-2">
                Nenhuma análise temática encontrada
              </h3>
              <p className="text-sm text-muted-foreground max-w-md">
                As análises aparecerão aqui quando você realizar análises de nuvens de palavras durante as sessões.
                Para gerar uma análise, ative os resultados na barra lateral e clique no botão "Análise de Temas".
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const totalAnalyses = allAnalyses.length;
  const totalPresentations = groupedData.length;
  const totalWordsAnalyzed = allAnalyses.reduce((sum, a) => sum + a.wordsAnalyzed, 0);

  return (
    <div className="space-y-6">
      {/* Header com estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-r from-purple-50 to-purple-100 border-purple-200">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-purple-600 font-medium">Total de Análises</p>
                <p className="text-3xl font-bold text-purple-700">{totalAnalyses}</p>
              </div>
              <Brain className="h-10 w-10 text-purple-400" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 font-medium">Apresentações com Análise</p>
                <p className="text-3xl font-bold text-blue-700">{totalPresentations}</p>
              </div>
              <Presentation className="h-10 w-10 text-blue-400" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-r from-emerald-50 to-emerald-100 border-emerald-200">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-emerald-600 font-medium">Total de Palavras Analisadas</p>
                <p className="text-3xl font-bold text-emerald-700">{totalWordsAnalyzed}</p>
              </div>
              <MessageSquare className="h-10 w-10 text-emerald-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Análises Temáticas</h2>
          <p className="text-sm text-muted-foreground">
            Análises geradas por IA das nuvens de palavras
          </p>
        </div>
        <Select value={selectedPresentationId} onValueChange={setSelectedPresentationId}>
          <SelectTrigger className="w-80">
            <SelectValue placeholder="Todas as apresentações" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as apresentações ({totalPresentations})</SelectItem>
            {presentationOptions.map((pres) => (
              <SelectItem key={pres.id} value={pres.id}>
                {pres.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Separator />

      <ScrollArea className=" pr-4">
        <div className="space-y-4">
          {filteredPresentations.map((presentation) => (
            <Collapsible
              key={presentation.presentationId}
              open={expandedPresentations.has(presentation.presentationId)}
              onOpenChange={() => togglePresentation(presentation.presentationId)}
              className="border-2 rounded-xl bg-white shadow-sm hover:shadow-md transition-all duration-300 border-purple-100 overflow-hidden"
            >
              <CollapsibleTrigger className="w-full">
                <div className="flex items-center justify-between p-4 hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-gradient-to-r from-purple-100 to-pink-100 rounded-lg">
                      <Presentation className="h-5 w-5 text-purple-600" />
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-gray-800 text-lg">
                        {presentation.presentationTitle}
                      </h3>
                      <div className="flex items-center gap-3 mt-1">
                        <Badge variant="outline" className="text-xs bg-purple-50">
                          {presentation.analyses.length} análise(s)
                        </Badge>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Última: {new Date(presentation.analyses[0]?.latestAnalysis.createdAt).toLocaleDateString("pt-BR")}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <ChevronDown className={cn(
                      "h-5 w-5 text-gray-400 transition-transform",
                      expandedPresentations.has(presentation.presentationId) && "rotate-180"
                    )} />
                  </div>
                </div>
              </CollapsibleTrigger>

              <CollapsibleContent className="border-t border-purple-100">
                <div className="p-4 space-y-4 bg-gray-50/30">
                  {presentation.analyses.map((analysis) => {
                    const analysisKey = `${analysis.slideId}-${analysis.sessionId}`;
                    const hasHistory = analysis.history.length > 1;
                    
                    return (
                      <Collapsible
                        key={analysisKey}
                        open={expandedAnalyses.has(analysisKey)}
                        onOpenChange={() => toggleAnalysis(analysisKey)}
                        className="border rounded-lg bg-white shadow-sm overflow-hidden"
                      >
                        <CollapsibleTrigger className="w-full">
                          <div className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors">
                            <div className="flex items-center gap-3 flex-1">
                              <div className="p-2 bg-gradient-to-r from-amber-100 to-orange-100 rounded-lg">
                                <Presentation className="h-4 w-4 text-amber-600" />
                              </div>
                              <div className="text-left flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <p className="text-sm font-medium">Código da sessão:</p>
                                  <Badge variant="outline" className="font-mono text-xs bg-purple-100 border-1 border-purple-400 text-purple-800">
                                    {analysis.sessionCode}
                                  </Badge>
                                  <Badge variant="outline" className="text-xs bg-gray-50">
                                    {analysis.latestAnalysis.wordsAnalyzed} palavras
                                  </Badge>
                                  {hasHistory && (
                                    <Badge variant="outline" className="text-xs bg-blue-50 text-blue-600 border-blue-200">
                                      <History className="h-3 w-3 mr-1" />
                                      {analysis.history.length} versões
                                    </Badge>
                                  )}
                                  {analysis.latestAnalysis.isLatest && (
                                    <Badge className="text-xs bg-green-100 text-green-700 border-green-200">
                                      <ClockFading className="h-3 w-3 mr-1" />
                                      Mais recente
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-sm text-gray-700 mt-2 line-clamp-2 font-medium">
                                  {analysis.slideQuestion}
                                </p>
                                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  {new Date(analysis.latestAnalysis.createdAt).toLocaleString("pt-BR")}
                                </p>
                              </div>
                            </div>
                            <ChevronRight className={cn(
                              "h-5 w-5 text-gray-400 transition-transform",
                              expandedAnalyses.has(analysisKey) && "rotate-90"
                            )} />
                          </div>
                        </CollapsibleTrigger>

                        <CollapsibleContent className="border-t p-6 space-y-6 bg-white">
                          <div>
                            <div className="flex items-center justify-between mb-4">
                              <div className="flex items-center gap-2">
                                <div className="p-1.5 bg-green-100 rounded-lg">
                                  <Sparkles className="h-4 w-4 text-green-600" />
                                </div>
                                <h4 className="font-semibold text-gray-800">Análise mais recente</h4>
                              </div>
                              <Badge className="bg-green-100 text-green-700 text-xs">
                                Versão {analysis.latestAnalysis.version}
                              </Badge>
                            </div>
                            {renderAnalysisContent(analysis.latestAnalysis)}
                          </div>

                          {hasHistory && (
                            <Collapsible
                              open={expandedHistory.has(analysisKey)}
                              onOpenChange={() => toggleHistory(analysisKey)}
                              className="border-t pt-4"
                            >
                              <CollapsibleTrigger className="w-full">
                                <div className="flex items-center justify-between py-2 hover:bg-gray-50 px-2 rounded-lg transition-colors">
                                  <div className="flex items-center gap-2">
                                    <History className="h-4 w-4 text-gray-500" />
                                    <span className="text-sm font-medium text-gray-600">
                                      Versões anteriores ({analysis.history.length - 1})
                                    </span>
                                  </div>
                                  <ChevronDown className={cn(
                                    "h-4 w-4 text-gray-400 transition-transform",
                                    expandedHistory.has(analysisKey) && "rotate-180"
                                  )} />
                                </div>
                              </CollapsibleTrigger>
                              <CollapsibleContent className="space-y-8 pt-4">
                                {analysis.history
                                  .filter(a => !a.isLatest)
                                  .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                                  .map((historyAnalysis) => (
                                    <div key={historyAnalysis.id} className="border-l-2 border-gray-200 pl-6 space-y-4">
                                      {renderAnalysisContent(historyAnalysis, true)}
                                    </div>
                                  ))}
                              </CollapsibleContent>
                            </Collapsible>
                          )}
                        </CollapsibleContent>
                      </Collapsible>
                    );
                  })}
                </div>
              </CollapsibleContent>
            </Collapsible>
          ))}

          {filteredPresentations.length === 0 && (
            <Card className="border-dashed">
              <CardContent className="text-center py-12">
                <p className="text-muted-foreground">
                  Nenhuma análise encontrada para esta apresentação.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </ScrollArea>

      <div className="flex items-start gap-3 p-4 bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-200">
        <AlertCircle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-gray-600">
          <strong className="font-semibold text-amber-700">Aviso:</strong>{" "}
          Esta análise foi gerada por IA e pode conter erros. As informações servem apenas como referência 
          e devem ser validadas criticamente antes de qualquer uso.
        </div>
      </div>

      <Separator/>
    </div>
  );
}