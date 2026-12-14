import type { MultipleChoiceSlide } from "./multipleChoice";
import type { SlideType } from "./slides";
import type { WordCloudSlide } from "./wordCloud";

export interface BaseSidebarProps {
  onUpdateSlide: (updatedSlide: SlideType) => void;
}

export interface MultipleChoiceSidebarProps {
  slide: MultipleChoiceSlide;
  onUpdateSlide: (slide: MultipleChoiceSlide) => void;
  viewType: "bars" | "donut" | "pie" | "dots";
  setViewType: (viewType: "bars" | "donut" | "pie" | "dots") => void;
  showPercentage: boolean;
  setShowPercentage: (show: boolean) => void;
  onAddOption: (text: string, color?: string) => void;
}

export interface WordCloudSidebarProps extends BaseSidebarProps {
  slide: WordCloudSlide;
}

export interface WordCloudSidebarProps extends BaseSidebarProps {
  slide: WordCloudSlide;
  maxWords?: number;
  setMaxWords?: (max: number) => void;
}
