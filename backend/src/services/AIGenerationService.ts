import {
  PrismaClient,
  SlideType as PrismaSlideType,
} from "@prisma/client";
import OpenAI from "openai";
import { randomUUID } from "crypto";
import { CHART_COLORS } from "./colors.js";
import { Environment } from "../config/env.js";


export enum SlideType {
  MULTIPLE_CHOICE = "MULTIPLE_CHOICE",
  OPEN_ENDED = "OPEN_ENDED",
  RANKING = "RANKING",
  SCALE = "SCALE",
  FLASHCARD = "FLASHCARD",
  WORD_CLOUD = "WORD_CLOUD",
}

export interface GenerateQuizInput {
  presentationId: string;
  topic: string;
  context?: string;
  numberOfQuestions?: number;
  slideTypes?: SlideType[];
  difficulty?: "easy" | "medium" | "hard";
  language?: "pt-BR" | "en-US";
}

export interface GeneratedSlide {
  type: SlideType;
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
  explanation?: string;
  expectedConcepts?: string[];
  guidance?: string;
  items?: Array<{ text: string }>;
  settings?: Record<string, any>;
}

const DEFAULT_GENERATED_SLIDE_SETTINGS: Record<
  SlideType,
  Record<string, any>
> = {
  [SlideType.MULTIPLE_CHOICE]: {
    maxVotes: 1,
    showResults: true,
    randomizeOptions: false,
    layout: "bars",
    showAsPercentage: false,
    allowMultipleSelections: false,
    selectionsPerParticipant: 2,
  },
  [SlideType.OPEN_ENDED]: {
    anonymity: false,
    maxLength: 200,
    allowMultipleSubmissions: false,
    minLength: 0,
    required: false,
    description: "",
    instructions: "",
  },
  [SlideType.RANKING]: {
    maxItemsToRank: 10,
    showAveragePosition: true,
  },
  [SlideType.SCALE]: {
    showAverage: true,
    showDistribution: true,
    maxOptions: 8,
    scaleRange: {
      min: 1,
      max: 4,
      minLabel: "Discordo fortemente",
      maxLabel: "Concordo fortemente",
    },
  },
  [SlideType.FLASHCARD]: {
    showFirst: "front",
    autoFlip: false,
    flipDelay: 3000,
    showStats: false,
  },
  [SlideType.WORD_CLOUD]: {
    maxSubmissions: 0,
    maxDisplayWords: 1000,
    language: "pt-BR",
    spiral: "archimedean",
    rotation: "random",
    fontSizes: [32, 120],
    colors: CHART_COLORS,
    caseSensitive: false,
  },
};

const getGeneratedSlideSettings = (
  slide: GeneratedSlide,
): Record<string, any> => {
  const settings = slide.settings || {};
  const defaults = DEFAULT_GENERATED_SLIDE_SETTINGS[slide.type];
  const mergedSettings = { ...defaults, ...settings };

  if (slide.type === SlideType.SCALE) {
    mergedSettings.scaleRange = {
      ...defaults.scaleRange,
      ...settings.scaleRange,
    };
  }

  return mergedSettings;
};

export class AIGenerationService {
  private openai: OpenAI | null = null;

  constructor(private prisma: PrismaClient) {
    const apiKey = Environment.OPENAI_API_KEY;
    if (Environment.AI_API_TYPE === "openai" && apiKey) {
      this.openai = new OpenAI({
        apiKey,
        baseURL: Environment.OPENAI_BASE_URL,
      });
    }
  }

