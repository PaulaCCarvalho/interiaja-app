import React from "react";
import type { TextFormatting } from "../../types/textBox";

interface TextFormattingDisplayProps {
  text: string;
  formatting: TextFormatting;
  className?: string;
}

export const TextFormattingDisplay: React.FC<TextFormattingDisplayProps> = ({
  text,
  formatting,
  className = "",
}) => {
  const style: React.CSSProperties = {
    fontSize: `${formatting.fontSize}px`,
    fontFamily: formatting.fontFamily,
    fontWeight: formatting.fontWeight,
    textAlign: formatting.textAlign,
    color: formatting.color,
    backgroundColor: formatting.backgroundColor,
  };

  return (
    <div 
      className={className} 
      style={style}
      dangerouslySetInnerHTML={{ __html: text }}
    />
  );
};