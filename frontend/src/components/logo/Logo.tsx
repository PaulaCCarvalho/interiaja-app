/* eslint-disable @typescript-eslint/no-explicit-any */
import { motion } from "motion/react";
import { Sparkles } from "lucide-react";

interface LogoProps {
  showAnimation?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
  variant?: "participant" | "menu" | "default";
}

const containerVariants = {
  participant: {
    initial: { y: -100, opacity: 0 },
    animate: { y: 0, opacity: 1 },
    transition: { duration: 0.5, ease: "easeOut" },
  },
  menu: {
    initial: { opacity: 0, x: -20 },
    animate: { opacity: 1, x: 0 },
    transition: { duration: 0.3, ease: "easeOut" },
  },
  default: {
    initial: { opacity: 0, scale: 0.9 },
    animate: { opacity: 1, scale: 1 },
    transition: { duration: 0.4, ease: "easeOut" },
  },
};

const iconVariants = {
  participant: {
    animate: { rotate: [0, 5, -5, 0] },
    transition: { duration: 2, repeat: Infinity, ease: "easeInOut" },
  },
  menu: {
    animate: { rotate: [0, 5, -5, 0] },
    transition: { duration: 2, repeat: Infinity, ease: "easeInOut" },
  },
  default: {
    animate: { scale: [1, 1.1, 1] },
    transition: { duration: 2, repeat: Infinity, ease: "easeInOut" },
  },
};

const textVariants = {
  participant: {
    animate: { opacity: [0.8, 1, 0.8] },
    transition: { duration: 2, repeat: Infinity, ease: "easeInOut" },
  },
  menu: {
    animate: { opacity: 1 },
    transition: {},
  },
  default: {
    animate: { opacity: 1 },
    transition: {},
  },
};

export const Logo: React.FC<LogoProps> = ({
  showAnimation = true,
  size = "md",
  className = "",
  variant = "default",
}) => {
  const sizes = {
    sm: {
      sparkles: "w-6 h-6",
      text: "text-2xl",
      container: "py-3",
    },
    md: {
      sparkles: "w-8 h-8",
      text: "text-4xl",
      container: "py-6",
    },
    lg: {
      sparkles: "w-10 h-10",
      text: "text-5xl",
      container: "py-8",
    },
  };

  const selectedSize = sizes[size];
  const selectedVariant = variant || "default";

  const getIconColor = () => {
    return "text-amber-600";
  };

  const getGradientColors = () => {
    return "from-amber-600 via-pink-600/85 to-purple-600";
  };

  return (
    <motion.div
      className={`relative z-10 ${selectedSize.container} ${className}`}
      initial={
        showAnimation ? containerVariants[selectedVariant].initial : false
      }
      animate={
        showAnimation ? containerVariants[selectedVariant].animate : false
      }
      transition={
        showAnimation
          ? containerVariants[selectedVariant].transition
          : undefined as any
      }
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center px-4">
        <motion.div
          animate={
            showAnimation ? iconVariants[selectedVariant].animate : undefined
          }
          transition={
            showAnimation ? iconVariants[selectedVariant].transition : undefined as any
          }
        >
          <Sparkles
            className={`${selectedSize.sparkles} ${getIconColor()} mr-2`}
          />
        </motion.div>

        <motion.h1
          className={`${selectedSize.text} font-bold`}
          animate={
            showAnimation ? textVariants[selectedVariant].animate : undefined
          }
          transition={
            showAnimation ? textVariants[selectedVariant].transition : undefined
          }
        >
          <span
            className={`bg-clip-text text-transparent bg-gradient-to-r ${getGradientColors()}`}
          >
            interIAja
          </span>
        </motion.h1>
      </div>
    </motion.div>
  );
};

export const MenuLogo: React.FC<Omit<LogoProps, "variant">> = (props) => {
  return <Logo {...props} variant="menu" size="sm" />;
};

export const ParticipantLogo: React.FC<Omit<LogoProps, "variant">> = (
  props,
) => {
  return <Logo {...props} variant="participant" size="md" />;
};
