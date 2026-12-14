import React, { useCallback } from "react";
import type { WordCloudSidebarProps } from "../../../../../types/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "../../../../ui/card";
import { Label } from "../../../../ui/label";
import { Input } from "../../../../ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../../ui/select";
import { Switch } from "../../../../ui/switch";
import { Separator } from "../../../../ui/separator";
import { Users, Layout, Info, Eye, EyeOff, Settings2 } from "lucide-react";
import {
  SpiralLayout,
  type WordCloudSlide,
} from "../../../../../types/wordCloud";

const ROTATION_OPTIONS = [
  { value: "0", label: "Horizontal (0°)" },
  { value: "45", label: "Diagonal (45°)" },
  { value: "90", label: "Vertical (90°)" },
  { value: "random", label: "Aleatória" },
];

const SPIRAL_OPTIONS = [
  {
    value: SpiralLayout.ARCHIMEDEAN,
    label: "Espiral Clássica",
    description: "Layout circular orgânico",
  },
  {
    value: SpiralLayout.RETANGULAR,
    label: "Retangular",
    description: "Layout mais ordenado",
  },
];

const SectionHeader: React.FC<{
  icon: React.ReactNode;
  title: string;
  description?: string;
}> = ({ icon, title, description }) => (
  <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
    <div className="text-neutral-600 mt-0.5 shrink-0">{icon}</div>
    <div className="min-w-0">
      <h3 className="font-semibold text-gray-800 text-sm sm:text-md leading-tight">
        {title}
      </h3>
      {description && (
        <p className="text-[10px] sm:text-xs text-gray-500 mt-1">
          {description}
        </p>
      )}
    </div>
  </div>
);

const InfoTooltip: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="flex items-center gap-1 text-[10px] sm:text-xs text-gray-500">
    <Info className="h-3 w-3 shrink-0" />
    {children}
  </div>
);

export const WordCloudSidebar: React.FC<WordCloudSidebarProps> = ({
  slide,
  onUpdateSlide,
}) => {
  const isSavedInSession = !!slide.sessionId;
  const hasData =
    (slide.submissions && slide.submissions.length > 0) || isSavedInSession;
  const showResults = slide.settings.showResults ?? false;

  const handleSettingsChange = useCallback(
    (newSettings: Partial<WordCloudSlide["settings"]>): void => {
      onUpdateSlide({
        ...slide,
        settings: {
          ...slide.settings,
          ...newSettings,
        },
      });
    },
    [onUpdateSlide, slide],
  );

  return (
    <div className="flex h-full w-full min-h-0">
      <Card className="overflow-y-auto flex-1 min-h-0 shadow-sm border-gray-200">
        <CardHeader className="p-2">
          <CardTitle className="flex gap-2 font-semibold text-neutral-800 text-sm sm:text-lg leading-tight">
           <Settings2 className="h-4 w-4 sm:h-5 sm:w-5 text-neutral-800 shrink-0" />
            Configuração da Nuvem de Palavras
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4 sm:space-y-6 p-3 sm:p-4 pt-0 sm:pt-0">
          {hasData && (
            <div className="space-y-3 sm:space-y-4">
              <div className="space-y-2 sm:space-y-3 p-2 sm:p-3 bg-gray-50 rounded-lg border border-gray-100">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <Label className="text-xs sm:text-sm font-medium text-gray-700 flex items-center gap-1.5 sm:gap-2">
                      {showResults ? (
                        <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-green-600 shrink-0" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-gray-400 shrink-0" />
                      )}
                      <span>Mostrar Resultados da Sessão</span>
                    </Label>
                    <p className="text-[10px] sm:text-xs text-gray-500">
                      {showResults
                        ? "Os dados da sessão estão visíveis para os participantes"
                        : "Os dados da sessão estão ocultos durante a edição das apresentações."}
                    </p>
                  </div>
                  <Switch
                    checked={showResults}
                    onCheckedChange={(checked) => {
                      handleSettingsChange({ showResults: checked });
                    }}
                    className="shrink-0"
                  />
                </div>
              </div>
              <Separator />
            </div>
          )}

          <div className="space-y-3 sm:space-y-4">
            <SectionHeader
              icon={<Users className="h-4 w-4" />}
              title="Controle de Participação"
            />

            <div className="space-y-2 sm:space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="submission-limit"
                  className="text-xs sm:text-sm font-medium text-gray-700"
                >
                  Limitar Submissões
                </Label>
                <Switch
                  id="submission-limit"
                  checked={slide.settings.maxSubmissions > 0}
                  onCheckedChange={(checked) =>
                    handleSettingsChange({ maxSubmissions: checked ? 100 : 0 })
                  }
                />
              </div>

              {slide.settings.maxSubmissions > 0 && (
                <div className="space-y-2 ml-3 sm:ml-4">
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min="1"
                      max="1000"
                      value={slide.settings.maxSubmissions}
                      onChange={(e) =>
                        handleSettingsChange({
                          maxSubmissions: Math.max(
                            1,
                            parseInt(e.target.value) || 1,
                          ),
                        })
                      }
                      className="w-16 sm:w-20 h-8 sm:h-9 text-xs sm:text-sm"
                    />
                    <span className="text-[10px] sm:text-sm text-gray-600">
                      caracteres por envio
                    </span>
                  </div>
                  <InfoTooltip>
                    Número máximo de caracteres que podem ser enviadas
                  </InfoTooltip>
                </div>
              )}
            </div>

            <div className="space-y-2 sm:space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="display-limit"
                  className="text-xs sm:text-sm font-medium text-gray-700"
                >
                  Limitar Visualização
                </Label>
                <Switch
                  id="display-limit"
                  checked={slide.settings.maxDisplayWords > 0}
                  onCheckedChange={(checked) =>
                    handleSettingsChange({
                      maxDisplayWords: checked ? 1000 : 0,
                    })
                  }
                />
              </div>

              {slide.settings.maxDisplayWords > 0 && (
                <div className="space-y-2 ml-3 sm:ml-4">
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min="1"
                      max="500"
                      value={slide.settings.maxDisplayWords}
                      onChange={(e) =>
                        handleSettingsChange({
                          maxDisplayWords: Math.max(
                            1,
                            parseInt(e.target.value) || 1,
                          ),
                        })
                      }
                      className="w-16 sm:w-20 h-8 sm:h-9 text-xs sm:text-sm"
                    />
                    <span className="text-[10px] sm:text-sm text-gray-600">
                      máximo exibidas
                    </span>
                  </div>
                  <InfoTooltip>
                    Número máximo de palavras que serão exibidas na nuvem
                  </InfoTooltip>
                </div>
              )}
            </div>
          </div>

          <Separator />

          <div className="space-y-3 sm:space-y-4">
            <SectionHeader
              icon={<Layout className="h-4 w-4" />}
              title="Layout da Nuvem"
            />

            <div>
              <Label className="text-xs sm:text-sm">Formato</Label>
              <Select
                value={slide.settings.spiral}
                onValueChange={(val: SpiralLayout) =>
                  handleSettingsChange({ spiral: val })
                }
              >
                <SelectTrigger className="w-full mt-1 h-9 sm:h-10 text-xs sm:text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="z-[100]">
                  {SPIRAL_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs sm:text-sm">Rotação</Label>
              <Select
                value={String(slide.settings.rotation ?? "")}
                onValueChange={(val) =>
                  handleSettingsChange({
                    rotation: val === "random" ? "random" : parseInt(val),
                  })
                }
              >
                <SelectTrigger className="w-full mt-1 h-9 sm:h-10 text-xs sm:text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="z-[100]">
                  {ROTATION_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};