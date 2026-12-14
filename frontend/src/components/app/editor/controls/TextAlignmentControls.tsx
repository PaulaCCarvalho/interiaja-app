import { AlignCenter, AlignLeft, AlignRight } from "lucide-react";
import type { TextAlign } from "../../../../types/textBox";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../../ui/tooltip";
import { Button } from "../../../ui/button";

interface TextAlignmentControlsProps {
  currentAlign: TextAlign;
  onChange: (align: TextAlign) => void;
}

export const TextAlignmentControls: React.FC<TextAlignmentControlsProps> = ({
  currentAlign,
  onChange,
}) => {
  const alignments = [
    {
      align: "left" as const,
      icon: (props: React.SVGProps<SVGSVGElement>) => <AlignLeft {...props} />,
      label: "esquerda",
    },
    {
      align: "center" as const,
      icon: (props: React.SVGProps<SVGSVGElement>) => (
        <AlignCenter {...props} />
      ),
      label: "centro",
    },
    {
      align: "right" as const,
      icon: (props: React.SVGProps<SVGSVGElement>) => <AlignRight {...props} />,
      label: "direita",
    },
  ];

  return (
    <div className="flex gap-1.5">
      {alignments.map(({ align, icon: Icon, label }) => (
        <Tooltip key={align}>
          <TooltipTrigger asChild>
            <Button
              size="sm"
              variant={currentAlign === align ? "default" : "outline"}
              onClick={() => onChange(align)}
            >
              <Icon className="h-2 w-2" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Alinhar à {label}</TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
};
