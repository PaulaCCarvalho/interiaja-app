import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "motion/react";
import { toast } from "sonner";
import {
  isMultipleChoiceSlide,
  isWordCloudSlide,
  isScaleSlide,
  isRankingSlide,
  isFlashcardSlide,
  isQuizSlide,
  isOpenEndedSlide,
  type SlideType,
} from "../../../types/slides";
import { useWebSocket } from "../../../hooks/useWebSocket";
import { websocketService } from "../../../services/websocketService";
import {
  useParticipantSession,
  useCurrentSlide,
} from "../../../hooks/useSessionQueries";
import { JoinSessionForm } from "./JoinSessionForm";
import { ErrorState } from "./ErrorState";

import MultipleChoiceParticipant from "./multipleChoice/MultipleChoiceParticipant";
import { WordCloudParticipant } from "./wordCloud/WordCloudParticipant";
import QuizParticipant from "./quiz/QuizParticipant";
import FlashcardParticipant from "./flashcard/FlashcardParticipant";
import RankingParticipant from "./ranking/RankingParticipant";
import { ScaleParticipant } from "./scale/ScaleParticipant";
import { Card, CardContent } from "../../ui/card";
import { LoadingState } from "../../loading/LoadingState";
import OpenEndedParticipant from "./openEnded/OpenEndedParticipant";
import { Gamepad2 } from "lucide-react";
import { LogOut } from "lucide-react";
import { ParticipantLogo } from "../../logo/Logo";
import { SessionEndedDialog } from "./SessionEndedDialog";
import { AlertDialogCustom } from "@/components/dialog/AlertDialog";
import { Button } from "@/components/ui/button";

const HEARTBEAT_INTERVAL = 20000;
const SYNC_CHECK_INTERVAL = 10000;
const RECONNECT_DELAY = 200;
const ONLINE_RECONNECT_DELAY = 500;
const SYNC_REQUEST_DELAY = 500;
const SYNC_TIMEOUT_MS = 8000; // Timeout para sincronização

const STORAGE_KEYS = {
  SESSION_ID: "sessionId",
  SESSION_CODE: "sessionCode",
  PARTICIPANT_NAME: "participantName",
  PARTICIPANT_ID: "participantId",
  BROWSER_TOKEN: "browserToken",
} as const;

interface ParticipantData {
  id: string;
  name: string;
  joinedAt: string;
  sessionId: string;
}

interface SessionData {
  id: string;
  code: string;
  currentSlideId?: string;
  status?: string;
  presentation?: {
    id: string;
    title: string;
    slides?: SlideType[];
  };
}

interface RankingItem {
  id: string;
  position: number;
}

interface JoinSessionResponse {
  id?: string;
  participant?: {
    id?: string;
    joinedAt?: string;
    sessionId?: string;
  };
  sessionId?: string;
  joinedAt?: string;
}

interface DialogState {
  isOpen: boolean;
  title: string;
  message: string;
  onClose: () => void;
}

const generateBrowserToken = (name: string): string => {
  const baseName = name.trim().toLowerCase().replace(/\s+/g, "_");
  const timestamp = Date.now();
  const random1 = Math.random().toString(36).substring(2, 12);
  const random2 = Math.random().toString(36).substring(2, 8);
  const random3 = Math.random().toString(36).substring(2, 6);
  return `browser_${baseName}_${timestamp}_${random1}_${random2}_${random3}`;
};

const clearSessionStorage = (): void => {
  Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
};

