import React from "react";
import {
  Users,
  Copy,
  Share2,
  ChevronLeft,
  ChevronRight,
  Settings,
  Monitor,
  Loader2,
  QrCode,
  Maximize2,
  Minimize2,
  EyeOff,
  MessageSquare,
  MonitorPlay,
} from "lucide-react";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "../../ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../../ui/tooltip";
import { QRCodeDisplay } from "./QRCodeDisplay";
import { QRCodePositioner } from "./QRCodePositioner";
import type { SessionData } from "../../../types/session";
import { RankingDialog } from "./RankingDialog";
import type { ConnectedParticipantsData } from "@/services/websocketService";

export const QRCodePosition = {
  TOP_LEFT: "top-left",
  TOP_RIGHT: "top-right",
  BOTTOM_LEFT: "bottom-left",
  BOTTOM_RIGHT: "bottom-right",
} as const;

export type QRCodePosition =
  (typeof QRCodePosition)[keyof typeof QRCodePosition];

interface FloatingControlsProps {
  session: SessionData | null;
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
  onToggleFullscreen: () => void;
  isFullscreen?: boolean;
  isChangingSlide?: boolean;
  isEndingSession?: boolean;
  showQRCode?: boolean;
  onToggleQRCode?: (show: boolean) => void;
  qrCodePosition?: QRCodePosition;
  onQRCodePositionChange?: (position: QRCodePosition) => void;
  hideResponses?: boolean;
  onToggleHideResponses?: () => void;
  presentationId?: string;
  connectedParticipantsData?: ConnectedParticipantsData | null;
  currentSlideResponses?: number;
}

