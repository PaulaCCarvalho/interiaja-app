import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";

import type { ChartOption, SurveyData } from "../types/charts";
import type { MultipleChoiceSlide } from "../types/multipleChoice";
import { useSession } from "../contexts/session/useSession";
import { ViewMode } from "../types/slides";

export const useMultipleChoice = (slide: MultipleChoiceSlide, mode: ViewMode) => {
  const {
    currentSlideId,
    currentSlideStats,
    getLastResponseForSlide,
    getResponseCountForSlide,
    getSlideStats,
  } = useSession();

  const [isAnimating, setIsAnimating] = useState(false);
  const [forceUpdate, setForceUpdate] = useState(0);
  const [userVotesCount, setUserVotesCount] = useState(0);

  const slideStats = useMemo(() => {
    if (mode === ViewMode.EDITOR) {
      return null;
    }

    return getSlideStats(slide.id) || currentSlideStats;
  }, [slide.id, getSlideStats, currentSlideStats, mode]);

  const lastResponse = mode === ViewMode.EDITOR ? null : getLastResponseForSlide(slide.id);
  const responseCount = mode === ViewMode.EDITOR ? 0 : getResponseCountForSlide(slide.id);

  useEffect(() => {
    if (lastResponse) {
      setUserVotesCount((prev) => prev + 1);
      setIsAnimating(true);
      
      const timer = setTimeout(() => setIsAnimating(false), 1500);
      return () => clearTimeout(timer);
    }
  }, [lastResponse, slide.id]);

  const randomizedOptions = useMemo(() => {
    if (mode !== ViewMode.PARTICIPANT_MODE || !slide.settings.randomizeOptions) {
      return slide.options;
    }

    const options = [...slide.options];
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }
    return options;
  }, [slide.options, slide.settings.randomizeOptions, mode]);

  const surveyData: SurveyData = useMemo(() => {    
    const baseOptions = randomizedOptions;

    if (mode === ViewMode.EDITOR) {
      
      const staticOptions: ChartOption[] = baseOptions.map((option: any) => ({
        id: option.id,
        text: option.text || "",
        votes: 0,
        color: option.color || "#cccccc",
        isCorrect: option.isCorrect,
      }));

      return {
        question: slide.question || "",
        options: staticOptions,
        totalVotes: 0,
      };
    }

    if (slideStats?.options) {      
      const optionsWithVotes: ChartOption[] = baseOptions.map((option: any) => {
        const statsOption = slideStats.options?.find(
          (o: any) => o.id === option.id
        );

        const votes = statsOption?.votes ?? option.votes ?? 0;

        return {
          id: option.id,
          text: option.text || "",
          votes: votes,
          color: statsOption?.color || option.color || "#cccccc",
          isCorrect:
            statsOption?.isCorrect !== undefined
              ? statsOption.isCorrect
              : option.isCorrect,
        };
      });

      return {
        question: slide.question || "",
        options: optionsWithVotes,
        totalVotes: slideStats.totalResponses || 0,
      };
    }
    
    const staticOptions: ChartOption[] = baseOptions.map((option: any) => ({
      id: option.id,
      text: option.text || "",
      votes: option.votes || 0,
      color: option.color || "#cccccc",
      isCorrect: option.isCorrect,
    }));

    const totalVotes = staticOptions.reduce(
      (sum: number, opt: ChartOption) => sum + (opt.votes || 0),
      0
    );

    return {
      question: slide.question || "",
      options: staticOptions,
      totalVotes,
    };
  }, [randomizedOptions, slideStats, slide.question, mode]);

  const maxCount = Math.max(
    ...surveyData.options.map((o: ChartOption) => o.votes),
    1
  );

  const canVoteAgain = userVotesCount < slide.settings.maxVotes;

  useEffect(() => {
    if (responseCount > 0 && (!slideStats || slideStats.totalResponses < responseCount)) {
      setForceUpdate((prev) => prev + 1);
    }
  }, [slide.id, responseCount, slideStats, surveyData.totalVotes]);

  return {
    surveyData,
    maxCount,
    isAnimating,
    responseCount,
    lastResponse,
    lastStats: slideStats,
    isCurrentSlide: currentSlideId === slide.id,
    forceUpdate,
    userVotesCount,
    canVoteAgain,
    randomizedOptions,
    
    debugInfo: () => ({
      slideId: slide.id,
      isCurrentSlide: currentSlideId === slide.id,
      responseCount,
      totalVotes: surveyData.totalVotes,
      hasStats: !!slideStats,
      statsTotalResponses: slideStats?.totalResponses,
      options: surveyData.options.map(opt => ({ id: opt.id, votes: opt.votes })),
    }),
  };
};