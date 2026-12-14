import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import type { OpenEndedSlide, OpenEndedSubmission } from "../types/openEnded";
import { useSession } from "../contexts/session/useSession";

// Definindo interfaces para os tipos que não existem
interface SlideSettings {
  maxLength?: number;
  minLength?: number;
  required?: boolean;
  allowMultipleSubmissions?: boolean;
  description?: string;
  instructions?: string;
}

interface Response {
  id?: string;
  slideId?: string;
  text?: string;
  response?: {
    text?: string;
  };
  participantName?: string;
  participantId?: string;
  timestamp?: string;
  createdAt?: string;
}

interface SlideStats {
  totalResponses?: number;
  openEndedSubmissions?: OpenEndedSubmission[];
}

interface UseOpenEndedProps {
  slide: OpenEndedSlide & { settings?: SlideSettings };
  isParticipant?: boolean;
  onParticipantSubmit?: (text: string) => Promise<void> | void;
}

export const useOpenEnded = ({
  slide,
  isParticipant = false,
  onParticipantSubmit,
}: UseOpenEndedProps) => {
  const {
    getOpenEndedStats,
    getRecentResponsesForSlide,
    currentSlideId,
    getResponseCountForSlide,
    getAllResponsesForSlide,
    isSessionActive,
  } = useSession();

  const [inputText, setInputText] = useState("");
  const [characterCount, setCharacterCount] = useState(0);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Refs para controle de estado de inicialização
  const initializedRef = useRef(false);
  const slideIdRef = useRef(slide.id);

  const settings: SlideSettings = slide.settings || {};
  const maxLength = settings.maxLength || 500;
  const minLength = settings.minLength || 0;
  const isRequired = settings.required || false;
  const allowMultipleSubmissions = settings.allowMultipleSubmissions || false;

  const slideStats = getOpenEndedStats?.(slide.id) as SlideStats | undefined;
  const recentResponses = getRecentResponsesForSlide(slide.id) as Response[];
  const allResponses = (getAllResponsesForSlide?.(slide.id) || []) as Response[];
  const responseCount = getResponseCountForSlide?.(slide.id) || 0;

  const submissions = useMemo(() => {
    if (isParticipant) {
      return [];
    }
  
    let allSubmissions: Array<{
      id: string;
      text: string;
      participantName: string;
      participantId?: string;
      createdAt: string;
    }> = [];
  
    // Coleta de todas as fontes primeiro
    if (slideStats?.openEndedSubmissions && slideStats.openEndedSubmissions.length > 0) {
      allSubmissions = slideStats.openEndedSubmissions.map((sub: OpenEndedSubmission) => ({
        id: sub.id || `sub-${Date.now()}-${Math.random()}`,
        text: sub.text || "",
        participantName: sub.participantName || "Participante",
        participantId: sub.participantId,
        createdAt: sub.createdAt || new Date().toISOString(),
      }));
    }
  
    if (allResponses.length > 0) {
      const openEndedResponses = allResponses
        .filter(resp => resp.slideId === slide.id)
        .map((response: Response) => {
          let text = "";
          if (response.response?.text) {
            text = response.response.text;
          } else if (response.text) {
            text = response.text;
          } else if (typeof response.response === "string") {
            text = response.response;
          }
  
          return {
            id: response.id || `resp-${Date.now()}-${Math.random()}`,
            text: text,
            participantName: response.participantName || "Participante",
            participantId: response.participantId,
            createdAt: response.timestamp || new Date().toISOString(),
          };
        })
        .filter((sub) => sub.text.trim().length > 0);
  
      // Adiciona apenas se não houver duplicatas
      allSubmissions = [...allSubmissions, ...openEndedResponses];
    }
  
    if (recentResponses.length > 0 && allSubmissions.length === 0) {
      const recentOpenEnded = recentResponses
        .filter(resp => resp.slideId === slide.id)
        .map((response: Response) => {
          let text = "";
          if (response.response?.text) {
            text = response.response.text;
          } else if (response.text) {
            text = response.text;
          }
  
          return {
            id: response.id || `resp-${Date.now()}-${Math.random()}`,
            text: text,
            participantName: response.participantName || "Participante",
            participantId: response.participantId,
            createdAt: response.timestamp || new Date().toISOString(),
          };
        })
        .filter((sub) => sub.text.trim().length > 0);
  
      allSubmissions = [...allSubmissions, ...recentOpenEnded];
    }
  
    // Adiciona submissões do slide apenas se não houver outras fontes e não estivermos em uma sessão ativa.
    if (
      !isSessionActive &&
      allSubmissions.length === 0 &&
      slide.submissions &&
      slide.submissions.length > 0
    ) {
      allSubmissions = slide.submissions.map((sub: OpenEndedSubmission) => ({
        id: sub.id || `init-${Date.now()}-${Math.random()}`,
        text: sub.text || "",
        participantName: sub.participantName || "Participante",
        participantId: sub.participantId,
        createdAt: sub.createdAt || new Date().toISOString(),
      }));
    }
  
    // Remove duplicatas baseado no ID ou no texto + participante
    const uniqueSubmissions = allSubmissions.filter((submission, index, self) => {
      // Se tem ID, usa o ID para deduplicação
      if (submission.id) {
        return index === self.findIndex(s => s.id === submission.id);
      }
      // Se não tem ID, usa texto + participante
      return index === self.findIndex(
        s => s.text === submission.text && s.participantName === submission.participantName
      );
    });
  
    return uniqueSubmissions;
  }, [
    isParticipant,
    slide.submissions,
    slide.id,
    slideStats,
    allResponses,
    recentResponses,
    isSessionActive,
  ]);
  const totalResponses = useMemo(() => {
    if (isParticipant) {
      return 0;
    }

    if (responseCount > 0) {
      return responseCount;
    }

    if (slideStats?.totalResponses) {
      return slideStats.totalResponses;
    }

    return submissions.length;
  }, [isParticipant, responseCount, slideStats, submissions.length]);
  
  const initializeState = useCallback(() => {
    if (!isParticipant) return;

    setInputText("");
    setCharacterCount(0);
    setIsSubmitting(false);
    setShowSuccess(false);
    setHasSubmitted(false);

    initializedRef.current = true;
    slideIdRef.current = slide.id;
  }, [isParticipant, slide.id]);

  // Efeito para inicializar ou reinicializar o estado quando o slide muda
  useEffect(() => {
    if (isParticipant) {
      const shouldInitialize = !initializedRef.current || slideIdRef.current !== slide.id;
      if (shouldInitialize) {
        initializeState();
      }
    }
  }, [isParticipant, slide.id, initializeState]);

  // Efeito para "desinicializar" quando o slide não está mais ativo
  useEffect(() => {
    if (isParticipant && currentSlideId && currentSlideId !== slide.id) {
      initializedRef.current = false;
    }
  }, [currentSlideId, slide.id, isParticipant]);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      if (!isParticipant) return;

      const value = e.target.value;
      if (maxLength > 0 && value.length > maxLength) {
        return;
      }
      setInputText(value);
      setCharacterCount(value.length);
    },
    [isParticipant, maxLength]
  );

  const handleSubmit = useCallback(async () => {
    if (!allowMultipleSubmissions && hasSubmitted) {
      return;
    }

    try {
      setIsSubmitting(true);

      if (onParticipantSubmit) {
        await onParticipantSubmit(inputText.trim());
      }

      setHasSubmitted(true);
      setShowSuccess(true);

      if (allowMultipleSubmissions) {
        setInputText("");
        setCharacterCount(0);
      }

      setTimeout(() => {
        setShowSuccess(false);
      }, 3000);
    // eslint-disable-next-line no-useless-catch
    } catch (error) {
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  }, [
    allowMultipleSubmissions,
    hasSubmitted,
    inputText,
    onParticipantSubmit,
  ]);

  const handleKeyPress = useCallback(
    (e: React.KeyboardEvent) => {
      if (!isParticipant) return;

      if (
        e.key === "Enter" &&
        !e.shiftKey &&
        inputText.trim() &&
        !isSubmitting
      ) {
        e.preventDefault();
        handleSubmit();
      }
    },
    [isParticipant, inputText, isSubmitting, handleSubmit]
  );

  const isOverLimit = maxLength > 0 && characterCount > maxLength * 0.9;
  const isNearLimit = maxLength > 0 && characterCount > maxLength * 0.75;
  const isMinLengthMet = minLength ? characterCount >= minLength : true;
  const canSubmit =
    isParticipant &&
    inputText.trim().length > 0 &&
    isMinLengthMet &&
    !isSubmitting &&
    (allowMultipleSubmissions || !hasSubmitted);

  return {
    submissions,
    totalResponses,
    slideStats,
    recentResponses,

    inputText,
    characterCount,
    hasSubmitted,
    isSubmitting,
    showSuccess,

    maxLength,
    minLength,
    isRequired,
    allowMultipleSubmissions,
    description: settings.description || "",
    instructions: settings.instructions || "",

    isOverLimit,
    isNearLimit,
    isMinLengthMet,
    canSubmit,

    handleInputChange,
    handleSubmit,
    handleKeyPress,

    setInputText,
    setHasSubmitted,
    setShowSuccess,

    isParticipant,
    isCurrentSlide: currentSlideId === slide.id,
    responseCount,
  };
};