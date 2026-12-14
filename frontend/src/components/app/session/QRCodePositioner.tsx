import {
  Move,
  ArrowUpLeft,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowDownRight,
} from "lucide-react";
import { Button } from "../../ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "../../ui/popover";
import { QRCodeDisplay } from "./QRCodeDisplay";

const QRCodePositioner: React.FC<{
  code: string;
  onPositionChange: (position: string) => void;
  currentPosition: string;
}> = ({ code, onPositionChange, currentPosition }) => {
  const positions = [
    {
      value: "top-left",
      label: "Superior Esquerdo",
      icon: ArrowUpLeft,
      size: 16,
    },
    {
      value: "top-right",
      label: "Superior Direito",
      icon: ArrowUpRight,
      size: 16,
    },
    {
      value: "bottom-left",
      label: "Inferior Esquerdo",
      icon: ArrowDownLeft,
      size: 16,
    },
    {
      value: "bottom-right",
      label: "Inferior Direito",
      icon: ArrowDownRight,
      size: 16,
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex justify-center">
        <QRCodeDisplay code={code} size={250} />
      </div>

      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-1 text-xs text-gray-600 font-medium">
            Escaneie para entrar na sessão
          </div>

          <div className="flex items-center gap-1 text-xs text-gray-700">
            Código: <span className="font-mono font-bold">{code}</span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <Move className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-48 p-2" align="end">
              <div className="space-y-1">
                {positions.map((position) => {
                  const IconComponent = position.icon;
                  return (
                    <Button
                      key={position.value}
                      variant="ghost"
                      size="sm"
                      onClick={() => onPositionChange(position.value)}
                      className={`w-full justify-start ${
                        currentPosition === position.value
                          ? "bg-accent text-accent-foreground"
                          : ""
                      }`}
                    >
                      <IconComponent
                        className={`h-${position.size} w-${position.size} mr-2`}
                      />
                      {position.label}
                    </Button>
                  );
                })}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>
    </div>
  );
};

export { QRCodePositioner };
