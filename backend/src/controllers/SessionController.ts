import type { Request, Response } from "express";
import type { SessionService } from "../services/SessionService.js";
import { joinSessionSchema } from "../utils/validations.js";
import { 
  getRequiredStringParam, 
  getQueryParam, 
  getNumberParam,
  getBooleanParam 
} from "../utils/params.js";

export class SessionController {
  constructor(private sessionService: SessionService) {}

  async createSession(req: Request, res: Response) {
    try {
      const id = getRequiredStringParam(req.params.id, "Presentation ID");
      const session = await this.sessionService.createSession(id);
      res.json(session);
    } catch (error) {
      if (error instanceof Error && error.message.includes("required")) {
        return res.status(400).json({ error: error.message });
      }
      res.status(500).json({
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  async joinSession(req: Request, res: Response) {
    try {
      const code = getRequiredStringParam(req.params.code, "Session code");

      const validation = joinSessionSchema.safeParse(req.body);

      if (!validation.success) {
        return res.status(400).json({
          error: "Invalid input",
          details: validation.error.issues,
        });
      }

      const browserToken = getQueryParam(req.body.browserToken);
      const connectionId = getQueryParam(req.body.connectionId);

      const result = await this.sessionService.joinSession(
        code,
        {
          name: validation.data.name,
          isAnonymous: validation.data.isAnonymous,
          browserToken,
          connectionId,
        },
        (req as any).user?.id,
      );

      res.json(result);
    } catch (error) {
      if (error instanceof Error && error.message.includes("required")) {
        return res.status(400).json({ error: error.message });
      }
      if (
        error instanceof Error &&
        error.message.includes("Session not found or inactive")
      ) {
        return res.status(404).json({ error: error.message });
      }
      res.status(500).json({
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  async getSession(req: Request, res: Response) {
    try {
      const identifier = getRequiredStringParam(req.params.identifier, "Session identifier");
      const session = await this.sessionService.getSessionByIdOrCode(identifier);

      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }

      res.json(session);
    } catch (error) {
      if (error instanceof Error && error.message.includes("required")) {
        return res.status(400).json({ error: error.message });
      }
      res.status(500).json({
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  async updateCurrentSlide(req: Request, res: Response) {
    try {
      const id = getRequiredStringParam(req.params.id, "Session ID");
      const slideId = getRequiredStringParam(req.body.slideId, "slideId");

      const session = await this.sessionService.updateCurrentSlide(id, slideId);
      res.json(session);
    } catch (error) {
      if (error instanceof Error && error.message.includes("required")) {
        return res.status(400).json({ error: error.message });
      }
      res.status(500).json({
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  async endSession(req: Request, res: Response) {
    try {
      const id = getRequiredStringParam(req.params.id, "Session ID");
      const session = await this.sessionService.endSession(id);
      res.json({ success: true, session });
    } catch (error) {
      if (error instanceof Error && error.message.includes("required")) {
        return res.status(400).json({ error: error.message });
      }
      res.status(500).json({
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  async removeParticipant(req: Request, res: Response) {
    try {
      const sessionId = getRequiredStringParam(req.params.sessionId, "Session ID");
      const participantId = getRequiredStringParam(req.params.participantId, "Participant ID");

      await this.sessionService.removeParticipantFromSession(sessionId, participantId);
      res.json({ success: true });
    } catch (error) {
      if (error instanceof Error && error.message.includes("required")) {
        return res.status(400).json({ error: error.message });
      }
      res.status(500).json({
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  async cleanupOrphanedSessions(req: Request, res: Response) {
    try {
      await this.sessionService.cleanupOrphanedSessions();
      res.json({ success: true, message: "Cleanup completed" });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  async listActiveSessions(req: Request, res: Response) {
    try {
      const sessions = await this.sessionService.listActiveSessions();
      res.json(sessions);
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  async getSessionHistory(req: Request, res: Response) {
    try {
      const presentationId = getRequiredStringParam(req.params.presentationId, "Presentation ID");
      const page = getNumberParam(req.query.page, 1) || 1;

      const history = await this.sessionService.getSessionHistory(presentationId, page);
      res.json(history);
    } catch (error) {
      if (error instanceof Error && error.message.includes("required")) {
        return res.status(400).json({ error: error.message });
      }
      res.status(500).json({
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  async restoreSession(req: Request, res: Response) {
    try {
      const sessionId = getRequiredStringParam(req.params.sessionId, "Session ID");
      const session = await this.sessionService.restoreSession(sessionId);
      res.json(session);
    } catch (error) {
      if (error instanceof Error && error.message.includes("required")) {
        return res.status(400).json({ error: error.message });
      }
      res.status(500).json({
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  async deleteSession(req: Request, res: Response) {
    try {
      const sessionId = getRequiredStringParam(req.params.sessionId, "Session ID");
      const confirm = getBooleanParam(req.body.confirm, false) || false;

      await this.sessionService.deleteSession(sessionId, confirm === true);
      res.json({ success: true, message: "Sessão processada com sucesso" });
    } catch (error) {
      if (error instanceof Error && error.message.includes("required")) {
        return res.status(400).json({ error: error.message });
      }
      res.status(500).json({
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  async getActiveSessionByPresentation(req: Request, res: Response) {
    try {
      const presentationId = getRequiredStringParam(req.query.presentationId, "Presentation ID");
      const session = await this.sessionService.getActiveSession(presentationId);
      res.json(session);
    } catch (error) {
      if (error instanceof Error && error.message.includes("required")) {
        return res.status(400).json({ error: error.message });
      }
      res.status(500).json({
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  async getFullSessionData(req: Request, res: Response) {
    try {
      const sessionId = getRequiredStringParam(req.params.sessionId, "Session ID");
      const fullData = await this.sessionService.getFullSessionData(sessionId);
      return res.json(fullData);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Erro interno do servidor";
      const statusCode = errorMessage === "Sessão não encontrada" ? 404 : 500;
      return res.status(statusCode).json({ error: errorMessage });
    }
  }

  async getSlideStats(req: Request, res: Response) {
    try {
      const sessionId = getRequiredStringParam(req.params.sessionId, "Session ID");
      const slideId = getRequiredStringParam(req.params.slideId, "Slide ID");
      const stats = await this.sessionService.getSlideStats(sessionId, slideId);
      return res.json(stats);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Erro interno do servidor";
      const statusCode = errorMessage.includes("não encontrado") ? 404 : 500;
      return res.status(statusCode).json({ error: errorMessage });
    }
  }
  
}