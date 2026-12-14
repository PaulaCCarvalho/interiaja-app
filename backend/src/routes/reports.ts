import express, { Router } from "express";

import { authenticateUser } from "../middleware/auth.js";
import { prisma } from "../config/prismaSingleton.js";
import { ReportController } from "../controllers/ReportController.js";

const router: Router = express.Router();
const reportController = new ReportController(prisma);

router.use(authenticateUser);

// Estatísticas agregadas
router.get("/aggregated-stats", (req, res) => 
  reportController.getAggregatedStats(req, res)
);

// Lista de sessões com filtros
router.get("/sessions", (req, res) => 
  reportController.getSessionsReport(req, res)
);

// Detalhes de uma sessão específica
router.get("/sessions/:sessionId/details", (req, res) => 
  reportController.getSessionDetails(req, res)
);

// Respostas de um slide em uma sessão
router.get("/sessions/:sessionId/slides/:slideId/responses", (req, res) => 
  reportController.getSlideResponses(req, res)
);

// Todas as respostas de um slide
router.get("/slides/:slideId/sessions/full", (req, res) => 
  reportController.getSlideSessionsFull(req, res)
);
export default router;