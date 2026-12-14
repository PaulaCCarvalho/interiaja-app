import React from "react";
import { Send, Check, MessageSquare } from "lucide-react";
import type { ScaleSlide } from "../../../../types/scale";
import { useScale } from "../../../../hooks/useScale";
import { Button } from "../../../ui/button";
import { Card, CardContent } from "../../../ui/card";
import { Badge } from "../../../ui/badge";
import { Slider } from "../../../ui/slider";
import { SuccessCard } from "@/components/commons/SuccessCard";
import { useSlideTimer } from "@/hooks/useSlideTimer";

interface ScaleParticipantProps {
  slide: ScaleSlide;
  onVote?: (optionId: string, value: number, responseTime?: number) => Promise<void> | void;
  isCurrentSlide?: boolean;
}

export const ScaleParticipant: React.FC<ScaleParticipantProps> = ({
  slide,
  onVote,
  isCurrentSlide = true,
}) => {
  const { recordResponseTime } = useSlideTimer({
    slideId: slide.id,
    isCurrentSlide,
  });

  const {
    selectedValues,
    hasSubmitted,
    isSubmitting,
    showSuccess,
    allOptionsEvaluated,
    handleValueSelect,
    handleSubmit,
    scaleRange,
    options,
  } = useScale({
    slide,
    isParticipant: true,
    onVote: onVote
      ? async (optionId, value) => {
          const responseTime = recordResponseTime();
          await onVote(optionId, value, responseTime);
        }
      : undefined,
  });
  const scaleMin = scaleRange?.min ?? 1;
  const scaleMax = scaleRange?.max ?? 5;
  const scaleValues = Array.from(
    { length: scaleMax - scaleMin + 1 },
    (_, i) => scaleMin + i,
  );

  const answeredCount = Object.keys(selectedValues).length;
  const totalOptions = options.length;

  if (hasSubmitted && !showSuccess) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <SuccessCard
          isVisible={true}
          variant="default"
          message="Avaliação já enviada!"
          subtitle="Sua resposta foi registrada com sucesso"
          showWaitingMessage={true}
        />
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="text-lg font-semibold mb-6 text-center">
        <span className="bg-linear-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent">
          {slide.question}
        </span>
      </div>

      <div className="space-y-6">
        {options.map((option, index) => {
          const currentValue = selectedValues[option.id];
          const isAnswered = currentValue !== undefined;

          return (
            <Card
              key={option.id}
              className={`
                group relative overflow-hidden border transition-all duration-300
              `}
            >
              {!isAnswered && (
                <div className="absolute inset-0 opacity-0 transition duration-500 bg-linear-to-r from-purple-500/10 to-pink-500/10 pointer-events-none" />
              )}

              <CardContent className="space-y-6 p-5 relative">
                <div className="flex items-start gap-3">
                  <div
                    className={`
                      h-7 w-7 rounded-full flex items-center justify-center text-sm font-bold
                      ${
                        isAnswered
                          ? "bg-linear-to-r from-purple-500 to-pink-500 text-white"
                          : "bg-muted text-muted-foreground"
                      }
                    `}
                  >
                    {index + 1}
                  </div>

                  <div className="flex-1">
                    <h3 className="text-sm sm:text-base font-medium text-foreground">
                      {option.text}
                    </h3>

                    {isAnswered && (
                      <div className="flex items-center gap-2 mt-2">
                        <Badge
                          variant="outline"
                          className="gap-1 text-emerald-600 bg-emerald-50 border-emerald-600"
                        >
                          <Check className="h-3 w-3 text-emerald-600" />
                          Avaliado
                        </Badge>
                      </div>
                    )}
                  </div>
                </div>

                <Slider
                  value={[currentValue ?? scaleMin]}
                  min={scaleMin}
                  max={scaleMax}
                  step={1}
                  onValueChange={(value) =>
                    handleValueSelect(option.id, value[0])
                  }
                  className="
                    w-full

                    /* TRACK */
                    [&>span]:bg-muted/50

                    /* RANGE (VERSÃO ANTIGA + NOVA) */
                    [&>span>span]:bg-linear-to-r!
                    [&>span>span]:from-purple-500!
                    [&>span>span]:to-pink-500!
                  "
                />

                <div className="flex justify-between">
                  {scaleValues.map((value) => (
                    <Button
                      key={value}
                      type="button"
                      size="sm"
                      onClick={() => handleValueSelect(option.id, value)}
                      variant="outline"
                      className={`
                        h-10 w-10 p-0 transition-all duration-200
                        ${
                          currentValue === value
                            ? "bg-linear-to-r! from-purple-500! to-pink-500! text-white border-none scale-105"
                            : ""
                        }
                      `}
                    >
                      {value}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mt-8 space-y-4">
        <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
          <div
            className="h-2 rounded-full bg-linear-to-r from-purple-500 to-pink-500 transition-all duration-500"
            style={{
              width: `${(answeredCount / totalOptions) * 100}%`,
            }}
          />
        </div>

        <Button
          onClick={handleSubmit}
          disabled={!allOptionsEvaluated || isSubmitting}
          size="lg"
          className="
            w-full py-3
            bg-linear-to-r! from-purple-600! to-pink-600!
            hover:from-purple-700! hover:to-pink-700!
            text-white
          "
        >
          {isSubmitting ? (
            <>
              <div className="animate-spin h-5 w-5 border-b-2 border-white mr-2"></div>
              Enviando...
            </>
          ) : (
            <>
              <Send className="h-5 w-5 mr-2" />
              Enviar Avaliação
            </>
          )}
        </Button>
      </div>

      {/* INFO */}
      <Card className="mt-6 border-border bg-linear-to-r from-purple-500/10 to-pink-500/10">
        <CardContent className="space-y-4 p-4">
          <h4 className="font-medium text-purple-400 flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Como funciona a avaliação:
          </h4>

          <div className="space-y-2 text-sm text-muted-foreground">
            <div>Use o slider ou clique nos números</div>
            <div>
              {scaleRange?.minLabel || "Discordo"} = {scaleRange?.min || 1} •{" "}
              {scaleRange?.maxLabel || "Concordo"} = {scaleRange?.max || 5}
            </div>
            <div>Avalie todas antes de enviar</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ScaleParticipant;
