import express, { Router } from "express";

import { authenticateUser } from "../middleware/auth.js";
import { AIController } from "../controllers/AIController.js";
import { prisma } from "../config/prismaSingleton.js";

const router: Router = express.Router();
const aiController = new AIController(prisma);

router.use(authenticateUser);

router.post("/generate-quiz", (req, res) => aiController.generateQuiz(req, res));

export default router;