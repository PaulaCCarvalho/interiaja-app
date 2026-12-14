import React, { memo, useMemo, useEffect, useRef, useState } from "react";
import WordCloud from "react-d3-cloud";
import {
  SpiralLayout,
  type DisplayWord,
  type Word,
  type WordCloudSlide,
} from "../../../../../types/wordCloud";
import { getWordCloudSettings } from "../../../../../utils/wordcloud";
import { CHART_COLORS } from "@/types/textBox";

interface WordCloudVisualizationProps {
  displayData: DisplayWord[];
  width: number;
  height: number;
  fontSizeMapper: (word: { value: number }) => number;
  rotateWord: (word: Word) => number;
  slide: WordCloudSlide;
  onWordClick?: (word: Word) => void;
  onWordMouseOver?: (
    event: React.MouseEvent<SVGElement | HTMLDivElement>,
  ) => void;
}

const calculateDynamicPadding = (word: Word): number => {
  if (word.isPhrase) {
    if (word.wordLength && word.wordLength > 30) return 15;
    if (word.wordLength && word.wordLength > 20) return 12;
    if (word.wordLength && word.wordLength > 10) return 10;
    return 8;
  }
  return 5;
};

export const WordCloudVisualization: React.FC<WordCloudVisualizationProps> =
  memo(
    ({
      displayData,
      width,
      height,
      fontSizeMapper,
      rotateWord,
      slide,
      onWordClick,
      onWordMouseOver,
    }) => {
      const settings = getWordCloudSettings(slide);

      const cloudDataKey = useMemo(
        () =>
          displayData
            .map(
              (w) =>
                `${w.text}:${w.value}:${w.color ?? ""}:${w.isPhrase ? 1 : 0}`,
            )
            .join("|"),
        [displayData],
      );

      const cloudData: Word[] = useMemo(
        () =>
          displayData.map((word) => ({
            ...word,
            text: word.text,
            value: word.value,
            fontSize: word.fontSize,
            color: word.color,
            isPhrase: word.isPhrase,
            wordLength: word.wordLength,
          })),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [cloudDataKey],
      );

      const containsPhrases = cloudData.some((word) => word.isPhrase);
      const layoutSpiral = containsPhrases
        ? SpiralLayout.RETANGULAR
        : settings.spiral;

      const customRotate = (word: Word): number => {
        if (word.isPhrase) return 0;
        return rotateWord(word);
      };

      const adjustedFontSizeMapper = (word: Word): number => {
        const baseSize = fontSizeMapper({ value: word.value });

        if (word.wordLength && word.wordLength > 10) {
          if (word.wordLength > 40) return baseSize * 0.4;
          if (word.wordLength > 30) return baseSize * 0.6;
          if (word.wordLength > 20) return baseSize * 0.7;
          return baseSize * 0.8;
        }

        return baseSize;
      };
      const containerRef = useRef<HTMLDivElement | null>(null);
      const rafRef = useRef<number | null>(null);
      const retryRef = useRef<number | null>(null);

      const [scale, setScale] = useState(1);
      const [measured, setMeasured] = useState(false);

      useEffect(() => {
        const el = containerRef.current;
        if (!el) return;

        const apply = (rect: DOMRect): boolean => {
          if (rect.width < 20 || rect.height < 20) return false;
          const s = Math.min(rect.width / width, rect.height / height);
          if (!Number.isFinite(s) || s <= 0) return false;
          setScale(s);
          setMeasured(true);
          return true;
        };

        const scheduleMeasure = () => {
          if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
          rafRef.current = requestAnimationFrame(() => {
            const rect = el.getBoundingClientRect();
            if (!apply(rect)) {
              // se ainda 0x0 (layout não calculado), tenta de novo
              let attempts = 0;
              const retry = () => {
                if (attempts++ > 8) return;
                const r = el.getBoundingClientRect();
                if (!apply(r)) {
                  retryRef.current = window.setTimeout(retry, 80);
                }
              };
              retryRef.current = window.setTimeout(retry, 80);
            }
          });
        };

        scheduleMeasure();

        let ro: ResizeObserver | null = null;
        if (typeof ResizeObserver !== "undefined") {
          ro = new ResizeObserver(scheduleMeasure);
          ro.observe(el);
        }

        return () => {
          if (ro) ro.disconnect();
          if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
          if (retryRef.current !== null) clearTimeout(retryRef.current);
        };
      }, [width, height]);

      return (
        <div
          ref={containerRef}
          className="relative w-full h-full min-h-0 min-w-0 overflow-hidden flex items-center justify-center"
        >
          <div
            style={{
              width,
              height,
              transform: `scale(${scale})`,
              transformOrigin: "center center",
              opacity: measured ? 1 : 0,
              transition: "opacity 150ms ease-out",
            }}
          >
            <WordCloud
              data={cloudData}
              width={width}
              height={height}
              font={'"Inter", "Segoe UI", sans-serif'}
              fontSize={adjustedFontSizeMapper}
              rotate={customRotate}
              padding={calculateDynamicPadding}
              random={() => 0.5}
              spiral={layoutSpiral}
              onWordClick={onWordClick}
              onWordMouseOver={onWordMouseOver}
              fill={(word: Word) =>
                word.color || CHART_COLORS[word.value % CHART_COLORS.length]
              }
              fontStyle="normal"
              fontWeight={600}
            />
          </div>
        </div>
      );
    },
  );

WordCloudVisualization.displayName = "WordCloudVisualization";