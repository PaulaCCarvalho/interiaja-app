import { DEFAULT_SLIDE_SETTINGS } from "../types/slides";
import type { DisplayWord, WordCloudSlide } from "../types/wordCloud";

export const calculateFontSize = (
  count: number,
  minSize = 32,
  maxSize = 120
): number => {
  const baseSize = Math.log2(count + 1) * 15 + minSize;
  return Math.min(baseSize, maxSize);
};

export const getConsistentColor = (
  text: string,
  colors: string[] = DEFAULT_SLIDE_SETTINGS.wordCloud.colors
): string => {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = text.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % colors.length;
  return colors[index];
};

export const getWordCloudSettings = (slide: WordCloudSlide) => {
  return {
    ...DEFAULT_SLIDE_SETTINGS.wordCloud,
    ...slide.settings,
    fontSizes:
      slide.settings?.fontSizes || DEFAULT_SLIDE_SETTINGS.wordCloud.fontSizes,
  };
};

export const prepareDisplayData = (
  words: Array<{ text: string; count: number }>,
  settings: ReturnType<typeof getWordCloudSettings>
): DisplayWord[] => {
  const [minSize, maxSize] = settings.fontSizes;

  const sorted = [...words].sort((a, b) => b.count - a.count);

  const limited =
    settings.maxDisplayWords > 0
      ? sorted.slice(0, settings.maxDisplayWords)
      : sorted;

  return limited.map((word) => {
    const isPhrase = word.text.includes(" ");

    let fontSize = calculateFontSize(word.count, minSize, maxSize);

    if (isPhrase) {
      const length = word.text.length;
      if (length > 30) fontSize *= 0.6;
      else if (length > 20) fontSize *= 0.7;
      else if (length > 10) fontSize *= 0.8;
      else fontSize *= 0.9;
    }

    fontSize = Math.max(fontSize, minSize);

    return {
      text: word.text,
      value: word.count,
      fontSize,
      color: getConsistentColor(word.text, settings.colors),
      isPhrase,
      wordLength: word.text.length,
    };
  });
};
