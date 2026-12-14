import { AlertDialogCustom } from "@/components/dialog/AlertDialog";

interface SessionEndedDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** Mensagem a ser exibida no diálogo */
  message?: string;
  /** Título do diálogo */
  title?: string;
}

export const SessionEndedDialog = ({
  isOpen,
  onClose,
  title = "Sessão Encerrada",
  message = "Esta sessão foi encerrada pelo apresentador. Agradecemos a sua participação!",
}: SessionEndedDialogProps) => {
  const handleConfirm = () => {
    onClose();
  };

  return (
    <AlertDialogCustom
      isOpen={isOpen}
      onClose={onClose}
      type="info"
      title={title}
      message={message}
      confirmText="Entendi"
      onConfirm={handleConfirm}
      showCancel={false}
      preventCloseOnOverlayClick={true}
    />
  );
};
