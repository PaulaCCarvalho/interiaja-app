import { MultipleChoiceResponse } from "./responses";
import type { BaseSlide } from "./slides";

export type ChartViewType = "bars" | "donut" | "pie" | "dots";

export interface MultipleChoiceOption {
  id: string;
  text: string;
  votes: number;
  color?: string;
  isCorrect?: boolean;
}

/**
 * Slide de múltipla escolha
 */
export interface MultipleChoiceSlide extends BaseSlide {
  type: "MULTIPLE_CHOICE";
  options: MultipleChoiceOption[];
  settings: MultipleChoiceSettings;
  responses?: MultipleChoiceResponse[];
}

export interface MultipleChoiceSettings {
  maxVotes: number;
  showResults: boolean;
  randomizeOptions: boolean;
  layout: ChartViewType;
  showAsPercentage: boolean;
  allowMultipleSelections?: boolean;
  selectionsPerParticipant?: number;
}

export interface MultipleChoiceQuestionProps {
  slide: MultipleChoiceSlide;
  viewType: ChartViewType;
  showPercentage: boolean;
}
