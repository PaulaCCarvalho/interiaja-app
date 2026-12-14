import { AlertCircle } from "lucide-react";

interface WarningMessageProps {
  optionCount: number;
  maxRecommended: number;
  chartType: string;
}

export const WarningMessage: React.FC<WarningMessageProps> = ({
  optionCount,
  maxRecommended,
  chartType,
}) => (
  <div className="bg-amber-50 border border-amber-200 rounded-lg p-2">
    <p className="text-amber-800 text-sm text-justify flex items-center justify-center gap-4">
      <AlertCircle className="h-4 w-4 flex-shrink-0" />
      Este slide contém um número elevado de opções ({optionCount}), o que pode
      dificultar a leitura e a compreensão dos resultados pelos participantes no
      gráfico de {chartType}. Considere agrupar ou filtrar para melhor
      visualização em no máximo {maxRecommended} opções.
    </p>
  </div>
);
