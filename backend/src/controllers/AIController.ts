import type { Request, Response } from "express";
import { AIGenerationService } from "../services/AIGenerationService.js";
import { PrismaClient } from "@prisma/client";

export class AIController {
  private aiService: AIGenerationService;
  private processingRequests: Map<string, Promise<any>> = new Map();

  constructor(private prisma: PrismaClient) {
    this.aiService = new AIGenerationService(prisma);
  }

  generateQuiz = async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: "Usuário não autenticado" });
      }

      const { 
        presentationId, 
        topic, 
        context, 
        numberOfQuestions, 
        slideTypes, 
        difficulty, 
        language,
        requestId 
      } = req.body;

      if (!presentationId) {
        return res.status(400).json({ error: "ID da apresentação é obrigatório" });
      }

      if (!topic) {
        return res.status(400).json({ error: "Tópico é obrigatório" });
      }

      const processingKey = `${presentationId}-${requestId || Date.now()}`;
      
      const existingRequest = this.processingRequests.get(processingKey);
      if (existingRequest) {
        const result = await existingRequest;
        return res.json(result);
      }

      const presentation = await this.prisma.presentation.findFirst({
        where: {
          id: presentationId,
          createdBy: userId
        }
      });

      if (!presentation) {
        return res.status(404).json({ error: "Apresentação não encontrada" });
      }


      const processingPromise = this.aiService.generateAndSaveSlides({
        presentationId,
        topic,
        context,
        numberOfQuestions: numberOfQuestions ? parseInt(numberOfQuestions) : 5,
        slideTypes,
        difficulty,
        language
      });

      this.processingRequests.set(processingKey, processingPromise);

      try {
        const result = await processingPromise;
        res.json(result);
      } finally {
        setTimeout(() => {
          this.processingRequests.delete(processingKey);
        }, 5000);
      }

    } catch (error) {
      console.error("Erro ao gerar questionário:", error);
      
      if (req.body.presentationId) {
        const key = `${req.body.presentationId}-${req.body.requestId || Date.now()}`;
        this.processingRequests.delete(key);
      }
      
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Erro ao gerar questionário" 
      });
    }
  };
}