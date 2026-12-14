import { FilterX } from "lucide-react";
import type { ReportsFiltersInterface as FiltersType } from "../../../types/reports";
import { Button } from "../../ui/button";
import { Label } from "../../ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../ui/select";
import { useMemo } from "react";

export interface ReportsFiltersProps {
  filters: FiltersType;
  onDateRangeChange: (value: string) => void;
  onClearFilters: () => void;
}

const DEFAULT_FILTERS = {
  dateRange: "month" as const,
};

export function ReportsFilters({
  filters,
  onDateRangeChange,
  onClearFilters,
}: ReportsFiltersProps) {
  const hasActiveFilters = useMemo(() => {
    return filters.dateRange !== DEFAULT_FILTERS.dateRange;
  }, [filters]);

  return (
    <div className="flex flex-wrap items-end w-full gap-4">
      {/* Período */}
      <div className="space-y-2">
        <Label>Período</Label>
        <Select value={filters.dateRange} onValueChange={onDateRangeChange}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Selecionar período" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todo o período</SelectItem>
            <SelectItem value="today">Hoje</SelectItem>
            <SelectItem value="week">Últimos 7 dias</SelectItem>
            <SelectItem value="month">Últimos 30 dias</SelectItem>
            <SelectItem value="custom">Personalizado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {hasActiveFilters && (
        <Button
          variant="outline"
          size="default"
          onClick={onClearFilters}
          className="gap-2 h-10 text-red-400 hover:text-red-500 hover:bg-red-50"
        >
          <FilterX className="h-4 w-4" />
          Limpar Filtros
        </Button>
      )}
    </div>
  );
}