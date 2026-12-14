import React, { useState, useEffect, useCallback } from "react";
import { Send, AlertCircle, Info } from "lucide-react";
import { Button } from "../../../ui/button";
import type { WordCloudSlide } from "../../../../types/wordCloud";
import { getWordCloudSettings } from "../../../../utils/wordcloud";
import { SuccessCard } from "@/components/commons/SuccessCard";
import { useSlideTimer } from "@/hooks/useSlideTimer";

interface WordCloudParticipantProps {
  slide: WordCloudSlide;
  onSubmit: (text: string, responseTime?: number) => void;
  participantCount?: number;
  isCurrentSlide?: boolean;
}

export const WordCloudParticipant: React.FC<WordCloudParticipantProps> = ({
  slide,
  onSubmit,
  participantCount,
  isCurrentSlide = true,
}) => {
  const [inputText, setInputText] = useState("");
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [characterCount, setCharacterCount] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const settings = getWordCloudSettings(slide);
  const maxLength = settings.maxSubmissions > 0 ? settings.maxSubmissions : 50;

  const { recordResponseTime } = useSlideTimer({
    slideId: slide.id,
    isCurrentSlide,
  });

  const handleSubmit = useCallback(() => {
    if (inputText.trim() && !hasSubmitted) {
      const responseTime = recordResponseTime();
      onSubmit(inputText.trim(), responseTime);
      setHasSubmitted(true);
      setIsAnimating(true);
      setTimeout(() => setIsAnimating(false), 2000);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputText, hasSubmitted, onSubmit]);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const value = e.target.value;
      if (maxLength > 0 && value.length > maxLength) {
        return;
      }
      setInputText(value);
      setCharacterCount(value.length);
    },
    [maxLength]
  );

  const handleKeyPress = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && inputText.trim() && !hasSubmitted) {
        handleSubmit();
      }
    },
    [inputText, hasSubmitted, handleSubmit]
  );

  useEffect(() => {
    setInputText("");
    setHasSubmitted(false);
    setCharacterCount(0);
    setIsAnimating(false);
  }, [slide.id]);

  const isOverLimit = maxLength > 0 && characterCount > maxLength * 0.9;
  const isNearLimit = maxLength > 0 && characterCount > maxLength * 0.75;

  if (hasSubmitted) {
    return (
      <SuccessCard
        isVisible={true}
        variant="wordcloud"
        message="Palavra Enviada!"
        subtitle="Sua palavra foi adicionada à nuvem"
        submittedValue={inputText}
        participantCount={participantCount}
        showWaitingMessage={true}
      />
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="text-lg font-semibold text-gray-900 mb-2 text-center">
        {slide.question || ""}
      </div>

      <div className="p-4 sm:p-6">
        <div className="space-y-6">
          <div className="space-y-3">
            <div
              className={`
                relative overflow-hidden rounded-lg border-2 
                ${
                  isOverLimit
                    ? "border-red-500"
                    : isNearLimit
                    ? "border-yellow-500"
                    : "border-gray-300"
                }
                ${isAnimating ? "animate-pulse" : ""}
                transition-all duration-300
                group hover:border-neutral-500/50
                ${inputText.trim() ? "ring-2 ring-neutral-500/20" : ""}
              `}
            >
              <textarea
                value={inputText}
                onChange={handleInputChange}
                onKeyDown={handleKeyPress}
                placeholder="Digite sua palavra ou expressão..."
                className={`
                  w-full px-4 py-4 text-base sm:text-lg bg-transparent 
                  placeholder:text-gray-400
                  resize-none focus:outline-none
                  transition-all duration-300
                  min-h-[100px] sm:min-h-[120px]
                `}
                maxLength={maxLength}
                rows={4}
              />

              <div className="px-4 pb-3 pt-2 border-t border-gray-100 bg-gray-50/50">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <span
                      className={`text-sm font-medium ${
                        isOverLimit
                          ? "text-red-600"
                          : isNearLimit
                          ? "text-yellow-600"
                          : "text-gray-700"
                      }`}
                    >
                      {characterCount}
                    </span>
                    <span className="text-sm text-gray-400">/</span>
                    <span className="text-sm text-gray-500">{maxLength}</span>
                  </div>

                  <div className="flex items-center space-x-2 flex-1 sm:max-w-[200px]">
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all duration-500 ease-out ${
                          isOverLimit
                            ? "bg-red-500"
                            : isNearLimit
                            ? "bg-yellow-500"
                            : "bg-purple-500"
                        }`}
                        style={{
                          width: `${(characterCount / maxLength) * 100}%`,
                        }}
                      />
                    </div>
                    <span
                      className={`text-xs font-medium ${
                        isOverLimit
                          ? "text-red-600"
                          : isNearLimit
                          ? "text-yellow-600"
                          : "text-gray-500"
                      }`}
                    >
                      {Math.round((characterCount / maxLength) * 100)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {isOverLimit && (
              <div className="mt-2 flex items-center justify-end text-red-600 text-sm">
                <AlertCircle className="h-4 w-4 mr-1" />
                <span>Limite de caracteres excedido!</span>
              </div>
            )}
          </div>

          <div className="flex flex-col items-center space-y-4">
            <Button
              onClick={handleSubmit}
              disabled={!inputText.trim()}
              size="lg"
              className="w-full bg-linear-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            >
              <Send className="h-5 w-5 mr-2" />
              <span>Enviar Palavra</span>
            </Button>

            {!inputText.trim() && (
              <div className="flex items-center justify-center p-3 bg-purple-50 border border-purple-200 rounded-lg text-purple-700 w-full">
                <Info className="h-4 w-4 mr-2" />
                <span className="text-xs sm:text-sm">
                  Digite uma palavra ou frase e clique em enviar para participar
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WordCloudParticipant;