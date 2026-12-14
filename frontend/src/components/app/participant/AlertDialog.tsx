import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  AlertCircle,
  CheckCircle2,
  Info,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface AlertDialogCustomProps {
  isOpen: boolean;
  onClose: () => void;
  type: "warning" | "info" | "error" | "success";
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
  showCancel?: boolean;
  /** Impede que o diálogo seja fechado ao clicar no overlay */
  preventCloseOnOverlayClick?: boolean;
}

const alertConfig = {
  warning: {
    Icon: ShieldAlert,
    color: "text-yellow-500",
    buttonClass:
      "bg-yellow-500 hover:bg-yellow-600 focus:ring-yellow-500 text-white",
  },
  info: {
    Icon: Info,
    color: "text-blue-500",
    buttonClass: "bg-blue-500 hover:bg-blue-600 focus:ring-blue-500 text-white",
  },
  error: {
    Icon: AlertCircle,
    color: "text-red-500",
    buttonClass: "bg-red-500 hover:bg-red-600 focus:ring-red-500 text-white",
  },
  success: {
    Icon: CheckCircle2,
    color: "text-green-500",
    buttonClass:
      "bg-green-500 hover:bg-green-600 focus:ring-green-500 text-white",
  },
};

export const AlertDialogCustom = ({
  isOpen,
  onClose,
  type, 
  title,
  message,
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  onConfirm,
  onCancel,
  showCancel = true,
  preventCloseOnOverlayClick = false,
}: AlertDialogCustomProps) => {
  const { Icon, color, buttonClass } = alertConfig[type];

  const handleConfirm = () => {
    if (onConfirm) {
      onConfirm();
    }
    onClose();
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    }
    onClose();
  };

  const handleOpenChange = (open: boolean) => {
    if (!open && !preventCloseOnOverlayClick) {
      onClose();
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader className="text-center sm:text-center">
          <div className="flex justify-center mb-4">
            <Icon className={cn("h-16 w-16", color)} />
          </div>
          <AlertDialogTitle className="text-2xl font-bold text-gray-800">
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-gray-600 mt-2">
            {message}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="sm:justify-center gap-2 pt-4">
          {showCancel && (
            <AlertDialogCancel onClick={handleCancel}>
              {cancelText}
            </AlertDialogCancel>
          )}
          <AlertDialogAction
            onClick={handleConfirm}
            className={cn(buttonClass)}
          >
            {confirmText}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};