  async generateAndSaveSlides(input: GenerateQuizInput): Promise<any> {
    const { presentationId } = input;

    try {
      const presentation = await this.prisma.presentation.findUnique({
        where: { id: presentationId },
        include: {
          slides: {
            where: { deletedAt: null },
            include: {
              options: true,
              flashcards: true,
              rankings: true,
            },
          },
        },
      });

      if (!presentation) {
        throw new Error("Apresentação não encontrada");
      }

      const generatedSlides = await this.generateQuiz(input);

      const existingSlideCount = presentation.slides.length;

      const savedSlides = await this.prisma.$transaction(async (tx) => {
        const newSlides = [];

        for (let i = 0; i < generatedSlides.length; i++) {
          const slide = generatedSlides[i];
          const position = existingSlideCount + i;

          // Criar o slide base
          const newSlide = await tx.slide.create({
            data: {
              id: randomUUID(),
              presentationId,
              type: slide?.type as PrismaSlideType,
              theme: "default",
              question: slide?.question || "",
              position,
              settings: getGeneratedSlideSettings(slide),
              deletedAt: null,
            },
          });

          if (
            slide?.options &&
            (slide?.type === SlideType.MULTIPLE_CHOICE ||
              slide?.type === SlideType.SCALE)
          ) {
            for (let j = 0; j < slide?.options.length; j++) {
              const opt = slide?.options[j];
              await tx.slideOption.create({
                data: {
                  id: randomUUID(),
                  slideId: newSlide.id,
                  text: opt?.text || "",
                  value: 0,
                  color: opt?.color || this.getOptionColor(j),
                  isCorrect: opt?.isCorrect || false,
                  position: j,
                  deletedAt: null,
                },
              });
            }
          }

          if (slide?.flashcards && slide?.type === SlideType.FLASHCARD) {
            for (let j = 0; j < slide.flashcards.length; j++) {
              const card = slide.flashcards[j];
              const flashcard = await tx.flashcard.create({
                data: {
                  id: randomUUID(),
                  slideId: newSlide.id,
                  front: card?.front || "",
                  back: card?.back || "",
                  position: j,
                  deletedAt: null,
                },
              });

              await tx.flashcardStats.create({
                data: {
                  id: randomUUID(),
                  flashcardId: flashcard.id,
                  totalViews: 0,
                  reviewCount: 0,
                  reviewBetterCount: 0,
                  masteredCount: 0,
                },
              });
            }
          }

          if (
            (slide?.rankings || slide?.items) &&
            slide?.type === SlideType.RANKING
          ) {
            const items = slide?.rankings || slide?.items || [];
            for (let j = 0; j < items.length; j++) {
              const item = items[j];
              await tx.rankingItem.create({
                data: {
                  id: randomUUID(),
                  slideId: newSlide.id,
                  text: item?.text || "",
                  position: j,
                  deletedAt: null,
                },
              });
            }
          }

          const completeSlide = await tx.slide.findUnique({
            where: { id: newSlide.id },
            include: {
              options: {
                where: { deletedAt: null },
              },
              flashcards: {
                where: { deletedAt: null },
                include: {
                  stats: true,
                },
              },
              rankings: {
                where: { deletedAt: null },
              },
            },
          });

          newSlides.push(completeSlide);
        }

        return newSlides;
      });

      const totalSlides = existingSlideCount + savedSlides.length;
      
      return {
        success: true,
        slides: savedSlides,
        message: `${savedSlides.length} novos slides gerados e adicionados com sucesso! Total de slides na apresentação: ${totalSlides}.`,
        addedCount: savedSlides.length,
        totalCount: totalSlides,
      };
    } catch (error) {
      console.error("Erro ao gerar e salvar slides:", error);
      throw error;
    }
  }

  async generateQuiz(input: GenerateQuizInput): Promise<GeneratedSlide[]> {
    const {
      topic,
      context,
      numberOfQuestions = 5,
      slideTypes = [
        SlideType.MULTIPLE_CHOICE,
        SlideType.OPEN_ENDED,
        SlideType.RANKING,
        SlideType.SCALE,
        SlideType.FLASHCARD,
        SlideType.WORD_CLOUD,
      ],
      difficulty = "medium",
      language = "pt-BR",
    } = input;
    const isFlashcardOnly =
      slideTypes.length === 1 && slideTypes[0] === SlideType.FLASHCARD;
    const expectedSlideCount = isFlashcardOnly ? 1 : numberOfQuestions;

    const prompt = this.buildPrompt({
      topic,
      context,
      numberOfQuestions,
      slideTypes,
      difficulty,
      language,
    });

    try {
      const generatedContent = await this.callAIApi(
        prompt,
        numberOfQuestions,
        slideTypes.includes(SlideType.FLASHCARD),
      );

      const slides = this.parseGeneratedContent(
        generatedContent,
        slideTypes,
        numberOfQuestions,
        expectedSlideCount,
      );

      return slides;
    } catch (error) {
      console.error("Erro ao gerar conteúdo com IA:", error);
      throw error;
    }
  }

