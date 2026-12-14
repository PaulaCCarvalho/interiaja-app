import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { AlertDialogCustom } from "../dialog/AlertDialog";
import { MoreVertical, Trash2, Play, Users } from "lucide-react";
import type { Presentation } from "../../types/presentation";
import {
  useDeletePresentation,
  useUpdatePresentation,
} from "../../hooks/usePresentations";
import { useAlertDialog } from "../../hooks/useAlertDialog";
import { getShortTimeAgo, getTimeAgoWithPrefix } from "../../utils/date";

interface PresentationCardProps {
  presentation: Presentation;
}

export const PresentationCard = ({ presentation }: PresentationCardProps) => {
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [title, setTitle] = useState(presentation.title);
  const inputRef = useRef<HTMLInputElement>(null);
  const updateMutation = useUpdatePresentation();
  const deleteMutation = useDeletePresentation();

  const { isOpen, dialogConfig, hideDialog, confirm } = useAlertDialog();

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSaveTitle = async () => {
    if (title.trim() && title !== presentation.title) {
      try {
        await updateMutation.mutateAsync({
          id: presentation.id,
          data: { title: title.trim() },
        });

        confirm({
          type: "success",
          title: "Sucesso!",
          message: "Título atualizado com sucesso.",
          confirmText: "OK",
          showCancel: false,
        });
      } catch {
        confirm({
          type: "error",
          title: "Erro",
          message: "Não foi possível atualizar o título.",
          confirmText: "OK",
          showCancel: false,
        });
      }
    }
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setTitle(presentation.title);
    setIsEditing(false);
  };

  const handleDelete = async () => {
    setIsPopoverOpen(false);

    const confirmed = await confirm({
      type: "warning",
      title: "Excluir apresentação",
      message:
        "Tem certeza que deseja excluir esta apresentação? Esta ação não pode ser desfeita.",
      confirmText: "Sim, excluir",
      cancelText: "Cancelar",
      showCancel: true,
    });

    if (confirmed) {
      try {
        await deleteMutation.mutateAsync(presentation.id);

        confirm({
          type: "success",
          title: "Excluído!",
          message: "Apresentação excluída com sucesso.",
          confirmText: "OK",
          showCancel: false,
        });
      } catch {
        confirm({
          type: "error",
          title: "Erro",
          message: "Não foi possível excluir a apresentação.",
          confirmText: "OK",
          showCancel: false,
        });
      }
    }
  };

  const handlePresent = () => {
    setIsPopoverOpen(false);
    navigate(`/presentation/${presentation.id}/session`);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSaveTitle();
    } else if (e.key === "Escape") {
      handleCancelEdit();
    }
  };

  const handlePopoverTrigger = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setIsPopoverOpen(true);
  };

  const handleThumbnailClick = () => {
    if (!isPopoverOpen) {
      navigate(`/presentation/edit/${presentation.id}`);
    }
  };

  const participantCount = presentation._count?.participants || 0;
  const slideCount = presentation.slides?.length || 0;

  const timeAgo = getTimeAgoWithPrefix(presentation.updatedAt);
  const shortTimeAgo = getShortTimeAgo(presentation.updatedAt);

  return (
    <>
      <div className="group w-full">
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden">
          <div
            className="aspect-[2/1] bg-gradient-to-br from-slate-50 to-slate-200 flex items-center justify-center relative cursor-pointer hover:bg-neutral-100 transition-colors"
            onClick={handleThumbnailClick}
          >
            <div className="absolute top-1.5 left-1.5 flex items-center space-x-1">
              {participantCount > 0 && (
                <div className="flex items-center space-x-1 bg-white/90 backdrop-blur-sm px-1 py-0.5 rounded-full text-[10px] text-gray-600 shadow-sm">
                  <Users className="h-2 w-2" />
                  <span>{participantCount}</span>
                </div>
              )}
            </div>

            <div className="absolute top-0.5 right-0.5 z-30">
              <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handlePopoverTrigger}
                    className="h-6 w-6 p-0"
                  >
                    <MoreVertical className="h-3 w-3" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-36 p-1" align="end" sideOffset={5}>
                  <div className="space-y-0.5">
                    {slideCount > 0 && (
                      <Button
                        variant="ghost"
                        className="w-full justify-start text-xs font-normal h-8"
                        onClick={handlePresent}
                      >
                        <Play className="h-3 w-3 mr-2" />
                        Apresentar
                      </Button>
                    )}

                    <Button
                      variant="ghost"
                      className="w-full justify-start text-xs font-normal text-red-600 hover:text-red-700 hover:bg-red-50 h-8"
                      onClick={handleDelete}
                      disabled={deleteMutation.isPending}
                    >
                      {deleteMutation.isPending ? (
                        <div className="flex items-center space-x-2">
                          <div className="h-3 w-3 animate-spin rounded-full border-2 border-red-600 border-t-transparent"></div>
                          <span>Excluindo...</span>
                        </div>
                      ) : (
                        <>
                          <Trash2 className="h-3 w-3 mr-2" />
                          Excluir
                        </>
                      )}
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            <div className="text-center p-3">
              <div className="text-2xl font-bold text-gray-400 mb-1">
                {slideCount}
              </div>
              <div className="text-xs text-gray-500">interações</div>
            </div>
          </div>

          <div className="p-2 cursor-default">
            <div className="flex justify-between items-center text-xs text-gray-500">
              <div className="flex-1 mr-2">
                {isEditing ? (
                  <Input
                    ref={inputRef}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    onKeyDown={handleKeyPress}
                    onBlur={handleSaveTitle}
                    className="h-7 text-sm font-medium"
                    placeholder="Digite o título..."
                  />
                ) : (
                  <h3
                    className="font-medium text-gray-900 truncate text-sm hover:text-neutral-600 transition-colors cursor-pointer"
                    onClick={() => setIsEditing(true)}
                    title="Clique para editar o título"
                  >
                    {presentation.title}
                  </h3>
                )}
              </div>
              <span 
                className="whitespace-nowrap text-[10px]"
                title={`Apresentação atualizada ${timeAgo}`}
              >
                {shortTimeAgo}
              </span>
            </div>
          </div>
        </div>
      </div>

      <AlertDialogCustom
        isOpen={isOpen}
        onClose={hideDialog}
        type={dialogConfig.type}
        title={dialogConfig.title}
        message={dialogConfig.message}
        confirmText={dialogConfig.confirmText}
        cancelText={dialogConfig.cancelText}
        onConfirm={dialogConfig.onConfirm || (() => {})}
        onCancel={dialogConfig.onCancel || (() => {})}
        showCancel={dialogConfig.showCancel}
      />
    </>
  );
};