/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  Brain,
  Zap,
  CheckCircle2,
  AlertCircle,
  SquareStack,
  MessageCircle,
  ChartBarDecreasing,
  RulerDimensionLine,
  SwatchBook,
  ChartNoAxesGantt,
  type LucideIcon,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Checkbox } from "../components/ui/checkbox";
import { SlideType, type SlideKind } from "../types/slides";
import { api } from "../lib/axiosConfig";
import { useToast } from "../hooks/useToast";
import { usePresentation } from "../contexts/presentation";
import { FloatingParticles } from "@/components/commons/FloatingParticles";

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

const loadingMessages = [
  "Analisando seu tema...",
  "Gerando perguntas interessantes...",
  "Estruturando o conteúdo...",
  "Ajustando o nível de dificuldade...",
  "Organizando os slides...",
  "Quase lá, só mais um momento...",
  "Finalizando a apresentação...",
];

export const GenerateContentPage = () => {
  const navigate = useNavigate();
  const { presentationId } = useParams<{ presentationId: string }>();
  const { toast } = useToast();
  const { updatePresentationWithGeneratedSlides, setCurrentSlide } =
    usePresentation();

  const [step, setStep] = useState<"form" | "loading" | "success" | "error">(
    "form",
  );
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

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

  const generatingRef = useRef(false);
  const lastRequestIdRef = useRef<string>("");

  useEffect(() => {
    if (step === "loading") {
      const interval = setInterval(() => {
        setCurrentMessageIndex((prev) => (prev + 1) % loadingMessages.length);
      }, 2500);
      return () => clearInterval(interval);
    }
  }, [step]);

  const toggleSlideType = (type: SlideKind) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type],
    );
  };

  const handleGoBack = () => {
    navigate(`/presentation/edit/${presentationId}`);
  };

  const handleGenerate = async () => {
    if (generatingRef.current || isGenerating) return;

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
    setStep("loading");
    setCurrentMessageIndex(0);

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

      await updatePresentationWithGeneratedSlides(validSlides, requestId);

      if (validSlides.length > 0) {
        setCurrentSlide(validSlides[0].id);
      }

      setStep("success");

      setTimeout(() => {
        navigate(`/presentation/edit/${presentationId}`);
      }, 2000);

      toast({
        title: "Questionário gerado!",
        description:
          selectedTypes.length === 1 &&
          selectedTypes[0] === SlideType.FLASHCARD
            ? `Foram gerados ${validSlides.reduce((total: number, slide: any) => total + (slide.flashcards?.length || 0), 0)} cards.`
            : `Foram geradas ${validSlides.length} perguntas.`,
      });
    } catch (error) {
      console.error("Erro ao gerar questionário:", error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível gerar o questionário",
      );
      setStep("error");
    } finally {
      generatingRef.current = false;
      setIsGenerating(false);
    }
  };

  if (step === "loading") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-700 to-pink-700 overflow-hidden relative flex flex-col items-center justify-center p-4">
        <FloatingParticles count={40} color="purple" opacity={0.5} size="sm" />
        <FloatingParticles count={25} color="pink" opacity={0.4} size="md" />
        <FloatingParticles count={15} color="amber" opacity={0.35} size="lg" />

        <motion.div
          className="absolute top-20 left-10 w-64 h-64 bg-pink-400 rounded-full opacity-30 blur-3xl"
          animate={{
            scale: [1, 1.2, 1],
            x: [0, 50, 0],
            y: [0, -30, 0],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        <motion.div
          className="absolute bottom-20 right-10 w-80 h-80 bg-purple-400 rounded-full opacity-30 blur-3xl"
          animate={{
            scale: [1, 1.3, 1],
            x: [0, -40, 0],
            y: [0, 40, 0],
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        <motion.div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-amber-400 rounded-full opacity-15 blur-3xl"
          animate={{
            scale: [1, 1.4, 1],
            rotate: [0, 90, 0],
          }}
          transition={{
            duration: 12,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center space-y-8 max-w-md relative z-10"
        >
          <motion.div
            animate={{ rotate: 360, scale: [1, 1.2, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="flex justify-center"
          >
            <div className="relative">
              <Sparkles className="w-20 h-20 text-amber-300" />
              <motion.div
                className="absolute inset-0 rounded-full bg-amber-400/30 blur-xl"
                animate={{ scale: [1, 1.5, 1], opacity: [0.3, 0.1, 0.3] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
            </div>
          </motion.div>

          <h1 className="text-3xl font-bold text-white">
            Gerando sua apresentação
          </h1>

          <div className="relative h-2 bg-white/20 rounded-full overflow-hidden">
            <motion.div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-amber-400 to-pink-400 rounded-full"
              animate={{ width: ["0%", "100%"] }}
              transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
            />
          </div>

          <AnimatePresence mode="wait">
            <motion.p
              key={currentMessageIndex}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="text-purple-100 text-lg font-medium"
            >
              {loadingMessages[currentMessageIndex]}
            </motion.p>
          </AnimatePresence>

          <div className="flex justify-center gap-2 pt-4">
            {[...Array(3)].map((_, i) => (
              <motion.div
                key={i}
                className="w-2.5 h-2.5 rounded-full bg-amber-300"
                animate={{ y: [0, -12, 0] }}
                transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.2 }}
              />
            ))}
          </div>
        </motion.div>
      </div>
    );
  }

  if (step === "success") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-600 to-emerald-700 overflow-hidden relative">
        <FloatingParticles count={35} color="emerald" opacity={0.5} size="sm" />
        <FloatingParticles count={20} color="white" opacity={0.4} size="md" />
        <FloatingParticles count={10} color="amber" opacity={0.3} size="lg" />

        <motion.div
          className="absolute top-20 right-20 w-64 h-64 bg-emerald-400 rounded-full opacity-25 blur-3xl"
          animate={{
            scale: [1, 1.3, 1],
            x: [0, -40, 0],
            y: [0, 30, 0],
          }}
          transition={{
            duration: 9,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        <motion.div
          className="absolute bottom-20 left-20 w-72 h-72 bg-green-400 rounded-full opacity-25 blur-3xl"
          animate={{
            scale: [1, 1.2, 1],
            x: [0, 40, 0],
            y: [0, -30, 0],
          }}
          transition={{
            duration: 11,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />

        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md px-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center space-y-6"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", bounce: 0.5 }}
              className="flex justify-center"
            >
              <CheckCircle2 className="w-24 h-24 text-white" />
            </motion.div>

            <h1 className="text-3xl font-bold text-white">
              Apresentação gerada com sucesso!
            </h1>
            <p className="text-emerald-100 text-lg">
              Redirecionando para o editor...
            </p>

            <div className="flex justify-center">
              <div className="h-1 w-48 bg-white/30 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-white rounded-full"
                  animate={{ width: ["0%", "100%"] }}
                  transition={{ duration: 2, ease: "linear" }}
                />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  if (step === "error") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-600 to-red-800 overflow-hidden relative">
        <FloatingParticles count={35} color="red" opacity={0.45} size="sm" />
        <FloatingParticles count={20} color="amber" opacity={0.35} size="md" />
        <FloatingParticles count={10} color="white" opacity={0.25} size="lg" />

        <motion.div
          className="absolute top-10 right-10 w-56 h-56 bg-red-400 rounded-full opacity-25 blur-3xl"
          animate={{
            scale: [1, 1.3, 1],
            x: [0, -30, 0],
            y: [0, 20, 0],
          }}
          transition={{
            duration: 7,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        <motion.div
          className="absolute bottom-20 left-10 w-80 h-80 bg-amber-400 rounded-full opacity-20 blur-3xl"
          animate={{
            scale: [1, 1.4, 1],
            x: [0, 50, 0],
            y: [0, -40, 0],
          }}
          transition={{
            duration: 12,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />

        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md px-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center space-y-6"
          >
            <div className="flex justify-center">
              <AlertCircle className="w-24 h-24 text-white" />
            </div>

            <h1 className="text-3xl font-bold text-white">
              Ops! Algo deu errado
            </h1>
            <p className="text-red-100">{errorMessage}</p>

            <div className="flex gap-4 justify-center pt-4">
              <Button
                onClick={() => setStep("form")}
                className="bg-white text-red-600 hover:bg-gray-100"
              >
                Tentar novamente
              </Button>
              <Button
                onClick={handleGoBack}
                variant="destructive"
                className="border-white border text-white hover:bg-white/20"
              >
                Voltar para a apresentação
              </Button>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 overflow-hidden relative">
      <FloatingParticles count={30} color="purple" opacity={0.2} size="sm" />
      <FloatingParticles count={15} color="pink" opacity={0.15} size="md" />

      <div className="container mx-auto max-w-4xl px-6 py-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-xl overflow-hidden"
        >
          <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-8 text-center">
            <motion.div
              animate={{ rotate: [0, 5, -5, 0], scale: [1, 1.1, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="inline-block mb-4"
            >
              <Sparkles className="h-12 w-12 text-amber-300 mx-auto" />
            </motion.div>
            <h1 className="text-3xl font-bold text-white mb-2">
              Gerar Apresentação
            </h1>
            <p className="text-purple-100">
              Crie slides interativos de forma rápida e inteligente
            </p>
          </div>

          <div className="p-8 space-y-6">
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
              >
                <SelectTrigger
                  id="questions"
                  className="border-gray-200 focus:border-purple-400"
                >
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent className="max-h-64">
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
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  onValueChange={(value: "pt-BR" | "en-US") =>
                    setLanguage(value)
                  }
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

            <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-gray-100">
              <Button
                type="button"
                variant="outline"
                onClick={handleGoBack}
                className="flex-1 border-purple-300 text-purple-600 hover:bg-purple-50"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={handleGenerate}
                disabled={!topic.trim()}
                className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-md hover:shadow-lg transition-all"
              >
                <Sparkles className="mr-2 h-4 w-4" />
                Gerar Apresentação
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
