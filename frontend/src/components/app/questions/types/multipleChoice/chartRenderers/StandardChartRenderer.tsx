import type { ChartOption } from "../../../../../../types/charts";

interface StandardChartRendererProps {
  options: ChartOption[];
  totalVotes: number;
  showPercentage: boolean;
  containerClass: string;
  ChartComponent: React.ComponentType<{
    options: ChartOption[];
    totalVotes: number;
    showPercentage: boolean;
  }>;
}

export const StandardChartRenderer: React.FC<StandardChartRendererProps> = ({
  options,
  totalVotes,
  showPercentage,
  containerClass,
  ChartComponent,
}) => (
  <div className={containerClass}>
    <ChartComponent
      options={options}
      totalVotes={totalVotes}
      showPercentage={showPercentage}
    />
  </div>
);