import {
  ChartBarDecreasing,
  ChartNoAxesGantt,
  LayoutGrid,
  MessageCircle,
  MessagesSquare,
  RulerDimensionLine,
  SquareStack,
  SwatchBook,
  Trash2,
} from "lucide-react";
import { cn } from "../../../lib/utils";
import type { SlideType } from "../../../types/slides";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "../../ui/context-menu";
import { usePresentation } from "../../../contexts/presentation";
import { useMemo } from "react";

interface SlideThumbnailProps {
  slide: SlideType;
  isActive: boolean;
  onClick: () => void;
  onDelete: (slideId: string) => void;
}

const getSlideIcon = (type: SlideType["type"]) => {
  const className = "size-5 text-neutral-600 flex-shrink-0";
  switch (type) {
    case "MULTIPLE_CHOICE":
      return <SquareStack className={className} />;
    case "WORD_CLOUD":
      return <ChartNoAxesGantt className={className} />;
    case "OPEN_ENDED":
      return <MessageCircle className={className} />;
    case "QUIZ":
      return <MessagesSquare className={className} />;
    case "RANKING":
      return <ChartBarDecreasing className={className} />;
    case "SCALE":
      return <RulerDimensionLine className={className} />;
    case "FLASHCARD":
      return <SwatchBook className={className} />;
    default:
      return <LayoutGrid className={className} />;
  }
};

export const SlideThumbnail = ({
  slide,
  isActive,
  onClick,
  onDelete,
}: SlideThumbnailProps) => {
  const { presentation } = usePresentation();

  const currentIndex = useMemo(() => {
    const sortedSlides = [...presentation.slides].sort(
      (a, b) => (a.position ?? 0) - (b.position ?? 0),
    );
    const index = sortedSlides.findIndex((s) => s.id === slide.id);
    return index !== -1 ? index + 1 : 0;
  }, [presentation.slides, slide.id]);

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(slide.id);
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          className={cn(
            "flex items-center justify-center my-2 p-2 h-20 rounded-md bg-white hover:bg-neutral-100 relative select-none cursor-pointer transition-colors duration-200",
            isActive && "bg-neutral-50 border-2 border-neutral-500 shadow-md",
          )}
          onClick={onClick}
        >
          {getSlideIcon(slide.type)}

          <span className="absolute bottom-1 right-2 text-sm text-neutral-600 font-semibold">
            {currentIndex}
          </span>
        </div>
      </ContextMenuTrigger>

      <ContextMenuContent className="w-48">
        <ContextMenuItem 
          onClick={handleDelete}
          className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer"
        >
          <Trash2 className="size-4 mr-2 text-red-600" />
          Excluir slide
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
};