  async saveSlidesToDatabase(
    presentationId: string,
    generatedSlides: GeneratedSlide[],
    currentSlideCount: number,
  ): Promise<any[]> {
    const savedSlides = [];

    for (let i = 0; i < generatedSlides.length; i++) {
      const slide = generatedSlides[i];
      const position = currentSlideCount + i;

      // Criar o slide base
      const newSlide = await this.prisma.slide.create({
        data: {
          id: randomUUID(),
          presentationId,
          type: slide?.type as PrismaSlideType,
          theme: "default",
          question: slide?.question || "",
          position,
          settings: getGeneratedSlideSettings(slide),
          deletedAt: null,
        },
      });

      // Salvar opções para múltipla escolha e escala
      if (
        slide?.options &&
        (slide.type === SlideType.MULTIPLE_CHOICE ||
          slide.type === SlideType.SCALE)
      ) {
        for (let j = 0; j < slide.options.length; j++) {
          const opt = slide.options[j];
          await this.prisma.slideOption.create({
            data: {
              id: randomUUID(),
              slideId: newSlide.id,
              text: opt?.text || "",
              value: 0,
              color: opt?.color || this.getOptionColor(j),
              isCorrect: opt?.isCorrect || false,
              position: j,
              deletedAt: null,
            },
          });
        }
      }

      // Salvar flashcards
      if (slide?.flashcards && slide?.type === SlideType.FLASHCARD) {
        for (let j = 0; j < slide.flashcards.length; j++) {
          const card = slide.flashcards[j];
          const flashcard = await this.prisma.flashcard.create({
            data: {
              id: randomUUID(),
              slideId: newSlide.id,
              front: card?.front || "",
              back: card?.back || "",
              position: j,
              deletedAt: null,
            },
          });

          // Criar estatísticas para o flashcard
          await this.prisma.flashcardStats.create({
            data: {
              id: randomUUID(),
              flashcardId: flashcard.id,
              totalViews: 0,
              reviewCount: 0,
              reviewBetterCount: 0,
              masteredCount: 0,
            },
          });
        }
      }

      // Salvar rankings
      if ((slide?.rankings || slide?.items) && slide?.type === SlideType.RANKING) {
        const items = slide.rankings || slide.items || [];
        for (let j = 0; j < items.length; j++) {
          const item = items[j];
          await this.prisma.rankingItem.create({
            data: {
              id: randomUUID(),
              slideId: newSlide.id,
              text: item?.text || "",
              position: j,
              deletedAt: null,
            },
          });
        }
      }

      savedSlides.push(newSlide);
    }

    return savedSlides;
  }

