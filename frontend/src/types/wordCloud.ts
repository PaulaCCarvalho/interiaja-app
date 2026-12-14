import type { BaseSlide } from "./slides";

/**
 * Interface para submissão de palavras na nuvem
 */
export interface WordSubmission {
  id: string;
  text: string;
  count: number;
  fontSize?: number;
  color?: string;
  createdAt?: string;
}

/**
 * Slide de nuvem de palavras
 */
export interface WordCloudSlide extends BaseSlide {
  type: "WORD_CLOUD";
  sessionId?: string;
  submissions: WordSubmission[];
  settings: {
    /** Limite de palavras que podem ser enviadas (0 = ilimitado) */
    maxSubmissions: number;
    /** Limite de palavras para mostrar na visualização (0 = todas) */
    maxDisplayWords: number;
    /** Linguagem padrão para processamento */
    language: string;
    /** Rotação das palavras (graus ou 'random') */
    rotation?: number | "random";
    /** Tipo de espiral para layout */
    spiral?: SpiralLayout;
    /** Range de tamanhos de fonte [mín, máx] */
    fontSizes?: [number, number];
    /** Paleta de cores disponíveis */
    colors?: string[];
    /** Permitir duplicatas com case diferente */
    caseSensitive?: boolean;
    /* Controla se mostra os resultados da sessão */
    showResults?: boolean;
  };
}

export type SpiralLayout = typeof SpiralLayout[keyof typeof SpiralLayout];

export const SpiralLayout = {
  ARCHIMEDEAN: "archimedean",
  RETANGULAR: "rectangular",
} as const;

export interface Word {
  text: string;
  value: number;
  fontSize?: number;
  color?: string;
  isPhrase?: boolean;
  wordLength?: number;
}

export interface DisplayWord {
  text: string;
  value: number;
  fontSize: number;
  color: string;
  isPhrase?: boolean;
  wordLength?: number;
}
