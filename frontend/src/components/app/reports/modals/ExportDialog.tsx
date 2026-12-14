import { DownloadCloud } from "lucide-react";
import type { ExportFormat, ExportType } from "../../../../types/reports";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../ui/dialog";
import { Label } from "../../../ui/label";
import { RadioGroup, RadioGroupItem } from "../../../ui/radio-group";
import { Checkbox } from "../../../ui/checkbox";
import { Button } from "../../../ui/button";

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exportFormat: ExportFormat;
  exportType: ExportType;
  onFormatChange: (format: ExportFormat) => void;
  onTypeChange: (type: ExportType) => void;
  onExport: () => void;
}

export function ExportDialog({
  open,
  onOpenChange,
  exportFormat,
  exportType,
  onFormatChange,
  onTypeChange,
  onExport,
}: ExportDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1rem)] sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg sm:text-xl">Exportar Dados</DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            Escolha o formato e o tipo de dados para exportar
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2 sm:py-4">
          <div className="space-y-2">
            <Label className="text-sm">Formato</Label>
            <RadioGroup
              value={exportFormat}
              onValueChange={(value) => onFormatChange(value as ExportFormat)}
              className="flex flex-col space-y-2"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="json" id="json" />
                <Label htmlFor="json" className="text-sm cursor-pointer">
                  JSON - Dados completos
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="csv" id="csv" />
                <Label htmlFor="csv" className="text-sm cursor-pointer">
                  CSV - Planilha
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="pdf" id="pdf" />
                <Label htmlFor="pdf" className="text-sm cursor-pointer">
                  PDF - Relatório formatado
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label className="text-sm">Dados</Label>
            <RadioGroup
              value={exportType}
              onValueChange={(value) => onTypeChange(value as ExportType)}
              className="flex flex-col space-y-2"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="all" id="all" />
                <Label htmlFor="all" className="text-sm cursor-pointer">
                  Todos os dados
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="filtered" id="filtered" />
                <Label htmlFor="filtered" className="text-sm cursor-pointer">
                  Apenas dados filtrados
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="selected" id="selected" />
                <Label htmlFor="selected" className="text-sm cursor-pointer">
                  Dados selecionados
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label className="text-sm">Opções adicionais</Label>
            <div className="flex items-center space-x-2">
              <Checkbox id="includeHeaders" defaultChecked />
              <Label htmlFor="includeHeaders" className="text-sm cursor-pointer">
                Incluir cabeçalhos
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox id="includeMetadata" defaultChecked />
              <Label htmlFor="includeMetadata" className="text-sm cursor-pointer">
                Incluir metadados
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox id="anonymize" />
              <Label htmlFor="anonymize" className="text-sm cursor-pointer">
                Anonimizar participantes
              </Label>
            </div>
          </div>
        </div>

        <DialogFooter className="flex-col-reverse sm:flex-row gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full sm:w-auto"
          >
            Cancelar
          </Button>
          <Button onClick={onExport} className="w-full sm:w-auto">
            <DownloadCloud className="h-4 w-4 mr-2" />
            Exportar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}