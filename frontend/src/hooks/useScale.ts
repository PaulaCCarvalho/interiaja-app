import { useState, useMemo } from "react";
import type { ScaleSlide } from "../types/scale";
import { useSession } from "../contexts/session/useSession";
import { ViewMode } from "@/types/slides";

interface UseScaleProps {
  slide: ScaleSlide;
  isParticipant?: boolean;
  onVote?: (optionId: string, value: number) => Promise<void> | void;
  mode?: ViewMode;
}

interface ScaleResponseData {
  id: string;
  optionId: string;
  value: number;
  optionText?: string;
  participantId?: string;
  participantName?: string;
  createdAt?: string;
}

interface ScaleOptionStat {
  id: string;
  text: string;
  average: number;
  distribution: Record<number, number>;
  totalResponses: number;
}

interface ScaleStatistics {
  slideId: string;
  slideType: string;
  totalResponses: number;
  options: ScaleOptionStat[];
  scaleResponses: ScaleResponseData[];
}

export const useScale = ({
  slide,
  isParticipant = false,
  onVote,
  mode,
}: UseScaleProps) => {
  const sessionContext = useSession();
  
  const getSlideStats = sessionContext?.getSlideStats;
  const getRecentResponsesForSlide = sessionContext?.getRecentResponsesForSlide;
  const currentSlideId = sessionContext?.currentSlideId;
  const getResponseCountForSlide = sessionContext?.getResponseCountForSlide;
  const getAllResponsesForSlide = sessionContext?.getAllResponsesForSlide;
  const isSessionActive = sessionContext?.isSessionActive;

  const isEditor = mode === ViewMode.EDITOR;

  const [selectedValues, setSelectedValues] = useState<Record<string, number>>(
    {},
  );
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const allResponses = useMemo(() => {
    if (!getAllResponsesForSlide) return [];
    return getAllResponsesForSlide(slide.id) || [];
  }, [getAllResponsesForSlide, slide.id]);

  const slideStats = getSlideStats?.(slide.id);
  const recentResponses = getRecentResponsesForSlide?.(slide.id) || [];
  const responseCount = getResponseCountForSlide?.(slide.id) || 0;

  const scaleResponses = useMemo((): ScaleResponseData[] => {
    if (isParticipant || isEditor) return [];

    if (slideStats?.scaleResponses?.length) {
      return slideStats.scaleResponses;
    }

    if (allResponses.length > 0) {
      return allResponses
        .filter((r) => r.slideId === slide.id && r.type === "SCALE")
        .map((r) => {
          const data = r.response as {
            optionId?: string;
            value?: number;
          };
          return {
            id: r.id || `resp-${Date.now()}`,
            optionId: data?.optionId || "",
            value: data?.value || 0,
            participantId: r.participantId,
            participantName: r.participantName || "Participante",
            createdAt: r.timestamp || new Date().toISOString(),
          };
        });
    }

    if (recentResponses.length > 0) {
      return recentResponses
        .filter((r) => r.slideId === slide.id && r.type === "SCALE")
        .map((r) => {
          const data = r.response as {
            optionId?: string;
            value?: number;
          };
          return {
            id: r.id || `resp-${Date.now()}`,
            optionId: data?.optionId || "",
            value: data?.value || 0,
            participantId: r.participantId,
            participantName: r.participantName || "Participante",
            createdAt: r.timestamp || new Date().toISOString(),
          };
        });
    }

    if (!isSessionActive && slide?.responses?.length) {
      return slide.responses.map((r) => ({
        id: r.id || `resp-${Date.now()}`,
        optionId: r.optionId || "",
        value: r.value || 0,
        participantId: r.participantId || r.userId || "unknown",
        participantName: "Participante",
        createdAt: r.createdAt || new Date().toISOString(),
      }));
    }

    return [];
  }, [
    isParticipant,
    isEditor,
    isSessionActive,
    slideStats,
    allResponses,
    recentResponses,
    slide?.responses,
    slide.id,
  ]);

  const statistics = useMemo((): ScaleStatistics => {
    if (!slide) {
      return {
        slideId: "",
        slideType: "SCALE",
        totalResponses: 0,
        options: [],
        scaleResponses: [],
      };
    }

    if (isEditor) {
      return {
        slideId: slide.id,
        slideType: "SCALE",
        totalResponses: 0,
        options: (slide.options || []).map((option) => {
          const distribution: Record<number, number> = {};
          const min = slide?.settings?.scaleRange?.min || 1;
          const max = slide?.settings?.scaleRange?.max || 5;

          for (let i = min; i <= max; i++) {
            distribution[i] = 0;
          }

          return {
            id: option.id || `opt-${Date.now()}`,
            text: option.text || "Opção",
            average: 0,
            distribution,
            totalResponses: 0,
          };
        }),
        scaleResponses: [],
      };
    }

    const optionStats: Record<string, ScaleOptionStat> = {};

    (slide.options || []).forEach((option) => {
      const optionResponses = scaleResponses.filter(
        (r) => r.optionId === option.id,
      );

      const values = optionResponses.map((r) => r.value);

      const distribution: Record<number, number> = {};
      const min = slide?.settings?.scaleRange?.min || 1;
      const max = slide?.settings?.scaleRange?.max || 5;
      for (let i = min; i <= max; i++) {
        distribution[i] = 0;
      }

      values.forEach((v) => {
        if (v !== undefined && v !== null) {
          distribution[v] = (distribution[v] || 0) + 1;
        }
      });

      optionStats[option.id] = {
        id: option.id,
        text: option.text || "Opção",
        average:
          values.length > 0
            ? values.reduce((a, b) => a + b, 0) / values.length
            : 0,
        distribution,
        totalResponses: values.length,
      };
    });

    return {
      slideId: slide.id,
      slideType: "SCALE",
      totalResponses: responseCount || scaleResponses.length || 0,
      options: Object.values(optionStats),
      scaleResponses,
    };
  }, [slide, scaleResponses, responseCount, isEditor]);

  const optionAverages = useMemo(() => {
    const averages: Record<string, number> = {};

    (slide?.options || []).forEach((option) => {
      if (isEditor) {
        averages[option.id] = 0;
        return;
      }

      const optionResponses = scaleResponses.filter(
        (r) => r.optionId === option.id,
      );

      if (optionResponses.length > 0) {
        const sum = optionResponses.reduce((acc, r) => acc + (r.value || 0), 0);
        averages[option.id] = sum / optionResponses.length;
      } else {
        averages[option.id] = 0;
      }
    });

    return averages;
  }, [slide?.options, scaleResponses, isEditor]);

  const allOptionsEvaluated = useMemo(() => {
    if (!isParticipant) return false;
    const totalOptions = (slide?.options || []).length;
    const answeredCount = Object.keys(selectedValues).length;
    return answeredCount === totalOptions;
  }, [isParticipant, slide?.options?.length, selectedValues]);

  return {
    statistics,
    scaleResponses,
    totalResponses: responseCount || scaleResponses.length || 0,
    optionAverages,

    selectedValues,
    hasSubmitted,
    isSubmitting,
    showSuccess,
    allOptionsEvaluated,

    handleValueSelect: (optionId: string, value: number) => {
      if (!isParticipant || hasSubmitted) return;
      setSelectedValues((prev) => ({ ...prev, [optionId]: value }));
    },

    handleSubmit: async () => {
      if (!isParticipant || hasSubmitted || isSubmitting) return;

      setIsSubmitting(true);

      for (const [optionId, value] of Object.entries(selectedValues)) {
        if (onVote) {
          await onVote(optionId, value);
        }
      }

      setHasSubmitted(true);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
      setIsSubmitting(false);
    },

    isParticipant,
    isCurrentSlide: currentSlideId === slide?.id,
    options: slide?.options || [],
    scaleRange: slide?.settings?.scaleRange || {
      min: 1,
      max: 5,
      minLabel: "Discordo fortemente",
      maxLabel: "Concordo fortemente",
    },
  };
};