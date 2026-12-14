import React from 'react';
import { EyeOff, Shield, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

interface HideResponsesOverlayProps {
  visible: boolean;
  message?: string;
  children: React.ReactNode;
  showShieldIcon?: boolean;
  variant?: 'default';
}

export const HideResponsesOverlay: React.FC<HideResponsesOverlayProps> = ({
  visible,
  message = "Respostas ocultas pelo apresentador",
  children,
  showShieldIcon = false,
  variant = 'default',
}) => {
  if (!visible) {
    return <>{children}</>;
  }

  const variants = {
    default: {
      gradient: "from-indigo-900/90 via-purple-900/90 to-pink-800/90",
      iconGradient: "from-amber-600 to-orange-600",
      textGradient: "from-amber-400 via-pink-400 to-purple-400",
    },
  };

  const currentVariant = variants[variant];

  return (
    <div className="relative w-full min-h-[400px]">
      <div className="blur-sm pointer-events-none select-none opacity-30 transition-all duration-300">
        {children}
      </div>
      
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 }}
          className={`absolute inset-0 bg-gradient-to-br ${currentVariant.gradient} rounded-2xl shadow-md`}
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ 
            type: "spring", 
            stiffness: 400, 
            damping: 30,
            delay: 0.15
          }}
          className="relative z-10 flex flex-col items-center gap-4 text-center p-6 rounded-2xl max-w-md mx-4"
        >
          <motion.div
            initial={{ rotate: -180, scale: 0 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.2 }}
            className="relative"
          >
            <motion.div
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className={`bg-gradient-to-br ${currentVariant.iconGradient}/20 rounded-full p-4 backdrop-blur-sm border-2 border-white/20 shadow-lg`}
            >
              <EyeOff className="w-10 h-10 text-amber-400" />
            </motion.div>
            {showShieldIcon && (
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.5, type: "spring" }}
                className="absolute -bottom-2 -left-2 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full p-1.5 shadow-lg ring-2 ring-white/20"
              >
                <Shield className="w-3.5 h-3.5 text-white" />
              </motion.div>
            )}
          </motion.div>

          <div className="space-y-2">
            <motion.h4
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-2xl font-bold flex items-center gap-2 justify-center"
            >
              <Sparkles className="w-5 h-5 text-amber-400" />
              <span className={`bg-clip-text text-transparent bg-gradient-to-r ${currentVariant.textGradient}`}>
                Respostas Ocultas
              </span>
              <Sparkles className="w-5 h-5 text-amber-400" />
            </motion.h4>
            
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-base text-purple-100 max-w-xs leading-relaxed font-medium"
            >
              {message}
            </motion.p>
          </div>        
        </motion.div>
      </div>
    </div>
  );
};