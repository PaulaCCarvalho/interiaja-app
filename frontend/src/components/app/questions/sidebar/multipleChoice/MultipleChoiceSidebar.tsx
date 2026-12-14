import React, {
  useState,
  useEffect,
  type ForwardRefExoticComponent,
  type RefAttributes,
  useMemo,
  useCallback,
} from "react";
import {
  BarChart3,
  PieChart,
  Circle,
  Plus,
  ArrowLeft,
  LifeBuoy,
  CircleQuestionMark,
  type LucideProps,
  Settings2,
} from "lucide-react";
import { OptionItem } from "./OptionItem";
import { Card, CardContent, CardHeader, CardTitle } from "../../../../ui/card";
import { Label } from "../../../../ui/label";
import { Button } from "../../../../ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../../../../ui/tooltip";
import { Switch } from "../../../../ui/switch";
import { Input } from "../../../../ui/input";
import type { MultipleChoiceSidebarProps } from "../../../../../types/sidebar";
import type {
  MultipleChoiceOption,
  ChartViewType,
} from "../../../../../types/multipleChoice";
import { Separator } from "../../../../ui/separator";
import { CHART_COLORS } from "@/types/textBox";

const MultipleChoiceSidebar: React.FC<MultipleChoiceSidebarProps> = ({
  slide,
  onUpdateSlide,
  viewType,
  setViewType,
  showPercentage,
  setShowPercentage,
  onAddOption,
}) => {
  const [isQuizMode, setIsQuizMode] = useState(() => {
    return slide.options.some((option) => option.isCorrect);
  });

  const correctAnswersCount = slide.options.filter(
    (option) => option.isCorrect,
  ).length;

  useEffect(() => {
    if (slide.settings.layout && slide.settings.layout !== viewType) {
      setViewType(slide.settings.layout);
    }
  }, [slide.settings.layout, viewType, setViewType]);

  const optionsWithColors = useMemo(() => {
    return slide.options.map((option) => ({
      ...option,
      color: option.color || "#3b82f6",
    }));
  }, [slide.options]);

  const handleAddOption = () => {
    const optionNumber = slide.options.length + 1;
    const defaultText = `Opção ${optionNumber}`;

    const usedColors = new Set(slide.options.map((opt) => opt.color));
    const availableColor =
      CHART_COLORS.find((c) => !usedColors.has(c)) || CHART_COLORS[0];

    onAddOption(defaultText, availableColor);
  };

  const handleUpdateOption = useCallback(
    (
      optionId: string,
      updates: { text?: string; color?: string; isCorrect?: boolean },
    ) => {
      const updatedOptions = slide.options.map((option) => {
        if (option.id === optionId) {
          return { ...option, ...updates };
        }
        return option;
      });

      onUpdateSlide({
        ...slide,
        options: updatedOptions,
      });
    },
    [slide, onUpdateSlide],
  );

  const handleDeleteOption = (optionId: string) => {
    if (slide.options.length <= 1) return;

    const updatedOptions = slide.options.filter(
      (option) => option.id !== optionId,
    );
    onUpdateSlide({
      ...slide,
      options: updatedOptions,
    });
  };

  const handleQuizModeToggle = (checked: boolean) => {
    setIsQuizMode(checked);

    let updatedOptions = slide.options;
    let updatedSettings = { ...slide.settings };

    if (!checked) {
      updatedOptions = slide.options.map((option) => ({
        ...option,
        isCorrect: false,
      }));
      updatedSettings = {
        ...updatedSettings,
        showResults: false,
      };
    } else {
      if (correctAnswersCount === 0) {
        updatedOptions = slide.options.map((option, index) => ({
          ...option,
          isCorrect: index === 0,
        }));
      }
      updatedSettings = {
        ...updatedSettings,
        showResults: true,
      };
    }

    onUpdateSlide({
      ...slide,
      options: updatedOptions,
      settings: updatedSettings,
    });
  };

  const handleMultipleSelectionsToggle = (checked: boolean) => {
    onUpdateSlide({
      ...slide,
      settings: {
        ...slide.settings,
        allowMultipleSelections: checked,
        selectionsPerParticipant: checked
          ? slide.settings.selectionsPerParticipant || 2
          : 1,
      },
    });
  };

  const handleSelectionsPerParticipantChange = (value: number) => {
    const maxSelections = Math.max(1, Math.min(slide.options.length, value));
    onUpdateSlide({
      ...slide,
      settings: {
        ...slide.settings,
        selectionsPerParticipant: maxSelections,
      },
    });
  };

  const handleRandomizeOptionsToggle = (checked: boolean) => {
    onUpdateSlide({
      ...slide,
      settings: {
        ...slide.settings,
        randomizeOptions: checked,
      },
    });
  };

  const handleShowResultsToggle = (checked: boolean) => {
    onUpdateSlide({
      ...slide,
      settings: {
        ...slide.settings,
        showResults: checked,
      },
    });
  };

  const handleShowPercentageToggle = (checked: boolean) => {
    onUpdateSlide({
      ...slide,
      settings: {
        ...slide.settings,
        showAsPercentage: checked,
      },
    });
    setShowPercentage(checked);
  };

  const handleMaxVotesChange = (value: number) => {
    onUpdateSlide({
      ...slide,
      settings: {
        ...slide.settings,
        maxVotes: value,
      },
    });
  };

  const handleLayoutChange = (newLayout: ChartViewType) => {
    onUpdateSlide({
      ...slide,
      settings: {
        ...slide.settings,
        layout: newLayout,
      },
    });
    setViewType(newLayout);
  };

  const reachedOptionLimit = () => slide.options.length >= 30;

  const canUseDonut = slide.options.length <= 10;
  const canUsePie = slide.options.length <= 10;
  const canUseDots = slide.options.length <= 12;

  const viewTypes: {
    value: ChartViewType;
    label: string;
    icon: ForwardRefExoticComponent<
      Omit<LucideProps, "ref"> & RefAttributes<SVGSVGElement>
    >;
    disabled: boolean;
  }[] = [
    { value: "bars", label: "Barras", icon: BarChart3, disabled: false },
    { value: "donut", label: "Rosca", icon: LifeBuoy, disabled: !canUseDonut },
    { value: "pie", label: "Pizza", icon: PieChart, disabled: !canUsePie },
    { value: "dots", label: "Pontos", icon: Circle, disabled: !canUseDots },
  ];

  const checkHasManyOptions = () => {
    switch (viewType) {
      case "bars":
        return slide.options.length > 25;
      case "donut":
        return slide.options.length > 10;
      case "pie":
        return slide.options.length > 10;
      case "dots":
        return slide.options.length > 12;
      default:
        return false;
    }
  };

  return (
    <div className="flex gap-3 h-full w-full min-h-0 group">
      <Card className="overflow-y-auto flex-1 min-h-0 transition-all">
        <CardHeader className="p-2">
          <CardTitle className="flex items-center gap-2">
            <span className="flex gap-2 font-semibold text-neutral-800 text-sm sm:text-lg leading-tight">
              <Settings2 className="flex gap-2 h-4 w-4 sm:h-5 sm:w-5 text-neutral-800 shrink-0" />
              Configuração Múltipla Escolha
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 sm:space-y-6 p-3 sm:p-6 pt-0 sm:pt-0">
          {/* Tipo de Visualização */}
          <div className="space-y-3 sm:space-y-4">
            <div className="space-y-2 sm:space-y-3">
              <Label className="text-neutral-600 text-xs sm:text-sm font-bold">
                Tipo de Visualização
              </Label>
              <div className="grid grid-cols-4 gap-1.5 sm:gap-3">
                <TooltipProvider>
                  {viewTypes.map((view) => {
                    const IconComponent = view.icon;
                    const isActive = viewType === view.value;
                    return (
                      <Tooltip key={view.value}>
                        <TooltipTrigger asChild>
                          <Button
                            variant={isActive ? "default" : "outline"}
                            onClick={() => handleLayoutChange(view.value)}
                            className="w-full h-9 sm:h-10 p-0 sm:p-2"
                            disabled={view.disabled}
                          >
                            <IconComponent className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{view.label}</p>
                        </TooltipContent>
                      </Tooltip>
                    );
                  })}
                </TooltipProvider>
              </div>
            </div>

            <div className="space-y-2 sm:space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="show-percentage"
                  className="text-neutral-700 text-xs sm:text-sm"
                >
                  Mostrar Porcentagens
                </Label>
                <Switch
                  id="show-percentage"
                  checked={slide.settings.showAsPercentage || showPercentage}
                  onCheckedChange={handleShowPercentageToggle}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Opções */}
          <div className="space-y-3 sm:space-y-4">
            <div className="space-y-2 sm:space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-neutral-700 font-bold text-xs sm:text-sm">
                  Opções
                </Label>
                <span className="text-[10px] sm:text-xs text-gray-500">
                  {slide.options.length} opção(s)
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <Label
                    htmlFor="quiz-mode"
                    className="text-neutral-700 text-xs sm:text-sm"
                  >
                    Modo Quiz
                  </Label>
                  <Tooltip>
                    <TooltipTrigger tabIndex={-1}>
                      <CircleQuestionMark className="size-3.5 sm:size-4 text-neutral-600" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="text-md font-medium">
                        Escolha uma ou mais opções como respostas corretas.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <Switch
                  id="quiz-mode"
                  checked={isQuizMode}
                  onCheckedChange={handleQuizModeToggle}
                />
              </div>

              {/* Lista de opções — altura reduzida no mobile */}
              <div className="space-y-2 max-h-40 sm:max-h-60 overflow-y-auto pr-1 sm:pr-2 py-1">
                {optionsWithColors.map((option: MultipleChoiceOption) => (
                  <OptionItem
                    key={option.id}
                    option={option}
                    onUpdate={handleUpdateOption}
                    onDelete={handleDeleteOption}
                    isDeletable={slide.options.length > 1}
                    isQuizMode={isQuizMode}
                  />
                ))}
              </div>
            </div>

            {checkHasManyOptions() && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-2">
                <p className="text-amber-800 text-[10px] sm:text-xs text-justify flex items-center justify-center gap-2">
                  Este slide contém um número elevado de opções. Recomenda-se
                  agrupar ou filtrar os itens para facilitar a visualização.
                </p>
              </div>
            )}

            <div className="space-y-2 sm:space-y-3">
              <Label className="text-neutral-700 text-xs sm:text-sm">
                Adicionar Opções
              </Label>
              <Button
                onClick={handleAddOption}
                variant="outline"
                className="w-full gap-2 h-9 sm:h-10 text-xs sm:text-sm"
                disabled={reachedOptionLimit()}
              >
                <Plus className="h-4 w-4" />
                Adicionar opção
              </Button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <Label
                  htmlFor="multiple-selections"
                  className="text-neutral-700 text-xs sm:text-sm"
                >
                  Selecionar várias opções
                </Label>
                <Tooltip>
                  <TooltipTrigger tabIndex={-1}>
                    <CircleQuestionMark className="size-3.5 sm:size-4 text-neutral-600" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-md font-medium">
                      Permite que os participantes selecionem mais de uma opção.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <Switch
                id="multiple-selections"
                checked={slide.settings.allowMultipleSelections || false}
                onCheckedChange={handleMultipleSelectionsToggle}
              />
            </div>

            {slide.settings.allowMultipleSelections && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 min-w-0">
                    <Label
                      htmlFor="selections-per-participant"
                      className="text-neutral-700 text-xs sm:text-sm"
                    >
                      Seleções por participante
                    </Label>
                    <Tooltip>
                      <TooltipTrigger tabIndex={-1}>
                        <CircleQuestionMark className="size-3.5 sm:size-4 text-neutral-600" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="text-md font-medium">
                          Quantidade máxima de opções que um participante pode
                          selecionar.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <Input
                    id="selections-per-participant"
                    type="number"
                    min="1"
                    max={slide.options.length}
                    value={slide.settings.selectionsPerParticipant || 2}
                    onChange={(e) =>
                      handleSelectionsPerParticipantChange(
                        parseInt(e.target.value) || 1,
                      )
                    }
                    className="w-16 sm:w-20 h-8 sm:h-9 text-xs sm:text-sm shrink-0"
                  />
                </div>
              </div>
            )}
          </div>

          <Separator />

          {/* Comportamento */}
          <div className="space-y-3 sm:space-y-4">
            <Label className="text-neutral-700 text-xs sm:text-sm font-bold">
              Comportamento
            </Label>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <Label
                  htmlFor="randomize-options"
                  className="text-neutral-700 text-xs sm:text-sm"
                >
                  Randomizar opções
                </Label>
                <Tooltip>
                  <TooltipTrigger tabIndex={-1}>
                    <CircleQuestionMark className="size-3.5 sm:size-4 text-neutral-600" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-md font-medium">
                      Mostrar as opções em ordem aleatória para os
                      participantes.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <Switch
                id="randomize-options"
                checked={slide.settings.randomizeOptions || false}
                onCheckedChange={handleRandomizeOptionsToggle}
              />
            </div>

            {isQuizMode && (
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Label
                    htmlFor="show-results"
                    className="text-neutral-700 text-xs sm:text-sm"
                  >
                    Mostrar Resultados
                  </Label>
                  <Tooltip>
                    <TooltipTrigger tabIndex={-1}>
                      <CircleQuestionMark className="size-3.5 sm:size-4 text-neutral-600" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="text-md font-medium">
                        Após o envio, mostra quais opções estão corretas.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <Switch
                  id="show-results"
                  checked={slide.settings.showResults ?? true}
                  onCheckedChange={handleShowResultsToggle}
                />
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <Label
                    htmlFor="max-votes"
                    className="text-neutral-700 text-xs sm:text-sm"
                  >
                    Respostas por usuário
                  </Label>
                  <Tooltip>
                    <TooltipTrigger tabIndex={-1}>
                      <CircleQuestionMark className="size-3.5 sm:size-4 text-neutral-600" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="text-md font-medium">
                        Número máximo de respostas que o usuário pode enviar
                        para esta pergunta.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <Input
                  id="max-votes"
                  type="number"
                  min="1"
                  value={slide.settings.maxVotes || 1}
                  onChange={(e) =>
                    handleMaxVotesChange(parseInt(e.target.value) || 1)
                  }
                  className="w-16 sm:w-20 h-8 sm:h-9 text-xs sm:text-sm shrink-0"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export { MultipleChoiceSidebar };