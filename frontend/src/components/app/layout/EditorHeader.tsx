import { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import {
  Save,
  Loader2,
  CloudCheck,
  Edit3,
  Check,
  X,
  Presentation,
  HelpCircle,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip";
import { usePresentation } from "../../../contexts/presentation";
import { HelpGifsModal } from "./HelpGifsModal";

const SaveState = {
  SAVING: "SAVING",
  PENDING: "PENDING",
  SAVED: "SAVED",
} as const;

export const EditorHeader = () => {
  const navigate = useNavigate();
  const { presentation, savePresentation, isSaving, updatePresentationTitle } =
    usePresentation();

  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(presentation.title);
  const [isHelpModalOpen, setHelpModalOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const saveState: (typeof SaveState)[keyof typeof SaveState] = useMemo(() => {
    if (isSaving) return SaveState.SAVING;
    const hasPendingChanges = title !== presentation.title;
    return hasPendingChanges ? SaveState.PENDING : SaveState.SAVED;
  }, [isSaving, title, presentation.title]);

  useEffect(() => {
    if (!isEditing) setTitle(presentation.title);
  }, [presentation.title, isEditing]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSaveTitle = async () => {
    if (title.trim() && title !== presentation.title) {
      try {
        updatePresentationTitle(title.trim());
      } catch (error) {
        console.error("Erro ao salvar título:", error);
      }
    }
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setTitle(presentation.title);
    setIsEditing(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSaveTitle();
    else if (e.key === "Escape") handleCancelEdit();
  };

  const handleSaveClick = async () => {
    try {
      await savePresentation();
    } catch (error) {
      console.error("Erro ao salvar:", error);
    }
  };

  const handleTitleClick = () => {
    if (!isEditing) setIsEditing(true);
  };

  const handleGoToPresentation = () => {
    navigate(`/presentation/${presentation.id}/session`);
  };

  const saveStatus = useMemo(() => {
    switch (saveState) {
      case SaveState.SAVING:
        return {
          icon: Loader2,
          text: "Salvando...",
          tooltip: "Suas alterações estão sendo salvas",
        };
      default:
        return {
          icon: CloudCheck,
          text: "Alterações salvas",
          tooltip: "Todas as alterações estão salvas",
        };
    }
  }, [saveState]);

  const StatusIcon = saveStatus.icon;

  return (
    <div className="flex-1 flex items-center justify-between gap-2 min-w-0">
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <div className="hidden sm:block h-6 w-px bg-gray-300 shrink-0" />

        {isEditing ? (
          <div className="flex items-center gap-1 sm:gap-2 min-w-0 flex-1">
            <Input
              ref={inputRef}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={handleKeyPress}
              onBlur={handleSaveTitle}
              className="h-8 text-sm sm:text-md font-semibold px-2 min-w-0 flex-1 max-w-full sm:max-w-xs"
              placeholder="Digite o título..."
            />
            <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
              <Button
                size="sm"
                variant="ghost"
                onClick={handleSaveTitle}
                className="h-6 w-6 p-0 hover:bg-green-50 hover:text-green-600"
                disabled={title === presentation.title}
              >
                <Check className="h-3 w-3" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleCancelEdit}
                className="h-6 w-6 p-0 hover:bg-red-50 hover:text-red-600"
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 sm:gap-2 group min-w-0">
            <h1
              className="text-sm sm:text-md font-semibold cursor-pointer hover:text-gray-500 transition-colors duration-200 truncate max-w-[140px] sm:max-w-[220px] lg:max-w-xs"
              onClick={handleTitleClick}
              title={presentation.title}
            >
              {presentation.title}
            </h1>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setIsEditing(true)}
              className="h-6 w-6 p-0 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-blue-50 hover:text-blue-600"
              title="Editar título"
            >
              <Edit3 className="h-3 w-3" />
            </Button>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1.5 sm:gap-2 text-sm font-medium text-gray-500">
              <StatusIcon
                className={`h-4 w-4 shrink-0 ${
                  saveState === SaveState.SAVING ? "animate-spin" : ""
                }`}
              />
              <span className="hidden md:inline text-sm whitespace-nowrap">
                {saveStatus.text}
              </span>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p>{saveStatus.tooltip}</p>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              onClick={handleSaveClick}
              disabled={isSaving}
              variant="outline"
              size="sm"
              className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3 p-0 sm:p-2 shrink-0"
            >
              <Save className="h-4 w-4" />
              <span className="hidden sm:inline ml-2">Salvar</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Salvar as alterações</TooltipContent>
        </Tooltip>

        <div className="hidden sm:block h-6 w-px bg-gray-300 mx-0.5" />

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={"outline"}
              onClick={handleGoToPresentation}
              size="sm"
              className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3 p-0 sm:p-2 shrink-0"
            >
              <Presentation className="h-4 w-4" />
              <span className="hidden sm:inline ml-2 text-sm whitespace-nowrap">
                Iniciar Sessão
              </span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            Iniciar sessão ao vivo com participantes
          </TooltipContent>
        </Tooltip>
      </div>

      <HelpGifsModal
        isOpen={isHelpModalOpen}
        onClose={() => setHelpModalOpen(false)}
      />

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="
              fixed
              bottom-24 right-5
              lg:bottom-4 lg:right-4
              h-12 w-12
              rounded-full
              shadow-lg
              bg-white/80 backdrop-blur-md
              hover:bg-white
              z-[60]
            "
            onClick={() => setHelpModalOpen(true)}
            aria-label="Ajuda"
          >
            <HelpCircle className="h-6 w-6 text-blue-600" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="left">
          <p>Como funcionam as perguntas?</p>
        </TooltipContent>
      </Tooltip>
    </div>
  );
};