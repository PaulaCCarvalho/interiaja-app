import type { Request, Response } from "express";
import { ThemeAnalysisService } from "../services/ThemeAnalysisService.js";
import { prisma } from "../config/prismaSingleton.js";
import { 
  getRequiredStringParam, 
  getStringParam 
} from "../utils/params.js";

export class ThemeAnalysisController {
  private themeAnalysisService: ThemeAnalysisService;

  constructor() {
    this.themeAnalysisService = new ThemeAnalysisService();
  }

  analyzeThemes = async (req: Request, res: Response) => {
    try {
      const { words, sessionId, presentationId, slideId } = req.body;
      
      if (!words || !Array.isArray(words)) {
        return res.status(400).json({ 
          error: "É necessário fornecer um array de palavras para análise" 
        });
      }
  
      if (words.length < 2) {
        return res.status(400).json({ 
          error: "É necessário pelo menos 2 palavras para realizar a análise" 
        });
      }
  
      if (!sessionId && !presentationId) {
        return res.status(400).json({ 
          error: "É necessário fornecer sessionId ou presentationId" 
        });
      }
  
      const analysis = await this.themeAnalysisService.analyzeThemes({
        words,
        sessionId: getStringParam(sessionId),
        presentationId: getStringParam(presentationId),
        slideId: getStringParam(slideId),
        saveToDatabase: true,
      });
      
      res.json(analysis);
  
    } catch (error) {
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Erro ao analisar temas" 
      });
    }
  };

  getLatestAnalysis = async (req: Request, res: Response) => {
    try {
      const sessionId = getRequiredStringParam(req.params.sessionId, "SessionId");
      const slideId = getRequiredStringParam(req.params.slideId, "SlideId");

      const analysis = await this.themeAnalysisService.getLatestAnalysis(sessionId, slideId);
      
      if (!analysis) {
        return res.status(404).json({ 
          error: "Nenhuma análise encontrada para esta sessão e slide" 
        });
      }

      res.json(analysis);
    } catch (error) {
      if (error instanceof Error && error.message.includes("required")) {
        return res.status(400).json({ error: error.message });
      }
      console.error("Erro ao buscar análise:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Erro ao buscar análise" 
      });
    }
  };

  getAnalysisHistory = async (req: Request, res: Response) => {
    try {
      const sessionId = getRequiredStringParam(req.params.sessionId, "SessionId");
      const slideId = getRequiredStringParam(req.params.slideId, "SlideId");

      const history = await this.themeAnalysisService.getAnalysisHistory(sessionId, slideId);
      res.json(history);
    } catch (error) {
      if (error instanceof Error && error.message.includes("required")) {
        return res.status(400).json({ error: error.message });
      }
      console.error("Erro ao buscar histórico:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Erro ao buscar histórico" 
      });
    }
  };

  getSessionAnalyses = async (req: Request, res: Response) => {
    try {
      const sessionId = getRequiredStringParam(req.params.sessionId, "SessionId");

      const analyses = await this.themeAnalysisService.getSessionAnalyses(sessionId);
      res.json(analyses);
    } catch (error) {
      if (error instanceof Error && error.message.includes("required")) {
        return res.status(400).json({ error: error.message });
      }
      console.error("Erro ao buscar análises da sessão:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Erro ao buscar análises da sessão" 
      });
    }
  };

  getAllAnalyses = async (req: Request, res: Response) => {
    try {
      const analyses = await prisma.themeAnalysis.findMany({
        include: {
          session: {
            select: {
              code: true,
              presentation: {
                select: {
                  title: true,
                },
              },
            },
          },
          slide: {
            select: {
              question: true,
              position: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
  
      const formattedAnalyses = analyses.map(analysis => ({
        id: analysis.id,
        sessionId: analysis.sessionId,
        slideId: analysis.slideId,
        sessionCode: analysis.session.code,
        presentationTitle: analysis.session.presentation.title,
        slideQuestion: analysis.slide.question,
        mainThemes: analysis.mainThemes,
        insights: analysis.insights,
        recommendations: analysis.recommendations,
        wordsAnalyzed: analysis.wordsAnalyzed,
        createdAt: analysis.createdAt,
        isLatest: analysis.isLatest,
        version: analysis.version,
      }));
  
      res.json(formattedAnalyses);
    } catch (error) {
      console.error("Erro ao buscar todas as análises:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Erro ao buscar análises" 
      });
    }
  };

  analyzeOpenEndedResponses = async (req: Request, res: Response) => {
    try {
      const { responses, sessionId, presentationId, slideId } = req.body;
  
      if (!responses || !Array.isArray(responses)) {
        return res.status(400).json({
          error: "É necessário fornecer um array de respostas para análise"
        });
      }
  
      if (responses.length === 0) {
        return res.status(400).json({
          error: "É necessário pelo menos 1 resposta para realizar a análise"
        });
      }
  
      if (!sessionId && !presentationId) {
        return res.status(400).json({
          error: "É necessário fornecer sessionId ou presentationId"
        });
      }
  
      const analysis = await this.themeAnalysisService.analyzeOpenEndedResponses({
        responses,
        sessionId: getStringParam(sessionId),
        presentationId: getStringParam(presentationId),
        slideId: getStringParam(slideId),
        saveToDatabase: true,
      });
  
      res.json(analysis);
  
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : "Erro ao analisar respostas abertas"
      });
    }
  };

  getLatestOpenEndedAnalysis = async (req: Request, res: Response) => {
    try {
      const sessionId = getRequiredStringParam(req.params.sessionId, "SessionId");
      const slideId = getRequiredStringParam(req.params.slideId, "SlideId");

      const analysis = await this.themeAnalysisService.getLatestOpenEndedAnalysis(sessionId, slideId);

      if (!analysis) {
        return res.status(404).json({
          error: "Nenhuma análise encontrada para esta sessão e slide"
        });
      }

      res.json(analysis);
    } catch (error) {
      if (error instanceof Error && error.message.includes("required")) {
        return res.status(400).json({ error: error.message });
      }
      console.error("Erro ao buscar análise:", error);
      res.status(500).json({
        error: error instanceof Error ? error.message : "Erro ao buscar análise"
      });
    }
  };

  getOpenEndedAnalysisHistory = async (req: Request, res: Response) => {
    try {
      const sessionId = getRequiredStringParam(req.params.sessionId, "SessionId");
      const slideId = getRequiredStringParam(req.params.slideId, "SlideId");

      const history = await this.themeAnalysisService.getOpenEndedAnalysisHistory(sessionId, slideId);
      res.json(history);
    } catch (error) {
      if (error instanceof Error && error.message.includes("required")) {
        return res.status(400).json({ error: error.message });
      }
      console.error("Erro ao buscar histórico:", error);
      res.status(500).json({
        error: error instanceof Error ? error.message : "Erro ao buscar histórico"
      });
    }
  };

  getSessionOpenEndedAnalyses = async (req: Request, res: Response) => {
    try {
      const sessionId = getRequiredStringParam(req.params.sessionId, "SessionId");

      const analyses = await this.themeAnalysisService.getSessionOpenEndedAnalyses(sessionId);
      res.json(analyses);
    } catch (error) {
      if (error instanceof Error && error.message.includes("required")) {
        return res.status(400).json({ error: error.message });
      }
      console.error("Erro ao buscar análises da sessão:", error);
      res.status(500).json({
        error: error instanceof Error ? error.message : "Erro ao buscar análises da sessão"
      });
    }
  };

  getAllOpenEndedAnalyses = async (req: Request, res: Response) => {
    try {
      const analyses = await prisma.openEndedAnalysis.findMany({
        include: {
          session: {
            select: {
              code: true,
              presentation: {
                select: {
                  id: true,
                  title: true,
                },
              },
            },
          },
          slide: {
            select: {
              question: true,
              position: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
  
      const formattedAnalyses = analyses.map(analysis => ({
        id: analysis.id,
        sessionId: analysis.sessionId,
        slideId: analysis.slideId,
        sessionCode: analysis.session.code,
        presentationId: analysis.session.presentation.id,
        presentationTitle: analysis.session.presentation.title,
        slideQuestion: analysis.slide.question,
        summary: analysis.summary,
        keyPoints: analysis.keyPoints,
        commonThemes: analysis.commonThemes,
        quotes: analysis.quotes,
        recommendations: analysis.recommendations,
        responsesCount: analysis.responsesCount,
        createdAt: analysis.createdAt,
        isLatest: analysis.isLatest, 
        version: analysis.version,
      }));
  
      res.json(formattedAnalyses);
    } catch (error) {
      console.error("Erro ao buscar todas as análises de perguntas abertas:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Erro ao buscar análises" 
      });
    }
  };
}