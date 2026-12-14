import { BarChart } from "../../../../../charts/BarChart";
import type { ChartOption } from "../../../../../../types/charts";
import type { ViewMode } from "../../../../../../types/slides";

interface BarsChartRendererProps {
  options: ChartOption[];
  maxCount: number;
  isAnimating: boolean;
  selectedOption: string | null;
  showPercentage: boolean;
  containerClass: string;
  mode: ViewMode;
}

export const BarsChartRenderer: React.FC<BarsChartRendererProps> = ({
  options,
  maxCount,
  isAnimating,
  selectedOption,
  showPercentage,
  containerClass,
  mode,
}) => (
  <div className="w-full min-w-0 overflow-x-auto overflow-y-hidden px-2 pb-2">
    <div className={`${containerClass} min-w-full w-max`}>
      {options.map((option, index) => (
        <BarChart
          key={option.id}
          option={option}
          maxCount={maxCount}
          index={index}
          totalOptions={options.length}
          isAnimating={isAnimating && selectedOption === option.id}
          showPercentage={showPercentage}
          mode={mode}
        />
      ))}
    </div>
  </div>
);