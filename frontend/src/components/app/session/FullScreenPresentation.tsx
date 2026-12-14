/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SlidePresentation } from "./SlidePresentation";
import { FloatingControls, QRCodePosition } from "./FloatingControls";
import { isMultipleChoiceSlide, ViewMode, type SlideType } from "../../../types/slides";
import { Button } from "../../ui/button";
import { LayoutDashboard } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "../../ui/tooltip";
import { useHideResponses } from "../../../contexts/hideResponses/useHideResponses";
import { ConnectedParticipantsData } from "@/services/websocketService";

interface FullScreenPresentationProps {
  slide: SlideType;
  session: any;
  isSessionActive: boolean;
  activeParticipants: number;
  totalResponses: number;
  currentSlideIndex: number;
  totalSlides: number;
  canGoNext: boolean;
  canGoPrevious: boolean;
  onStartSession: () => void;
  onEndSession: () => void;
  onPreviousSlide: () => void;
  onNextSlide: () => void;
  onCopyCode: () => void;
  onShareSession: () => void;
  isChangingSlide?: boolean;
  isEndingSession?: boolean;
  connectedParticipantsData?: ConnectedParticipantsData | null;
  currentSlideResponses?: number;
  pinCode?: string;
}

export const FullScreenPresentation: React.FC<FullScreenPresentationProps> = ({
  slide,
  session,
  isSessionActive,
  activeParticipants,
  totalResponses,
  currentSlideIndex,
  totalSlides,
  canGoNext,
  canGoPrevious,
  onStartSession,
  onEndSession,
  onPreviousSlide,
  onNextSlide,
  onCopyCode,
  onShareSession,
  isChangingSlide = false,
  isEndingSession = false,
  connectedParticipantsData,
  currentSlideResponses,
  pinCode
}) => {
  const navigate = useNavigate();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showQRCode, setShowQRCode] = useState(false);
  const [qrCodePosition, setQrCodePosition] = useState<QRCodePosition>(QRCodePosition.BOTTOM_LEFT);
  
  const { hideResponses, toggleHideResponses, setCurrentPresentation } = useHideResponses();

  useEffect(() => {
    const presentationId = session?.presentationId || session?.id;
    if (presentationId) {
      setCurrentPresentation(presentationId);
    }
  }, [session?.presentationId, session?.id, setCurrentPresentation]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement
        .requestFullscreen()
        .then(() => {
          setIsFullscreen(true);
        })
        .catch((err) => {
          console.error(`Erro ao tentar entrar em tela cheia: ${err.message}`);
        });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().then(() => {
          setIsFullscreen(false);
        });
      }
    }
  };

  useEffect(() => {
    const enterFullscreen = async () => {
      if (!document.fullscreenElement) {
        try {
          await document.documentElement.requestFullscreen();
          setIsFullscreen(true);
        } catch (err) {
          console.error(`Erro ao entrar automaticamente em tela cheia: ${err}`);
        }
      }
    };

    enterFullscreen();

    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    if (!isSessionActive || isChangingSlide) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;

      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
      }

      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return;
      }

      if (event.key === "ArrowRight" && canGoNext) {
        event.preventDefault();
        onNextSlide();
      } else if (event.key === "ArrowLeft" && canGoPrevious) {
        event.preventDefault();
        onPreviousSlide();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    canGoNext,
    canGoPrevious,
    isChangingSlide,
    isSessionActive,
    onNextSlide,
    onPreviousSlide,
  ]);

  const handleToggleQRCode = (show: boolean) => {
    setShowQRCode(show);
  };

  const handleQRCodePositionChange = (position: string) => {
    setQrCodePosition(position as QRCodePosition);
  };

  const handleGoToDashboard = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().then(() => {
        navigate("/dashboard");
      });
    } else {
      navigate("/dashboard");
    }
  };

  return (
    <div className="h-screen w-screen bg-white relative flex justify-center">
      {!isFullscreen && (
        <div className="fixed top-4 left-4 z-50">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={handleGoToDashboard}
                variant="outline"
                size="sm"
                className="bg-white/90 backdrop-blur-sm hover:bg-white shadow-md border-gray-200"
              >
                <LayoutDashboard className="h-4 w-4 mr-2" />
                Dashboard
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Voltar para o Dashboard</p>
            </TooltipContent>
          </Tooltip>
        </div>
      )}

      <SlidePresentation
        slide={slide}
        isLive={isSessionActive}
        responseCount={totalResponses}
        mode={ViewMode.PRESENTER}
        sessionId={session?.id}
        hideResponses={hideResponses}
        showPercentage={isMultipleChoiceSlide(slide) ? slide.settings?.showAsPercentage : undefined}
      />

      <FloatingControls
        session={session}
        isSessionActive={isSessionActive}
        activeParticipants={activeParticipants}
        totalResponses={totalResponses}
        currentSlideIndex={currentSlideIndex}
        totalSlides={totalSlides}
        canGoNext={canGoNext}
        canGoPrevious={canGoPrevious}
        onStartSession={onStartSession}
        onEndSession={onEndSession}
        onPreviousSlide={onPreviousSlide}
        onNextSlide={onNextSlide}
        onCopyCode={onCopyCode}
        onShareSession={onShareSession}
        onToggleFullscreen={toggleFullscreen}
        isFullscreen={isFullscreen}
        isChangingSlide={isChangingSlide}
        isEndingSession={isEndingSession}
        showQRCode={showQRCode}
        onToggleQRCode={handleToggleQRCode}
        qrCodePosition={qrCodePosition}
        onQRCodePositionChange={handleQRCodePositionChange}
        hideResponses={hideResponses}
        onToggleHideResponses={toggleHideResponses}
        presentationId={session?.presentationId}
        connectedParticipantsData={connectedParticipantsData}
        currentSlideResponses={currentSlideResponses}
      />
    </div>
  );
};