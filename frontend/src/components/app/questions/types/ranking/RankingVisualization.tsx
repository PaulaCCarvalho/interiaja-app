import React, { useMemo } from "react";
import { RankingItem } from "./RankingItem";
import { AnimatePresence } from "motion/react";

interface RankingVisualizationProps {
  items:
    | Array<{
        id: string;
        text: string;
        averagePosition: number;
        totalVotes: number;
        visualPosition: number;
        color?: string;
        positions?: number[];
        percentage?: number;
      }>
    | null
    | undefined;
  totalParticipants?: number;
}

export const RankingVisualization: React.FC<RankingVisualizationProps> = ({
  items,
  totalParticipants = 0,
}) => {
  const safeItems = useMemo(() => {
    return items ?? [];
  }, [items]);

  if (safeItems.length === 0) {
    return (
      <div className="w-full flex items-center justify-center py-8">
        <p className="text-gray-500">Nenhum item para classificar</p>
      </div>
    );
  }

  const maxPosition = Math.max(
    ...safeItems.map((item) => item.averagePosition),
  );
  const minPosition = Math.min(
    ...safeItems.map((item) => item.averagePosition),
  );
  const positionRange = Math.max(0.1, maxPosition - minPosition);

  return (
    <div className="w-full max-w-4xl mx-auto">
      <AnimatePresence mode="popLayout">
        {safeItems.map((item, index) => {
          // Calcular porcentagem baseada na posição média
          // Quanto MENOR a média (mais próximo de 1), MAIOR a barra
          const normalizedPosition =
            positionRange > 0
              ? (item.averagePosition - minPosition) / positionRange
              : 0.5;

          // INVERTEMOS: menor média = maior barra
          // Se normalizedPosition = 0 (menor média) → percentage = 100%
          // Se normalizedPosition = 1 (maior média) → percentage = 10%
          const percentage = 100 - normalizedPosition * 90; // Entre 100% e 10%

          return (
            <RankingItem
              key={item.id}
              item={item}
              rank={index + 1}
              percentage={percentage}
              totalParticipants={totalParticipants}
              index={index}
              totalItems={safeItems.length}
            />
          );
        })}
      </AnimatePresence>
    </div>
  );
};