  private buildPrompt(params: {
    topic: string;
    context?: string;
    numberOfQuestions: number;
    slideTypes: SlideType[];
    difficulty: string;
    language: string;
  }): string {
    const {
      topic,
      context,
      numberOfQuestions,
      slideTypes,
      difficulty,
      language,
    } = params;

    const slideTypeNames: Record<SlideType, string> = {
      [SlideType.MULTIPLE_CHOICE]: "Múltipla escolha",
      [SlideType.OPEN_ENDED]: "Pergunta aberta",
      [SlideType.RANKING]: "Ranking",
      [SlideType.SCALE]: "Escala",
      [SlideType.FLASHCARD]: "Flashcards",
      [SlideType.WORD_CLOUD]: "Nuvem de palavras",
    };

    const selectedTypes = slideTypes
      .map((type) => slideTypeNames[type])
      .join(", ");

    const difficultyLevel =
      difficulty === "easy"
        ? "Básico/Iniciante"
        : difficulty === "medium"
          ? "Intermediário"
          : "Avançado/Especialista";

    const programmingTopicPattern =
      /\b(program(?:ming|a(?:ção)?)?|c[oó]digo|code|software|implementa(?:r|ção|tion)|algoritm\w*|algorithm|javascript|typescript|python|java|react|node(?:\.js)?)\b|\bc\+\+/i;
    const programmingImplementationSection = programmingTopicPattern.test(
      `${topic} ${context || ""}`,
    )
      ? `
### FOCO EM IMPLEMENTAÇÃO DE PROGRAMAÇÃO
- O tema ou contexto envolve programação: gere perguntas práticas que avaliem implementação de código, não apenas definições teóricas.
- Em múltipla escolha, inclua trechos curtos de código no enunciado e/ou nas alternativas quando isso fizer sentido; faça as alternativas representarem implementações diferentes e mantenha exatamente uma correta.
- Em perguntas abertas, peça uma implementação, correção ou explicação de código.
- Use a linguagem, biblioteca e requisitos citados no tema/contexto. Se não forem especificados, escolha uma linguagem adequada e deixe-a explícita.
- Garanta que os trechos sejam sintaticamente coerentes e que a resposta correta satisfaça os requisitos apresentados.
`
      : "";

    const multipleChoiceSection = slideTypes.includes(SlideType.MULTIPLE_CHOICE)
      ? `
**MÚLTIPLA ESCOLHA:**
{
  "type": "MULTIPLE_CHOICE",
  "question": "Pergunta que pode ser factual (nível básico) ou analítica (nível avançado)",
  "options": [
    { "text": "Opção 1 - incorreta mas plausível", "isCorrect": false },
    { "text": "Opção 2 - incorreta mas plausível", "isCorrect": false },
    { "text": "Opção 3 - correta", "isCorrect": true },
    { "text": "Opção 4 - incorreta mas plausível", "isCorrect": false }
  ]
}`
      : "";

    const openEndedSection = slideTypes.includes(SlideType.OPEN_ENDED)
      ? `
**PERGUNTA ABERTA:**
{
  "type": "OPEN_ENDED",
  "question": "Pergunta para reflexão ou opinião fundamentada. Pode ser uma pergunta que exige análise, comparação ou proposta de solução."
}`
      : "";

    const rankingSection = slideTypes.includes(SlideType.RANKING)
      ? `
**RANKING:**
{
  "type": "RANKING",
  "question": "Instrução para ordenar itens por prioridade, importância, sequência lógica, cronológica, etc.",
  "items": [
    { "text": "Item 1" },
    { "text": "Item 2" },
    { "text": "Item 3" },
    { "text": "Item 4" }
  ]
}`
      : "";

    const scaleSection = slideTypes.includes(SlideType.SCALE)
      ? `
**ESCALA DE CONCORDÂNCIA (LIKERT):**
IMPORTANTE: Para este tipo, você deve gerar um título contextualizando objetivamente as afirmações que serão avaliadas (question). As opções de resposta (ex: "Discordo", "Concordo") são fixas no sistema, mas você deve fornecer as afirmações a serem avaliadas.
{
  "type": "SCALE",
  "question": "Título contextualizando o que o participante deve fazer.",
  "options": [
    { "text": "Afirmação para ser avaliada em uma escala (ex: discordo totalmente a concordo totalmente)" },
    { "text": "Afirmação para ser avaliada em uma escala (ex: discordo totalmente a concordo totalmente)" },
    { "text": "Afirmação para ser avaliada em uma escala (ex: discordo totalmente a concordo totalmente)" },
  ]
}`
      : "";

    const flashcardSection = slideTypes.includes(SlideType.FLASHCARD)
      ? `
**FLASHCARDS:** Gere EXATAMENTE ${numberOfQuestions} cards no conjunto de flashcards.
{
  "type": "FLASHCARD",
  "question": "Título ou contexto para o conjunto de flashcards",
  "flashcards": [
    // Exatamente ${numberOfQuestions} objetos com front e back
  ]
}`
      : "";
    const flashcardOnly =
      slideTypes.length === 1 && slideTypes[0] === SlideType.FLASHCARD;
    const expectedSlideCount = flashcardOnly ? 1 : numberOfQuestions;
    const slideCountRule = flashcardOnly
      ? `Gere exatamente 1 slide do tipo FLASHCARD, contendo exatamente ${numberOfQuestions} cards.`
      : `Gere exatamente ${numberOfQuestions} slides. Se FLASHCARD estiver entre os tipos, inclua um único slide FLASHCARD com exatamente ${numberOfQuestions} cards; distribua os ${numberOfQuestions - 1} slides restantes entre os outros tipos selecionados.`;

    const wordCloudSection = slideTypes.includes(SlideType.WORD_CLOUD)
      ? `
**NUVEM DE PALAVRAS:**
{
  "type": "WORD_CLOUD",
  "question": "Pergunta que convida à contribuição de palavras-chave (ex: 'Quais palavras vêm à mente quando pensamos em...', 'Cite três conceitos relacionados a...')"
}`
      : "";

    return `Você é um assistente especializado em criar questionários interativos de alta qualidade para apresentações educacionais.

## INFORMAÇÕES FORNECIDAS:
- **Tema principal:** ${topic}
- **Contexto adicional:** ${context || "Não especificado (use seu conhecimento geral sobre o tema)"}
- **Quantidade de perguntas:** ${numberOfQuestions} (OBRIGATÓRIO)
- **Tipos de perguntas solicitados:** ${selectedTypes}
- **Nível de dificuldade:** ${difficultyLevel}
- **Idioma:** ${language === "pt-BR" ? "Português do Brasil" : "English"}

## REGRA CRÍTICA E OBRIGATÓRIA:
${slideCountRule}
${expectedSlideCount === 1
  ? '- O array "slides" deve conter exatamente 1 item'
  : `- O array "slides" deve conter exatamente ${numberOfQuestions} itens
- Cada slide deve ser único e relevante ao tema
- Verifique a contagem antes de retornar o JSON`
}
Esta regra é ABSOLUTA e deve ser seguida rigorosamente.
${slideTypes.includes(SlideType.FLASHCARD) ? `A quantidade de objetos na propriedade "flashcards" deve ser EXATAMENTE ${numberOfQuestions}.` : ""}

## DIRETRIZES DE QUALIDADE:
${programmingImplementationSection}

### 1. ADAPTAÇÃO AO CONTEXTO
- Se o contexto mencionar nível de ensino (fundamental, médio, graduação, mestrado, doutorado), adapte a complexidade e profundidade das perguntas adequadamente
- Se mencionar área específica (saúde, engenharia, direito, etc.), contextualize as perguntas com exemplos relevantes à área
- Se não houver contexto específico, assuma um nível universitário e use exemplos de alta qualidade

### 2. ESTRUTURA DAS PERGUNTAS POR TIPO
${multipleChoiceSection}
${openEndedSection}
${rankingSection}
${scaleSection}
${flashcardSection}
${wordCloudSection}

### 3. DIRETRIZES ESPECÍFICAS POR NÍVEL DE DIFICULDADE

**Nível Básico (${difficulty === "easy" ? "selecionado" : "referência"}):**
- Perguntas sobre definições, conceitos fundamentais, exemplos simples
- Múltipla escolha com opções claramente distintas
- Perguntas abertas com respostas diretas e objetivas

**Nível Intermediário (${difficulty === "medium" ? "selecionado" : "referência"}):**
- Perguntas sobre aplicação de conceitos, comparações, relações entre ideias
- Múltipla escolha com opções que exigem discernimento
- Perguntas abertas que pedem explicações concisas e exemplos

**Nível Avançado (${difficulty === "hard" ? "selecionado" : "referência"}):**
- Perguntas sobre análise crítica, síntese de informações, avaliação de cenários complexos
- Múltipla escolha com opções que envolvem trade-offs e decisões contextuais
- Perguntas abertas que pedem análise aprofundada, propostas de solução ou críticas fundamentadas

### 4. DISTRIBUIÇÃO E VARIEDADE
- ${slideCountRule}
- Para múltipla escolha, varie os formatos
- Evite repetição de temas ou perguntas muito similares
- Garanta que o conjunto cubra diferentes aspectos do tema ${topic}

## FORMATO DE RESPOSTA (JSON VÁLIDO - APENAS O JSON, SEM COMENTÁRIOS OU EXPLICAÇÕES ADICIONAIS):

{
  "slides": [
    // Array com os objetos de slide conforme os formatos especificados acima
  ]
}

## EXEMPLOS DE REFERÊNCIA:

Para tema "Estruturas de dados" com nível intermediário:
- MÚLTIPLA ESCOLHA: {
    "type": "MULTIPLE_CHOICE",
    "question": "Em um sistema de processamento de transações bancárias, qual estrutura de dados seria mais adequada para implementar uma fila de prioridade de operações?",
    "options": [
      { "text": "Array não ordenado", "isCorrect": false },
      { "text": "Lista encadeada simples", "isCorrect": false },
      { "text": "Heap binário", "isCorrect": true },
      { "text": "Tabela hash", "isCorrect": false }
    ]
  }

- PERGUNTA ABERTA: {
    "type": "OPEN_ENDED",
    "question": "Compare o desempenho de listas encadeadas e arrays na implementação de um editor de texto com operações frequentes de inserção e deleção no meio do documento. Quais trade-offs você consideraria?"
  }

## VALIDAÇÃO FINAL:
Antes de retornar, confirme que o array "slides" contém exatamente ${expectedSlideCount} item(ns) e, se houver flashcards, que o conjunto contém exatamente ${numberOfQuestions} cards.
Se não tiver, ajuste para atender a estes requisitos.

## GERAÇÃO:

Agora, gere o conteúdo solicitado sobre "${topic}" seguindo rigorosamente todas as diretrizes acima. Adapte a complexidade e o estilo ao contexto fornecido e ao nível de dificuldade selecionado.

Retorne APENAS o JSON válido, sem comentários ou explicações adicionais.`;
  }

