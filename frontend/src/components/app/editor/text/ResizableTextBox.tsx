import { useState, useRef, useCallback, type FC } from "react";
import TextToolbar from "./TextToolbar";
import TextBox from "./TextBox";
import { type SlideType } from "../../../../types/slides";
import { TooltipProvider } from "../../../ui/tooltip";
import type { TextFormatting } from "../../../../types/textBox";

interface ResizableTextBoxProps {
  slide: SlideType;
  onQuestionChange: (text: string) => void;
  onFormattingChange: (formatting: Partial<TextFormatting>) => void;
}

const ResizableTextBox: FC<ResizableTextBoxProps> = ({
  slide,
  onQuestionChange,
  onFormattingChange,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const slideRef = useRef<HTMLDivElement | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const isToolbarInteractionRef = useRef(false);

  const adjustTextareaHeight = useCallback(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      const newHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${newHeight}px`;
    }
  }, []);

  const handleClick = () => {
    setIsEditing(true);
  };

  const handleTextChange = (newText: string) => {
    onQuestionChange(newText);
    adjustTextareaHeight();
  };

  const handleTextBlur = (e: React.FocusEvent) => {
    if (
      toolbarRef.current &&
      toolbarRef.current.contains(e.relatedTarget as Node)
    ) {
      return;
    }

    setTimeout(() => {
      if (!isToolbarInteractionRef.current) {
        setIsEditing(false);
      }
      isToolbarInteractionRef.current = false;
    }, 100);
  };

  const handleFontSizeChange = (change: number) => {
    const newSize = Math.max(
      8,
      Math.min(72, slide.questionFormatting.fontSize + change),
    );
    onFormattingChange({ fontSize: newSize });
    adjustTextareaHeight();

    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
      }
    }, 0);
  };

  const handlePropertyUpdate = (
    property: keyof TextFormatting,
    value: TextFormatting[keyof TextFormatting],
  ) => {
    onFormattingChange({ [property]: value });

    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
      }
    }, 0);
  };

  const handleSlideClick = (e: React.MouseEvent) => {
    if (
      slideRef.current &&
      !slideRef.current.contains(e.target as Node) &&
      toolbarRef.current &&
      !toolbarRef.current.contains(e.target as Node)
    ) {
      setIsEditing(false);
    }
  };

  const handleToolbarMouseDown = () => {
    isToolbarInteractionRef.current = true;
  };

  const handleToolbarClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
  };

  const boxProps = {
    text: slide.question,
    fontSize: slide.questionFormatting.fontSize,
    fontFamily: slide.questionFormatting.fontFamily,
    fontWeight: slide.questionFormatting.fontWeight,
    textAlign: slide.questionFormatting.textAlign,
    color: slide.questionFormatting.color,
    backgroundColor: slide.questionFormatting.backgroundColor,
    isEditing: isEditing,
  };

  return (
    <TooltipProvider>
      <div className="w-full overflow-hidden">
        {isEditing && (
          <div ref={toolbarRef}>
            <TextToolbar
              formatting={slide.questionFormatting}
              onFontSizeChange={handleFontSizeChange}
              onUpdateProperty={handlePropertyUpdate}
              onClick={handleToolbarClick}
              onMouseDown={handleToolbarMouseDown}
            />
          </div>
        )}
        <div
          ref={slideRef}
          className="w-full h-full"
          onClick={handleSlideClick}
        >
          <TextBox
            {...boxProps}
            onClick={handleClick}
            onTextChange={handleTextChange}
            onTextBlur={handleTextBlur}
            ref={textareaRef}
          />
        </div>
      </div>
    </TooltipProvider>
  );
};

export default ResizableTextBox;
