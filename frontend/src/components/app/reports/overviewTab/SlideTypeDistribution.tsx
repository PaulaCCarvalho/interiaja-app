/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../../ui/card";
import { ResponsiveContainer, PieChart, Pie, Tooltip } from "recharts";
import { COLORS_GRAPHICS } from "../../../../types/textBox";
import { SlideType, type SlideKind } from "../../../../types/slides";

interface SlideTypeDistributionProps {
  data: Array<{
    type: SlideType;
    count: number;
    responses: number;
  }>;
}

export function SlideTypeDistribution({ data }: SlideTypeDistributionProps) {
  const questionTypeMap: Record<SlideKind, string> = {
    MULTIPLE_CHOICE: "Múltipla escolha",
    WORD_CLOUD: "Nuvens de palavras",
    OPEN_ENDED: "Pergunta aberta",
    QUIZ: "Pergunta e resposta",
    RANKING: "Ranking",
    SCALE: "Escala",
    FLASHCARD: "Flashcards",
  };

  const chartData = data.map((item, index) => ({
    ...item,
    fill: COLORS_GRAPHICS[index % COLORS_GRAPHICS.length],
  }));

  return (
    <Card>
      <CardHeader className="p-3 sm:p-6">
        <CardTitle className="text-base sm:text-lg">
          Distribuição por Tipo de Slide
        </CardTitle>
        <CardDescription className="text-xs sm:text-sm">
          Quantidade de slides e respostas por tipo
        </CardDescription>
      </CardHeader>
      <CardContent className="p-2 sm:p-6 pt-0 sm:pt-0">
        {/* Altura menor no mobile (240px) para caber sem scroll vertical forçado */}
        <div className="h-[240px] sm:h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="count"
                nameKey="type"
                cx="50%"
                cy="50%"
                outerRadius="70%"
                fill="#8884d8"
                label={({ name, percent }) => {
                  const slideType = name as SlideKind;
                  const safePercent = percent ?? 0;
                  return `${questionTypeMap[slideType]} (${(
                    safePercent * 100
                  ).toFixed(0)}%)`;
                }}
                labelLine={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const data = payload[0].payload as {
                    type: SlideKind;
                    count: number;
                    responses: number;
                  };
                  return (
                    <div className="bg-background border rounded-lg shadow-lg p-3">
                      <p className="font-medium">
                        {questionTypeMap[data.type]}
                      </p>
                      <p className="text-sm">Slides: {data.count}</p>
                      <p className="text-sm">Respostas: {data.responses}</p>
                    </div>
                  );
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}