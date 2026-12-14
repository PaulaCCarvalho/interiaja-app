import express, { Router } from "express";
import { PresentationController } from "../controllers/PresentationController.js";
import { authenticateUser } from "../middleware/auth.js";

const router: Router = express.Router();

export default function presentationRoutes(
  presentationController: PresentationController
) {
  router.use(authenticateUser);

  router.post("", presentationController.createPresentation);
  router.get("", presentationController.getUserPresentations);
  router.get("/:id", presentationController.getPresentation);
  router.put("/:id", presentationController.updatePresentation);
  router.delete("/:id", presentationController.deletePresentation);

  return router;
}
