import { useState } from "react";
import { Button } from "../../../ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "../../../ui/popover";

interface ColorPickerProps {
  type: "text" | "background";
  color: string;
  onChange: (color: string) => void;
  options: string[];
  isLabelVisible?: boolean;
}

const ColorOption: React.FC<{
  color: string;
  isSelected: boolean;
  onClick: () => void;
}> = ({ color, isSelected, onClick }) => (
  <button
    className={`w-6 h-6 rounded border-2 hover:scale-110 transition-transform ${
      isSelected ? "ring-2 ring-blue-500 ring-offset-1" : ""
    }`}
    style={{
      backgroundColor: color,
      borderColor: isSelected ? "#3b82f6" : "#e5e7eb",
    }}
    onClick={(e) => {
      e.preventDefault();
      e.stopPropagation();
      onClick();
    }}
    title={color}
    type="button"
  />
);

export const ColorPicker: React.FC<ColorPickerProps> = ({
  type,
  color,
  onChange,
  options,
  isLabelVisible = true,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const currentColor = color || "#3b82f6";

  const handleColorSelect = (selectedColor: string) => {
    onChange(selectedColor);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          className="gap-2"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsOpen(true);
          }}
        >
          <div
            className="w-4 h-4 rounded border"
            style={{ backgroundColor: currentColor }}
          />
          {isLabelVisible && (type === "text" ? "Texto" : "Fundo")}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-48 p-3">
        <div
          className={`grid ${
            type === "text" ? "grid-cols-6" : "grid-cols-5"
          } gap-2`}
        >
          {options.map((option, index) => (
            <ColorOption
              key={`${type}-${option}-${index}`}
              color={option}
              isSelected={currentColor === option}
              onClick={() => handleColorSelect(option)}
            />
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
};