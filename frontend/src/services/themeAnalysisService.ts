import { api } from "../lib/axiosConfig";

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
}

export interface AnalyzeOpenEndedOptions {
  responses: string[];
  sessionId?: string;
  presentationId?: string;
  slideId?: string;
}

export const analyzeWordCloudThemes = async (options: AnalyzeOptions): Promise<ThemeAnalysis> => {
  const { words, sessionId, presentationId, slideId } = options;
  
  if (!words || words.length < 2) {
    throw new Error("É necessário pelo menos 2 palavras para análise");
  }

  try {
    const response = await api.post("/theme-analysis/analyze", { 
      words, 
      sessionId,
      presentationId,
      slideId 
    });
    return response.data;
  } catch (error) {
    console.error("Erro ao chamar API de análise temática:", error);
    throw error;
  }
};

export const analyzeOpenEndedResponses = async (options: AnalyzeOpenEndedOptions): Promise<OpenEndedAnalysis> => {
  const { responses, sessionId, presentationId, slideId } = options;
  
  if (!responses || responses.length === 0) {
    throw new Error("É necessário pelo menos 1 resposta para análise");
  }

  try {
    const response = await api.post("/theme-analysis/analyze-open-ended", { 
      responses,
      sessionId,
      presentationId,
      slideId 
    });
    return response.data;
  } catch (error) {
    console.error("Erro ao chamar API de análise de respostas abertas:", error);
    throw error;
  }
};

// Buscar análise existente (nuvem de palavras)
export const getLatestThemeAnalysis = async (sessionId: string, slideId: string) => {
  const response = await api.get(`/theme-analysis/session/${sessionId}/slide/${slideId}/latest`);
  return response.data;
};

// Buscar análise existente (perguntas abertas)
export const getLatestOpenEndedAnalysis = async (sessionId: string, slideId: string) => {
  const response = await api.get(`/theme-analysis/open-ended/session/${sessionId}/slide/${slideId}/latest`);
  return response.data;
};

export const getThemeAnalysisHistory = async (sessionId: string, slideId: string) => {
  const response = await api.get(`/theme-analysis/session/${sessionId}/slide/${slideId}/history`);
  return response.data;
};

export const getOpenEndedAnalysisHistory = async (sessionId: string, slideId: string) => {
  const response = await api.get(`/theme-analysis/open-ended/session/${sessionId}/slide/${slideId}/history`);
  return response.data;
};

export const getSessionThemeAnalyses = async (sessionId: string) => {
  const response = await api.get(`/theme-analysis/session/${sessionId}/analyses`);
  return response.data;
};

export const getSessionOpenEndedAnalyses = async (sessionId: string) => {
  const response = await api.get(`/theme-analysis/open-ended/session/${sessionId}/analyses`);
  return response.data;
};