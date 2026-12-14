/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, useMemo } from "react";
import type { WordCloudSlide } from "../types/wordCloud";
import { getWordCloudSettings, prepareDisplayData } from "../utils/wordcloud";
import { useSession } from "../contexts/session/useSession";

export const useWordCloud = (slide: WordCloudSlide) => {
  const {
    currentSlideId,
    currentSlideStats,
    getLastResponseForSlide,
    getResponseCountForSlide,
    getRecentResponsesForSlide,
    isSessionActive,
    getWordCloudStats,
  } = useSession();

  const [isAnimating, setIsAnimating] = useState(false);
  const [lastUpdateKey, setLastUpdateKey] = useState<string>("");

  const settings = useMemo(() => getWordCloudSettings(slide), [slide]);

  const wordCloudStats = getWordCloudStats?.(slide.id);
  const genericStats = currentSlideStats;

  const slideStats = wordCloudStats || genericStats;

  const lastResponse = getLastResponseForSlide(slide.id);
  const responseCount = getResponseCountForSlide(slide.id);
  const recentResponses = getRecentResponsesForSlide(slide.id);

  const rawWords = useMemo(() => {

    let words: Array<{ text: string; count: number }> = [];

    const wordCloudSubmissions = wordCloudStats?.submissions;
    if (wordCloudSubmissions && wordCloudSubmissions.length > 0) {
      words = wordCloudSubmissions.map((sub) => ({
        text: sub.text || "",
        count: sub.count || 1,
      }));
    } else if (
      genericStats?.submissions &&
      Array.isArray(genericStats.submissions) &&
      genericStats.submissions.length > 0
    ) {
      words = genericStats.submissions.map((sub: any) => ({
        text: sub.text || "",
        count: sub.count || 1,
      }));
    } else if (recentResponses.length > 0) {
      const wordMap = new Map<string, number>();
      recentResponses.forEach((response: any) => {
        const text = response.response?.text?.trim();
        if (text) {
          wordMap.set(text, (wordMap.get(text) || 0) + 1);
        }
      });
      words = Array.from(wordMap.entries()).map(([text, count]) => ({
        text,
        count,
      }));
    } else if (!isSessionActive && slide.submissions?.length > 0) {
      words = slide.submissions.map((sub) => ({
        text: sub.text || "",
        count: sub.count || 1,
      }));
    }

    return words;
  }, [wordCloudStats, genericStats, recentResponses, slide.submissions]);

  const displayData = useMemo(() => {
    return prepareDisplayData(rawWords, settings);
  }, [rawWords, settings]);

  useEffect(() => {
    if (lastResponse && isSessionActive && currentSlideId === slide.id) {
      const newKey = `${slide.id}-${responseCount}-${lastResponse.timestamp}`;

      if (newKey !== lastUpdateKey) {
        setIsAnimating(true);
        setLastUpdateKey(newKey);

        const timer = setTimeout(() => setIsAnimating(false), 1000);
        return () => clearTimeout(timer);
      }
    }
  }, [
    lastResponse,
    isSessionActive,
    currentSlideId,
    slide.id,
    responseCount,
    lastUpdateKey,
  ]);

  const submissions = useMemo(() => {
    if (wordCloudStats?.submissions) {
      return wordCloudStats.submissions;
    }

    if (genericStats?.submissions && Array.isArray(genericStats.submissions)) {
      return genericStats.submissions;
    }

    if (!isSessionActive && slide.submissions) {
      return slide.submissions;
    }

    return [];
  }, [wordCloudStats, genericStats, isSessionActive, slide.submissions]);

  const wordStats = useMemo(() => {
    if (!slideStats) return null;

    const totalWords = displayData.reduce((sum, word) => sum + word.value, 0);
    const uniqueWords = displayData.length;

    return {
      totalWords,
      uniqueWords,
      totalSubmissions: totalWords,
      totalParticipants: responseCount,
      lastSubmission: lastResponse?.timestamp,
    };
  }, [slideStats, displayData, responseCount, lastResponse]);

  return {
    displayData,
    isAnimating,
    responseCount,
    lastResponse,
    lastStats: slideStats,
    isCurrentSlide: currentSlideId === slide.id,
    isSessionActive,
    totalWords: displayData.length,
    wordStats,
    wordCloudStats,
    submissions,
    settings,
  };
};