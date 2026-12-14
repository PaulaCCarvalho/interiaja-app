/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../ui/dialog";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { Textarea } from "../../ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../ui/select";
import { Checkbox } from "../../ui/checkbox";
import {
  ChartBarDecreasing,
  ChartNoAxesGantt,
  Loader2,
  MessageCircle,
  RulerDimensionLine,
  Sparkles,
  SquareStack,
  SwatchBook,
  type LucideIcon,
  Brain,
  Zap,
} from "lucide-react";
import { motion } from "motion/react";
import { SlideType, type SlideKind } from "../../../types/slides";
import { api } from "../../../lib/axiosConfig";
import { useToast } from "../../../hooks/useToast";
import { usePresentation } from "../../../contexts/presentation";

interface GeneratedSlide {
  type: SlideKind;
  question: string;
  options?: Array<{
    text: string;
    isCorrect?: boolean;
    color?: string;
  }>;
  flashcards?: Array<{
    front: string;
    back: string;
  }>;
  rankings?: Array<{
    text: string;
  }>;
  settings?: Record<string, unknown>;
}

interface GenerateQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  presentationId: string;
  onSuccess?: (slides: GeneratedSlide[]) => void;
}

const slideTypeOptions: {
  value: SlideKind;
  label: string;
  icon: LucideIcon;
}[] = [
  {
    value: SlideType.MULTIPLE_CHOICE,
    label: "Múltipla escolha",
    icon: SquareStack,
  },
  {
    value: SlideType.OPEN_ENDED,
    label: "Pergunta aberta",
    icon: MessageCircle,
  },
  { value: SlideType.RANKING, label: "Ranking", icon: ChartBarDecreasing },
  { value: SlideType.SCALE, label: "Escala", icon: RulerDimensionLine },
  { value: SlideType.FLASHCARD, label: "Flashcards", icon: SwatchBook },
  {
    value: SlideType.WORD_CLOUD,
    label: "Nuvem de palavras",
    icon: ChartNoAxesGantt,
  },
];

