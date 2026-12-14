import React from "react";
import { Textarea } from "../../../ui/textarea";

interface TextBoxProps {
  text: string;
  fontSize: number;
  fontFamily: string;
  fontWeight: string;
  textAlign: "left" | "center" | "right";
  color: string;
  backgroundColor: string;
  isEditing: boolean;
  onClick: () => void;
  onTextChange: (text: string) => void;
  onTextBlur: (e: React.FocusEvent) => void;
}

const TextBox = React.forwardRef<HTMLTextAreaElement, TextBoxProps>(
  (
    {
      text,
      fontSize,
      fontFamily,
      fontWeight,
      textAlign,
      color,
      backgroundColor,
      isEditing,
      onClick,
      onTextChange,
      onTextBlur,
    },
    ref
  ) => {
    return (
      <div
        className="w-full px-4 my-6"
        style={{
          zIndex: isEditing ? 15 : 10,
        }}
        onClick={onClick}
      >
        <Textarea
          ref={ref}
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          onBlur={onTextBlur}
          autoFocus={isEditing}
          onClick={onClick}
          placeholder="Faça sua pergunta aqui..."
          className="w-full p-3 resize-none outline-none shadow-none border-none bg-transparent overflow-hidden whitespace-pre-wrap break-words"
          style={{
            fontSize: `${fontSize}px`,
            fontFamily: fontFamily,
            color: color,
            textAlign: textAlign,
            fontWeight: fontWeight,
            backgroundColor: backgroundColor,
            minHeight: "60px",
          }}
        />
      </div>
    );
  }
);

export default React.memo(TextBox);
