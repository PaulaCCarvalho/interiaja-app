import OpenAI from "openai";
import { prisma } from "../config/prismaSingleton.js";
import { Environment } from "../config/env.js";

export interface ThemeAnalysis {
  mainThemes: {
    theme: string;
    description: string;
    keywords: string[];
    prevalence: "alta" | "média" | "baixa";
  }[];
  insights: string[];
  recommendations: string[];
}

export interface OpenEndedAnalysis {
  summary: string;
  keyPoints: string[];
  commonThemes: {
    theme: string;
    mentions: number;
    examples: string[];
  }[];
  quotes: string[];
  recommendations: string[];
}

export interface AnalyzeOptions {
  words: string[];
  sessionId?: string;
  presentationId?: string;
  slideId?: string;
  saveToDatabase?: boolean;
}

export interface AnalyzeOpenEndedOptions {
  responses: string[];
  sessionId?: string;
  presentationId?: string;
  slideId?: string;
  saveToDatabase?: boolean;
}

export class ThemeAnalysisService {
  private openai: OpenAI | null = null;

  constructor() {
    const apiKey = Environment.OPENAI_API_KEY;
    if (Environment.AI_API_TYPE === "openai" && apiKey) {
      this.openai = new OpenAI({
        apiKey,
        baseURL: Environment.OPENAI_BASE_URL,
      });
    }
  }

