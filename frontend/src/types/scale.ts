import type { BaseSlide, ViewMode } from "./slides";

export interface ScaleOption {
  id: string;
  text: string;
  value: number;
  color?: string;
}

export interface ScaleResponse {
  id: string;
  userId?: string;
  participantId?: string;
  optionId: string;
  value: number;
  createdAt: string;
  optionText?: string;
  participantName?: string;
}

export interface ScaleSlide extends BaseSlide {
  type: "SCALE";
  options: ScaleOption[];
  responses: ScaleResponse[];
  settings: {
    showAverage: boolean;
    showDistribution: boolean;
    maxOptions: number;
    scaleRange: {
      min: number;
      max: number;
      minLabel: string;
      maxLabel: string;
    };
  };
}

export interface ScaleQuestionProps {
  slide: ScaleSlide;
  onVote?: (optionId: string, value: number) => void;
  mode: ViewMode
}
