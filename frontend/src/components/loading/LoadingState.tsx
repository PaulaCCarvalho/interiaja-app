import { motion } from "motion/react";
import { Sparkles } from "lucide-react";

interface LoadingStateProps {
  message?: string;
  variant?: "dark" | "light";
  fullScreen?: boolean;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  message = "Carregando...",
  variant = "dark",
  fullScreen = true,
}) => {
  // Cores por variante
  const colors = {
    dark: {
      overlay: "bg-black/50 backdrop-blur-sm",
      card: "bg-white/10 backdrop-blur-lg border-2 border-white/20",
      text: "text-white",
      subtext: "text-purple-200",
      sparkles: "text-amber-400",
      gradient: "from-amber-400 via-pink-400 to-purple-400",
      particle: "bg-white",
    },
    light: {
      overlay: "bg-white/80 backdrop-blur-sm",
      card: "bg-white border-2 border-amber-600 shadow-xl",
      text: "text-gray-900",
      subtext: "text-neutral-700",
      sparkles: "text-amber-600",
      gradient: "from-amber-600 via-pink-600 to-purple-600",
      particle: "bg-amber-600",
    },
  };

  const currentColors = colors[variant];

  // Animações
  const logoAnimation = {
    animate: {
      rotate: [0, 5, -5, 0],
      scale: [1, 1.1, 1],
    },
    transition: {
      duration: 2,
      repeat: Infinity,
      ease: "easeInOut" as const,
    },
  };

  const textAnimation = {
    animate: {
      opacity: [0.7, 1, 0.7],
    },
    transition: {
      duration: 2,
      repeat: Infinity,
      ease: "easeInOut" as const,
    },
  };

  const progressAnimation = {
    animate: {
      width: ["0%", "100%", "0%"],
    },
    transition: {
      duration: 2,
      repeat: Infinity,
      ease: "easeInOut" as const,
    },
  };

  const content = (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.5, type: "spring", bounce: 0.3 }}
      className="relative z-20"
    >
      <div className={`${currentColors.card} rounded-2xl p-8 text-center space-y-6 max-w-sm`}>
        {/* Logo animada */}
        <motion.div className="flex justify-center" {...logoAnimation}>
          <div className="relative">
            <Sparkles className={`w-16 h-16 ${currentColors.sparkles}`} />
            <motion.div
              className="absolute"
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
          </div>
        </motion.div>

        {/* Nome da aplicação */}
        <motion.div {...textAnimation}>
          <h1 className="text-4xl font-bold">
            <span className={`bg-clip-text text-transparent bg-gradient-to-r ${currentColors.gradient}`}>
              interIAja
            </span>
          </h1>
        </motion.div>

        {/* Barra de progresso animada */}
        <div className="relative h-1.5 bg-gray-200/20 rounded-full overflow-hidden max-w-[200px] mx-auto">
          <motion.div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-amber-400 to-pink-500 rounded-full"
            {...progressAnimation}
          />
        </div>

        {/* Mensagem de loading */}
        <motion.p
          className={`${currentColors.subtext}`}
          animate={{ opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          {message}
        </motion.p>

        {/* Bolinhas pulantes */}
        <div className="flex justify-center gap-2">
          {[...Array(3)].map((_, i) => (
            <motion.div
              key={i}
              className={`w-2 h-2 rounded-full ${
                variant === "dark" ? "bg-amber-400" : "bg-amber-600"
              }`}
              animate={{
                y: [0, -8, 0],
                scale: [1, 1.2, 1],
              }}
              transition={{
                duration: 0.8,
                repeat: Infinity,
                delay: i * 0.2,
                ease: "easeInOut",
              }}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );

  if (fullScreen) {
    return (
      <div className={`fixed inset-0 z-50 flex items-center justify-center ${currentColors.overlay}`}>
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className={`absolute w-1 h-1 ${currentColors.particle} rounded-full opacity-30`}
            initial={{
              x: Math.random() * window.innerWidth,
              y: Math.random() * window.innerHeight,
            }}
            animate={{
              y: [null, -50, 50, -50],
              x: [null, 50, -50, 50],
              scale: [0, 1, 0.5, 1, 0],
              opacity: [0, 0.5, 0.3, 0.5, 0],
            }}
            transition={{
              duration: 5 + Math.random() * 3,
              repeat: Infinity,
              ease: "easeInOut",
              delay: Math.random() * 2,
            }}
          />
        ))}

        {content}
      </div>
    );
  }

  return content;
};