  async analyzeThemes(options: AnalyzeOptions): Promise<ThemeAnalysis> {
    const { words, presentationId, slideId, saveToDatabase = true } = options;

    if (!words || words.length === 0) {
      return {
        mainThemes: [],
        insights: ["Nenhuma palavra para analisar"],
        recommendations: ["Adicione mais palavras para obter insights"],
      };
    }

    const useMock =
      !this.openai ||
      Environment.AI_API_TYPE !== "openai" ||
      Environment.USE_MOCK_AI;
    const analysis = useMock
      ? this.getMockAnalysis(words)
      : await this.getOpenAIAnalysis(words);

    let sessionId = options.sessionId;

    if (saveToDatabase && !sessionId && presentationId) {
      const activeSession = await prisma.session.findFirst({
        where: {
          presentationId: presentationId,
          status: "ACTIVE",
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      if (activeSession) {
        sessionId = activeSession.id;
      }
    }

    if (saveToDatabase && sessionId && slideId && words.length >= 2) {
      try {
        await this.saveAnalysis({
          sessionId,
          slideId,
          mainThemes: analysis.mainThemes,
          insights: analysis.insights,
          recommendations: analysis.recommendations,
          wordsAnalyzed: words.length,
        });
      } catch (error) {
        console.error("Erro ao salvar análise no banco:", error);
      }
    }

    return analysis;
  }

  async getLatestAnalysis(sessionId: string, slideId: string) {
    const analysis = await prisma.themeAnalysis.findFirst({
      where: {
        sessionId,
        slideId,
        isLatest: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    if (!analysis) return null;

    return {
      mainThemes: analysis.mainThemes as any,
      insights: analysis.insights as string[],
      recommendations: analysis.recommendations as string[],
    };
  }

  async getAnalysisHistory(sessionId: string, slideId: string) {
    return await prisma.themeAnalysis.findMany({
      where: {
        sessionId,
        slideId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async getSessionAnalyses(sessionId: string) {
    return await prisma.themeAnalysis.findMany({
      where: {
        sessionId,
      },
      include: {
        slide: {
          select: {
            id: true,
            question: true,
            position: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  private async saveAnalysis(data: {
    sessionId: string;
    slideId: string;
    mainThemes: any;
    insights: string[];
    recommendations: string[];
    wordsAnalyzed: number;
  }) {
    try {
      const sessionExists = await prisma.session.findUnique({
        where: { id: data.sessionId },
      });
  
      if (!sessionExists) {
        throw new Error(`Sessão com ID ${data.sessionId} não encontrada`);
      }
  
      const slideExists = await prisma.slide.findUnique({
        where: { id: data.slideId },
      });
  
      if (!slideExists) {
        throw new Error(`Slide com ID ${data.slideId} não encontrada`);
      }
  
      const latestAnalysis = await prisma.themeAnalysis.findFirst({
        where: {
          sessionId: data.sessionId,
          slideId: data.slideId,
        },
        orderBy: {
          version: "desc",
        },
      });
  
      const newVersion = latestAnalysis ? latestAnalysis.version + 1 : 1;
  
      await prisma.themeAnalysis.updateMany({
        where: {
          sessionId: data.sessionId,
          slideId: data.slideId,
          isLatest: true,
        },
        data: {
          isLatest: false,
        },
      });
  
      const analysis = await prisma.themeAnalysis.create({
        data: {
          sessionId: data.sessionId,
          slideId: data.slideId,
          mainThemes: data.mainThemes,
          insights: data.insights,
          recommendations: data.recommendations,
          wordsAnalyzed: data.wordsAnalyzed,
          version: newVersion, 
          isLatest: true,
        },
      });
  
      return analysis;
    } catch (error) {
      throw error;
    }
  }
  
  async analyzeOpenEndedResponses(
    options: AnalyzeOpenEndedOptions,
  ): Promise<OpenEndedAnalysis> {
    const {
      responses,
      presentationId,
      slideId,
      saveToDatabase = true,
    } = options;

    if (!responses || responses.length === 0) {
      return {
        summary: "Nenhuma resposta para analisar.",
        keyPoints: [],
        commonThemes: [],
        quotes: [],
        recommendations: [
          "Aguardando mais respostas para gerar recomendações.",
        ],
      };
    }

    const useMock =
      !this.openai ||
      Environment.AI_API_TYPE !== "openai" ||
      Environment.USE_MOCK_AI;
    const analysis = useMock
      ? this.getMockOpenEndedAnalysis(responses)
      : await this.getOpenAIAnalysisForOpenEnded(responses);

    let sessionId = options.sessionId;

    if (saveToDatabase && !sessionId && presentationId) {
      const activeSession = await prisma.session.findFirst({
        where: {
          presentationId: presentationId,
          status: "ACTIVE",
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      if (activeSession) {
        sessionId = activeSession.id;
      }
    }

    if (saveToDatabase && sessionId && slideId && responses.length > 0) {
      try {
        await this.saveOpenEndedAnalysis({
          sessionId,
          slideId,
          summary: analysis.summary,
          keyPoints: analysis.keyPoints,
          commonThemes: analysis.commonThemes,
          quotes: analysis.quotes,
          recommendations: analysis.recommendations,
          responsesCount: responses.length,
        });
      } catch (error) {
        console.error(
          "Erro ao salvar análise de respostas abertas no banco:",
          error,
        );
      }
    }

    return analysis;
  }

  async getLatestOpenEndedAnalysis(sessionId: string, slideId: string) {
    const analysis = await prisma.openEndedAnalysis.findFirst({
      where: {
        sessionId,
        slideId,
        isLatest: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    if (!analysis) return null;

    return {
      summary: analysis.summary,
      keyPoints: analysis.keyPoints as string[],
      commonThemes: analysis.commonThemes as any[],
      quotes: analysis.quotes as string[],
      recommendations: analysis.recommendations as string[],
    };
  }

  async getOpenEndedAnalysisHistory(sessionId: string, slideId: string) {
    return await prisma.openEndedAnalysis.findMany({
      where: {
        sessionId,
        slideId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async getSessionOpenEndedAnalyses(sessionId: string) {
    return await prisma.openEndedAnalysis.findMany({
      where: {
        sessionId,
      },
      include: {
        slide: {
          select: {
            id: true,
            question: true,
            position: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async saveOpenEndedAnalysis(data: {
    sessionId: string;
    slideId: string;
    summary: string;
    keyPoints: string[];
    commonThemes: { theme: string; mentions: number; examples: string[] }[];
    quotes: string[];
    recommendations: string[];
    responsesCount: number;
  }) {
    try {
      const sessionExists = await prisma.session.findUnique({
        where: { id: data.sessionId },
      });

      if (!sessionExists) {
        throw new Error(`Sessão com ID ${data.sessionId} não encontrada`);
      }

      const slideExists = await prisma.slide.findUnique({
        where: { id: data.slideId },
      });

      if (!slideExists) {
        throw new Error(`Slide com ID ${data.slideId} não encontrado`);
      }

      const latestAnalysis = await prisma.openEndedAnalysis.findFirst({
        where: {
          sessionId: data.sessionId,
          slideId: data.slideId,
        },
        orderBy: {
          version: "desc",
        },
      });

      const newVersion = latestAnalysis ? latestAnalysis.version + 1 : 1;

      // ⚠️ CORREÇÃO: Marcar análises anteriores como isLatest: false
      await prisma.openEndedAnalysis.updateMany({
        where: {
          sessionId: data.sessionId,
          slideId: data.slideId,
          isLatest: true,
        },
        data: {
          isLatest: false,
        },
      });

      const analysis = await prisma.openEndedAnalysis.create({
        data: {
          sessionId: data.sessionId,
          slideId: data.slideId,
          summary: data.summary,
          keyPoints: data.keyPoints,
          commonThemes: data.commonThemes,
          quotes: data.quotes,
          recommendations: data.recommendations,
          responsesCount: data.responsesCount,
          version: newVersion,
          isLatest: true,
        },
      });

      return analysis;
    } catch (error) {
      console.error("Erro ao salvar análise de respostas abertas:", error);
      throw error;
    }
  }

  private async getOpenAIAnalysis(words: string[]): Promise<ThemeAnalysis> {
    const prompt = this.buildPrompt(words);

    try {
      const response = await this.openai!.chat.completions.create({
        model: Environment.AI_MODEL,
        messages: [
          {
            role: "system",
            content: `Você é um analista especializado em identificar padrões temáticos em conjuntos de palavras. 
            Sua análise é precisa, objetiva e focada em insights acionáveis.`,
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        max_completion_tokens: 2500,
        temperature: 0.7,
      });

      const analysisText = response.choices[0]?.message?.content;

      if (!analysisText) {
        throw new Error("Resposta vazia da API");
      }

      const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const analysis = JSON.parse(jsonMatch[0]);
        return this.validateAndSanitizeAnalysis(analysis);
      }

      return this.getMockAnalysis(words);
    } catch (error) {
      console.error("Erro na análise temática:", error);
      return this.getMockAnalysis(words);
    }
  }

  private async getOpenAIAnalysisForOpenEnded(
    responses: string[],
  ): Promise<OpenEndedAnalysis> {
    const prompt = this.buildOpenEndedPrompt(responses);

    try {
      const response = await this.openai!.chat.completions.create({
        model: Environment.AI_MODEL,
        messages: [
          {
            role: "system",
            content: `Você é um analista especializado em sintetizar respostas abertas de participantes. 
            Sua análise é precisa, objetiva e focada em insights acionáveis.`,
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        max_completion_tokens: 2500,
        temperature: 0.7,
      });

      const analysisText = response.choices[0]?.message?.content;

      if (!analysisText) {
        throw new Error("Resposta vazia da API");
      }

      const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const analysis = JSON.parse(jsonMatch[0]);
        return this.validateAndSanitizeOpenEndedAnalysis(analysis);
      }

      return this.getMockOpenEndedAnalysis(responses);
    } catch (error) {
      console.error("Erro na análise de respostas abertas:", error);
      return this.getMockOpenEndedAnalysis(responses);
    }
  }

  private buildPrompt(words: string[]): string {
    const wordsList = words.slice(0, 100).join(", ");
    const totalWords = words.length;

    return `
      ANÁLISE TEMÁTICA DE NUVEM DE PALAVRAS

      CONTEXTO: Você é um especialista em análise de dados qualitativos e identificação de padrões temáticos. 
      Sua tarefa é analisar uma lista de palavras de uma nuvem de palavras e identificar os principais temas 
      emergentes.

      PALAVRAS PARA ANÁLISE:
      ${wordsList}${totalWords > 100 ? `... (total: ${totalWords} palavras)` : ""}

      INSTRUÇÕES ESPECÍFICAS:

      1. IDENTIFICAÇÃO DE TEMAS PRINCIPAIS:
        - Analise semanticamente as palavras
        - Agrupe palavras relacionadas conceitualmente
        - Identifique 3-5 temas centrais
        - Nomeie cada tema com um termo descritivo e claro
        - Ordene por relevância (do mais ao menos frequente)

      2. INSIGHTS E OBSERVAÇÕES:
        - Destaque padrões interessantes
        - Identifique surpresas ou outliers
        - Observe concentrações temáticas
        - Note ausências ou gaps temáticos
        - Forneça 3-5 insights acionáveis

      3. RECOMENDAÇÕES:
        - Sugira próximos passos para aprofundar a análise
        - Recomende questões para explorar os temas
        - Indique direções para coleta de mais dados

      FORMATO DE RESPOSTA (JSON VÁLIDO - APENAS O JSON, SEM COMENTÁRIOS):
      {
        "mainThemes": [
          {
            "theme": "Nome do Tema 1",
            "description": "Breve descrição do que este tema representa",
            "keywords": ["palavra1", "palavra2", "palavra3"],
            "prevalence": "alta|média|baixa"
          }
        ],
        "insights": [
          "Insight 1 sobre os padrões identificados",
          "Insight 2 sobre relações entre temas"
        ],
        "recommendations": [
          "Recomendação 1 para aprofundamento",
          "Recomendação 2 para ação prática"
        ]
      }
    `.trim();
  }

  private buildOpenEndedPrompt(responses: string[]): string {
    const responsesList = responses
      .slice(0, 100)
      .map((r) => `- ${r}`)
      .join("\n");
    const totalResponses = responses.length;

    return `
      ANÁLISE DE RESPOSTAS ABERTAS

      CONTEXTO: Você é um especialista em análise qualitativa de dados textuais. 
      Sua tarefa é analisar as respostas abertas dos participantes e fornecer uma síntese clara e acionável.

      RESPOSTAS PARA ANÁLISE (${totalResponses} respostas):
      ${responsesList}${totalResponses > 100 ? `\n... e mais ${totalResponses - 100} respostas` : ""}

      INSTRUÇÕES ESPECÍFICAS:

      1. RESUMO GERAL:
         - Forneça um resumo conciso (2-3 parágrafos) das principais ideias expressas
         - Destaque o consenso geral e pontos de divergência

      2. PONTOS-CHAVE:
         - Liste 4-6 pontos principais que emergem das respostas
         - Seja específico e baseado no conteúdo das respostas

      3. TEMAS COMUNS:
         - Identifique 3-5 temas recorrentes
         - Para cada tema, indique número de menções e exemplos textuais

      4. CITAÇÕES RELEVANTES:
         - Selecione 3-5 citações representativas
         - Priorize citações que ilustrem bem os temas identificados

      5. RECOMENDAÇÕES:
         - Sugira ações baseadas nas respostas
         - Indique áreas que merecem atenção ou aprofundamento

      FORMATO DE RESPOSTA (JSON VÁLIDO - APENAS O JSON, SEM COMENTÁRIOS):
      {
        "summary": "Resumo geral das respostas...",
        "keyPoints": ["Ponto 1", "Ponto 2", "Ponto 3"],
        "commonThemes": [
          {
            "theme": "Nome do Tema",
            "mentions": 15,
            "examples": ["exemplo 1", "exemplo 2"]
          }
        ],
        "quotes": ["citação 1", "citação 2"],
        "recommendations": ["recomendação 1", "recomendação 2"]
      }
    `.trim();
  }

  private validateAndSanitizeAnalysis(analysis: any): ThemeAnalysis {
    return {
      mainThemes: Array.isArray(analysis.mainThemes)
        ? analysis.mainThemes.map((theme: any) => ({
            theme: theme.theme || "Tema não identificado",
            description: theme.description || "Descrição não disponível",
            keywords: Array.isArray(theme.keywords) ? theme.keywords : [],
            prevalence: ["alta", "média", "baixa"].includes(theme.prevalence)
              ? theme.prevalence
              : "média",
          }))
        : [],
      insights: Array.isArray(analysis.insights) ? analysis.insights : [],
      recommendations: Array.isArray(analysis.recommendations)
        ? analysis.recommendations
        : [],
    };
  }

  private validateAndSanitizeOpenEndedAnalysis(
    analysis: any,
  ): OpenEndedAnalysis {
    return {
      summary: analysis.summary || "Não foi possível gerar um resumo.",
      keyPoints: Array.isArray(analysis.keyPoints) ? analysis.keyPoints : [],
      commonThemes: Array.isArray(analysis.commonThemes)
        ? analysis.commonThemes.map((theme: any) => ({
            theme: theme.theme || "Tema não identificado",
            mentions: theme.mentions || 0,
            examples: Array.isArray(theme.examples)
              ? theme.examples.slice(0, 3)
              : [],
          }))
        : [],
      quotes: Array.isArray(analysis.quotes) ? analysis.quotes.slice(0, 5) : [],
      recommendations: Array.isArray(analysis.recommendations)
        ? analysis.recommendations
        : [],
    };
  }

  private getMockAnalysis(words: string[]): ThemeAnalysis {
    const wordGroups = this.groupSimilarWords(words);

    return {
      mainThemes: wordGroups.slice(0, 3).map((group, index) => ({
        theme: `Tema ${index + 1}`,
        description: `Agrupamento temático baseado nas palavras: ${group.slice(0, 3).join(", ")}`,
        keywords: group.slice(0, 5),
        prevalence: index === 0 ? "alta" : index === 1 ? "média" : "baixa",
      })),
      insights: [
        "Foram identificados padrões interessantes no conjunto de palavras",
        "Há uma concentração temática em torno de conceitos relacionados",
        "Algumas palavras aparecem como outliers que merecem atenção especial",
      ],
      recommendations: [
        "Considere coletar mais palavras para uma análise mais robusta",
        "Explore cada tema individualmente com perguntas direcionadas",
        "Use estes insights para guiar discussões em grupo",
      ],
    };
  }

  private getMockOpenEndedAnalysis(responses: string[]): OpenEndedAnalysis {
    return {
      summary: `Foram analisadas ${responses.length} respostas. Os participantes demonstraram interesse no tema, com contribuições variadas.`,
      keyPoints: [
        "Os participantes engajaram ativamente com a pergunta proposta",
        "Diversas perspectivas foram apresentadas enriquecendo a discussão",
        "Alguns pontos de consenso emergiram nas respostas",
      ],
      commonThemes: [
        {
          theme: "Engajamento",
          mentions: Math.floor(responses.length * 0.6),
          examples: responses
            .slice(0, 2)
            .map((r) => (r.length > 50 ? r.substring(0, 50) + "..." : r)),
        },
      ],
      quotes: responses
        .slice(0, 3)
        .map((r) => (r.length > 100 ? r.substring(0, 100) + "..." : r)),
      recommendations: [
        "Continue incentivando a participação ativa dos alunos",
        "Explore os temas emergentes em atividades futuras",
        "Considere realizar uma votação para priorizar os pontos levantados",
      ],
    };
  }

  private groupSimilarWords(words: string[]): string[][] {
    const groups: string[][] = [];
    const uniqueWords = [...new Set(words)];

    const chunkSize = Math.ceil(uniqueWords.length / 3);
    for (let i = 0; i < uniqueWords.length; i += chunkSize) {
      groups.push(uniqueWords.slice(i, i + chunkSize));
    }

    return groups.filter((g) => g.length > 0);
  }
}
