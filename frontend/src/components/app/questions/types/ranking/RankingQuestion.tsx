import React from "react";
import { RankingVisualization } from "./RankingVisualization";
import type { RankingSlide } from "../../../../../types/slides";
import { useRanking } from "../../../../../hooks/useRanking";
import { HideResponsesOverlay } from "@/components/commons/HideResponsesOverlay";

interface RankingQuestionProps {
  slide: RankingSlide;
  onVote?: (rankings: { itemId: string; position: number }[]) => void;
  hideResponses?: boolean;
}

export const RankingQuestion: React.FC<RankingQuestionProps> = ({
  slide,
  onVote,
  hideResponses = false,
}) => {
  const { rankingStats, responseCount, debug } = useRanking({
    slide,
    isParticipant: false,
    onVote,
  });

  const totalParticipants = responseCount;
  const hasRankings = rankingStats?.length > 0;

  const getOverlayMessage = () => {
    if (!hasRankings) {
      return "Aguardando classificações dos participantes";
    }
    return "Classificações ocultas pelo apresentador";
  };

  return (
    <div className="w-full h-full min-h-0 min-w-0 flex flex-col overflow-y-auto">
      <div className="flex-1 min-h-0 w-full">
        <HideResponsesOverlay
          visible={hideResponses}
          message={getOverlayMessage()}
        >
          {hasRankings ? (
            <RankingVisualization
              items={rankingStats}
              totalParticipants={totalParticipants}
            />
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[16rem] px-4 py-6">
              <div className="text-center max-w-md">
                <div className="text-5xl sm:text-6xl mb-4">📊</div>
                <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">
                  Aguardando classificações
                </h3>
                <p className="text-sm sm:text-base text-gray-600">
                  Quando os participantes enviarem suas classificações, você
                  verá os itens ordenados por prioridade média aqui.
                </p>
                {debug && (
                  <p className="text-[10px] sm:text-xs text-gray-400 mt-2 break-words">
                    Debug: {debug.allResponsesCount} respostas totais,{" "}
                    {totalParticipants} participantes únicos
                  </p>
                )}
              </div>
            </div>
          )}
        </HideResponsesOverlay>
      </div>
    </div>
  );
};

export default RankingQuestion;