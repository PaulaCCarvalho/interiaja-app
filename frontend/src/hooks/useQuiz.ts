/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import type { QuizSlide, QuizSubmission } from "../types/quiz";
import { useSession } from "../contexts/session/useSession";
import { useQuizRequests } from "./useQuizRequests";
import { websocketService } from "../services/websocketService";

interface UseQuizProps {
  slide: QuizSlide;
  isParticipant?: boolean;
  onQuestionSubmit?: (
    question: string,
    responseTime?: number,
    tempId?: string,
  ) => Promise<void> | void;
  sessionId?: string;
  onMarkAnswered?: (questionId: string) => void;
}

export const useQuiz = ({
  slide,
  isParticipant = false,
  onQuestionSubmit,
  sessionId,
  onMarkAnswered,
}: UseQuizProps) => {
  const [questions, setQuestions] = useState<QuizSubmission[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [questionInput, setQuestionInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  // Refs
  const questionsRef = useRef<QuizSubmission[]>([]);
  const isMountedRef = useRef(true);
  const hasRequestedInitialQuestionsRef = useRef(false);
  const lastProcessedResponseId = useRef<string>("");
  const lastSessionIdRef = useRef<string | undefined>(undefined);
  const responseStartTimeRef = useRef<number | null>(null);
  // Mapa de IDs temporários para IDs reais
  const tempIdToRealIdMap = useRef<Map<string, string>>(new Map());
  // Set para evitar processamento duplicado de respostas
  const processedResponseIds = useRef<Set<string>>(new Set());

  // Hooks customizados
  const {
    getAllQuizQuestions: requestQuizQuestions,
    cleanup: cleanupQuizRequests,
  } = useQuizRequests();

  // Contexto
  const {
    currentSlideId,
    addQuizQuestion,
    markQuestionAnswered: markQuestionAnsweredContext,
    getQuizQuestions,
    session,
    getLastResponseForSlide,
  } = useSession();

  const slideId = slide.id;
  const isCurrentSlide = currentSlideId === slideId;

  // Session ID
  const currentSessionId = useMemo(() => {
    if (sessionId) return sessionId;
    if (session?.id) return session.id;

    const storedSessionId = localStorage.getItem("sessionId");
    if (storedSessionId) return storedSessionId;

    return undefined;
  }, [sessionId, session?.id]);

  // Timer para respostas
  useEffect(() => {
    if (isParticipant && isCurrentSlide) {
      responseStartTimeRef.current = Date.now();
    } else {
      responseStartTimeRef.current = null;
    }
  }, [isParticipant, isCurrentSlide, slideId]);

  useEffect(() => {
    if (lastSessionIdRef.current !== currentSessionId) {
      setQuestions([]);
      questionsRef.current = [];
      setCurrentQuestionIndex(0);
      hasRequestedInitialQuestionsRef.current = false;
      lastProcessedResponseId.current = "";
      tempIdToRealIdMap.current.clear();
      processedResponseIds.current.clear();

      lastSessionIdRef.current = currentSessionId;
    }
  }, [currentSessionId]);

  useEffect(() => {
    if (!currentSessionId) {
      setQuestions([]);
      questionsRef.current = [];
      setCurrentQuestionIndex(0);
      hasRequestedInitialQuestionsRef.current = false;
      lastProcessedResponseId.current = "";
      tempIdToRealIdMap.current.clear();
      processedResponseIds.current.clear();
    }
  }, [currentSessionId]);

  const settings = slide.settings || {};
  const maxLength = 500;
  const minLength = 10;
  const isRequired = false;
  const allowMultipleSubmissions = settings.allowMultipleQuestions !== false;
  const description = slide.question || "";
  const instructions =
    "Envie sua pergunta ao professor. Ela será exibida em tempo real.";

  const characterCount = questionInput.length;
  const isOverLimit = characterCount > maxLength * 0.9;
  const isNearLimit = characterCount > maxLength * 0.75;
  const isMinLengthMet = characterCount >= minLength;

  const updateQuestions = useCallback((newQuestions: QuizSubmission[]) => {
    const uniqueQuestions = newQuestions.filter(
      (q, index, self) => index === self.findIndex((t) => t.id === q.id),
    );
    const sorted = uniqueQuestions.sort(
      (a, b) => (a.position || 999) - (b.position || 999),
    );
    setQuestions(sorted);
    questionsRef.current = sorted;
  }, []);

  useEffect(() => {
    if (!currentSessionId || !isParticipant) return;

    const handleQuizQuestionSaved = (data: {
      tempId: string;
      realId: string;
      question: string;
      position: number;
      isDuplicate?: boolean;
    }) => {
      if (data.isDuplicate) {
        tempIdToRealIdMap.current.set(data.tempId, data.realId);

        setQuestions((prev) => {
          const updated = prev.map((q) => {
            if (q.id === data.tempId) {
              return { ...q, id: data.realId };
            }
            return q;
          });
          return updated;
        });
        return;
      }

      tempIdToRealIdMap.current.set(data.tempId, data.realId);

      const existingQuestion = questionsRef.current.find(
        (q) => q.id === data.realId,
      );
      if (existingQuestion) {
        return;
      }

      setQuestions((prev) => {
        const tempQuestionIndex = prev.findIndex((q) => q.id === data.tempId);
        if (tempQuestionIndex !== -1) {
          const updated = [...prev];
          updated[tempQuestionIndex] = {
            ...updated[tempQuestionIndex],
            id: data.realId,
          };
          return updated;
        }
        const newQuestion: QuizSubmission = {
          sessionId: currentSessionId,
          id: data.realId,
          question: data.question,
          participantId: localStorage.getItem("participantId") || "unknown",
          participantName:
            localStorage.getItem("participantName") || "Participante",
          createdAt: new Date().toISOString(),
          position: data.position,
          isAnswered: false,
        };
        return [...prev, newQuestion];
      });
    };

    websocketService.on("quiz_question_saved", handleQuizQuestionSaved);

    return () => {
      websocketService.off("quiz_question_saved", handleQuizQuestionSaved);
    };
  }, [currentSessionId, isParticipant]);

  useEffect(() => {
    if (!currentSessionId || isParticipant) return;

    const handleAllQuestions = (data: { questions: any[]; stats?: any }) => {
      const newQuestions: QuizSubmission[] = data.questions.map((q, index) => ({
        sessionId: currentSessionId!,
        id: q.id,
        question: q.text || q.question || "",
        participantId: q.participantId || "unknown",
        participantName: q.participantName || "Participante",
        createdAt: q.createdAt || new Date().toISOString(),
        position: q.position || index + 1,
        isAnswered: q.isAnswered || false,
        answeredAt: q.answeredAt,
      }));

      updateQuestions(newQuestions);
    };

    websocketService.on("all_quiz_questions", handleAllQuestions);

    return () => {
      websocketService.off("all_quiz_questions", handleAllQuestions);
    };
  }, [currentSessionId, isParticipant, updateQuestions]);

  useEffect(() => {
    if (!currentSessionId || isParticipant) return;

    const handleQuizQuestionAnswered = (data: any) => {
      if (data.sessionId !== currentSessionId) return;
      if (data.slideId !== slideId) return;

      setQuestions((prev) => {
        const updated = prev.map((q) => {
          if (q.id === data.questionId) {
            return {
              ...q,
              isAnswered: true,
              answeredAt: data.answeredAt || new Date().toISOString(),
            };
          }
          return q;
        });

        return updated;
      });
    };

    websocketService.on("quiz_question_answered", handleQuizQuestionAnswered);

    return () => {
      websocketService.off(
        "quiz_question_answered",
        handleQuizQuestionAnswered,
      );
    };
  }, [currentSessionId, isParticipant, slideId]);

  useEffect(() => {
    if (!currentSessionId || isParticipant) return;

    const handleNewStudentResponse = (data: any) => {
      if (data.sessionId !== currentSessionId) {
        return;
      }

      if (processedResponseIds.current.has(data.responseId)) {
        return;
      }

      const questionText = data.response?.text || data.response?.question || "";

      if (!questionText) return;

      processedResponseIds.current.add(data.responseId);

      const exists = questionsRef.current.some((q) => q.id === data.responseId);
      if (!exists) {
        const newQuestion = {
          sessionId: currentSessionId,
          id: data.responseId,
          question: questionText,
          participantId: data.participantId,
          participantName: data.participantName || "Participante",
          createdAt: data.timestamp || new Date().toISOString(),
          position: questionsRef.current.length + 1,
          isAnswered: false,
        };

        updateQuestions([...questionsRef.current, newQuestion]);

        if (addQuizQuestion) addQuizQuestion(slideId, newQuestion);
      }
    };

    websocketService.on("new_student_response", handleNewStudentResponse);

    return () => {
      websocketService.off("new_student_response", handleNewStudentResponse);
    };
  }, [
    currentSessionId,
    isParticipant,
    addQuizQuestion,
    slideId,
    updateQuestions,
  ]);

  useEffect(() => {
    if (!isCurrentSlide || !currentSessionId || isParticipant) return;

    requestQuizQuestions(currentSessionId, slideId, true);
    hasRequestedInitialQuestionsRef.current = true;
  }, [
    currentSessionId,
    slideId,
    isCurrentSlide,
    isParticipant,
    requestQuizQuestions,
  ]);

  useEffect(() => {
    if (!isCurrentSlide || !currentSessionId) return;

    if (questionsRef.current.length > 0) return;

    const slideQuestions =
      slide.submissions
        ?.filter((sub) => sub.sessionId === currentSessionId)
        .map((sub, index) => ({
          sessionId: currentSessionId,
          id: sub.id || `q-${Date.now()}-${Math.random()}`,
          question: sub.text || sub.question || "",
          participantId: sub.participantId || "unknown",
          participantName: sub.participantName || "Participante",
          createdAt: sub.createdAt || new Date().toISOString(),
          position: sub.position || index + 1,
          isAnswered: sub.isAnswered || false,
          answeredAt: sub.answeredAt,
        })) || [];

    if (slideQuestions.length > 0) {
      updateQuestions(slideQuestions);
    }
  }, [
    slide.submissions,
    currentSessionId,
    slideId,
    isCurrentSlide,
    updateQuestions,
  ]);

  useEffect(() => {
    questionsRef.current = questions;
  }, [questions]);

  const unansweredQuestions = useMemo(
    () =>
      questions
        .filter((q) => !q.isAnswered)
        .sort((a, b) => (a.position || 999) - (b.position || 999)),
    [questions],
  );

  const answeredQuestions = useMemo(
    () =>
      questions
        .filter((q) => q.isAnswered)
        .sort(
          (a, b) =>
            new Date(b.answeredAt || b.createdAt).getTime() -
            new Date(a.answeredAt || a.createdAt).getTime(),
        ),
    [questions],
  );

  const totalQuestions = questions.length;
  const currentQuestion = unansweredQuestions[currentQuestionIndex] || null;
  const pendingQuestions = unansweredQuestions.length;
  const answeredQuestionsCount = answeredQuestions.length;

  useEffect(() => {
    if (isParticipant || !isCurrentSlide || !currentSessionId) return;

    const checkForNewResponses = () => {
      const lastResponse = getLastResponseForSlide(slideId);

      if (lastResponse && lastResponse.id !== lastProcessedResponseId.current) {
        if (lastResponse.sessionId !== currentSessionId) {
          return;
        }

        const questionText =
          lastResponse.type === "QUIZ"
            ? (lastResponse.response as any)?.text ||
              (lastResponse.response as any)?.question ||
              (typeof lastResponse.response === "string"
                ? lastResponse.response
                : "")
            : "";

        if (questionText) {
          const existingQuestion = questionsRef.current.find(
            (q) =>
              q.question === questionText &&
              q.participantId === lastResponse.participantId,
          );

          if (!existingQuestion) {
            const newQuestion: QuizSubmission = {
              sessionId: currentSessionId,
              id: lastResponse.id || `resp-${Date.now()}-${Math.random()}`,
              question: questionText,
              participantId: lastResponse.participantId,
              participantName: lastResponse.participantName || "Participante",
              createdAt: lastResponse.timestamp || new Date().toISOString(),
              position: questionsRef.current.length + 1,
              isAnswered: false,
            };

            updateQuestions([...questionsRef.current, newQuestion]);

            if (addQuizQuestion) {
              addQuizQuestion(slideId, newQuestion);
            }
          }

          lastProcessedResponseId.current = lastResponse.id;
        }
      }
    };

    const interval = setInterval(checkForNewResponses, 2000);
    checkForNewResponses();
    return () => clearInterval(interval);
  }, [
    slideId,
    currentSessionId,
    isCurrentSlide,
    isParticipant,
    addQuizQuestion,
    getLastResponseForSlide,
    updateQuestions,
  ]);

  useEffect(() => {
    if (isParticipant || !isCurrentSlide || !currentSessionId) return;

    const checkForAnsweredQuestions = () => {
      const contextQuestions = getQuizQuestions?.(slideId) || [];

      contextQuestions.forEach((contextQ) => {
        if (contextQ.isAnswered) {
          const existingQuestion = questionsRef.current.find(
            (q) => q.id === contextQ.id,
          );
          if (existingQuestion && !existingQuestion.isAnswered) {
            setQuestions((prev) =>
              prev.map((q) =>
                q.id === contextQ.id
                  ? {
                      ...q,
                      isAnswered: true,
                      answeredAt:
                        contextQ.answeredAt || new Date().toISOString(),
                    }
                  : q,
              ),
            );
            if (onMarkAnswered) onMarkAnswered(contextQ.id);
          }
        }
      });
    };

    const interval = setInterval(checkForAnsweredQuestions, 3000);
    checkForAnsweredQuestions();
    return () => clearInterval(interval);
  }, [
    slideId,
    currentSessionId,
    isCurrentSlide,
    isParticipant,
    getQuizQuestions,
    onMarkAnswered,
  ]);

  useEffect(() => {
    if (isParticipant && isCurrentSlide && allowMultipleSubmissions) {
      setHasSubmitted(false);
      setQuestionInput("");
    }
  }, [slideId, isCurrentSlide, isParticipant, allowMultipleSubmissions]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      hasRequestedInitialQuestionsRef.current = false;
      lastProcessedResponseId.current = "";
      lastSessionIdRef.current = undefined;
      tempIdToRealIdMap.current.clear();
      processedResponseIds.current.clear();
      cleanupQuizRequests();
    };
  }, [cleanupQuizRequests]);

  const handleSubmitQuestion = useCallback(async () => {
    const trimmedText = questionInput.trim();

    if (!trimmedText || isSubmitting || !currentSessionId) return;

    const tempId = `q-${Date.now()}-${Math.random()}-${performance.now()}`;

    const existingQuestion = questionsRef.current.find(
      (q) =>
        q.question === trimmedText &&
        q.participantId === localStorage.getItem("participantId"),
    );

    if (existingQuestion) {
      alert("Você já enviou esta pergunta. Aguarde a resposta do professor.");
      return;
    }

    try {
      setIsSubmitting(true);
      setShowSuccess(false);

      const responseTime = responseStartTimeRef.current
        ? Date.now() - responseStartTimeRef.current
        : undefined;

      const tempQuestion: QuizSubmission = {
        sessionId: currentSessionId,
        id: tempId,
        question: trimmedText,
        participantId: localStorage.getItem("participantId") || "temp",
        participantName:
          localStorage.getItem("participantName") || "Participante",
        createdAt: new Date().toISOString(),
        position: questionsRef.current.length + 1,
        isAnswered: false,
      };

      updateQuestions([...questionsRef.current, tempQuestion]);

      if (onQuestionSubmit) {
        await onQuestionSubmit(trimmedText, responseTime, tempId);
      }

      setQuestionInput("");
      setHasSubmitted(true);
      setShowSuccess(true);

      if (allowMultipleSubmissions) {
        responseStartTimeRef.current = Date.now();
      }

      setTimeout(() => {
        if (isMountedRef.current) {
          setShowSuccess(false);
          if (allowMultipleSubmissions) setHasSubmitted(false);
        }
      }, 3000);
    } catch (error) {
      console.error("Erro ao enviar pergunta:", error);
      setQuestions((prev) => prev.filter((q) => q.id !== tempId));
      alert("Erro ao enviar pergunta. Por favor, tente novamente.");
    } finally {
      if (isMountedRef.current) setIsSubmitting(false);
    }
  }, [
    questionInput,
    isSubmitting,
    currentSessionId,
    onQuestionSubmit,
    allowMultipleSubmissions,
    updateQuestions,
  ]);

  const handleMarkAnswered = useCallback(
    (questionId: string) => {
      if (currentSessionId && markQuestionAnsweredContext) {
        markQuestionAnsweredContext(slideId, questionId);
        if (onMarkAnswered) onMarkAnswered(questionId);
      }
    },
    [currentSessionId, markQuestionAnsweredContext, slideId, onMarkAnswered],
  );

  const handleNextQuestion = useCallback(() => {
    setCurrentQuestionIndex((prev) =>
      prev < unansweredQuestions.length - 1 ? prev + 1 : prev,
    );
  }, [unansweredQuestions.length]);

  const handlePreviousQuestion = useCallback(() => {
    setCurrentQuestionIndex((prev) => (prev > 0 ? prev - 1 : prev));
  }, []);

  const goToQuestion = useCallback(
    (index: number) => {
      if (index >= 0 && index < unansweredQuestions.length)
        setCurrentQuestionIndex(index);
    },
    [unansweredQuestions.length],
  );

  const handleResetForNewResponse = useCallback(() => {
    setQuestionInput("");
    setHasSubmitted(false);
    setShowSuccess(false);
    responseStartTimeRef.current = Date.now();
  }, []);

  const canSubmit =
    isParticipant &&
    questionInput.trim().length > 0 &&
    !isSubmitting &&
    (allowMultipleSubmissions || !hasSubmitted) &&
    isMinLengthMet;

  return {
    questionInput,
    setQuestionInput,
    isSubmitting,
    showSuccess,
    hasSubmitted,
    currentQuestion,
    currentQuestionIndex,
    isCurrentSlide,

    questions,
    unansweredQuestions,
    answeredQuestions,
    totalQuestions,
    pendingQuestions,
    answeredQuestionsCount,

    characterCount,
    maxLength,
    minLength,
    isRequired,
    allowMultipleSubmissions,
    description,
    instructions,
    isOverLimit,
    isNearLimit,
    isMinLengthMet,
    canSubmit,

    currentSessionId,

    handleMarkAnswered,
    handleNextQuestion,
    handlePreviousQuestion,
    goToQuestion,
    handleSubmitQuestion,
    handleResetForNewResponse,
  };
};
