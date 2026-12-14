import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import type { MultipleChoiceOption } from "../../types/multipleChoice";
import { Badge } from "../ui/badge";
import { ViewMode } from "../../types/slides";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    const mq = window.matchMedia(query);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    // Compat: addEventListener pode não existir em Safari antigo
    if (mq.addEventListener) mq.addEventListener("change", handler);
    else mq.addListener(handler);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", handler);
      else mq.removeListener(handler);
    };
  }, [query]);

  return matches;
}

export const BarChart: React.FC<{
  option: MultipleChoiceOption;
  maxCount: number;
  index: number;
  totalOptions: number;
  isAnimating: boolean;
  showPercentage: boolean;
  mode: ViewMode;
}> = ({
  option,
  maxCount,
  index,
  totalOptions,
  isAnimating,
  showPercentage,
  mode,
}) => {
  const percentage = maxCount > 0 ? (option.votes / maxCount) * 100 : 0;
  const displayValue = showPercentage ? Math.round(percentage) : option.votes;

  const isMobile = useMediaQuery("(max-width: 767px)");

  const getBarDimensions = () => {
    if (totalOptions <= 4) {
      return {
        width: "6rem",
        height: "12rem",
        fontSize: "0.9rem",
        maxTextWidth: "110px",
      };
    }
    if (totalOptions <= 6) {
      return {
        width: "5.5rem",
        height: "12rem",
        fontSize: "0.875rem",
        maxTextWidth: "105px",
      };
    }
    if (totalOptions <= 8) {
      return {
        width: "5rem",
        height: "12rem",
        fontSize: "0.875rem",
        maxTextWidth: "100px",
      };
    }
    if (totalOptions <= 9) {
      return {
        width: "4.5rem",
        height: "12rem",
        fontSize: "0.85rem",
        maxTextWidth: "95px",
      };
    }
    if (totalOptions <= 10) {
      return {
        width: "4.2rem",
        height: "12rem",
        fontSize: "0.83rem",
        maxTextWidth: "92px",
      };
    }
    if (totalOptions <= 11) {
      return {
        width: "4rem",
        height: "12rem",
        fontSize: "0.82rem",
        maxTextWidth: "90px",
      };
    }
    if (totalOptions <= 12) {
      return {
        width: "3.9rem",
        height: "12rem",
        fontSize: "0.8rem",
        maxTextWidth: "90px",
      };
    }
    if (totalOptions <= 13) {
      return {
        width: "3.5rem",
        height: "12rem",
        fontSize: "0.78rem",
        maxTextWidth: "85px",
      };
    }
    if (totalOptions <= 14) {
      return {
        width: "3.3rem",
        height: "12rem",
        fontSize: "0.76rem",
        maxTextWidth: "80px",
      };
    }
    if (totalOptions <= 15) {
      return {
        width: "3.1rem",
        height: "12rem",
        fontSize: "0.73rem",
        maxTextWidth: "75px",
      };
    }
    if (totalOptions <= 16) {
      return {
        width: "2.9rem",
        height: "12rem",
        fontSize: "0.7rem",
        maxTextWidth: "70px",
      };
    }

    if (totalOptions <= 17) {
      return {
        width: "2.7rem",
        height: "12rem",
        fontSize: "0.68rem",
        maxTextWidth: "68px",
      };
    }
    if (totalOptions <= 18) {
      return {
        width: "2.5rem",
        height: "12rem",
        fontSize: "0.67rem",
        maxTextWidth: "67px",
      };
    }
    if (totalOptions <= 19) {
      return {
        width: "2.3rem",
        height: "12rem",
        fontSize: "0.66rem",
        maxTextWidth: "66px",
      };
    }
    if (totalOptions <= 20) {
      return {
        width: "2.2rem",
        height: "12rem",
        fontSize: "0.65rem",
        maxTextWidth: "65px",
      };
    }
    if (totalOptions <= 21) {
      return {
        width: "2rem",
        height: "12rem",
        fontSize: "0.63rem",
        maxTextWidth: "60px",
      };
    }
    if (totalOptions <= 22) {
      return {
        width: "1.95rem",
        height: "12rem",
        fontSize: "0.62rem",
        maxTextWidth: "58px",
      };
    }
    if (totalOptions <= 23) {
      return {
        width: "1.9rem",
        height: "12rem",
        fontSize: "0.61rem",
        maxTextWidth: "57px",
      };
    }
    if (totalOptions <= 24) {
      return {
        width: "1.85rem",
        height: "12rem",
        fontSize: "0.6rem",
        maxTextWidth: "56px",
      };
    }
    if (totalOptions <= 25) {
      return {
        width: "1.8rem",
        height: "12rem",
        fontSize: "0.6rem",
        maxTextWidth: "55px",
      };
    }
    if (totalOptions <= 26) {
      return {
        width: "1.7rem",
        height: "12rem",
        fontSize: "0.58rem",
        maxTextWidth: "50px",
      };
    }
    if (totalOptions <= 27) {
      return {
        width: "1.65rem",
        height: "12rem",
        fontSize: "0.57rem",
        maxTextWidth: "48px",
      };
    }
    if (totalOptions <= 28) {
      return {
        width: "1.6rem",
        height: "12rem",
        fontSize: "0.56rem",
        maxTextWidth: "47px",
      };
    }
    if (totalOptions <= 30) {
      return {
        width: "1.55rem",
        height: "12rem",
        fontSize: "0.55rem",
        maxTextWidth: "46px",
      };
    }

    return {
      width: "1.7rem",
      height: "12rem",
      fontSize: "0.55rem",
      maxTextWidth: "45px",
    };
  };

  const dimensions = getBarDimensions();

  const truncateText = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text;

    const words = text.split(" ");
    if (words.length > 1) {
      let truncated = "";
      for (const word of words) {
        if ((truncated + word).length + 1 <= maxLength) {
          truncated += (truncated ? " " : "") + word;
        } else {
          break;
        }
      }
      return truncated + (truncated.length < text.length ? "..." : "");
    }

    return text.substring(0, maxLength - 3) + "...";
  };

  const tooltipContent = (
    <div className="flex flex-col gap-1">
      <p className="font-semibold">{option.text}</p>
      <p className="text-xs opacity-90">
        {showPercentage
          ? `${Math.round(percentage)}% (${option.votes} voto${option.votes !== 1 ? "s" : ""})`
          : `${option.votes} voto${option.votes !== 1 ? "s" : ""}`}
      </p>
    </div>
  );

  const ariaLabel = `${option.text}: ${
    showPercentage
      ? `${Math.round(percentage)}%`
      : `${option.votes} voto${option.votes !== 1 ? "s" : ""}`
  }`;

  // Conteúdo do "trigger" (barras) — o mesmo para Tooltip e Popover
  const triggerContent = (
    <>
      <div
        style={{
          transitionDelay: `${index * 100 + 500}ms`,
        }}
      >
        <Badge
          variant="secondary"
          className="font-bold shadow-md animate-in fade-in-0 zoom-in-95 border-neutral-200/25"
          style={{
            backgroundColor: option.color,
            color: "white",
            fontSize: Math.max(10, parseInt(dimensions.fontSize) * 16 - 2),
            padding: "0.2rem 0.4rem",
            lineHeight: "1",
            minHeight: "auto",
          }}
        >
          {displayValue}
          {showPercentage ? "%" : ""}
        </Badge>
      </div>

      <div
        className="relative bg-gray-100 rounded-lg shadow-inner flex-shrink-0"
        style={{
          width: `calc(${dimensions.width} - 0.4rem)`,
          height: dimensions.height,
          minWidth: "1rem",
        }}
      >
        <div
          className={`absolute bottom-0 w-full rounded-lg transition-all duration-1000 ease-out ${
            isAnimating ? "animate-pulse" : ""
          }`}
          style={{
            height: `${percentage}%`,
            backgroundColor: option.color,
            transitionDelay: `${index * 100}ms`,
            boxShadow: `0 -1px 3px ${option.color}40`,
          }}
        />
      </div>

      <div
        className="text-center break-words leading-tight mt-1"
        style={{
          maxWidth: dimensions.maxTextWidth,
          width: `calc(${dimensions.width} - 0.5rem)`,
        }}
      >
        <p
          className="font-medium text-gray-800"
          style={{
            fontSize: dimensions.fontSize,
            lineHeight: "1.2",
            wordBreak: "break-word",
            hyphens: "auto",
          }}
        >
          {truncateText(option.text, totalOptions > 20 ? 12 : 15)}
        </p>
      </div>

      {mode === ViewMode.EDITOR && option.isCorrect && (
        <div className="bg-green-100 rounded-full p-0.5 shadow-lg border border-green-500 opacity-50">
          <Check className="h-3 w-3 text-green-500" />
        </div>
      )}
    </>
  );

  if (isMobile) {
    return (
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={ariaLabel}
            className="
              flex flex-col items-center space-y-1
              rounded-lg outline-none cursor-pointer
              focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2
              bg-transparent border-0 p-0
            "
            style={{ minWidth: dimensions.width }}
          >
            {triggerContent}
          </button>
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="center"
          sideOffset={6}
          collisionPadding={8}
          className="w-auto max-w-[min(20rem,calc(100vw-1rem))] p-2 text-sm"
        >
          {tooltipContent}
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <TooltipProvider>
      <Tooltip delayDuration={300}>
        <TooltipTrigger asChild>
          <div
            className="flex flex-col items-center space-y-1"
            style={{ minWidth: dimensions.width }}
          >
            {triggerContent}
          </div>
        </TooltipTrigger>
        <TooltipContent
          side="top"
          collisionPadding={8}
          className="max-w-[min(20rem,calc(100vw-1rem))] whitespace-normal break-words"
        >
          {tooltipContent}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};