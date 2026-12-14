/* eslint-disable @typescript-eslint/no-explicit-any */
import { ExternalLink } from "lucide-react";
import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../../ui/card";
import { cn } from "../../../../lib/utils";
import { SlideTypeBadge } from "../Badges";
import { Button } from "../../../ui/button";
import { SlideResponsesModal } from "../modals/SlideResponsesModal";

interface SlidesTabProps {
  slides: Array<{
    id: string;
    type: any;
    question: string;
    responses: number;
    presentationId: string;
    presentationTitle: string;
  }>;
}

export function SlidesTab({ slides }: SlidesTabProps) {
  const [selectedSlide, setSelectedSlide] = useState<
    SlidesTabProps["slides"][0] | null
  >(null);
  const [modalOpen, setModalOpen] = useState(false);

  const handleSlideClick = (slide: SlidesTabProps["slides"][0]) => {
    setSelectedSlide(slide);
    setModalOpen(true);
  };

  return (
    <>
      <Card>
        <CardHeader className="p-3 sm:p-6">
          <CardTitle className="text-base sm:text-lg">
            Slides com Mais Respostas
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Top slides por engajamento
          </CardDescription>
        </CardHeader>
        <CardContent className="p-2 sm:p-6 pt-0 sm:pt-0">
          <div className="space-y-2 sm:space-y-4">
            {slides.map((slide, index) => (
              <div
                key={slide.id}
                className="
                  flex flex-col sm:flex-row sm:items-center sm:justify-between
                  gap-2 sm:gap-0
                  p-2 sm:p-4
                  rounded-lg border
                  hover:bg-muted/50 transition-colors cursor-pointer
                "
                onClick={() => handleSlideClick(slide)}
              >
                {/* ESQUERDA: número + conteúdo */}
                <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
                  <div
                    className={cn(
                      "w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-full flex items-center justify-center font-medium text-xs sm:text-sm",
                      index === 0
                        ? "bg-yellow-100 text-yellow-700"
                        : index === 1
                          ? "bg-gray-100 text-gray-700"
                          : index === 2
                            ? "bg-orange-100 text-orange-700"
                            : "bg-blue-100 text-blue-700",
                    )}
                  >
                    #{index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                      <p className="font-medium text-xs sm:text-sm truncate min-w-0 max-w-full">
                        {slide.question}
                      </p>
                      <SlideTypeBadge type={slide.type} />
                    </div>
                    <p className="text-[10px] sm:text-sm text-muted-foreground truncate">
                      {slide.presentationTitle}
                    </p>
                  </div>
                </div>

                {/* DIREITA: respostas + botão */}
                <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-6 pl-10 sm:pl-0 shrink-0">
                  <div className="text-left sm:text-right">
                    <p className="font-medium text-sm sm:text-lg">
                      {slide.responses}
                    </p>
                    <p className="text-[10px] sm:text-xs text-muted-foreground">
                      respostas
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 sm:h-9 sm:w-9"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSlideClick(slide);
                    }}
                  >
                    <ExternalLink className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <SlideResponsesModal
        slide={selectedSlide}
        open={modalOpen}
        onOpenChange={setModalOpen}
      />
    </>
  );
}