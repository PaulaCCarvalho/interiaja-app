import { CHART_CONFIG } from "./chartConfig";
import type { ChartRendererProps } from "../../../../../../types/charts";
import { WarningMessage } from "../WarningMessage";
import { BarsChartRenderer } from "./BarsChartRenderer";
import { StandardChartRenderer } from "./StandardChartRenderer";
import { DonutChart } from "../../../../../charts/DonutChart";
import { PieChart } from "../../../../../charts/PieChart";
import { DotsChart } from "../../../../../charts/DotsChart";

export const ChartRenderer: React.FC<ChartRendererProps> = ({
  viewType,
  surveyData,
  maxCount,
  isAnimating,
  selectedOption,
  showPercentage,
  mode
}) => {
  if (surveyData.options.length === 0) {
    return (
      <div className="flex items-center justify-center">
        <div className="text-center text-gray-500">
          <p className="text-lg font-semibold">Nenhuma opção disponível</p>
          <p className="text-sm">Adicione opções na barra lateral.</p>
        </div>
      </div>
    );
  }

  const config = CHART_CONFIG[viewType];
  const shouldShowWarning = surveyData.options.length > config.warningThreshold;

  if (shouldShowWarning) {
    return (
      <WarningMessage
        optionCount={surveyData.options.length}
        maxRecommended={config.maxOptions}
        chartType={config.chartType}
      />
    );
  }

  switch (viewType) {
    case "bars":
      return (
        <BarsChartRenderer
          options={surveyData.options}
          maxCount={maxCount}
          isAnimating={isAnimating}
          selectedOption={selectedOption}
          showPercentage={showPercentage}
          containerClass={config.containerClass}
          mode={mode}
        />
      );
    case "donut":
      return (
        <StandardChartRenderer
          options={surveyData.options}
          totalVotes={surveyData.totalVotes}
          showPercentage={showPercentage}
          containerClass={config.containerClass}
          ChartComponent={DonutChart}
        />
      );
    case "pie":
      return (
        <StandardChartRenderer
          options={surveyData.options}
          totalVotes={surveyData.totalVotes}
          showPercentage={showPercentage}
          containerClass={config.containerClass}
          ChartComponent={PieChart}
        />
      );
    case "dots":
      return (
        <StandardChartRenderer
          options={surveyData.options}
          totalVotes={surveyData.totalVotes}
          showPercentage={showPercentage}
          containerClass={config.containerClass}
          ChartComponent={DotsChart}
        />
      );
    default:
      return null;
  }
};