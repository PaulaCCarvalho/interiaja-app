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
import { motion, AnimatePresence } from "motion/react";
import type { Variants } from "motion/react";
import { Button } from "../ui/button";

interface AlertDialogCustomProps {
  isOpen: boolean;
  onClose: () => void;
  type: "warning" | "info" | "error" | "success";
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  showCancel?: boolean;
  variant?: "default" | "gamified";
  preventCloseOnOverlayClick?: boolean;
}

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
  variant = "default",
  preventCloseOnOverlayClick = false,
}: AlertDialogCustomProps) => {
  const getTypeConfig = () => {
    const baseConfig = {
      warning: {
        icon: ShieldAlert,
        iconColor: "text-amber-500",
        textColor: "text-amber-700",
        iconSolidColor: "#f59e0b",
        buttonClass: "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600",
        borderClass: "border-amber-200",
        bgClass: variant === "gamified" ? "bg-gradient-to-br from-amber-50 to-orange-50" : "bg-amber-50",
        iconBgClass: variant === "gamified" ? "bg-gradient-to-br from-amber-100 to-orange-100" : "bg-amber-100",
      },
      error: {
        icon: AlertCircle,
        textColor: "text-red-700",
        iconColor: "text-red-500",
        iconSolidColor: "#ef4444",
        buttonClass: "bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600",
        borderClass: "border-red-200",
        bgClass: variant === "gamified" ? "bg-gradient-to-br from-red-50 to-pink-50" : "bg-red-50",
        iconBgClass: variant === "gamified" ? "bg-gradient-to-br from-red-100 to-pink-100" : "bg-red-100",
      },
      success: {
        icon: CheckCircle2,
        textColor: "text-emerald-700",
        iconColor: "text-emerald-500",
        iconSolidColor: "#10b981",
        buttonClass: "bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600",
        borderClass: "border-emerald-200",
        bgClass: variant === "gamified" ? "bg-gradient-to-br from-emerald-50 to-green-50" : "bg-emerald-50",
        iconBgClass: variant === "gamified" ? "bg-gradient-to-br from-emerald-100 to-green-100" : "bg-emerald-100",
      },
      info: {
        icon: Info,
        textColor: "text-indigo-700",
        iconColor: "text-indigo-500",
        iconSolidColor: "#6366f1",
        buttonClass: "bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600",
        borderClass: "border-indigo-200",
        bgClass: variant === "gamified" ? "bg-gradient-to-br from-indigo-50 to-purple-50" : "bg-indigo-50",
        iconBgClass: variant === "gamified" ? "bg-gradient-to-br from-indigo-100 to-purple-100" : "bg-indigo-100",
      },
    };

    return baseConfig[type] as {
      icon: LucideIcon;
      iconColor: string;
      textColor: string;
      buttonClass: string;
      borderClass: string;
      bgClass: string;
      iconBgClass: string;
    };
  };

  const config = getTypeConfig();
  const Icon = config.icon;

  const handleConfirm = () => {
    onConfirm();
    onClose();
  };

  const handleCancel = () => {
    if (onCancel) onCancel();
    onClose();
  };

  const handleOpenChange = (open: boolean) => {
    if (!open && !preventCloseOnOverlayClick) {
      onClose();
    }
  };

  // Animações
  const iconAnimation: Variants = {
    initial: { scale: 0, rotate: -180, opacity: 0 },
    animate: { 
      scale: 1, 
      rotate: 0,
      opacity: 1,
      transition: {
        type: "spring",
        stiffness: 300,
        damping: 15,
        duration: 0.5
      }
    },
    exit: { 
      scale: 0, 
      rotate: 180,
      opacity: 0,
      transition: { duration: 0.2 }
    },
    hover: variant === "gamified" ? { 
      scale: 1.15,
      rotate: [0, -8, 8, -4, 4, 0],
      transition: {
        duration: 0.6,
        ease: "easeInOut",
        repeat: Infinity,
        repeatType: "reverse"
      }
    } : { 
      scale: 1.1,
      transition: { duration: 0.2 }
    }
  };

  const contentAnimation: Variants = {
    initial: { opacity: 0, y: 20, scale: 0.95 },
    animate: { 
      opacity: 1, 
      y: 0,
      scale: 1,
      transition: {
        duration: 0.4,
        ease: "easeOut"
      }
    },
    exit: { 
      opacity: 0, 
      y: -20,
      scale: 0.95,
      transition: { duration: 0.3 }
    }
  };

  const buttonAnimation: Variants = {
    initial: { opacity: 0, y: 20, scale: 0.95 },
    animate: (custom: number = 0) => ({ 
      opacity: 1, 
      y: 0,
      scale: 1,
      transition: {
        delay: 0.2 + (custom * 0.1),
        duration: 0.3,
        type: "spring",
        stiffness: 200
      }
    }),
    hover: variant === "gamified" ? { 
      scale: 1.05,
      transition: { duration: 0.2 }
    } : { 
      scale: 1.02,
      transition: { duration: 0.2 }
    },
    tap: { scale: 0.97 }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={handleOpenChange}>
      <AlertDialogContent 
        className={`
          ${config.bgClass} 
          ${config.borderClass} 
          border-2 
          overflow-hidden 
          ${variant === "gamified" ? "backdrop-blur-sm shadow-2xl" : ""}
        `}
      >
        <AnimatePresence mode="wait">
          {isOpen && (
            <motion.div
              key={type}
              initial="initial"
              animate="animate"
              exit="exit"
              variants={contentAnimation}
            >
              <AlertDialogHeader>
                <div className="flex justify-center mb-4 w-full">
                  <motion.div
                    variants={iconAnimation}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    whileHover="hover"
                    className={`
                      p-4 rounded-full justify-center ${config.iconBgClass} 
                      shadow-lg border-2 ${config.borderClass}
                    `}
                  >
                    <Icon className={`h-12 w-12 ${config.iconColor}`} />
                  </motion.div>
                </div>
                
                <AlertDialogTitle className={`text-xl text-center w-full font-bold ${config.textColor}`}>
                  {title}
                </AlertDialogTitle>
                
                <AlertDialogDescription className="text-base pt-2 text-gray-600 text-center w-full">
                  {message}
                </AlertDialogDescription>
              </AlertDialogHeader>

              <AlertDialogFooter className="gap-2 sm:gap-2 mt-10">
                {showCancel && (
                  <motion.div
                    className="flex-1"
                    variants={buttonAnimation}
                    initial="initial"
                    animate="animate"
                    whileHover="hover"
                    whileTap="tap"
                    custom={0}
                  >
                    <Button 
                      onClick={handleCancel}
                      className={`w-full border-2 hover:bg-gray-100 bg-white text-gray-800 ${
                        variant === "gamified" ? "font-semibold" : ""
                      }`}
                    >
                      {cancelText}
                    </Button>
                  </motion.div>
                )}
                
                <motion.div
                  className="flex-1"
                  variants={buttonAnimation}
                  initial="initial"
                  animate="animate"
                  whileHover="hover"
                  whileTap="tap"
                  custom={showCancel ? 1 : 0}
                >
                  <AlertDialogAction
                    onClick={handleConfirm}
                    className={`w-full ${config.buttonClass} shadow-md hover:shadow-lg ${
                      variant === "gamified" ? "font-semibold text-white" : ""
                    }`}
                  >
                    {confirmText}
                  </AlertDialogAction>
                </motion.div>
              </AlertDialogFooter>

              {variant === "gamified" && (
                <>
                  <motion.div
                    className="absolute -top-10 -right-10 w-20 h-20 bg-gradient-to-br from-amber-400/10 to-pink-400/10 rounded-full blur-2xl"
                    animate={{
                      scale: [1, 1.2, 1],
                      opacity: [0.3, 0.5, 0.3],
                    }}
                    transition={{
                      duration: 3,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />
                  <motion.div
                    className="absolute -bottom-10 -left-10 w-20 h-20 bg-gradient-to-br from-purple-400/10 to-indigo-400/10 rounded-full blur-2xl"
                    animate={{
                      scale: [1, 1.2, 1],
                      opacity: [0.3, 0.5, 0.3],
                    }}
                    transition={{
                      duration: 4,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: 1,
                    }}
                  />
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </AlertDialogContent>
    </AlertDialog>
  );
};