  private async callAIApi(
    prompt: string,
    numberOfQuestions: number,
    includesFlashcards: boolean,
  ): Promise<any> {
    if (!this.openai) {
      throw new Error("Serviço de IA não configurado. Por favor, contate o administrador.");
    }

    try {
      const response = await this.openai.chat.completions.create({
        model: Environment.AI_MODEL,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
        max_completion_tokens: Math.max(
          2500,
          numberOfQuestions * (includesFlashcards ? 500 : 800),
        ),
      });

      const content = response.choices[0]?.message?.content;

      if (!content) {
        throw new Error("Resposta vazia da OpenAI");
      }

      // Extrair JSON da resposta (caso venha com markdown)
      const jsonMatch =
        content.match(/```json\n([\s\S]*?)\n```/) ||
        content.match(/```\n([\s\S]*?)\n```/) ||
        content.match(/{[\s\S]*}/);

      if (jsonMatch) {
        const jsonStr = jsonMatch[1] || jsonMatch[0];
        return JSON.parse(jsonStr);
      }

      return JSON.parse(content);
    } catch (error) {
      console.error("Erro ao chamar API OpenAI:", error);
      throw error;
    }
  }

  private parseGeneratedContent(
    content: any,
    requestedTypes: SlideType[],
    numberOfQuestions: number,
    expectedSlideCount: number,
  ): GeneratedSlide[] {
    const slides = content.slides || (Array.isArray(content) ? content : []);

    const validSlides = slides
      .filter(
        (slide: any) =>
          slide?.type &&
          requestedTypes.includes(slide.type as SlideType) &&
          !slide.deletedAt &&
          typeof slide.question === "string" &&
          slide.question.trim().length > 0,
      )
      .map((slide: any) => {
        const baseSlide: GeneratedSlide = {
          type: slide.type,
          question: slide.question || "",
        };

        if (slide.options && Array.isArray(slide.options)) {
          baseSlide.options = slide.options.map((opt: any) => ({
            text: opt.text || "",
            isCorrect: opt.isCorrect || false,
            color: opt.color,
          }));
        }

        if (slide.type === SlideType.FLASHCARD) {
          if (!Array.isArray(slide.flashcards)) {
            throw new Error("A IA não retornou os cards do flashcard.");
          }
          baseSlide.flashcards = slide.flashcards
            .filter(
              (card: any) =>
                typeof card?.front === "string" &&
                card.front.trim() &&
                typeof card?.back === "string" &&
                card.back.trim(),
            )
            .map((card: any) => ({
              front: card.front.trim(),
              back: card.back.trim(),
            }));
        }

        if (slide.rankings && Array.isArray(slide.rankings)) {
          baseSlide.rankings = slide.rankings.map((item: any) => ({
            text: item.text || "",
          }));
        }

        if (slide.items && Array.isArray(slide.items)) {
          baseSlide.items = slide.items.map((item: any) => ({
            text: item.text || "",
          }));
        }

        return baseSlide;
      });

    const slidesWithinRequestedCount = validSlides.slice(0, expectedSlideCount);

    if (requestedTypes.includes(SlideType.FLASHCARD)) {
      let remainingCards = numberOfQuestions;
      for (const slide of slidesWithinRequestedCount) {
        if (slide.type !== SlideType.FLASHCARD) continue;

        slide.flashcards = (slide.flashcards || []).slice(0, remainingCards);
        remainingCards -= slide.flashcards.length;
      }
    }

    return slidesWithinRequestedCount;
  }

  private getOptionColor(index: number): string {
    return CHART_COLORS[index % CHART_COLORS.length] || "#3b82f6";
  } 
}
