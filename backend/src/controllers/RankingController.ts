import type { Request, Response } from "express";
import { getRequiredStringParam } from "../utils/params.js";
import { RankingService } from "../services/RankingServices.js";

export class RankingController {
  private rankingService: RankingService;

  constructor(private prisma: any) {
    this.rankingService = new RankingService(prisma);
  }

  getSessionRanking = async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: "Usuário não autenticado" });
      }

      const sessionId = getRequiredStringParam(req.params.sessionId, "Session ID");

      const session = await this.prisma.session.findFirst({
        where: {
          id: sessionId,
          presentation: {
            createdBy: userId,
          },
        },
      });

      if (!session) {
        return res.status(404).json({ error: "Sessão não encontrada ou acesso negado" });
      }

      const ranking = await this.rankingService.getSessionRanking(sessionId);

      res.json({
        sessionId: sessionId,
        participants: ranking,
        totalParticipants: ranking.length,
        generatedAt: new Date().toISOString(),
      });

    } catch (error) {
      console.error("Erro ao obter ranking da sessão:", error);
      if (error instanceof Error && error.message.includes("required")) {
        return res.status(400).json({ error: error.message });
      }
      res.status(500).json({ error: "Erro ao gerar ranking da sessão" });
    }
  };
}