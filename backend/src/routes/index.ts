import express, { Router } from "express";
import authRoutes from "./auth.js";
import presentationRoutes from "./presentations.js";
import participantRoutes from "./participant.js";
import reports from "./reports.js";
import aiRoutes from "./ai.js";
import themeAnalysisRoutes from "./themeAnalysis.js";

import { AuthService } from "../services/AuthService.js";
import { AuthController } from "../controllers/AuthController.js";
import { PresentationController } from "../controllers/PresentationController.js";
import { PresentationService } from "../services/PresentationService.js";
import { prisma } from "../config/prismaSingleton.js";
import sessions from "./sessions.js";

const router: Router = express.Router();

const authService = new AuthService(prisma);
const authController = new AuthController(authService);

const presentationService = new PresentationService(prisma);
const presentationController = new PresentationController(presentationService);

router.use("/auth", authRoutes(authController));
router.use("/presentations", presentationRoutes(presentationController));

router.use("/sessions", sessions.public);
router.use("/sessions", sessions.protected);

router.use("/participant", participantRoutes);
router.use("/reports", reports);
router.use("/ai", aiRoutes);
router.use("/theme-analysis", themeAnalysisRoutes)

export default router;