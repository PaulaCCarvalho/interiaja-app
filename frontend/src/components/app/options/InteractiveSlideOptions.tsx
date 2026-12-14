import {
  ChartBarDecreasing,
  ChartNoAxesGantt,
  CircleQuestionMark,
  MessageCircle,
  MessagesSquare,
  RulerDimensionLine,
  SquareStack,
  SwatchBook,
  WandSparkles,
  type LucideIcon,
} from "lucide-react";
import { Button } from "../../ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip";
import { Separator } from "../../ui/separator";
import { SlideType, type SlideKind } from "../../../types/slides";
import { useCallback } from "react";

export interface GeneratedSlide {
  type: SlideKind;
  question: string;
  options?: Array<{
    text: string;
    isCorrect?: boolean;
    color?: string;
  }>;
  flashcards?: Array<{
    front: string;
    back: string;
  }>;
  rankings?: Array<{
    text: string;
  }>;
  settings?: Record<string, unknown>;
}

const questionTypes: {
  type: SlideKind;
  icon: LucideIcon;
  text: string;
}[] = [
  { type: SlideType.MULTIPLE_CHOICE, icon: SquareStack, text: "Múltipla escolha" },
  { type: SlideType.WORD_CLOUD, icon: ChartNoAxesGantt, text: "Nuvens de palavras" },
  { type: SlideType.OPEN_ENDED, icon: MessageCircle, text: "Pergunta aberta" },
  { type: SlideType.QUIZ, icon: MessagesSquare, text: "Pergunta e resposta" },
  { type: SlideType.RANKING, icon: ChartBarDecreasing, text: "Ranking" },
  { type: SlideType.SCALE, icon: RulerDimensionLine, text: "Escala" },
  { type: SlideType.FLASHCARD, icon: SwatchBook, text: "Flashcards" },
];

type InteractiveSlideOptionsProps = {
  onSelect: (type: SlideKind) => void;
  closePopover: () => void;
  onOpenGenerateContent: () => void;
};

export const InteractiveSlideOptions = ({
  onSelect,
  closePopover,
  onOpenGenerateContent,
}: InteractiveSlideOptionsProps) => {
  const handleGenerateQuiz = useCallback(() => {
    closePopover();
    onOpenGenerateContent();
  }, [closePopover, onOpenGenerateContent]);

  return (
    <>
      <div className="flex items-center gap-1">
        <span className="text-base font-medium text-neutral-600">
          Perguntas interativas
        </span>
        <Tooltip>
          <TooltipTrigger tabIndex={-1}>
            <CircleQuestionMark className="size-4 text-neutral-600" />
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-md font-medium">
              Escolha qual pergunta interativa deseja realizar.
            </p>
          </TooltipContent>
        </Tooltip>
      </div>

      <div className="my-4 grid grid-cols-2 gap-4">
        {questionTypes.map((item, index) => (
          <Button
            key={index}
            variant="ghost"
            className="w-full h-auto p-2 flex items-center justify-start gap-2"
            onClick={() => {
              onSelect(item.type);
              closePopover();
            }}
          >
            <item.icon className="size-5 text-neutral-600 flex-shrink-0" />
            <span className="text-left text-wrap">{item.text}</span>
          </Button>
        ))}
      </div>

      <Separator className="my-5" />

      <div>
        <div className="flex items-center gap-1">
          <span className="text-base font-medium text-neutral-600">
            Automações com IA
          </span>
          <Tooltip>
            <TooltipTrigger>
              <CircleQuestionMark className="size-4 text-neutral-600" />
            </TooltipTrigger>
            <TooltipContent>
              <p className="text-md font-medium">
                Crie seus questionários com ajuda da IA.
              </p>
            </TooltipContent>
          </Tooltip>
        </div>

        <Button
          variant="ghost"
          className="p-2 flex items-center justify-start gap-2 my-2 w-full"
          onClick={handleGenerateQuiz}
        >
          <WandSparkles className="size-5 text-neutral-600 flex-shrink-0" />
          <span className="text-left text-wrap">Gerar questionário</span>
        </Button>
      </div>
    </>
  );
};