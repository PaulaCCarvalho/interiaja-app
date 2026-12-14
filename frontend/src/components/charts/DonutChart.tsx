import { useEffect, useState } from "react";
import { Badge } from "../ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../ui/tooltip";
import type { MultipleChoiceOption } from "../../types/multipleChoice";

export const DonutChart: React.FC<{
  options: MultipleChoiceOption[];
  totalVotes: number;
  showPercentage: boolean;
}> = ({ options, totalVotes, showPercentage }) => {
  const displayOptions = options.slice(0, 10);
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    setAnimated(true);
  }, []);

  const radius = 35;
  const strokeWidth = 25;
  const circumference = 2 * Math.PI * radius;
  const gap = 1;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mx-auto items-center p-4">
      <div className="relative w-64 h-64 md:w-72 md:h-72 mx-auto">
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="transparent"
            stroke="#f3f4f6"
            strokeWidth={strokeWidth}
          />

          {displayOptions.map((option, index) => {
            const percentage =
              totalVotes > 0 ? (option.votes / totalVotes) * 100 : 0;

            const arcLength =
              totalVotes > 0
                ? (percentage / 100) *
                  (circumference - displayOptions.length * gap)
                : 0;

            const previousLength = displayOptions
              .slice(0, index)
              .reduce(
                (sum, opt) =>
                  sum +
                  (totalVotes > 0
                    ? (opt.votes / totalVotes) *
                        (circumference - displayOptions.length * gap) +
                      gap
                    : 0),
                0
              );

            return (
              <g key={option.id}>
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="transparent"
                  stroke={option.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${arcLength} ${circumference}`}
                  strokeDashoffset={-previousLength}
                  transform="rotate(-90 50 50)"
                  className="transition-all duration-1000 ease-out"
                  style={{
                    opacity: animated ? 1 : 0,
                    transform: `rotate(${animated ? 0 : -180}deg)`,
                    transitionDelay: `${index * 150}ms`,
                  }}
                >
                  <title>
                    {option.text} -{" "}
                    {showPercentage
                      ? `${Math.round(percentage)}%`
                      : `${option.votes} voto(s)`}
                  </title>
                </circle>
              </g>
            );
          })}
        </svg>
      </div>

      <TooltipProvider>
        <div className="flex w-full flex-wrap justify-center gap-3">
          {displayOptions.map((option, index) => {
            const percentage =
              totalVotes > 0 ? (option.votes / totalVotes) * 100 : 0;

            return (
              <Tooltip key={option.id} delayDuration={300}>
                <TooltipTrigger asChild>
                  <div
                    className="flex w-full items-center space-x-2 rounded-lg border border-gray-100 bg-white p-2 shadow-sm transition-shadow hover:shadow-md sm:w-auto md:w-full lg:w-[calc(50%-0.5rem)]"
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <div
                      className="h-4 w-4 flex-shrink-0 rounded-full border-2 border-white shadow-sm"
                      style={{ backgroundColor: option.color }}
                    />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-800">
                        {option.text}
                      </p>
                    </div>

                    {option.votes > 0 && (
                      <Badge
                        variant="secondary"
                        className="rounded border border-gray-200 text-xs font-bold shadow-sm"
                      >
                        {showPercentage
                          ? `${Math.round(percentage)}%`
                          : option.votes}
                      </Badge>
                    )}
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
            );
          })}
        </div>
      </TooltipProvider>

      {options.length > 10 && (
        <div className="text-center">
          <Badge
            variant="outline"
            className="text-orange-600 bg-orange-50 border-orange-200"
          >
            +{options.length - 10} opções não exibidas (máximo: 10)
          </Badge>
        </div>
      )}
    </div>
  );
};
