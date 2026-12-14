import type { CHART_CONFIG } from "../components/app/questions/types/multipleChoice/chartRenderers/chartConfig";
import type { ViewMode } from "./slides";

export interface ChartConfig {
  maxOptions: number;
  warningThreshold: number;
  containerClass: string;
  chartType: string;
}

export interface ChartRendererProps {
  viewType: keyof typeof CHART_CONFIG;
  surveyData: SurveyData;
  maxCount: number;
  isAnimating: boolean;
  selectedOption: string | null;
  showPercentage: boolean;
  mode: ViewMode;
}

export interface SurveyData {
  question: string;
  options: ChartOption[];
  totalVotes: number;
}

export interface ChartOption {
  id: string;
  text: string;
  votes: number;
  color: string;
  isCorrect?: boolean;
}
