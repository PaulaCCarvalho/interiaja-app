import { useEffect, useState } from "react";
import { Badge } from "../ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../ui/tooltip";
import type { MultipleChoiceOption } from "../../types/multipleChoice";

export const PieChart: React.FC<{
  options: MultipleChoiceOption[];
  totalVotes: number;
  showPercentage: boolean;
}> = ({ options, totalVotes, showPercentage }) => {
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    setAnimated(true);
  }, []);

  const radius = 50;
  const center = 50;

  const totalGap = 6;
  const gapAngle = options.length > 0 ? totalGap / options.length : 0;

  const describeArc = (
    x: number,
    y: number,
    radius: number,
    startAngle: number,
    endAngle: number
  ) => {
    const start = {
      x: x + radius * Math.cos((startAngle * Math.PI) / 180),
      y: y + radius * Math.sin((startAngle * Math.PI) / 180),
    };
    const end = {
      x: x + radius * Math.cos((endAngle * Math.PI) / 180),
      y: y + radius * Math.sin((endAngle * Math.PI) / 180),
    };
    const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
    return [
      `M ${x} ${y}`,
      `L ${start.x} ${start.y}`,
      `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`,
      "Z",
    ].join(" ");
  };

  let cumulativeAngle = -90;
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mx-auto items-center p-4">
      <div className="relative w-72 h-72 md:w-80 md:h-80 mx-auto">
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
          <circle cx="50" cy="50" r={radius} fill="#f3f4f6" />
          {options.map((option, index) => {
            const percentage =
              totalVotes > 0 ? (option.votes / totalVotes) * 100 : 0;
            const angle = (percentage / 100) * (360 - totalGap);

            const startAngle = cumulativeAngle;
            const endAngle = cumulativeAngle + angle;
            cumulativeAngle += angle + gapAngle;

            return (
              <path
                key={option.id}
                d={describeArc(center, center, radius, startAngle, endAngle)}
                fill={option.color}
                stroke="white"
                strokeWidth="0.4"
                className="transition-all duration-1000 ease-out"
                style={{
                  opacity: animated ? 1 : 0,
                  transformOrigin: "50% 50%",
                  transform: `scale(${animated ? 1 : 0})`,
                  transitionDelay: `${index * 150}ms`,
                }}
              >
                <title>
                  {option.text} -{" "}
                  {showPercentage
                    ? `${Math.round(percentage)}%`
                    : `${option.votes} voto(s)`}
                </title>
              </path>
            );
          })}
        </svg>
      </div>

      <TooltipProvider>
        <div className="flex w-full flex-wrap justify-center gap-3">
          {options.map((option, index) => {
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
    </div>
  );
};
