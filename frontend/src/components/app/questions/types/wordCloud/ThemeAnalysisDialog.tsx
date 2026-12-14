import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../../../ui/dialog";
import { ScrollArea } from "../../../../ui/scroll-area";
import { Button } from "../../../../ui/button";
import { cn } from "../../../../../lib/utils";
import {
  AlertCircle,
  Sparkles,
  TrendingUp,
  Lightbulb,
  Loader2,
  AlertTriangle,
  Zap,
  Target,
  MessageSquare,
  ChevronRight,
  Star,
  Cloud,
} from "lucide-react";
import { motion } from "motion/react";
import type { ThemeAnalysis } from "../../../../../services/themeAnalysisService";
import type { WordSubmission } from "../../../../../types/wordCloud";

interface ThemeAnalysisDialogProps {
  themeAnalysis: ThemeAnalysis | null;
  isAnalyzing: boolean;
  onAnalyze: (submissions: WordSubmission[]) => void;
  disabled?: boolean;
  submissions?: WordSubmission[];
  isSaved?: boolean;
  sessionId?: string;
  addAbsolute?: boolean;
}

export const ThemeAnalysisDialog: React.FC<ThemeAnalysisDialogProps> = ({
  themeAnalysis,
  isAnalyzing,
  onAnalyze,
  disabled = false,
  submissions = [],
  addAbsolute = true,
}) => {
  const handleAnalyzeClick = () => {
    if (submissions.length >= 2) {
      onAnalyze(submissions);
    }
  };

  const hasSubmissions = submissions.length > 0;
  const canAnalyze =
    hasSubmissions && !disabled && !isAnalyzing && submissions.length >= 2;

  const getButtonTooltip = () => {
    if (submissions.length < 2) {
      return "É necessário pelo menos 2 palavras para realizar a análise";
    }
    return "Analisar temas da nuvem de palavras";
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

  return (
    <Dialog>
      <DialogTrigger asChild>
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className={cn(addAbsolute && "absolute bottom-0 right-0")}
          style={{ transformOrigin: "bottom right" }}
        >
          <Button
            variant="outline"
            size="sm"
            onClick={handleAnalyzeClick}
            disabled={!canAnalyze}
            title={getButtonTooltip()}
            className={cn(
              "gap-2 transition-all duration-300 rounded-full shadow-md bg-white/90 backdrop-blur-sm border-2",
              canAnalyze &&
                !isAnalyzing &&
                "hover:shadow-lg border-purple-200 hover:border-purple-300",
              isAnalyzing && "opacity-70 cursor-wait",
              submissions.length < 2 &&
                "opacity-50 cursor-not-allowed border-gray-200",
            )}
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-purple-500" />
                <span className="text-purple-700">Analisando...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-purple-500" />
                <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent font-medium">
                  Análise de Temas
                </span>
                {submissions.length < 2 && submissions.length > 0 && (
                  <AlertTriangle className="h-3 w-3 text-amber-500" />
                )}
              </>
            )}
          </Button>
        </motion.div>
      </DialogTrigger>

      <DialogContent className="min-w-[80vw] max-h-[85vh] bg-white rounded-2xl p-0 border-2 border-purple-100 overflow-hidden">
        <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-6 rounded-t-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <motion.div
                animate={{ rotate: [0, 5, -5, 0], scale: [1, 1.1, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Cloud className="h-6 w-6 text-purple-200" />
              </motion.div>
              <DialogTitle className="text-2xl font-bold text-white">
                Análise Temática da Nuvem de Palavras
              </DialogTitle>
            </div>
            <DialogDescription className="text-purple-100 mt-2">
              Análise baseada nas {submissions.length} palavras enviadas pelos
              participantes
            </DialogDescription>
          </DialogHeader>
        </div>

        <ScrollArea className="max-h-[calc(85vh-140px)]">
          <div className="p-6">
            {hasSubmissions && (
              <div className="grid grid-cols-2 gap-4 mb-6">
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-gradient-to-br from-blue-50 to-indigo-50 p-4 rounded-xl border border-blue-100 shadow-sm"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <MessageSquare className="h-4 w-4 text-blue-500" />
                    <div className="text-xs text-blue-600 font-medium uppercase tracking-wide">
                      Total de palavras
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-blue-700">
                    {submissions.length}
                  </div>
                  {submissions.length < 2 && (
                    <div className="text-xs text-amber-600 mt-2 flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      Precisa de mais {2 - submissions.length} palavra(s)
                    </div>
                  )}
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-gradient-to-br from-purple-50 to-pink-50 p-4 rounded-xl border border-purple-100 shadow-sm"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="h-4 w-4 text-purple-500" />
                    <div className="text-xs text-purple-600 font-medium uppercase tracking-wide">
                      Status da Análise
                    </div>
                  </div>
                  <div className="text-xl font-bold text-purple-700">
                    {themeAnalysis
                      ? "Concluída ✓"
                      : isAnalyzing
                        ? "Analisando..."
                        : "Pendente"}
                  </div>
                </motion.div>
              </div>
            )}

            {themeAnalysis ? (
              <div className="space-y-8">
                {themeAnalysis.mainThemes &&
                  themeAnalysis.mainThemes.length > 0 && (
                    <div>
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-gradient-to-r from-purple-100 to-pink-100 rounded-lg">
                          <TrendingUp className="h-5 w-5 text-purple-600" />
                        </div>
                        <h4 className="font-bold text-gray-900 text-xl">
                          Temas Principais
                        </h4>
                      </div>

                      <div className="grid gap-4">
                        {themeAnalysis.mainThemes.map((theme, idx) => (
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

                {themeAnalysis.insights &&
                  themeAnalysis.insights.length > 0 && (
                    <div>
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-gradient-to-r from-amber-100 to-orange-100 rounded-lg">
                          <Lightbulb className="h-5 w-5 text-amber-600" />
                        </div>
                        <h4 className="font-bold text-gray-900 text-xl">
                          Insights
                        </h4>
                      </div>

                      <div className="grid gap-3">
                        {themeAnalysis.insights.map((insight, idx) => (
                          <motion.div
                            key={idx}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            className="p-4 bg-gradient-to-r from-amber-50 to-orange-50 border-l-4 border-amber-400 rounded-r-xl shadow-sm"
                          >
                            <div className="flex items-start gap-3">
                              <div className="shrink-0 mt-0.5">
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

                {themeAnalysis.recommendations &&
                  themeAnalysis.recommendations.length > 0 && (
                    <div>
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-gradient-to-r from-blue-100 to-cyan-100 rounded-lg">
                          <Sparkles className="h-5 w-5 text-blue-600" />
                        </div>
                        <h4 className="font-bold text-gray-900 text-xl">
                          Recomendações
                        </h4>
                      </div>

                      <div className="grid gap-3">
                        {themeAnalysis.recommendations.map(
                          (recommendation, idx) => (
                            <motion.div
                              key={idx}
                              initial={{ opacity: 0, x: 20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: idx * 0.1 }}
                              className="p-4 bg-gradient-to-r from-blue-50 to-cyan-50 border-l-4 border-blue-400 rounded-r-xl shadow-sm"
                            >
                              <div className="flex items-start gap-3">
                                <div className="shrink-0 mt-0.5">
                                  <ChevronRight className="h-4 w-4 text-blue-500" />
                                </div>
                                <p className="text-gray-700 leading-relaxed">
                                  {recommendation}
                                </p>
                              </div>
                            </motion.div>
                          ),
                        )}
                      </div>
                    </div>
                  )}

                <div className="border-t border-purple-100 pt-6 mt-4">
                  <h5 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <Cloud className="h-4 w-4 text-purple-500" />
                    Palavras analisadas:
                  </h5>
                  <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-3 bg-gradient-to-r from-gray-50 to-purple-50/30 rounded-xl border border-purple-100">
                    {submissions.slice(0, 50).map((submission, idx) => (
                      <motion.span
                        key={idx}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.01 }}
                        className="px-3 py-1.5 bg-white border border-purple-200 text-gray-700 rounded-full text-sm shadow-sm hover:shadow-md hover:border-purple-300 transition-all cursor-default"
                        title={submission.text}
                      >
                        {submission.text.length > 50
                          ? `${submission.text.substring(0, 50)}...`
                          : submission.text}
                      </motion.span>
                    ))}
                    {submissions.length > 50 && (
                      <span className="px-3 py-1.5 bg-purple-100 text-purple-600 rounded-full text-sm font-medium">
                        +{submissions.length - 50} mais
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-12"
              >
                <div className="relative inline-block">
                  <Cloud className="h-20 w-20 text-purple-200 mx-auto mb-4" />
                  <motion.div
                    className="absolute -top-2 -right-2"
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <Sparkles className="h-6 w-6 text-amber-400" />
                  </motion.div>
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">
                  {!hasSubmissions
                    ? "✨ Aguardando palavras para análise ✨"
                    : submissions.length < 2
                      ? "📝 Aguardando mais palavras"
                      : isAnalyzing
                        ? "🧠 Analisando palavras..."
                        : "🎯 Clique para analisar os temas"}
                </h3>
                <p className="text-gray-500 text-sm mb-6 max-w-md mx-auto">
                  {!hasSubmissions
                    ? "Envie palavras na nuvem para começar a análise e descobrir padrões interessantes."
                    : submissions.length < 2
                      ? `Temos apenas ${submissions.length} palavra(s). São necessárias pelo menos 2 palavras para uma análise significativa.`
                      : isAnalyzing
                        ? "Nossa IA está processando as palavras e identificando os principais temas..."
                        : `Analisaremos ${submissions.length} palavra(s) enviada(s) pelos participantes para identificar temas, insights e recomendações.`}
                </p>
              </motion.div>
            )}

            <div className="mt-8 pt-6 border-t border-purple-100">
              <div className="flex items-start gap-3 p-4 bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-200">
                <AlertCircle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="text-sm text-gray-600">
                  <strong className="font-semibold text-amber-700">
                    Aviso:
                  </strong>{" "}
                  Esta análise foi gerada por IA e pode conter erros. As
                  informações servem apenas como referência e devem ser
                  validadas criticamente antes de qualquer uso.
                </div>
              </div>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