export const GenerateQuizModal = ({
  isOpen,
  onClose,
  presentationId,
  onSuccess,
}: GenerateQuizModalProps) => {
  const [topic, setTopic] = useState("");
  const [context, setContext] = useState("");
  const [numberOfQuestions, setNumberOfQuestions] = useState("5");
  const [selectedTypes, setSelectedTypes] = useState<SlideKind[]>([
    SlideType.MULTIPLE_CHOICE,
  ]);
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">(
    "medium",
  );
  const [language, setLanguage] = useState<"pt-BR" | "en-US">("pt-BR");
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();
  const { updatePresentationWithGeneratedSlides, setCurrentSlide } =
    usePresentation();

  const generatingRef = useRef(false);
  const lastRequestIdRef = useRef<string>("");

  const toggleSlideType = (type: SlideKind) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type],
    );
  };

  const handleGenerate = async () => {
    if (generatingRef.current || isGenerating) {
      toast({
        title: "Aguarde",
        description: "Uma geração já está em andamento",
        variant: "default",
      });
      return;
    }

    if (!topic.trim()) {
      toast({
        title: "Campo obrigatório",
        description: "Por favor, informe o tópico do questionário",
        variant: "destructive",
      });
      return;
    }

    if (selectedTypes.length === 0) {
      toast({
        title: "Selecione um tipo",
        description: "Escolha pelo menos um tipo de pergunta",
        variant: "destructive",
      });
      return;
    }

    generatingRef.current = true;
    setIsGenerating(true);

    const requestId = `${presentationId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    lastRequestIdRef.current = requestId;

    try {
      const response = await api.post("/ai/generate-quiz", {
        presentationId,
        topic: topic.trim(),
        context: context.trim() || undefined,
        numberOfQuestions: parseInt(numberOfQuestions),
        slideTypes: selectedTypes,
        difficulty,
        language,
        requestId,
      });

      if (lastRequestIdRef.current !== requestId) {
        return;
      }

      const generatedSlides = response.data.slides;

      if (!generatedSlides || generatedSlides.length === 0) {
        throw new Error("Nenhum slide foi gerado");
      }

      const validSlides = generatedSlides.filter(
        (slide: any) => slide.question && slide.question.trim() !== "",
      );

      if (validSlides.length === 0) {
        throw new Error("Nenhum slide válido foi gerado");
      }

      if (validSlides.length !== generatedSlides.length) {
        console.warn(
          `${generatedSlides.length - validSlides.length} slides inválidos foram filtrados`,
        );
      }

      await updatePresentationWithGeneratedSlides(validSlides, requestId);

      if (validSlides.length > 0) {
        setCurrentSlide(validSlides[0].id);
      }

      toast({
        title: "Questionário gerado!",
        description:
          selectedTypes.length === 1 &&
          selectedTypes[0] === SlideType.FLASHCARD
            ? `Foram gerados ${validSlides.reduce((total: number, slide: any) => total + (slide.flashcards?.length || 0), 0)} cards.`
            : `Foram geradas ${validSlides.length} perguntas.`,
      });

      if (onSuccess) {
        onSuccess(validSlides);
      }

      onClose();
    } catch (error) {
      console.error("Erro ao gerar questionário:", error);
      toast({
        title: "Erro ao gerar",
        description:
          error instanceof Error
            ? error.message
            : "Não foi possível gerar o questionário",
        variant: "destructive",
      });
    } finally {
      generatingRef.current = false;
      setIsGenerating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[80vw] max-h-[90vh] overflow-y-auto p-0 bg-white rounded-2xl">
        <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-6 rounded-t-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <motion.div
                animate={{ rotate: [0, 5, -5, 0], scale: [1, 1.1, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Sparkles className="h-6 w-6 text-amber-300" />
              </motion.div>
              <DialogTitle className="text-2xl font-bold text-white">
                Gerar Questionário
              </DialogTitle>
            </div>
            <DialogDescription className="text-purple-100 mt-2">
              Forneça informações sobre o conteúdo desejado. A IA criará
              perguntas personalizadas para sua apresentação.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="p-6 space-y-6">
          <div className="space-y-2">
            <Label
              htmlFor="topic"
              className="text-base font-semibold text-gray-700 flex items-center gap-2"
            >
              <Brain className="h-4 w-4 text-purple-500" />
              Tópico principal <span className="text-red-500">*</span>
            </Label>
            <Input
              id="topic"
              placeholder="Ex: Revolução Industrial, Sistema Solar, Verbos em Inglês..."
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              disabled={isGenerating}
              className="border-gray-200 focus:border-purple-400 focus:ring-purple-400"
            />
            <p className="text-xs text-gray-500">
              Assunto principal sobre o qual as perguntas serão geradas
            </p>
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="context"
              className="text-base font-semibold text-gray-700 flex items-center gap-2"
            >
              <Zap className="h-4 w-4 text-purple-500" />
              Contexto adicional (opcional)
            </Label>
            <Textarea
              id="context"
              placeholder="Forneça informações específicas, nível da turma, objetivos de aprendizagem..."
              value={context}
              onChange={(e) => setContext(e.target.value)}
              disabled={isGenerating}
              rows={4}
              className="border-gray-200 focus:border-purple-400 focus:ring-purple-400"
            />
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="questions"
              className="text-base font-semibold text-gray-700"
            >
              Número de perguntas
            </Label>
            <Select
              value={numberOfQuestions}
              onValueChange={setNumberOfQuestions}
              disabled={isGenerating}
            >
              <SelectTrigger
                id="questions"
                className="border-gray-200 focus:border-purple-400"
              >
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 20 }, (_, i) => i + 1).map((num) => (
                  <SelectItem key={num} value={num.toString()}>
                    {num} {num === 1 ? "pergunta" : "perguntas"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-3">
            <Label className="text-base font-semibold text-gray-700">
              Tipos de perguntas
            </Label>
            <div className="grid grid-cols-2 gap-3">
              {slideTypeOptions.map((type) => {
                const IconComponent = type.icon;
                const isSelected = selectedTypes.includes(type.value);
                return (
                  <motion.div
                    key={type.value}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`
                      flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all duration-300
                      ${
                        isSelected
                          ? "border-purple-500 bg-purple-50 ring-2 ring-purple-200"
                          : "border-gray-200 hover:border-purple-300 hover:bg-purple-50/30"
                      }
                    `}
                    onClick={(event) => {
                      if (
                        (event.target as HTMLElement).closest(
                          '[data-slot="checkbox"]',
                        )
                      ) {
                        return;
                      }
                      toggleSlideType(type.value);
                    }}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleSlideType(type.value)}
                      disabled={isGenerating}
                      className="border-purple-400 text-purple-600"
                    />
                    <IconComponent
                      className={`h-5 w-5 ${isSelected ? "text-purple-600" : "text-gray-500"}`}
                    />
                    <span
                      className={`text-sm font-medium ${isSelected ? "text-purple-700" : "text-gray-700"}`}
                    >
                      {type.label}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label
                htmlFor="difficulty"
                className="text-base font-semibold text-gray-700"
              >
                Nível de dificuldade
              </Label>
              <Select
                value={difficulty}
                onValueChange={(value: "easy" | "medium" | "hard") =>
                  setDifficulty(value)
                }
                disabled={isGenerating}
              >
                <SelectTrigger
                  id="difficulty"
                  className="border-gray-200 focus:border-purple-400"
                >
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-500" />
                      <span>Fácil</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="medium">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-yellow-500" />
                      <span>Médio</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="hard">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-red-500" />
                      <span>Difícil</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="language"
                className="text-base font-semibold text-gray-700"
              >
                Idioma
              </Label>
              <Select
                value={language}
                onValueChange={(value: "pt-BR" | "en-US") => setLanguage(value)}
                disabled={isGenerating}
              >
                <SelectTrigger
                  id="language"
                  className="border-gray-200 focus:border-purple-400"
                >
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pt-BR">Português (Brasil)</SelectItem>
                  <SelectItem value="en-US">English (US)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <DialogFooter className="p-6 pt-0 border-t border-gray-100">
          <div className="flex flex-col sm:flex-row gap-3 w-full">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isGenerating}
              className="flex-1 border-purple-300 text-purple-600 hover:bg-purple-50 hover:text-purple-700"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleGenerate}
              disabled={isGenerating || !topic.trim()}
              className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-md hover:shadow-lg transition-all transform hover:scale-[1.02]"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Gerando...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Gerar Questionário
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
