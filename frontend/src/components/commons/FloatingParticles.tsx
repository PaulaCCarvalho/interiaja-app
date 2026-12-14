import { useEffect, useState } from "react";
import { motion } from "motion/react";

interface FloatingParticlesProps {
  count?: number;
  color?: string;
  opacity?: number;
  size?: "sm" | "md" | "lg";
  speed?: "slow" | "normal" | "fast";
}

export const FloatingParticles = ({ 
  count = 30, 
  color = "white", 
  opacity = 0.5,
  size = "md",
  speed = "fast" 
}: FloatingParticlesProps) => {
  const [dimensions, setDimensions] = useState({ width: 1000, height: 1000 });
  
  const speedSettings = {
    slow: {
      duration: [15, 25],
      movement: 100,          
    },
    normal: {
      duration: [8, 15],    
      movement: 150,         
    },
    fast: {
      duration: [4, 8],    
      movement: 250, 
    },
  };
  
  const currentSpeed = speedSettings[speed];
  
  const sizeClasses = {
    sm: "w-1 h-1",
    md: "w-1.5 h-1.5",
    lg: "w-2 h-2",
  };

  const getColorClass = () => {
    const colorMap: Record<string, string> = {
      white: "bg-white",
      purple: "bg-purple-400",
      pink: "bg-pink-400",
      amber: "bg-amber-400",
      emerald: "bg-emerald-400",
      red: "bg-red-400",
      blue: "bg-blue-400",
      indigo: "bg-indigo-400",
    };
    return colorMap[color] || "bg-white";
  };

  useEffect(() => {
    const updateDimensions = () => {
      setDimensions({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    updateDimensions();
    window.addEventListener("resize", updateDimensions);
    return () => window.removeEventListener("resize", updateDimensions);
  }, []);

  return (
    <>
      {[...Array(count)].map((_, i) => {
        const startX = Math.random() * dimensions.width;
        const startY = Math.random() * dimensions.height;
        
        const duration = currentSpeed.duration[0] + Math.random() * (currentSpeed.duration[1] - currentSpeed.duration[0]);
        const movement = currentSpeed.movement;
        
        return (
          <motion.div
            key={i}
            className={`absolute ${sizeClasses[size]} ${getColorClass()} rounded-full pointer-events-none`}
            style={{
              opacity: opacity,
              boxShadow: `0 0 8px ${color === 'white' ? 'rgba(255,255,255,0.6)' : color}`,
              left: startX,
              top: startY,
            }}
            animate={{
              x: [
                0,
                (Math.random() - 0.5) * movement,
                (Math.random() - 0.5) * movement,
                (Math.random() - 0.5) * movement,
                0,
              ],
              y: [
                0,
                (Math.random() - 0.5) * movement,
                (Math.random() - 0.5) * movement,
                (Math.random() - 0.5) * movement,
                0,
              ],
              scale: [1, 1.3, 0.7, 1.2, 1],
            }}
            transition={{
              duration: duration,
              repeat: Infinity,
              ease: "easeInOut",
              delay: Math.random() * 4,
            }}
          />
        );
      })}
    </>
  );
};