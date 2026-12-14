import express, { Router } from "express";
import { SessionController } from "../controllers/SessionController.js";
import { SessionService } from "../services/SessionService.js";
import { authenticateUser } from "../middleware/auth.js";
import { prisma } from "../config/prismaSingleton.js";
import { RankingController } from "../controllers/RankingController.js";

const sessionService = new SessionService(prisma);
const rankingController = new RankingController(prisma);
const sessionController = new SessionController(sessionService);

// Rotas públicas
const publicRouter: Router = express.Router();

publicRouter.get("/active", (req, res) => {
  return sessionController.getActiveSessionByPresentation(req, res);
});

publicRouter.post("/:code/join", (req, res) =>
  sessionController.joinSession(req, res),
);
publicRouter.get("/:identifier", (req, res) =>
  sessionController.getSession(req, res),
);

// Rotas protegidas
const protectedRouter: Router = express.Router();
protectedRouter.use(authenticateUser);

protectedRouter.post("/presentations/:id/sessions", (req, res) =>
  sessionController.createSession(req, res),
);
protectedRouter.put("/:id/current-slide", (req, res) =>
  sessionController.updateCurrentSlide(req, res),
);
protectedRouter.post("/:id/end", (req, res) =>
  sessionController.endSession(req, res),
);
protectedRouter.delete("/:sessionId/participants/:participantId", (req, res) =>
  sessionController.removeParticipant(req, res),
);
protectedRouter.post("/cleanup/orphaned", (req, res) =>
  sessionController.cleanupOrphanedSessions(req, res),
);
protectedRouter.get("/list/active", (req, res) =>
  sessionController.listActiveSessions(req, res),
);
protectedRouter.get("/presentations/:presentationId/history", (req, res) =>
  sessionController.getSessionHistory(req, res),
);
protectedRouter.post("/:sessionId/restore", (req, res) =>
  sessionController.restoreSession(req, res),
);
protectedRouter.delete("/:sessionId", (req, res) =>
  sessionController.deleteSession(req, res),
);

protectedRouter.get("/:sessionId/ranking", (req, res) =>
  rankingController.getSessionRanking(req, res),
);

protectedRouter.get("/:sessionId/slides/:slideId/stats", (req, res) =>
  sessionController.getSlideStats(req, res),
);

protectedRouter.get("/:sessionId/full-data", (req, res) =>
  sessionController.getFullSessionData(req, res),
);

export default {
  public: publicRouter,
  protected: protectedRouter,
};
