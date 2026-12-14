import React, { useState, useEffect, useRef } from "react";
import { Users } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../../../../ui/tooltip";
import { getTextColor } from "../../../../../utils/colors";
import { motion } from "motion/react";

interface RankingItemProps {
  item: {
    id: string;
    text: string;
    averagePosition: number;
    totalVotes: number;
    visualPosition: number;
    color?: string;
    positions?: number[];
  };
  rank: number;
  percentage: number;
  totalParticipants: number;
  index: number;
  totalItems: number;
}

export const RankingItem: React.FC<RankingItemProps> = ({
  item,
  rank,
  percentage,
  index,
  totalItems,
}) => {
  const [isAnimating, setIsAnimating] = useState(false);
  const previousPercentageRef = useRef<number>(percentage);
  const itemRef = useRef<HTMLDivElement>(null);

  // Detectar quando a porcentagem muda para animar
  useEffect(() => {
    if (previousPercentageRef.current !== percentage) {
      setIsAnimating(true);
      const timer = setTimeout(() => {
        setIsAnimating(false);
      }, 800);
      previousPercentageRef.current = percentage;
      return () => clearTimeout(timer);
    }
  }, [percentage]);

  // Determinar cor baseada na posição no ranking
  const getRankColor = (rank: number, totalItems: number): string => {
    if (rank === 1) return "#10b981"; // Verde para 1º lugar
    if (rank <= Math.ceil(totalItems * 0.33)) return "#3b82f6"; // Azul para top 33%
    if (rank <= Math.ceil(totalItems * 0.66)) return "#f59e0b"; // Laranja para médio 33%
    return "#ef4444"; // Vermelho para últimos 33%
  };

  const barColor = item.color || getRankColor(rank, totalItems);
  const textColor = getTextColor(barColor);

  // Altura da barra baseada na quantidade de itens
  const getBarHeight = () => {
    if (totalItems <= 6) return "h-10";
    if (totalItems <= 8) return "h-8";
    if (totalItems <= 10) return "h-6";
    return "h-6";
  };

  return (
    <motion.div
      ref={itemRef}
      layout
      transition={{
        layout: {
          type: "spring",
          stiffness: 300,
          damping: 30,
        },
      }}
      className="w-full"
    >
      <div className="flex items-center gap-4">
        <div
          className="flex items-center justify-center w-10 h-10 rounded-lg font-bold text-lg shrink-0"
          style={{
            backgroundColor: barColor,
            color: textColor,
          }}
        >
          {rank}
        </div>

        <div className="flex-1 min-w-3xl">
          <div className="flex items-center justify-between mb-1">
            <div
              className="font-medium text-gray-800 break-words pr-4"
              title={item.text}
            >
              {item.text}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="flex items-center gap-1 text-sm text-gray-500 cursor-help">
                      <Users className="h-4 w-4" />
                      <span>{item.totalVotes}</span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>
                      {item.totalVotes} participante(s) classificou este item
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>

          {/* Barra de progresso */}
          <div className="relative w-full">
            {/* Fundo da barra */}
            <div
              className={`relative w-full bg-gray-100 rounded-full overflow-hidden ${getBarHeight()}`}
            >
              <motion.div
                className={`h-full rounded-full ${
                  isAnimating ? "animate-pulse" : ""
                }`}
                style={{
                  backgroundColor: barColor,
                  width: "0%", // Começa com 0, será animado
                }}
                animate={{
                  width: `${percentage}%`,
                  transition: {
                    type: "spring",
                    stiffness: 100,
                    damping: 20,
                    delay: index * 0.05,
                  },
                }}
              />
              <div className="absolute inset-0 flex items-center justify-end pr-3 pointer-events-none">
                <span
                  className={`text-md font-mono ${percentage > 95 ? "text-gray-200" : "text-gray-400"}`}
                >
                  {Math.round(percentage)}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
