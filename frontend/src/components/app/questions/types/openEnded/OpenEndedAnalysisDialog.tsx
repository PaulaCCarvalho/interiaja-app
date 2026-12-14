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
  Brain,
  MessageSquare,
  Loader2,
  TrendingUp,
  Lightbulb,
  ChevronRight,
  Quote,
  Star,
} from "lucide-react";
import { motion } from "motion/react";
import type { OpenEndedAnalysis } from "../../../../../services/themeAnalysisService";

interface OpenEndedAnalysisDialogProps {
  analysis: OpenEndedAnalysis | null;
  isAnalyzing: boolean;
  onAnalyze: () => void;
  disabled?: boolean;
  responseCount?: number;
  sessionId?: string;
  slideQuestion?: string;
}

export const OpenEndedAnalysisDialog: React.FC<OpenEndedAnalysisDialogProps> = ({
  analysis,
  isAnalyzing,
  onAnalyze,
  disabled = false,
  responseCount = 0,
  slideQuestion = "",
}) => {
  const canAnalyze = responseCount >= 1 && !disabled && !isAnalyzing;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
          <Button
            variant="outline"
            size="sm"
            onClick={onAnalyze}
            disabled={!canAnalyze}
            title={responseCount === 0 ? "É necessário pelo menos 1 resposta para realizar a análise" : "Analisar respostas abertas"}
            className={cn(
              "gap-2 transition-all duration-300 rounded-full shadow-md bg-white/90 backdrop-blur-sm border-2",
              canAnalyze && !isAnalyzing && "hover:shadow-lg border-emerald-200 hover:border-emerald-300",
              isAnalyzing && "opacity-70 cursor-wait",
              responseCount === 0 && "opacity-50 cursor-not-allowed border-gray-200",
            )}
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />
                <span className="text-emerald-700">Sintetizando respostas...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-emerald-500" />
                <span className="bg-linear-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent font-medium">
                  Síntese das Respostas
                </span>
              </>
            )}
          </Button>
        </motion.div>
      </DialogTrigger>

      <DialogContent className="min-w-[80vw] max-h-[85vh] bg-white rounded-2xl p-0 border-2 border-emerald-100 overflow-hidden">
        <div className="bg-linear-to-r from-emerald-600 to-teal-600 p-6 rounded-t-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <motion.div
                animate={{ rotate: [0, 5, -5, 0], scale: [1, 1.1, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <MessageSquare className="h-6 w-6 text-emerald-300" />
              </motion.div>
              <DialogTitle className="text-2xl font-bold text-white">
                Síntese das Respostas Abertas
              </DialogTitle>
            </div>
            <DialogDescription className="text-emerald-100 mt-2">
              {slideQuestion || "Análise baseada nas respostas dos participantes"}
            </DialogDescription>
          </DialogHeader>
        </div>

        <ScrollArea className="max-h-[calc(85vh-140px)]">
          <div className="p-6">
            {responseCount > 0 && (
              <div className="grid grid-cols-2 gap-4 mb-6">
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-linear-to-br from-blue-50 to-indigo-50 p-4 rounded-xl border border-blue-100 shadow-sm"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <MessageSquare className="h-4 w-4 text-blue-500" />
                    <div className="text-xs text-blue-600 font-medium uppercase tracking-wide">
                      Total de respostas
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-blue-700">
                    {responseCount}
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-linear-to-br from-purple-50 to-pink-50 p-4 rounded-xl border border-purple-100 shadow-sm"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="h-4 w-4 text-purple-500" />
                    <div className="text-xs text-purple-600 font-medium uppercase tracking-wide">
                      Status da Análise
                    </div>
                  </div>
                  <div className="text-xl font-bold text-purple-700">
                    {analysis
                      ? "Concluída ✓"
                      : isAnalyzing
                        ? "Analisando..."
                        : "Pendente"}
                  </div>
                </motion.div>
              </div>
            )}

            {analysis ? (
              <div className="space-y-8">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-linear-to-r from-emerald-100 to-teal-100 rounded-lg">
                      <Brain className="h-5 w-5 text-emerald-600" />
                    </div>
                    <h4 className="font-bold text-gray-900 text-xl">
                      Resumo Geral
                    </h4>
                  </div>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-5 bg-linear-to-r from-emerald-50 to-teal-50 rounded-xl border border-emerald-200 shadow-sm"
                  >
                    <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                      {analysis.summary}
                    </p>
                  </motion.div>
                </div>

                {analysis.keyPoints && analysis.keyPoints.length > 0 && (
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-2 bg-linear-to-r from-blue-100 to-cyan-100 rounded-lg">
                        <Star className="h-5 w-5 text-blue-600" />
                      </div>
                      <h4 className="font-bold text-gray-900 text-xl">
                        Pontos-chave
                      </h4>
                    </div>
                    <div className="grid gap-3">
                      {analysis.keyPoints.map((point, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          className="p-4 bg-linear-to-r from-blue-50 to-cyan-50 border-l-4 border-blue-400 rounded-r-xl shadow-sm"
                        >
                          <div className="flex items-start gap-3">
                            <div className="shrink-0 mt-0.5">
                              <ChevronRight className="h-4 w-4 text-blue-500" />
                            </div>
                            <p className="text-gray-700 leading-relaxed">
                              {point}
                            </p>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                {analysis.commonThemes && analysis.commonThemes.length > 0 && (
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-2 bg-linear-to-r from-purple-100 to-pink-100 rounded-lg">
                        <TrendingUp className="h-5 w-5 text-purple-600" />
                      </div>
                      <h4 className="font-bold text-gray-900 text-xl">
                        Temas Identificados
                      </h4>
                    </div>
                    <div className="grid gap-4">
                      {analysis.commonThemes.map((theme, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          className="p-5 border-2 rounded-xl bg-white shadow-md hover:shadow-lg transition-all duration-300 border-purple-100"
                        >
                          <div className="flex justify-between items-start mb-3">
                            <h5 className="font-bold text-xl text-gray-900">
                              {theme.theme}
                            </h5>
                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-700">
                              {theme.mentions} menção(ões)
                            </span>
                          </div>
                          <div className="space-y-2">
                            <div className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                              <Quote className="h-3 w-3" />
                              Exemplos:
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {theme.examples.map((example, exampleIdx) => (
                                <span
                                  key={exampleIdx}
                                  className="px-3 py-1.5 bg-linear-to-r from-purple-50 to-pink-50 text-purple-700 rounded-full text-sm font-medium border border-purple-200"
                                >
                                  "{example.length > 50 ? `${example.substring(0, 50)}...` : example}"
                                </span>
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                {analysis.quotes && analysis.quotes.length > 0 && (
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-2 bg-linear-to-r from-amber-100 to-orange-100 rounded-lg">
                        <Quote className="h-5 w-5 text-amber-600" />
                      </div>
                      <h4 className="font-bold text-gray-900 text-xl">
                        Citações Relevantes
                      </h4>
                    </div>
                    <div className="grid gap-3">
                      {analysis.quotes.map((quote, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          className="p-4 bg-linear-to-r from-amber-50 to-orange-50 border-l-4 border-amber-400 rounded-r-xl shadow-sm"
                        >
                          <div className="flex items-start gap-3">
                            <Quote className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                            <p className="text-gray-700 leading-relaxed italic">
                              "{quote}"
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
                      <div className="p-2 bg-linear-to-r from-emerald-100 to-teal-100 rounded-lg">
                        <Lightbulb className="h-5 w-5 text-emerald-600" />
                      </div>
                      <h4 className="font-bold text-gray-900 text-xl">
                        Recomendações
                      </h4>
                    </div>
                    <div className="grid gap-3">
                      {analysis.recommendations.map((recommendation, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          className="p-4 bg-linear-to-r from-emerald-50 to-teal-50 border-l-4 border-emerald-400 rounded-r-xl shadow-sm"
                        >
                          <div className="flex items-start gap-3">
                            <div className="shrink-0 mt-0.5">
                              <ChevronRight className="h-4 w-4 text-emerald-500" />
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

                <div className="border-t border-emerald-100 pt-6 mt-4">
                  <div className="flex items-start gap-3 p-4 bg-linear-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-200">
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
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-12"
              >
                <div className="relative inline-block">
                  <Brain className="h-20 w-20 text-emerald-200 mx-auto mb-4" />
                  <motion.div
                    className="absolute -top-2 -right-2"
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <Sparkles className="h-6 w-6 text-amber-400" />
                  </motion.div>
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">
                  {responseCount === 0
                    ? "✨ Aguardando respostas para análise ✨"
                    : isAnalyzing
                      ? "🧠 Sintetizando respostas..."
                      : "🎯 Clique para sintetizar as respostas"}
                </h3>
                <p className="text-gray-500 text-sm mb-6 max-w-md mx-auto">
                  {responseCount === 0
                    ? "Aguardando os participantes enviarem suas respostas para iniciar a síntese."
                    : isAnalyzing
                      ? "Nossa IA está processando as respostas e identificando os principais pontos..."
                      : `Sintetizaremos ${responseCount} resposta(s) enviada(s) pelos participantes para identificar temas, insights e citações relevantes.`}
                </p>
              </motion.div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};