export const FloatingControls: React.FC<FloatingControlsProps> = ({
  session,
  isSessionActive,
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
  onToggleFullscreen,
  isFullscreen = false,
  isChangingSlide = false,
  isEndingSession = false,
  showQRCode = false,
  onToggleQRCode,
  qrCodePosition = QRCodePosition.BOTTOM_LEFT,
  onQRCodePositionChange,
  hideResponses = false,
  onToggleHideResponses,
  presentationId,
  connectedParticipantsData,
  currentSlideResponses = 0
}) => {
  const handleToggleQRCode = () => {
    onToggleQRCode?.(!showQRCode);
  };

  const handleQRCodePositionChange = (position: string) => {
    onQRCodePositionChange?.(position as QRCodePosition);
  };

  const getQRCodePositionClasses = () => {
    switch (qrCodePosition) {
      case QRCodePosition.TOP_LEFT:
        return "top-4 left-4";
      case QRCodePosition.TOP_RIGHT:
        return "top-4 right-4";
      case QRCodePosition.BOTTOM_LEFT:
        return "bottom-10 left-4";
      case QRCodePosition.BOTTOM_RIGHT:
        return "bottom-4 right-4";
      default:
        return "bottom-4 left-4";
    }
  };

  const handleExitFullscreen = () => {
    if (isFullscreen && onToggleFullscreen) {
      onToggleFullscreen();
    }
  };

  // Calcular participantes online (prioriza dados do WebSocket)
  const onlineParticipants =
    connectedParticipantsData?.connectedParticipants ?? 0;

  return (
    <>
      <TooltipProvider delayDuration={300}>
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 flex items-center gap-2 bg-white/90 backdrop-blur-sm rounded-full shadow-2xl border border-gray-200 p-1 z-50">
          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onPreviousSlide}
                  disabled={
                    !canGoPrevious || !isSessionActive || isChangingSlide
                  }
                  className="h-8 w-8 rounded-full"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">
                <p>Slide anterior</p>
              </TooltipContent>
            </Tooltip>

            <div className="text-xs font-bold min-w-7 text-center">
              {currentSlideIndex + 1}/{totalSlides}
            </div>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onNextSlide}
                  disabled={!canGoNext || !isSessionActive || isChangingSlide}
                  className="h-8 w-8 rounded-full"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">
                <p>Próximo slide</p>
              </TooltipContent>
            </Tooltip>
          </div>

          <div className="h-6 w-px bg-gray-300"></div>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full relative"
              >
                <Users className="h-4 w-4" />
                {/* Bolinha verde com contagem de online */}
                {onlineParticipants > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center text-[10px] text-white font-bold leading-none">
                    {onlineParticipants}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-96 p-4" align="center">
              <div className="space-y-4">
                <h4 className="font-semibold text-sm flex items-center gap-2">
                  <div
                    className={`w-2 h-2 rounded-full ${onlineParticipants > 0 ? "bg-green-500 animate-pulse" : "bg-gray-400"}`}
                  />
                  Estatísticas em Tempo Real
                </h4>

                <div className="space-y-3">
                  {/* Participantes Online */}
                  <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-green-600" />
                        <span className="text-xs font-medium text-green-800">
                          Participantes conectados
                        </span>
                      </div>
                      <Badge className="bg-green-500 hover:bg-green-500 text-white font-bold">
                        {onlineParticipants}
                      </Badge>
                    </div>
                  </div>

                  {/* Respostas/Interações do Slide Atual */}
                  <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <MessageSquare className="h-4 w-4 text-blue-600" />
                        <span className="text-xs font-medium text-blue-800">
                          Total de Interações nesta pergunta
                        </span>
                      </div>
                      <Badge className="bg-blue-500 hover:bg-blue-500 text-white font-bold">
                        {currentSlideResponses}
                      </Badge>
                    </div>
                    <p className="text-xs text-blue-600 mt-1">
                      Slide {currentSlideIndex + 1} de {totalSlides}
                    </p>
                  </div>

                  {/* Total de Interações da Sessão */}
                  <div className="bg-purple-50 rounded-lg p-3 border border-purple-200">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <MonitorPlay className="h-4 w-4 text-purple-600" />
                        <span className="text-xs font-medium text-purple-700 text-start">
                          Total Interações da sessão
                        </span>
                      </div>
                      <Badge className="bg-purple-500 hover:bg-purple-500 text-white font-bold">
                        {totalResponses}
                      </Badge>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Soma de todas as interações
                    </p>
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          {/* Código da sessão / QR Code */}
          {isSessionActive && session?.code && (
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-full"
                >
                  <Monitor className="h-4 w-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 p-4" align="center">
                <div className="space-y-4">
                  <h4 className="font-semibold text-sm">Código da sessão</h4>
                  <div className="text-3xl font-bold text-center font-mono text-gray-800 mb-2">
                    {session.code}
                  </div>

                  <div className="flex justify-center">
                    <QRCodeDisplay code={session.code} size={280} />
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={onCopyCode}
                      variant="outline"
                      size="sm"
                      className="flex-1"
                    >
                      <Copy className="h-3 w-3 mr-1" />
                      Copiar
                    </Button>
                    <Button
                      onClick={onShareSession}
                      variant="outline"
                      size="sm"
                      className="flex-1"
                    >
                      <Share2 className="h-3 w-3 mr-1" />
                      Compartilhar
                    </Button>
                  </div>

                  {onToggleQRCode && (
                    <Button
                      onClick={handleToggleQRCode}
                      variant={showQRCode ? "default" : "outline"}
                      size="sm"
                      className="w-full"
                    >
                      <QrCode className="h-3 w-3 mr-1" />
                      {showQRCode ? "Ocultar QR Code" : "Mostrar QR Code"}
                    </Button>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          )}

          <div className="h-6 w-px bg-gray-300"></div>

          {/* Ocultar respostas */}
          {onToggleHideResponses && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={hideResponses ? "default" : "ghost"}
                  size="icon"
                  onClick={onToggleHideResponses}
                  className={`h-8 w-8 rounded-full ${
                    hideResponses ? "bg-gray-700 hover:bg-gray-800" : ""
                  }`}
                >
                  <EyeOff className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">
                <p>
                  {hideResponses ? "Mostrar respostas" : "Ocultar respostas"}
                </p>
              </TooltipContent>
            </Tooltip>
          )}

          {/* Ranking */}
          <Tooltip>
            <TooltipTrigger asChild>
              <div>
                <RankingDialog
                  sessionId={session?.id || ""}
                  presentationId={presentationId}
                  disabled={!isSessionActive}
                  onExitFullscreen={handleExitFullscreen}
                />
              </div>
            </TooltipTrigger>
            <TooltipContent side="top">
              <p>Ver ranking da sessão</p>
            </TooltipContent>
          </Tooltip>

          {/* Controles da sessão */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full"
              >
                <Settings className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-56 p-4" align="center">
              <div className="space-y-3">
                <h4 className="font-semibold text-sm">Controles da Sessão</h4>

                {!isSessionActive ? (
                  <Button
                    onClick={onStartSession}
                    className="w-full bg-green-500 hover:bg-green-600 text-white"
                    size="sm"
                  >
                    Iniciar Sessão
                  </Button>
                ) : (
                  <Button
                    onClick={onEndSession}
                    variant="destructive"
                    className="w-full"
                    size="sm"
                    disabled={isEndingSession}
                  >
                    {isEndingSession ? (
                      <>
                        <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                        Encerrando...
                      </>
                    ) : (
                      <>Encerrar Sessão</>
                    )}
                  </Button>
                )}
              </div>
            </PopoverContent>
          </Popover>

          <div className="h-6 w-px bg-gray-300"></div>

          {/* Fullscreen */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={onToggleFullscreen}
                className="h-8 w-8 rounded-full"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">
              <p>
                {isFullscreen ? "Sair da tela cheia" : "Entrar em tela cheia"}
              </p>
            </TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>

      {showQRCode && isSessionActive && session?.code && (
        <div className={`fixed ${getQRCodePositionClasses()} z-40`}>
          <div className="bg-white/95 backdrop-blur-sm rounded-lg shadow-xl border border-gray-200 p-2">
            <QRCodePositioner
              code={session.code}
              onPositionChange={handleQRCodePositionChange}
              currentPosition={qrCodePosition}
            />
          </div>
        </div>
      )}
    </>
  );
};
