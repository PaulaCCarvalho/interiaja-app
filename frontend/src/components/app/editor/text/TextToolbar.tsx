import React from "react";
import { TextAlignmentControls } from "../controls/TextAlignmentControls";
import { ColorPicker } from "../controls/ColorPicker";
import { FontSizeControls } from "../controls/FontSizeControls";
import {
  BACKGROUND_OPTIONS,
  COLOR_OPTIONS,
  type TextFormatting,
} from "../../../../types/textBox";

interface TextToolbarProps {
  formatting: TextFormatting;
  onUpdateProperty: <K extends keyof TextFormatting>(
    property: K, 
    value: TextFormatting[K]
  ) => void;
  onFontSizeChange: (change: number) => void;
  onClick?: (e: React.MouseEvent) => void;
  onMouseDown?: () => void;
}

const TextToolbar: React.FC<TextToolbarProps> = ({
  formatting,
  onUpdateProperty,
  onFontSizeChange,
  onClick,
  onMouseDown,
}) => {
  return (
    <div
      className="absolute -top-2 left-1/2 transform -translate-x-1/2 bg-white rounded-lg shadow-lg border p-1 flex items-center gap-2 z-50"
      onClick={(e) => {
        if (onClick) {
          onClick(e);
        }
        e.stopPropagation();
      }}
      onMouseDown={(e) => {
        if (onMouseDown) {
          onMouseDown();
        }
        e.preventDefault();
      }}
    >
      <FontSizeControls
        fontSize={formatting.fontSize}
        onDecrease={() => onFontSizeChange(-2)}
        onIncrease={() => onFontSizeChange(2)}
      />

      <div className="border border-neutral-200 h-6 mx-1" />

      <TextAlignmentControls
        currentAlign={formatting.textAlign}
        onChange={(align) => onUpdateProperty("textAlign", align)}
      />

      <div className="border border-neutral-200 h-6 mx-1" />

      <ColorPicker
        type="text"
        color={formatting.color}
        onChange={(color) => onUpdateProperty("color", color)}
        options={COLOR_OPTIONS}
        isLabelVisible={true}
      />

      <ColorPicker
        type="background"
        color={formatting.backgroundColor}
        onChange={(color) => onUpdateProperty("backgroundColor", color)}
        options={BACKGROUND_OPTIONS}
        isLabelVisible={true}
      />
    </div>
  );
};

export default TextToolbar;
