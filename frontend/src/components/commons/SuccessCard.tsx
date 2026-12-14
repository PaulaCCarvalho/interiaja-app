import React from "react";
import { motion } from "motion/react";
import { Send, Users, Loader2, CircleCheckBig } from "lucide-react";
import { cn } from "@/lib/utils";

interface SuccessCardProps {
  isVisible: boolean;
  message?: string;
  subtitle?: string;
  submittedValue?: string;
  variant?: "default" | "wordcloud" | "quiz" | "feedback";
  icon?: React.ReactNode;
  participantCount?: number;
  showWaitingMessage?: boolean;
  className?: string;
}

export const SuccessCard: React.FC<SuccessCardProps> = ({
  isVisible,
  message = "Enviado com sucesso!",
  subtitle = "Sua participação foi registrada",
  submittedValue,
  variant = "default",
  icon,
  participantCount,
  showWaitingMessage = true,
  className,
}) => {
  if (!isVisible) return null;

  // Variantes de cores e ícones
  const variants = {
    default: {
      icon: icon || <CircleCheckBig className="h-16 w-16 text-white" />,
      gradient: "from-purple-500 to-pink-500",
      badgeColor: "bg-purple-50 text-purple-700",
      ringColor: "ring-purple-200",
      dotColor: "bg-purple-400",
    },
    wordcloud: {
      icon: icon || <CircleCheckBig className="h-16 w-16 text-white" />,
      gradient: "from-purple-500 to-pink-500",
      badgeColor: "bg-purple-50 text-purple-700",
      ringColor: "ring-purple-200",
      dotColor: "bg-purple-400",
    },
    quiz: {
      icon: icon || <Send className="h-16 w-16 text-white" />,
      gradient: "from-purple-500 to-pink-500",
      badgeColor: "bg-purple-50 text-purple-700",
      ringColor: "ring-purple-200",
      dotColor: "bg-purple-400",
    },
    feedback: {
      icon: icon || <CircleCheckBig className="h-16 w-16 text-white" />,
      gradient: "from-purple-500 to-pink-500",
      badgeColor: "bg-purple-50 text-purple-700",
      ringColor: "ring-purple-200",
      dotColor: "bg-purple-400",
    },
  };

  const currentVariant = variants[variant];

  const renderIcon = () => {
    if (React.isValidElement<{ className?: string }>(currentVariant.icon)) {
      return React.cloneElement(currentVariant.icon, {
        className: "h-12 w-12 text-white",
      });
    }
    return currentVariant.icon;
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: -20 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className={cn("w-full max-w-md mx-auto", className)}
    >
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
        <div className="relative pt-8 pb-4 flex justify-center items-center">
          <motion.div
            className={`absolute w-24 h-24 rounded-full bg-linear-to-r ${currentVariant.gradient} opacity-20 blur-xl`}
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.2, 0.35, 0.2],
            }}
            transition={{
              duration: 2.5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
          
          <motion.div
            className={`absolute w-20 h-20 rounded-full border-2 ${currentVariant.ringColor} opacity-60`}
            animate={{
              scale: [1, 1.3, 1],
              opacity: [0.6, 0, 0.6],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
          
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 400, damping: 15, delay: 0.1 }}
            className="relative z-10"
          >
            <div className={`bg-linear-to-r ${currentVariant.gradient} rounded-full p-4 shadow-lg`}>
              <motion.div
                animate={{
                  scale: [1, 1.08, 1],
                }}
                transition={{
                  duration: 1.8,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="text-white"
              >
                {renderIcon()}
              </motion.div>
            </div>
          </motion.div>
        </div>

        <div className="px-6 pb-6 text-center space-y-4">
          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl font-bold text-gray-900"
          >
            {message}
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="text-gray-500 text-sm"
          >
            {subtitle}
          </motion.p>

          {submittedValue && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className={cn(
                "inline-flex items-center px-4 py-2 rounded-full text-sm font-medium border",
                currentVariant.badgeColor,
                `border-${variant === "wordcloud" ? "purple-200" : variant === "quiz" ? "blue-200" : variant === "feedback" ? "amber-200" : "emerald-200"}`
              )}
            >
             {submittedValue}
            </motion.div>
          )}

          {participantCount !== undefined && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
              className="flex items-center justify-center gap-2 text-gray-400 text-xs"
            >
              <Users className="h-3 w-3" />
              <span>
                {participantCount} {participantCount === 1 ? "participante" : "participantes"} conectado(s)
              </span>
            </motion.div>
          )}

          <motion.div
            className="flex justify-center gap-2 my-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            {[...Array(3)].map((_, i) => (
              <motion.div
                key={i}
                className={`w-1.5 h-1.5 rounded-full ${currentVariant.dotColor}`}
                animate={{
                  y: [0, -6, 0],
                  opacity: [0.5, 1, 0.5],
                }}
                transition={{
                  duration: 0.8,
                  repeat: Infinity,
                  delay: i * 0.15,
                  ease: "easeInOut",
                }}
              />
            ))}
          </motion.div>

          {showWaitingMessage && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.45 }}
              className="mt-4 pt-4 border-t border-gray-100 space-y-6"
            >
              <div className="flex items-center justify-center gap-2 text-purple-500 text-lg font-medium">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Aguardando próximo slide...</span>
              </div>
              <p className="text-sm text-gray-400 mt-2">
                O apresentador irá passar para o próximo slide em breve
              </p>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export const SuccessContent: React.FC<SuccessCardProps> = (props) => {
  return <SuccessCard {...props} />;
};