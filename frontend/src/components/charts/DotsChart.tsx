import { useMemo } from "react";
import { Badge } from "../ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../ui/tooltip";
import type { MultipleChoiceOption } from "../../types/multipleChoice";

export const DotsChart: React.FC<{
  options: MultipleChoiceOption[];
  totalVotes: number;
  showPercentage: boolean;
}> = ({ options, totalVotes, showPercentage }) => {
  const displayOptions = options.slice(0, 12);

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 w-full p-4">
      {displayOptions.map((option) => (
        <DotCluster
          key={option.id}
          option={option}
          totalVotes={totalVotes}
          showPercentage={showPercentage}
        />
      ))}
    </div>
  );
};

const DotCluster: React.FC<{
  option: MultipleChoiceOption;
  totalVotes: number;
  showPercentage: boolean;
}> = ({ option, totalVotes, showPercentage }) => {
  const percentage = totalVotes > 0 ? (option.votes / totalVotes) * 100 : 0;
  const votes = option.votes;

  const baseSize = 20;
  const minSize = 8;
  const dotSize = Math.max(minSize, baseSize - Math.floor(votes / 5));

  const positions = useMemo(() => {
    const placedDots: { x: number; y: number; r: number }[] = [];
    const numDots = Math.min(votes, 100);

    for (let i = 0; i < numDots; i++) {
      let bestPos = null;
      let minDistance = Infinity;

      if (i === 0) {
        bestPos = { x: 50, y: 50 };
      } else {
        for (const p1 of placedDots) {
          for (let angle = 0; angle < 360; angle += 15) {
            const rad = (angle * Math.PI) / 180;
            const newPos = {
              x: p1.x + (p1.r + dotSize / 2) * Math.cos(rad),
              y: p1.y + (p1.r + dotSize / 2) * Math.sin(rad),
              r: dotSize / 2,
            };

            const overlaps = placedDots.some((p2) => {
              const dist = Math.hypot(newPos.x - p2.x, newPos.y - p2.y);
              return dist < p2.r + newPos.r;
            });

            if (!overlaps) {
              const distFromCenter = Math.hypot(newPos.x - 50, newPos.y - 50);
              if (distFromCenter < minDistance) {
                minDistance = distFromCenter;
                bestPos = newPos;
              }
            }
          }
        }
      }

      if (bestPos) {
        placedDots.push({ ...bestPos, r: dotSize / 2 });
      } else {
        placedDots.push({
          x: 50 + (Math.random() - 0.5) * 40,
          y: 50 + (Math.random() - 0.5) * 40,
          r: dotSize / 2,
        });
      }
    }
    return placedDots;
  }, [votes, dotSize]);

  return (
    <TooltipProvider>
      <Tooltip delayDuration={300}>
        <TooltipTrigger asChild>
          <div className="flex min-w-0 flex-col items-center">
            <div className="relative h-20 w-full">
              {positions.map((pos, idx) => {
                const randomDelay = Math.random() * 500;

                return (
                  <div
                    key={idx}
                    className="absolute rounded-full transition-all duration-300 ease-out animate-in fade-in-0 zoom-in-75"
                    style={{
                      width: dotSize,
                      height: dotSize,
                      backgroundColor: option.color,
                      top: `${pos.y}%`,
                      left: `${pos.x}%`,
                      transform: `translate(-50%, -50%)`,
                      transitionDelay: `${randomDelay}ms`,
                    }}
                  />
                );
              })}
            </div>

            <div className="mb-2 flex w-full min-w-0 items-center justify-center">
              <Badge
                variant="outline"
                className="h-auto max-w-full items-start whitespace-normal rounded-lg border-gray-300 px-2 py-1 shadow-lg"
              >
                <span className="line-clamp-2 min-w-0 break-words text-center text-xs font-semibold text-gray-800">
                  {option.text}
                </span>
                {option.votes > 0 && (
                  <span className="shrink-0">
                    {showPercentage
                      ? `${Math.round(percentage)}%`
                      : option.votes}
                  </span>
                )}
              </Badge>
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent
          side="top"
          collisionPadding={8}
          className="max-w-[min(20rem,calc(100vw-1rem))] whitespace-normal break-words"
        >
          <div className="flex flex-col gap-1">
            <p className="font-semibold">{option.text}</p>
            <p>
              {showPercentage
                ? `${Math.round(percentage)}%`
                : `${option.votes} voto(s)`}
            </p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
