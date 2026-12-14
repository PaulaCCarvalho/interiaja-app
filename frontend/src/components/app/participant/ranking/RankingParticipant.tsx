import React, { useState, useEffect } from "react";
import {
  Send,
  AlertCircle,
  RotateCcw,
  RefreshCcw,
  ArrowUp,
  ArrowDown,
  GripVertical,
} from "lucide-react";
import type { RankingSlide } from "../../../../types/slides";
import { useRanking } from "../../../../hooks/useRanking";
import { useSession } from "../../../../contexts/session/useSession";
import { Button } from "../../../ui/button";
import { Card } from "../../../ui/card";
import { Alert, AlertDescription } from "../../../ui/alert";
import { motion, AnimatePresence, Reorder, type Variants } from "motion/react";
import { SuccessCard } from "@/components/commons/SuccessCard";
import { useSlideTimer } from "@/hooks/useSlideTimer";
import { Skeleton } from "@/components/ui/skeleton";

interface RankingParticipantProps {
  slide: RankingSlide;
  onVote?: (
    rankings: { itemId: string; position: number }[],
    responseTime?: number,
  ) => void;
  participantCount?: number;
  isCurrentSlideActive?: boolean;
  sessionId?: string;
  participantId?: string;
  participantName?: string;
}

export const RankingParticipant: React.FC<RankingParticipantProps> = ({
  slide,
  onVote,
  participantCount,
  isCurrentSlideActive = true,
  sessionId: propSessionId,
  participantId: propParticipantId,
  participantName: propParticipantName,
}) => {
  const { recordResponseTime } = useSlideTimer({
    slideId: slide.id,
    isCurrentSlide: isCurrentSlideActive,
  });

  const {
    availableItems,
    rankedItems,
    isSubmitting,
    addAllItemsToRanking,
    moveItem,
    submitRanking,
    resetRanking,
    error: hookError,
    hasSubmitted,
    showSuccess,
    isInitialized,
    debug,
  } = useRanking({
    slide,
    isParticipant: true,
    onVote: onVote
      ? async (rankings) => {
          const responseTime = recordResponseTime();
          if (onVote) onVote(rankings, responseTime);
        }
      : undefined,
    sessionId: propSessionId,
    participantId: propParticipantId,
    participantName: propParticipantName,
  });

  const { currentSlideId } = useSession();
  const [localError, setLocalError] = useState<string | null>(null);
  const [autoAdded, setAutoAdded] = useState(false);

  const isCurrentSlide = isCurrentSlideActive || currentSlideId === slide.id;

  // Sincronizar erro do hook
  useEffect(() => {
    if (hookError) {
      setLocalError(hookError);
    }
  }, [hookError]);

  // Adicionar todos os itens automaticamente quando disponíveis
  useEffect(() => {
    if (
      isCurrentSlide &&
      (slide.rankings?.length ?? 0) > 0 &&
      availableItems.length > 0 &&
      rankedItems.length === 0 &&
      !autoAdded &&
      !hasSubmitted
    ) {
      // A função é chamada, mas não setamos `autoAdded` aqui.
      // Isso previne que o componente fique em um estado "travado"
      // caso a adição de itens falhe ou seja assíncrona.
      addAllItemsToRanking();
    }
  }, [
    isCurrentSlide,
    slide.rankings,
    availableItems.length,
    rankedItems.length,
    addAllItemsToRanking,
    autoAdded,
    hasSubmitted,
  ]);

  // Efeito para marcar que os itens foram adicionados SOMENTE APÓS a lista ser populada.
  // Isso torna a lógica mais robusta contra condições de corrida.
  useEffect(() => {
    if (rankedItems.length > 0 && !autoAdded) {
      setAutoAdded(true);
    }
  }, [rankedItems, autoAdded]);

  useEffect(() => {
    if (!isCurrentSlide) {
      setAutoAdded(false);
      setLocalError(null);
    }
  }, [isCurrentSlide]);

  // Função para quando a ordem muda via drag and drop
  const handleReorder = (newOrder: typeof rankedItems) => {
    if (hasSubmitted) return;

    const oldOrder = rankedItems;
    
    newOrder.forEach((item, newIndex) => {
      const oldIndex = oldOrder.findIndex((i) => i.id === item.id);
      if (oldIndex !== -1 && oldIndex !== newIndex) {
        moveItem(oldIndex, newIndex);
      }
    });
  };

  const handleMoveUp = (index: number) => {
    if (hasSubmitted) return;
    if (index > 0) {
      moveItem(index, index - 1);
    }
  };

  const handleMoveDown = (index: number) => {
    if (hasSubmitted) return;
    if (index < rankedItems.length - 1) {
      moveItem(index, index + 1);
    }
  };

  const handleSubmit = async () => {
    if (rankedItems.length === 0) {
      setLocalError("Não há itens para classificar.");
      return;
    }

    if (hasSubmitted) {
      setLocalError("Você já votou nesta pergunta.");
      return;
    }

    try {
      const result = await submitRanking();
      
      if (result) {
        setLocalError(null);
      } else {
        setLocalError("Não foi possível enviar o ranking. Tente novamente.");
      }
    } catch (err) {
      setLocalError("Erro ao enviar classificação. Tente novamente.");
    }
  };

  const handleReset = () => {
    if (hasSubmitted) return;
    resetRanking();
    setAutoAdded(false);
    setLocalError(null);
  };

  const canSubmit = rankedItems.length >= 2 && !hasSubmitted && !isSubmitting;

  const itemVariants: Variants = {
    hidden: { opacity: 0, x: -20 },
    visible: (i: number) => ({
      opacity: 1,
      x: 0,
      transition: {
        delay: i * 0.05,
        type: "spring",
        stiffness: 300,
        damping: 30,
      },
    }),
    exit: {
      opacity: 0,
      x: 20,
      transition: { duration: 0.2 },
    },
    drag: {
      scale: 1.02,
      boxShadow:
        "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.02)",
      transition: { type: "spring", stiffness: 400, damping: 25 },
    },
  };

  if (!slide.rankings || slide.rankings.length === 0) {
    return (
      <motion.div
        className="flex flex-col items-center justify-center min-h-[400px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div className="text-center">
          <motion.div
            className="text-6xl mb-4"
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          >
            📋
          </motion.div>
          <h3 className="text-xl font-semibold text-gray-800 mb-2">
            Carregando itens...
          </h3>
          <p className="text-gray-600">
            Aguarde enquanto preparamos a classificação
          </p>
        </div>
      </motion.div>
    );
  }

  if (showSuccess) {
    const rankedText = rankedItems
      .map((item, idx) => `${idx + 1}º: ${item.text}`)
      .join(", ");

    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <SuccessCard
          isVisible={true}
          variant="wordcloud"
          message="Ranking Enviado!"
          subtitle="Sua classificação foi registrada com sucesso"
          submittedValue={rankedText}
          participantCount={participantCount}
          showWaitingMessage={true}
        />
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto px-4">
      <div className="text-xl font-semibold text-gray-900 mb-2 text-center">
        {slide.question || "Classifique os itens por ordem de prioridade:"}
      </div>

      <div className="flex items-center justify-center gap-2 mb-6 flex-wrap">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-purple-100 rounded-full text-purple-700 text-sm">
          <GripVertical className="h-3 w-3" />
          <span>Arraste os itens para reordenar</span>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-purple-100 rounded-full text-purple-700 text-sm">
          <ArrowUp className="h-3 w-3" />
          <span>Use as setas</span>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-green-100 rounded-full text-green-700 text-sm">
          <span>Classifique {rankedItems.length} itens</span>
        </div>
      </div>

      <AnimatePresence>
        {localError && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-4"
          >
            <Alert variant="destructive" className="bg-red-50 border-red-200">
              <AlertCircle className="h-4 w-4 text-red-500" />
              <AlertDescription className="text-red-700">
                {localError}
              </AlertDescription>
            </Alert>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mb-6">
        <AnimatePresence>
          {rankedItems.length === 0 ? (
            <motion.div
              className="flex flex-col items-center justify-center py-12 text-center bg-purple-50 rounded-xl border border-purple-200"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                className="text-4xl mb-3"
                animate={{
                  y: [0, -10, 0],
                  rotate: [0, 5, -5, 0],
                }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <RefreshCcw className="h-12 w-12 text-purple-400" />
              </motion.div>
              <p className="text-gray-600 font-medium">Preparando itens...</p>
              <p className="text-gray-500 text-sm mt-1">
                Os itens serão carregados automaticamente
              </p>
            </motion.div>
          ) : (
            <Reorder.Group
              axis="y"
              values={rankedItems}
              onReorder={handleReorder}
              className="space-y-3"
            >
              <AnimatePresence>
                {rankedItems.map((item, index) => (
                  <Reorder.Item
                    key={item.id}
                    value={item}
                    whileDrag="drag"
                    variants={itemVariants}
                    initial="visible"
                    animate="visible"
                    exit="exit"
                    dragListener={true}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <motion.div
                      layout
                      transition={{
                        layout: { type: "spring", stiffness: 300, damping: 30 },
                      }}
                    >
                      <Card className="p-4 hover:shadow-md transition-all border-2 border-gray-100 hover:border-purple-200">
                        <div className="flex items-center gap-4">
                          <motion.div
                            className="flex items-center justify-center w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-bold text-lg shrink-0 shadow-sm"
                            animate={{
                              scale: [1, 1.05, 1],
                              transition: {
                                duration: 0.3,
                                delay: index * 0.05,
                              },
                            }}
                          >
                            {index + 1}
                          </motion.div>

                          <div className="text-gray-400">
                            <GripVertical className="h-5 w-5" />
                          </div>

                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-800 break-words">
                              {item.text}
                            </p>
                          </div>

                          <div className="flex items-center gap-1">
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMoveUp(index);
                              }}
                              disabled={index === 0 || isSubmitting || hasSubmitted}
                              className="p-2 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-purple-100 rounded-lg transition-colors"
                              aria-label="Mover para cima"
                            >
                              <ArrowUp className="h-5 w-5 text-purple-600" />
                            </motion.button>
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMoveDown(index);
                              }}
                              disabled={
                                index === rankedItems.length - 1 || isSubmitting || hasSubmitted
                              }
                              className="p-2 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-purple-100 rounded-lg transition-colors"
                              aria-label="Mover para baixo"
                            >
                              <ArrowDown className="h-5 w-5 text-purple-600" />
                            </motion.button>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  </Reorder.Item>
                ))}
              </AnimatePresence>
            </Reorder.Group>
          )}
        </AnimatePresence>
      </div>

      <motion.div
        className="space-y-3 pt-4 border-t border-gray-200"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <div className="flex flex-col gap-3">
          <Button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white py-3 text-base shadow-md hover:shadow-lg transition-all transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            size="lg"
          >
            {isSubmitting ? (
              <>
                <motion.div
                  className="h-5 w-5 mr-2 rounded-full border-2 border-white border-t-transparent"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                />
                Enviando...
              </>
            ) : (
              <>
                <Send className="h-5 w-5 mr-2" />
                Enviar Classificação {rankedItems.length >= 2 ? `(${rankedItems.length} itens)` : ""}
              </>
            )}
          </Button>

          {!canSubmit && rankedItems.length > 0 && rankedItems.length < 2 && (
            <p className="text-xs text-amber-600 text-center">
              Você precisa classificar pelo menos 2 itens para enviar
            </p>
          )}

          <Button
            onClick={handleReset}
            variant="outline"
            disabled={isSubmitting || rankedItems.length === 0 || hasSubmitted}
            className="w-full border-purple-300 text-purple-600 hover:bg-purple-50 hover:text-purple-700 py-3 text-base disabled:opacity-50"
            size="lg"
          >
            <RotateCcw className="h-5 w-5 mr-2" />
            Reiniciar          </Button>
        </div>

        <motion.div
          className="flex items-center justify-center gap-2 text-purple-400 text-xs mt-4"
          animate={{ opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <span>Arraste ou use as setas para ordenar os itens</span>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default RankingParticipant;