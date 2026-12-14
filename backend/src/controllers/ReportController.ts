import type { Request, Response } from "express";
import type { SessionStatus } from "@prisma/client";
import { ReportService } from "../services/ReportService.js";

function parseArrayParam(param: string | string[] | undefined): string[] {
  if (!param) return [];
  if (Array.isArray(param)) return param;
  return param.split(",");
}

export class ReportController {
  private reportService: ReportService;

  constructor(private prisma: any) {
    this.reportService = new ReportService(prisma);
  }

  async getAggregatedStats(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: "Usuário não autenticado" });
      }

      const { presentationIds, dateRange, startDate, endDate } = req.query;

      const presentationIdsArray = parseArrayParam(
        presentationIds as string | string[],
      );

      let dateFilter: any = {};
      if (dateRange === "today") {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        dateFilter = { gte: today };
      } else if (dateRange === "week") {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        dateFilter = { gte: weekAgo };
      } else if (dateRange === "month") {
        const monthAgo = new Date();
        monthAgo.setDate(monthAgo.getDate() - 30);
        dateFilter = { gte: monthAgo };
      } else if (startDate && endDate) {
        dateFilter = {
          gte: new Date(startDate as string),
          lte: new Date(endDate as string),
        };
      }

      const result = await this.reportService.getAggregatedStats(
        userId,
        presentationIdsArray,
        dateFilter,
      );

      res.json(result);
    } catch (error) {
      console.error("Erro ao obter estatísticas agregadas:", error);
      res.status(500).json({ error: "Erro ao obter estatísticas" });
    }
  }

  async getSessionsReport(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: "Usuário não autenticado" });
      }

      const {
        presentationIds,
        status,
        dateRange,
        startDate,
        endDate,
        sortBy = "date",
        sortOrder = "desc",
      } = req.query;

      const statusArray = parseArrayParam(
        status as string | string[],
      ) as SessionStatus[];
      const presentationIdsArray = parseArrayParam(
        presentationIds as string | string[],
      );

      let dateFilter: any = {};
      if (dateRange === "today") {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        dateFilter = { gte: today };
      } else if (dateRange === "week") {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        dateFilter = { gte: weekAgo };
      } else if (dateRange === "month") {
        const monthAgo = new Date();
        monthAgo.setDate(monthAgo.getDate() - 30);
        dateFilter = { gte: monthAgo };
      } else if (startDate && endDate) {
        dateFilter = {
          gte: new Date(startDate as string),
          lte: new Date(endDate as string),
        };
      }

      const result = await this.reportService.getSessionsReport(
        userId,
        presentationIdsArray,
        statusArray,
        dateFilter,
        sortBy as string,
        sortOrder as string,
      );

      res.json(result);
    } catch (error) {
      console.error("Erro ao obter relatório de sessões:", error);
      res.status(500).json({ error: "Erro ao obter relatório" });
    }
  }

  async getSessionDetails(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: "Usuário não autenticado" });
      }

      const { sessionId } = req.params;

      const session = await this.reportService.getSessionDetails(
        userId,
        sessionId as string,
      );

      if (!session) {
        return res.status(404).json({ error: "Sessão não encontrada" });
      }

      res.json(session);
    } catch (error) {
      console.error("Erro ao obter detalhes da sessão:", error);
      res.status(500).json({ error: "Erro ao obter detalhes da sessão" });
    }
  }

  async getSlideResponses(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: "Usuário não autenticado" });
      }

      const { sessionId, slideId } = req.params;

      const { types } = req.query;
      const typesArray = typeof types === "string" && types.length > 0
        ? (types as string).split(",").map((t) => t.trim()).filter(Boolean)
        : null;

      const formattedResponses = await this.reportService.getSlideResponses(
        userId,
        sessionId as string,
        slideId as string,
        typesArray,
      );

      res.json(formattedResponses);
    } catch (error) {
      console.error("Erro ao obter respostas do slide:", error);
      if (error instanceof Error && error.message === "Sessão não encontrada") {
        return res.status(404).json({ error: error.message });
      }
      res.status(500).json({ error: "Erro ao obter respostas do slide" });
    }
  }

  async getSlideSessionsFull(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: "Usuário não autenticado" });
      }

      const { slideId } = req.params;

      const sessionsWithStats = await this.reportService.getSlideSessionsFull(
        userId,
        slideId as string,
      );

      res.json(sessionsWithStats);
    } catch (error) {
      console.error("Erro ao buscar sessões completas do slide:", error);
      if (error instanceof Error && error.message === "Slide não encontrado") {
        return res.status(404).json({ error: error.message });
      }
      res.status(500).json({ error: "Erro ao buscar sessões do slide" });
    }
  }
}
