import express, {Router} from "express";
import { authenticateUser } from "../middleware/auth.js";
import { ThemeAnalysisController } from "../controllers/ThemeAnalysisController.js";

const router: Router = express.Router();
const themeAnalysisController = new ThemeAnalysisController();

router.use(authenticateUser);

router.post("/analyze", (req, res) => themeAnalysisController.analyzeThemes(req, res));
router.get("/session/:sessionId/slide/:slideId/latest", 
  (req, res) => themeAnalysisController.getLatestAnalysis(req, res));
router.get("/session/:sessionId/slide/:slideId/history", 
  (req, res) => themeAnalysisController.getAnalysisHistory(req, res));
router.get("/session/:sessionId/analyses", 
  (req, res) => themeAnalysisController.getSessionAnalyses(req, res));

// Rotas para perguntas abertas
router.post("/analyze-open-ended", 
  (req, res) => themeAnalysisController.analyzeOpenEndedResponses(req, res));
router.get("/open-ended/session/:sessionId/slide/:slideId/latest", 
  (req, res) => themeAnalysisController.getLatestOpenEndedAnalysis(req, res));
router.get("/open-ended/session/:sessionId/slide/:slideId/history", 
  (req, res) => themeAnalysisController.getOpenEndedAnalysisHistory(req, res));
router.get("/open-ended/session/:sessionId/analyses", 
  (req, res) => themeAnalysisController.getSessionOpenEndedAnalyses(req, res));
router.get("/open-ended/all", (req, res) => themeAnalysisController.getAllOpenEndedAnalyses(req, res));

// Rota para todas as análises
router.get("/all", (req, res) => themeAnalysisController.getAllAnalyses(req, res));

export default router;