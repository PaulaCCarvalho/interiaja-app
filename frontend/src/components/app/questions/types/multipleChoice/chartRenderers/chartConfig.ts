import type { ChartConfig } from "../../../../../../types/charts";

export const CHART_CONFIG: Record<string, ChartConfig> = {
  bars: {
    maxOptions: 30,
    warningThreshold: 31,
    containerClass: "flex justify-center items-start py-4 min-h-64 overflow-x-auto w-full",
    chartType: "barras",
  },
  donut: {
    maxOptions: 10,
    warningThreshold: 10,
    containerClass: "flex justify-center items-center py-4 min-h-64",
    chartType: "rosquinha",
  },
  pie: {
    maxOptions: 10,
    warningThreshold: 10,
    containerClass: "flex justify-center items-center py-4 min-h-64",
    chartType: "pizza",
  },
  dots: {
    maxOptions: 12,
    warningThreshold: 12,
    containerClass: "flex justify-center items-center w-full py-2 overflow-x-auto",
    chartType: "pontos",
  },
} as const;