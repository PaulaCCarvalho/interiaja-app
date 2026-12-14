export interface FlashcardStats {
  totalViews: number;
  correctAnswers: number;
  wrongAnswers: number;
  reviewCount?: number;
  reviewBetterCount?: number;
  masteredCount?: number;
  lastViewed?: string | null;
  lastComprehensionLevel?: ComprehensionLevel | null;
  averageResponseTime?: number | null;
}

export const ComprehensionLevel = {
    REVIEW: "REVIEW",
    REVIEW_BETTER: "REVIEW_BETTER",
    MASTERED: "MASTERED"
}

export type ComprehensionLevel = typeof ComprehensionLevel[keyof typeof ComprehensionLevel]

export interface FlashcardWithStats {
  id: string;
  front: string;
  back: string;
  position?: number;
  stats?: FlashcardStats;
}
