import { PresentationService } from "../services/PresentationService.js";
import { getRequiredStringParam } from "../utils/params.js";
import {
  createPresentationSchema,
  updatePresentationSchema,
} from "../utils/validations.js";
import type { Request, Response } from "express";

export class PresentationController {
  constructor(private presentationService: PresentationService) {}

  createPresentation = async (req: Request, res: Response) => {
    try {
      const validatedData = createPresentationSchema.parse(req.body);
      if (!req.user || !req.user.id) {
        return res
          .status(401)
          .json({ error: "Unauthorized: user not authenticated" });
      }
      const presentation = await this.presentationService.createPresentation({
        ...validatedData,
        createdBy: req.user.id,
      });

      res.status(201).json(presentation);
    } catch (error) {
      if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(400).json({ error: "An unknown error occurred" });
      }
    }
  };

  getPresentation = async (req: Request, res: Response) => {
    try {
      // Usando a função utilitária - já valida e extrai o ID
      const id = getRequiredStringParam(req.params.id, 'Presentation id');
      
      const presentation = await this.presentationService.getPresentation(id);

      if (!presentation) {
        return res.status(404).json({ error: "Presentation not found" });
      }

      res.json(presentation);
    } catch (error) {
      if (error instanceof Error && error.message.includes('required')) {
        return res.status(400).json({ error: error.message });
      }
      
      if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(400).json({ error: "An unknown error occurred" });
      }
    }
  };

  updatePresentation = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      if (!id) {
        return res.status(400).json({ error: "Presentation id is required" });
      }
      const validatedData = updatePresentationSchema.parse(req.body);
      const presentation = await this.presentationService.updatePresentation(
        id as string,
        validatedData,
        req.body
      );

      res.json(presentation);
    } catch (error) {
      if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(400).json({ error: "An unknown error occurred" });
      }
    }
  };

  deletePresentation = async (req: Request, res: Response) => {
    try {
      const id = getRequiredStringParam(req.params.id, 'Presentation id');
      
      await this.presentationService.deletePresentation(id);

      res.status(204).send();
    } catch (error) {
      if (error instanceof Error && error.message.includes('required')) {
        return res.status(400).json({ error: error.message });
      }
      
      if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(400).json({ error: "An unknown error occurred" });
      }
    }
  };

  getUserPresentations = async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const presentations = await this.presentationService.getUserPresentations(
        userId
      );
      res.json(presentations);
    } catch (error) {
      if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(400).json({ error: "An unknown error occurred" });
      }
    }
  };
}