export const ParticipantInterface: React.FC = () => {
  const { pinCode } = useParams<{ pinCode: string }>();

  const [participant, setParticipant] = useState<ParticipantData | null>(null);
  const [currentSlideId, setCurrentSlideId] = useState<string | undefined>();
  const [currentSlideData, setCurrentSlideData] = useState<SlideType | null>(null);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [connectionId] = useState(
    () =>
      `conn_${Date.now()}_${Math.random().toString(36).substring(2, 9)}_${Math.random().toString(36).substring(2, 5)}`,
  );
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [syncAttempts, setSyncAttempts] = useState(0);
  const [shouldShowJoinForm, setShouldShowJoinForm] = useState(false);

  const participantRef = useRef<ParticipantData | null>(null);
  const pinCodeRef = useRef<string | undefined>(pinCode);
  const connectionIdRef = useRef<string>(connectionId);
  const isReconnectingRef = useRef(false);
  const heartbeatIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const syncCheckIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const currentSlideIdRef = useRef<string | undefined>(currentSlideId);
  const lastSessionIdRef = useRef<string | undefined>(undefined);
  const navigate = useNavigate();

  useEffect(() => {
    participantRef.current = participant;
  }, [participant]);

  useEffect(() => {
    pinCodeRef.current = pinCode;
  }, [pinCode]);

  useEffect(() => {
    currentSlideIdRef.current = currentSlideId;
  }, [currentSlideId]);

  const {
    session,
    isLoadingSession,
    sessionError,
    joinSession,
    isJoining,
    isSessionActive,
    presentationTitle,
    participantCount,
    refetchSession,
  } = useParticipantSession(pinCode);

  const sessionData = session as SessionData | null;

  useEffect(() => {
    if (currentSlideId && sessionData?.presentation?.slides) {
      const foundSlide = sessionData.presentation.slides.find(
        (slide) => slide.id === currentSlideId
      );
      if (foundSlide) {
        setCurrentSlideData(foundSlide);
      }
    }
  }, [currentSlideId, sessionData?.presentation?.slides]);

  const requestManualSync = useCallback(() => {
    const currentParticipant = participantRef.current;
    const sessionId = localStorage.getItem(STORAGE_KEYS.SESSION_ID);

    if (!currentParticipant || !sessionId || !websocketService.isConnected()) {
      return false;
    }

    setIsSyncing(true);
    websocketService.emit("participant_sync_request", {
      sessionId: sessionId,
      participantId: currentParticipant.id,
    });

    return true;
  }, []);

  // Timeout para resetar isSyncing
  useEffect(() => {
    let syncTimeout: ReturnType<typeof setTimeout>;
    if (isSyncing) {
      syncTimeout = setTimeout(() => {
        setIsSyncing(false);
        // Também reseta o estado de reconexão como um failsafe
        setIsReconnecting(false);
        isReconnectingRef.current = false;
        toast.warning("A sincronização demorou muito, tentando novamente...", {
          duration: 3000,
          position: "top-center",
        });
      }, SYNC_TIMEOUT_MS);
    }
    return () => {
      if (syncTimeout) clearTimeout(syncTimeout);
    };
  }, [isSyncing]);
  useEffect(() => {
    const handleSyncCompleted = (data: { success: boolean; message: string }) => {
      setIsSyncing(false);
      // Ao completar a sincronização, a reconexão também está finalizada.
      setIsReconnecting(false);
      isReconnectingRef.current = false;
      if (data.success) {
        toast.success(data.message, { duration: 3000, position: "top-center" });
        setSyncAttempts(0);
      } else {
        toast.error(data.message, { duration: 4000, position: "top-center" });
        if (syncAttempts < 3) {
          setTimeout(() => {
            requestManualSync();
            setSyncAttempts(prev => prev + 1);
          }, 2000);
        }
      }
    };
    websocketService.on("sync_completed", handleSyncCompleted);
    return () => {
      websocketService.off("sync_completed", handleSyncCompleted);
    };
  }, [requestManualSync, syncAttempts]);
  const reconnectToSession = useCallback(() => {
    const currentParticipant = participantRef.current;
    const currentPinCode = pinCodeRef.current;

    if (!currentParticipant || !currentPinCode || isReconnectingRef.current) {
      return;
    }

    isReconnectingRef.current = true;
    setIsReconnecting(true);
    const browserToken = localStorage.getItem(STORAGE_KEYS.BROWSER_TOKEN);

    const doReconnect = () => {
      websocketService.studentJoinSession(
        currentPinCode,
        currentParticipant.name,
        browserToken || undefined,
        connectionIdRef.current,
      );
      setTimeout(() => {
        const syncRequested = requestManualSync();
        if (!syncRequested) {
          // Se a solicitação de sincronização não puder ser enviada, oculta o overlay.
          isReconnectingRef.current = false;
          setIsReconnecting(false);
          toast.error("Falha ao iniciar sincronização. Verifique sua conexão.", {
            duration: 4000,
            position: "top-center",
          });
        }
      }, SYNC_REQUEST_DELAY);
    };

    if (websocketService.isConnected()) {
      doReconnect();
    } else {
      websocketService.connect().then(doReconnect).catch((error) => {
        console.error("Erro ao reconectar participante:", error);
        isReconnectingRef.current = false;
        setIsReconnecting(false);
      });
    }

    setTimeout(() => refetchSession(), 1200);
  }, [refetchSession, requestManualSync, sessionData?.id]);

  const startHeartbeat = useCallback(() => {
    if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);

    heartbeatIntervalRef.current = setInterval(() => {
      const currentParticipant = participantRef.current;
      const sessionId = currentParticipant?.sessionId;

      if (sessionId && websocketService.isConnected() && currentSlideId) {
        websocketService.emit("participant_heartbeat", {
          sessionId: sessionId,
          participantId: currentParticipant.id,
          currentSlideId: currentSlideId,
          timestamp: new Date().toISOString(),
        });
      }
    }, HEARTBEAT_INTERVAL);
  }, [currentSlideId]);

  const startSyncCheck = useCallback(() => {
    if (syncCheckIntervalRef.current) clearInterval(syncCheckIntervalRef.current);

    syncCheckIntervalRef.current = setInterval(() => {
      const currentParticipant = participantRef.current;
      const sessionId = currentParticipant?.sessionId;

      if (sessionId && currentSlideId && websocketService.isConnected()) {
        websocketService.emit("check_participant_sync", {
          sessionId: sessionId,
          participantId: currentParticipant.id,
          currentSlideId: currentSlideId,
          timestamp: new Date().toISOString(),
        });
      }
    }, SYNC_CHECK_INTERVAL);
  }, [currentSlideId]);

  const stopHeartbeat = useCallback(() => {
    if (heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current);
      heartbeatIntervalRef.current = null;
    }
    if (syncCheckIntervalRef.current) {
      clearInterval(syncCheckIntervalRef.current);
      syncCheckIntervalRef.current = null;
    }
  }, []);

  const openDialog = useCallback((title: string, message: string, onClose: () => void) => {
    setDialog({ isOpen: true, title, message, onClose });
  }, []);

  const closeDialog = useCallback(() => {
    setDialog(null);
  }, []);

  const handleSlideChanged = useCallback((data: unknown) => {
    const slideData = data as {
      slide?: SlideType;
      slideId?: string | null;
      forceSync?: boolean;
      sessionId?: string;
      replay?: boolean;
    };

    if (slideData.slide && slideData.slide.id) {
      const incomingSlideId = slideData.slide.id;
      setIsSyncing(false);
      setIsReconnecting(false);
      isReconnectingRef.current = false;
      setCurrentSlideData(slideData.slide);
      setCurrentSlideId(incomingSlideId);
      currentSlideIdRef.current = incomingSlideId;
      return;
    }

    if (slideData.slideId !== undefined) {
      const incomingSlideId = slideData.slideId || undefined;
      setCurrentSlideId(incomingSlideId);
      currentSlideIdRef.current = incomingSlideId;

      if (incomingSlideId && sessionData?.presentation?.slides) {
        const matchingSlide = sessionData.presentation.slides.find((slide) => slide.id === incomingSlideId) || null;
        setCurrentSlideData(matchingSlide);
        // Se o slide não for encontrado nos dados atuais, é um sinal de que
        // os dados da sessão estão desatualizados. Forçamos uma busca.
        if (!matchingSlide) {
          refetchSession();
        }
      } else if (incomingSlideId) {
        // Se não tivermos os slides na sessão, também precisamos buscar.
        refetchSession();
      }
    }
  }, [sessionData?.presentation?.slides, refetchSession]);

  const { studentJoinSession, submitResponse, disconnect, connectionState } =
    useWebSocket({
      onSlideChanged: handleSlideChanged,
      onSessionEnded: () => {
        handleCleanExit(true);
        openDialog(
          "Sessão Encerrada",
          "Esta sessão foi encerrada pelo apresentador.",
          () => {
            closeDialog();
            navigate("/");
          }
        );
      },
      onConnect: () => {
        toast.success("Conectado!", { duration: 2000, position: "top-center" });
        startHeartbeat();
        startSyncCheck();
        setTimeout(() => requestManualSync(), SYNC_REQUEST_DELAY);
      },
      onDisconnect: () => {
        toast.warning("Conexão perdida", { duration: 3000, position: "top-center" });
        stopHeartbeat();
      },
      onError: (error) => {
        console.error("[FRONTEND] WebSocket erro:", error);
      },
    });

  useEffect(() => {
    if (sessionData?.id && sessionData.id !== lastSessionIdRef.current) {
      lastSessionIdRef.current = sessionData.id;
      setCurrentSlideId(undefined);
      setCurrentSlideData(null);
    }
  }, [sessionData?.id]);

  useEffect(() => {
    if (!sessionData?.id || !participant) {
      return;
    }

    const slides = sessionData.presentation?.slides;
    const firstSlideId = slides && slides.length > 0 ? slides[0]?.id : undefined;
    const serverSlideId = sessionData.currentSlideId || firstSlideId;

    if (!serverSlideId) {
      return;
    }

    if (currentSlideId && currentSlideData?.id) {
      return;
    }

    const matchingSlide = slides?.find((slide) => slide.id === serverSlideId) || null;
    setCurrentSlideId(serverSlideId);
    setCurrentSlideData(matchingSlide);
  }, [sessionData?.id, sessionData?.currentSlideId, sessionData?.presentation?.slides, participant, currentSlideId, currentSlideData?.id]);

  useEffect(() => {
    if (!participant || !pinCode || !sessionData?.id || !isSessionActive) {
      return;
    }

    const syncInterval = window.setInterval(() => {
      refetchSession().catch((error) => {
        console.error("Erro ao sincronizar slide do participante:", error);
      });
    }, 30000);

    return () => window.clearInterval(syncInterval);
  }, [participant, pinCode, sessionData?.id, isSessionActive, refetchSession]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && participantRef.current && pinCodeRef.current) {
        setTimeout(() => reconnectToSession(), RECONNECT_DELAY);
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [reconnectToSession]);

  useEffect(() => {
    const handleOnline = () => {
      if (participantRef.current && pinCodeRef.current) {
        toast.info("Conexão restaurada!", { duration: 2000, position: "top-center" });
        setTimeout(() => reconnectToSession(), ONLINE_RECONNECT_DELAY);
      }
    };
    const handleOffline = () => {
      toast.error("Sem conexão com a internet", { duration: 3000, position: "top-center" });
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [reconnectToSession]);

  useEffect(() => {
    if (participant) {
      startHeartbeat();
      startSyncCheck();
    } else {
      stopHeartbeat();
    }
    return () => stopHeartbeat();
  }, [participant, startHeartbeat, startSyncCheck, stopHeartbeat]);

  const handleCleanExit = useCallback((shouldNavigateHome = false) => {
    clearSessionStorage();
    setParticipant(null);
    setCurrentSlideId(undefined);
    setCurrentSlideData(null);
    setShouldShowJoinForm(true);
    stopHeartbeat();
    disconnect();
    if (shouldNavigateHome) navigate("/");
  }, [disconnect, stopHeartbeat, navigate]);

  const handleConfirmLeave = () => {
    setShowLeaveConfirm(false);
    handleCleanExit(true);
  };

  const handleJoinSession = useCallback(
    async (data: { name: string }) => {
      if (!sessionData || !pinCode) return;

      try {
        const browserToken = generateBrowserToken(data.name);

        const result = await joinSession({
          code: pinCode,
          data: {
            name: data.name,
            isAnonymous: false,
            browserToken,
            connectionId,
          },
        });

        let participantId: string | undefined;
        let sessionId: string | undefined;

        const joinResult = result as JoinSessionResponse;
        participantId = joinResult.id || joinResult.participant?.id;
        sessionId = sessionData.id || joinResult.sessionId || joinResult.participant?.sessionId;

        if (!participantId || !sessionId) {
          throw new Error("Não foi possível obter os dados do participante.");
        }

        localStorage.setItem(STORAGE_KEYS.SESSION_ID, sessionId);
        localStorage.setItem(STORAGE_KEYS.SESSION_CODE, pinCode);
        localStorage.setItem(STORAGE_KEYS.PARTICIPANT_NAME, data.name);
        localStorage.setItem(STORAGE_KEYS.PARTICIPANT_ID, participantId);
        localStorage.setItem(STORAGE_KEYS.BROWSER_TOKEN, browserToken);

        setShouldShowJoinForm(false);
        setParticipant({
          id: participantId,
          name: data.name,
          joinedAt: new Date().toISOString(),
          sessionId: sessionId,
        });

        if (!websocketService.isConnected()) {
          await websocketService.connect();
        }

        studentJoinSession(pinCode, data.name, browserToken, connectionId);

        setTimeout(() => {
          if (websocketService.isConnected()) {
            websocketService.emit("participant_sync_request", {
              sessionId: sessionData.id,
              participantId: participantId,
            });
          }
        }, SYNC_REQUEST_DELAY);

        const slides = sessionData.presentation?.slides;
        const firstSlideId = slides && slides.length > 0 ? slides[0]?.id : undefined;

        if (sessionData.currentSlideId) {
          setCurrentSlideId(sessionData.currentSlideId);
        } else if (firstSlideId) {
          setCurrentSlideId(firstSlideId);
        }

        toast.success(`Bem-vindo(a), ${data.name}!`, { duration: 3000, position: "top-center" });
      } catch (error: unknown) {
        console.error("Erro no joinSession:", error);
        const errorMessage = error instanceof Error ? error.message : "Erro ao entrar na sessão";
        toast.error(errorMessage, { duration: 5000, position: "top-center" });
        openDialog("Erro", errorMessage, closeDialog);
      }
    },
    [sessionData, pinCode, connectionId, joinSession, studentJoinSession, openDialog, closeDialog]
  );

  const handleVote = useCallback(
    (optionId: string | string[], responseTime?: number) => {
      if (!sessionData || !currentSlideData || !participant) return;
      submitResponse({
        sessionId: sessionData.id,
        slideId: currentSlideData.id,
        participantId: participant.id,
        participantName: participant.name,
        response: { optionId: Array.isArray(optionId) ? optionId : [optionId] },
        type: currentSlideData.type,
        responseTime,
      });
    },
    [sessionData, currentSlideData, participant, submitResponse],
  );

  const handleSubmission = useCallback(
    (slideId: string, text: string, type: string = "OPEN_ENDED", responseTime?: number) => {
      if (!sessionData?.id || !participant?.id) return;
      submitResponse({
        sessionId: sessionData.id,
        slideId,
        participantId: participant.id,
        participantName: participant.name,
        response: { text },
        type,
        responseTime,
      });
    },
    [sessionData, participant, submitResponse],
  );

  const handleScaleVote = useCallback(
    (optionId: string, value: number, responseTime?: number) => {
      if (!sessionData?.id || !currentSlideData?.id || !participant?.id) return;
      submitResponse({
        sessionId: sessionData.id,
        slideId: currentSlideData.id,
        participantId: participant.id,
        participantName: participant.name,
        response: { optionId, value },
        type: "SCALE",
        responseTime,
      });
    },
    [sessionData, currentSlideData, participant, submitResponse],
  );

  const handleRankingVote = useCallback(
    (slideId: string, rankings: Array<{ itemId: string; position: number }>, responseTime?: number) => {
      if (!sessionData?.id || !participant?.id) {
        return;
      }

      if (!rankings || rankings.length === 0) {
        console.error("[RANKING] Rankings vazio");
        return;
      }

      submitResponse({
        sessionId: sessionData.id,
        slideId: slideId,
        participantId: participant.id,
        participantName: participant.name,
        response: { rankings },
        type: "RANKING",
        responseTime,
      });
    },
    [sessionData, participant, submitResponse]
  );

  const renderSlideContent = () => {

    if (!currentSlideData) {
      return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="bg-white/90 backdrop-blur-sm border-2 border-purple-200 shadow-xl">
            <CardContent className="p-4 text-center">
              <Gamepad2 className="w-16 h-16 text-purple-400 mx-auto mb-6" />
              <p className="text-gray-500">
                {isReconnecting || isSyncing
                  ? "Atualizando conexão com o apresentador..."
                  : "O apresentador iniciará a sessão em breve."}
              </p>
              {isSyncing && (
                <div className="mt-4 flex items-center justify-center gap-2">
                  <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce delay-100" />
                  <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce delay-200" />
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      );
    }

    if (isMultipleChoiceSlide(currentSlideData)) {
      return <MultipleChoiceParticipant slide={currentSlideData} onVote={handleVote} showPercentage={false} isCurrentSlide={true} />;
    }
    if (isWordCloudSlide(currentSlideData)) {
      return <WordCloudParticipant slide={currentSlideData} onSubmit={(text, rt) => handleSubmission(currentSlideData.id, text, "WORD_CLOUD", rt)} isCurrentSlide={true} />;
    }
    if (isOpenEndedSlide(currentSlideData)) {
      return <OpenEndedParticipant slide={currentSlideData} onSubmit={(text, rt) => handleSubmission(currentSlideData.id, text, "OPEN_ENDED", rt)} isCurrentSlide={true} />;
    }
    if (isScaleSlide(currentSlideData)) {
      return <ScaleParticipant slide={currentSlideData} onVote={(oid, val, rt) => handleScaleVote(oid, val, rt)} isCurrentSlide={true} />;
    }
    if (isRankingSlide(currentSlideData)) {
      return (
        <RankingParticipant
          slide={currentSlideData}
          onVote={(rankings, rt) => handleRankingVote(currentSlideData.id, rankings, rt)}
          isCurrentSlideActive={true}
          sessionId={sessionData?.id}
          participantId={participant?.id}
          participantName={participant?.name}
        />
      );
    }
    if (isFlashcardSlide(currentSlideData)) {
      return <FlashcardParticipant slide={currentSlideData} sessionId={sessionData?.id} participantId={participant?.id} />;
    }
    if (isQuizSlide(currentSlideData)) {
      return <QuizParticipant slide={currentSlideData} onSubmit={(q, rt) => handleSubmission(currentSlideData.id, q, "QUIZ", rt)} sessionId={sessionData?.id} isCurrentSlide={true} />;
    }

    return (
      <Card className="bg-white/90 backdrop-blur-sm border-2 border-purple-200 shadow-xl">
        <CardContent className="p-12 text-center">
          <p className="text-xl text-gray-600">Tipo de slide não suportado</p>
        </CardContent>
      </Card>
    );
  };

  const dialogElement = dialog ? (
    <SessionEndedDialog
      isOpen={dialog.isOpen}
      onClose={dialog.onClose}
      title={dialog.title}
      message={dialog.message}
    />
  ) : null;

  if (isLoadingSession) {
    return (
      <>
        <div className="min-h-screen bg-linear-to-br from-indigo-900 via-purple-900 to-pink-800 flex items-center justify-center p-4">
          <LoadingState />
        </div>
        {dialogElement}
      </>
    );
  }

  if (sessionError || (!sessionData && !isLoadingSession)) {
    clearSessionStorage();
    return (
      <>
        <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800 flex items-center justify-center p-4">
          <ErrorState title="Sessão não encontrada" message="Verifique se o código PIN está correto." pinCode={pinCode} onRetry={() => refetchSession()} />
        </div>
        {dialogElement}
      </>
    );
  }

  if (!participant || shouldShowJoinForm) {
    return (
      <>
        <div className="min-h-screen bg-linear-to-br from-indigo-900 via-purple-900 to-pink-800 flex items-center justify-center p-4">
          <JoinSessionForm onSubmit={handleJoinSession} isSubmitting={isJoining} pinCode={pinCode} connectionState={connectionState} />
        </div>
        {dialogElement}
      </>
    );
  }

  if (!isSessionActive) {
    handleCleanExit(true);
    return (
      <>
        <div className="min-h-screen bg-linear-to-br from-indigo-900 via-purple-900 to-pink-800 flex items-center justify-center p-4">
          <ErrorState title="Sessão Encerrada" message="Esta sessão não está mais ativa." pinCode={pinCode} showGoHomeButton={true} />
        </div>
        {dialogElement}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-white overflow-hidden relative">
      <div className="min-h-screen flex flex-col py-6">
        <ParticipantLogo size="md" />

        <div className="relative z-10 flex-1 flex items-center justify-center p-2">
          <div className="w-full max-w-4xl">
            <motion.div
              key={currentSlideData?.id || "waiting"}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              {renderSlideContent()}
            </motion.div>
          </div>
        </div>
      </div>

      {dialogElement}

      <AlertDialogCustom
        isOpen={showLeaveConfirm}
        onClose={() => setShowLeaveConfirm(false)}
        type="warning"
        title="Sair da Sessão"
        message="Você tem certeza que deseja sair?"
        confirmText="Sim, sair"
        onConfirm={handleConfirmLeave}
      />

      <div className="absolute top-4 right-4 z-20">
        <Button variant="outline" size="lg" onClick={() => setShowLeaveConfirm(true)}>
          <LogOut className="h-4 w-4 mr-2" />
          Sair
        </Button>
      </div>
    </div>
  );
};