import React, { useState, useEffect, useMemo, useRef } from "react";
import type { MultipleChoiceSlide } from "../../../../types/multipleChoice";
import {
  Field,
  FieldContent,
  FieldGroup,
  FieldSet,
  FieldTitle,
} from "../../../ui/field";
import { RadioGroup, RadioGroupItem } from "../../../ui/radio-group";
import { Checkbox } from "../../../ui/checkbox";
import { Button } from "../../../ui/button";
import { useMultipleChoice } from "../../../../hooks/useMultipleChoice";
import {
  AlertCircle,
  CheckCircle,
  CheckCircle2,
  Circle,
  Send,
  RefreshCw,
  ChevronRight,
} from "lucide-react";
import { ViewMode } from "../../../../types/slides";
import { SuccessCard } from "@/components/commons/SuccessCard";
import { useSlideTimer } from "@/hooks/useSlideTimer";

interface MultipleChoiceParticipantProps {
  slide: MultipleChoiceSlide;
  onVote: (optionId: string | string[], responseTime?: number) => void;
  showPercentage: boolean;
  participantCount?: number;
  isCurrentSlide?: boolean;
}

const MultipleChoiceParticipant: React.FC<MultipleChoiceParticipantProps> = ({
  slide,
  onVote,
  participantCount,
  isCurrentSlide = true,
}) => {
  const [selectedOption, setSelectedOption] = useState<string>("");
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [showCorrectFeedback, setShowCorrectFeedback] = useState(false);
  const [showIncorrectFeedback, setShowIncorrectFeedback] = useState(false);
  const [showProceedButton, setShowProceedButton] = useState(false);
  const [showSuccessScreen, setShowSuccessScreen] = useState(false);
  
  const attemptCountRef = useRef(0);
  const [attemptCount, setAttemptCount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { randomizedOptions } = useMultipleChoice(
    slide,
    ViewMode.PARTICIPANT_MODE,
  );

  const { recordResponseTime } = useSlideTimer({
    slideId: slide.id,
    isCurrentSlide,
  });

  const options = randomizedOptions;
  const isMultipleSelection = slide.settings?.allowMultipleSelections || false;
  const maxSelections = slide.settings?.selectionsPerParticipant || 2;
  const hasReachedLimit = selectedOptions.length >= maxSelections;
  const maxVotes = slide.settings?.maxVotes || 1;
  const showResultsImmediately = slide.settings?.showResults === true;
  const hasCorrectAnswers = options.some((option) => option.isCorrect);
  
  const remainingAttempts = maxVotes - attemptCount;
  const canVoteAgain = remainingAttempts > 0;
  const shouldShowVoteAgain = hasSubmitted && canVoteAgain && maxVotes > 1 && !showSuccessScreen;

  const isAnswerCorrect = useMemo(() => {
    if (!hasSubmitted || !hasCorrectAnswers) return false;

    if (isMultipleSelection) {
      const selectedCorrect = selectedOptions.filter(
        (id) => options.find((opt) => opt.id === id)?.isCorrect,
      );
      const allCorrect = options
        .filter((opt) => opt.isCorrect)
        .map((opt) => opt.id);
      return (
        selectedCorrect.length === allCorrect.length &&
        selectedOptions.length === allCorrect.length
      );
    } else {
      return (
        options.find((opt) => opt.id === selectedOption)?.isCorrect || false
      );
    }
  }, [
    hasSubmitted,
    selectedOption,
    selectedOptions,
    options,
    isMultipleSelection,
    hasCorrectAnswers,
  ]);

  useEffect(() => {
    setSelectedOption("");
    setSelectedOptions([]);
    setHasSubmitted(false);
    setShowResults(false);
    setShowCorrectFeedback(false);
    setShowIncorrectFeedback(false);
    setShowProceedButton(false);
    setShowSuccessScreen(false);
    setIsSubmitting(false);
    attemptCountRef.current = 0;
    setAttemptCount(0);
  }, [slide.id]);

  useEffect(() => {    
    if (!hasSubmitted || isSubmitting) return;

    if (hasCorrectAnswers && showResultsImmediately) {
      setShowResults(true);
      setShowCorrectFeedback(isAnswerCorrect);
      setShowIncorrectFeedback(!isAnswerCorrect);

      const timer = setTimeout(() => {
        setShowProceedButton(true);
      }, 1000);
      return () => clearTimeout(timer);
    } 
    else {
      if (!showSuccessScreen) {
        const timer = setTimeout(() => {
          setShowSuccessScreen(true);
        }, 500);
        return () => clearTimeout(timer);
      }
    }
  }, [hasSubmitted, isSubmitting, showResultsImmediately, hasCorrectAnswers, isAnswerCorrect, slide.settings.showResults]);

  const handleSingleSelection = (optionId: string) => {
    if (!hasSubmitted && !isSubmitting) {
      setSelectedOption(optionId);
    }
  };

  const handleMultipleSelection = (optionId: string, checked: boolean) => {
    if (hasSubmitted || isSubmitting) return;
    
    if (checked) {
      if (selectedOptions.length < maxSelections) {
        setSelectedOptions([...selectedOptions, optionId]);
      }
    } else {
      setSelectedOptions(selectedOptions.filter((id) => id !== optionId));
    }
  };

  const handleSubmit = () => {
    if (!canVoteAgain) {
      return;
    }

    setIsSubmitting(true);

    const responseTime = recordResponseTime();
    
    // Incrementa o contador de tentativas
    const newAttemptCount = attemptCountRef.current + 1;
    attemptCountRef.current = newAttemptCount;
    setAttemptCount(newAttemptCount);
        
    if (isMultipleSelection) {
      if (selectedOptions.length > 0) {
        onVote(selectedOptions, responseTime);
        setHasSubmitted(true);
      }
    } else {
      if (selectedOption) {
        onVote(selectedOption, responseTime);
        setHasSubmitted(true);
      }
    }
    
    setTimeout(() => {
      setIsSubmitting(false);
    }, 100);
  };

  const handleProceed = () => {
    setShowSuccessScreen(true);
  };

  const handleVoteAgain = () => {
    if (!canVoteAgain) {
      return;
    }

    setSelectedOption("");
    setSelectedOptions([]);
    setHasSubmitted(false);
    setShowResults(false);
    setShowCorrectFeedback(false);
    setShowIncorrectFeedback(false);
    setShowProceedButton(false);
    setShowSuccessScreen(false);
    setIsSubmitting(false);
  };

  const shouldShowOptionResult = (optionId: string): boolean => {
    if (!showResults) return false;
    if (!hasCorrectAnswers) return false;

    const option = options.find((opt) => opt.id === optionId);
    return option?.isCorrect === true;
  };

  if (showSuccessScreen && !canVoteAgain) {
    const selectedAnswer = isMultipleSelection
      ? selectedOptions
          .map((id) => options.find((opt) => opt.id === id)?.text)
          .filter(Boolean)
          .join(", ")
      : options.find((opt) => opt.id === selectedOption)?.text;

    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <SuccessCard
          isVisible={true}
          variant="wordcloud"
          message="Todas as respostas enviadas!"
          subtitle={`Você usou ${attemptCount} de ${maxVotes} tentativas`}
          submittedValue={selectedAnswer}
          participantCount={participantCount}
          showWaitingMessage={true}
        />
      </div>
    );
  }

  if (showSuccessScreen && canVoteAgain) {
    const selectedAnswer = isMultipleSelection
      ? selectedOptions
          .map((id) => options.find((opt) => opt.id === id)?.text)
          .filter(Boolean)
          .join(", ")
      : options.find((opt) => opt.id === selectedOption)?.text;

    return (
      <div className="w-full max-w-2xl mx-auto px-4">
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 border-2 border-purple-200 rounded-2xl p-8 text-center w-full shadow-lg">
            <div className="bg-white rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4 shadow-md">
              <CheckCircle2 className="h-12 w-12 text-purple-500" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Resposta Enviada! 🎉
            </h2>
            <p className="text-gray-600 mb-4">
              Sua resposta:{" "}
              <span className="font-semibold text-purple-700 bg-purple-50 px-3 py-1 rounded-full">
                {selectedAnswer}
              </span>
            </p>
            
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <p className="text-blue-800 font-medium">
                Tentativa {attemptCount} de {maxVotes}
              </p>
              <p className="text-blue-600 text-sm mt-1">
                Você ainda tem {remainingAttempts} tentativa(s) restante(s)
              </p>
            </div>
            
            <Button
              onClick={handleVoteAgain}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white py-6 text-lg shadow-md hover:shadow-lg transition-all transform hover:scale-[1.02]"
              size="lg"
            >
              <RefreshCw className="h-5 w-5 mr-2" />
              Responder Novamente
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (options.length === 0) {
    return (
      <div className="w-full max-w-2xl mx-auto text-center py-12">
        <div className="p-6 bg-purple-50 border border-purple-200 rounded-xl">
          <AlertCircle className="h-12 w-12 text-purple-400 mx-auto mb-3" />
          <div className="text-gray-700 text-lg mb-2 font-medium">
            Nenhuma opção disponível
          </div>
          <p className="text-gray-500 text-sm">
            Aguarde o apresentador configurar as opções deste slide.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto px-4">
      <div className="text-xl font-semibold text-gray-900 mb-3 text-center">
        {slide.question || "Selecione uma opção:"}
      </div>

      <div className="p-4 sm:p-6">
        <FieldGroup>
          <FieldSet>
            <div className="mb-5 gap-4">
              {isMultipleSelection && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-purple-100 rounded-full text-purple-700 text-sm mx-2">
                  <span className="font-medium">✓</span>
                  Selecione até {maxSelections} opção(ões)
                </div>
              )}

              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-100 rounded-full text-blue-700 text-sm mx-2">
                {maxVotes > 1 ? (
                  <>Tentativa {attemptCount + 1} de {maxVotes} • {remainingAttempts} restante(s)</>
                ) : (
                  <>Resposta única</>
                )}
              </div>
            </div>

            {/* Opções de resposta */}
            {!isMultipleSelection ? (
              <RadioGroup
                value={selectedOption}
                onValueChange={handleSingleSelection}
                className="space-y-3"
                disabled={hasSubmitted || isSubmitting}
              >
                {options.map((option) => {
                  const isSelected = selectedOption === option.id;
                  const showAsCorrect = shouldShowOptionResult(option.id);

                  return (
                    <label
                      key={option.id}
                      htmlFor={`radio-${option.id}`}
                      className={`block cursor-pointer ${
                        hasSubmitted || isSubmitting ? "cursor-not-allowed" : ""
                      }`}
                    >
                      <div
                        className={`p-4 border-2 rounded-xl transition-all duration-300 ${
                          hasSubmitted || isSubmitting ? "opacity-60" : ""
                        } ${
                          isSelected && !showAsCorrect
                            ? "border-purple-500 bg-purple-50 ring-2 ring-purple-200"
                            : showAsCorrect
                              ? "border-green-500 bg-green-50"
                              : "border-gray-200 hover:border-purple-300 hover:bg-purple-50/30"
                        }`}
                      >
                        <Field orientation="horizontal" className="w-full">
                          <FieldContent className="flex-1">
                            <FieldTitle className="text-gray-900 font-medium">
                              {option.text}
                            </FieldTitle>
                            {showAsCorrect && (
                              <span className="ml-2 text-md text-center text-green-600 font-medium">
                                ✓ Resposta Correta
                              </span>
                            )}
                          </FieldContent>
                          <RadioGroupItem
                            value={option.id}
                            id={`radio-${option.id}`}
                            disabled={hasSubmitted || isSubmitting}
                            className="border-purple-400 text-purple-600"
                          />
                        </Field>
                      </div>
                    </label>
                  );
                })}
              </RadioGroup>
            ) : (
              <div className="space-y-3">
                {options.map((option) => {
                  const isSelected = selectedOptions.includes(option.id);
                  const isDisabled =
                    (hasReachedLimit && !isSelected) || hasSubmitted || isSubmitting;
                  const showAsCorrect = shouldShowOptionResult(option.id);

                  return (
                    <label
                      key={option.id}
                      htmlFor={`checkbox-${option.id}`}
                      className={`block ${
                        isDisabled ? "cursor-not-allowed" : "cursor-pointer"
                      }`}
                    >
                      <div
                        className={`p-4 border-2 rounded-xl transition-all duration-300 ${
                          isSelected
                            ? "border-purple-500 bg-purple-50 ring-2 ring-purple-200"
                            : isDisabled
                              ? "border-gray-200 opacity-50"
                              : showAsCorrect
                                ? "border-green-500 bg-green-50"
                                : "border-gray-200 hover:border-purple-300 hover:bg-purple-50/30"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="text-gray-900 font-medium">
                              {option.text}
                            </div>
                            {showAsCorrect && (
                              <div className="text-xs text-green-600 font-medium mt-1">
                                ✓ Resposta Correta
                              </div>
                            )}
                          </div>
                          <Checkbox
                            id={`checkbox-${option.id}`}
                            checked={isSelected}
                            onCheckedChange={(checked) =>
                              handleMultipleSelection(
                                option.id,
                                checked as boolean,
                              )
                            }
                            disabled={isDisabled}
                            className="border-purple-400 text-purple-600"
                          />
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}

            <div className="flex flex-col items-center mt-8 space-y-4">
              {!hasSubmitted ? (
                <div className="w-full">
                  {/* Status da seleção */}
                  <div className="text-center mb-4">
                    <div
                      className={`
                        inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm
                        ${
                          (isMultipleSelection && selectedOptions.length > 0) ||
                          selectedOption
                            ? "bg-purple-100 text-purple-700"
                            : "bg-gray-100 text-gray-600"
                        }
                      `}
                    >
                      {isMultipleSelection ? (
                        selectedOptions.length > 0 ? (
                          <>
                            <CheckCircle className="h-4 w-4" />
                            <span>
                              {selectedOptions.length} de {maxSelections}{" "}
                              opção(ões) selecionada(s)
                            </span>
                          </>
                        ) : (
                          <>
                            <Circle className="h-4 w-4" />
                            <span>
                              Selecione até {maxSelections} opção(ões)
                            </span>
                          </>
                        )
                      ) : selectedOption ? (
                        <>
                          <CheckCircle className="h-4 w-4" />
                          <span>Opção selecionada</span>
                        </>
                      ) : (
                        <>
                          <Circle className="h-4 w-4" />
                          <span>Escolha uma opção</span>
                        </>
                      )}
                    </div>
                  </div>

                  <Button
                    onClick={handleSubmit}
                    disabled={
                      !canVoteAgain ||
                      isSubmitting ||
                      (isMultipleSelection
                        ? selectedOptions.length === 0
                        : !selectedOption)
                    }
                    className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white py-3 text-base shadow-md hover:shadow-lg transition-all transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
                    size="lg"
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
                        Enviando...
                      </>
                    ) : (
                      <>
                        <Send className="h-5 w-5 mr-2" />
                        {maxVotes > 1 
                          ? `Enviar Resposta (${attemptCount + 1}ª tentativa)`
                          : "Enviar Resposta"
                        }
                      </>
                    )}
                  </Button>
                  
                  {!canVoteAgain && attemptCount >= maxVotes && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mt-3">
                      <p className="text-amber-700 text-sm text-center">
                        Você já usou todas as {maxVotes} tentativas disponíveis
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="w-full text-center space-y-4">
                  {showResults && hasCorrectAnswers ? (
                    <>
                      <div
                        className={`inline-flex items-center gap-2 px-4 py-3 rounded-lg ${
                          isAnswerCorrect
                            ? "bg-green-50 border border-green-200 text-green-700"
                            : "bg-purple-50 border border-purple-200 text-purple-700"
                        }`}
                      >
                        {isAnswerCorrect ? (
                          <>
                            <CheckCircle2 className="h-5 w-5" />
                            <span className="text-sm font-medium">
                              Parabéns! Você acertou! 🎉
                            </span>
                          </>
                        ) : (
                          <>
                            <AlertCircle className="h-5 w-5" />
                            <span className="text-sm font-medium">
                              Não acertou dessa vez, mas continue praticando! 💪
                            </span>
                          </>
                        )}
                      </div>

                      {showProceedButton && (
                        <Button
                          onClick={handleProceed}
                          className="w-full bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white py-3 text-base shadow-md hover:shadow-lg transition-all transform hover:scale-[1.02]"
                          size="lg"
                        >
                          <ChevronRight className="h-5 w-5 mr-2" />
                          {canVoteAgain ? "Ver Resultado" : "Prosseguir"}
                        </Button>
                      )}
                    </>
                  ) : (
                    <div className="inline-flex items-center gap-2 px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-700">
                      <CheckCircle className="h-5 w-5" />
                      <span className="text-sm font-medium">
                        Resposta enviada! Aguarde...
                      </span>
                    </div>
                  )}

                  {shouldShowVoteAgain && (
                    <Button
                      onClick={handleVoteAgain}
                      variant="outline"
                      className="border-purple-300 text-purple-600 hover:bg-purple-50 hover:text-purple-700 w-full py-3 text-base"
                      size="lg"
                    >
                      <RefreshCw className="h-5 w-5 mr-2" />
                      Responder Novamente ({remainingAttempts} tentativa(s) restante(s))
                    </Button>
                  )}
                </div>
              )}
            </div>
          </FieldSet>
        </FieldGroup>
      </div>
    </div>
  );
};

export default MultipleChoiceParticipant;