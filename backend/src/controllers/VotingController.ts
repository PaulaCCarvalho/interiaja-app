import type { Request, Response } from "express";
import type { VotingService } from "../services/VotingService.js";
import type { SessionService } from "../services/SessionService.js";
import {
  rankingVoteSchema,
  scaleResponseSchema,
  submissionSchema,
  voteSchema,
} from "../utils/validations.js";
import { 
  getRequiredStringParam, 
  getStringParam 
} from "../utils/params.js";

export class VotingController {
  constructor(
    private votingService: VotingService,
    private sessionService: SessionService
  ) {}

  private async getOrCreateParticipant(req: Request, sessionCode: string) {
    if (req.participant?.id) {
      return req.participant;
    }

    const name = getStringParam(req.headers['x-participant-name']) || 'Participante';
    const isAnonymous = !req.headers['x-user-id'];

    const session = await this.sessionService.getSessionByIdOrCode(sessionCode);
    if (!session) {
      throw new Error('Session not found');
    }

    const participant = await this.sessionService.joinSession(
      sessionCode,
      { name, isAnonymous },
      getStringParam(req.headers['x-user-id'])
    );

    return participant;
  }

  submitVote = async (req: Request, res: Response) => {
    try {
      const slideId = getRequiredStringParam(req.params.slideId, "slideId");
      const sessionCode = getRequiredStringParam(req.headers['x-session-code'], "Session code");

      const validatedData = voteSchema.parse(req.body);
      
      const participant = await this.getOrCreateParticipant(req, sessionCode);

      const vote = await this.votingService.submitVote(
        slideId,
        participant.id,
        validatedData
      );

      res.json(vote);
    } catch (error: unknown) {
      if (error instanceof Error) {
        if (error.message.includes("required")) {
          return res.status(400).json({ error: error.message });
        }
        res.status(400).json({ error: error.message });
      } else {
        res.status(400).json({ error: "An unknown error occurred" });
      }
    }
  };

  submitOpenEnded = async (req: Request, res: Response) => {
    try {
      const slideId = getRequiredStringParam(req.params.slideId, "slideId");
      const sessionCode = getRequiredStringParam(req.headers['x-session-code'], "Session code");

      const validatedData = submissionSchema.parse(req.body);
      
      const participant = await this.getOrCreateParticipant(req, sessionCode);

      const submission = await this.votingService.submitOpenEnded(
        slideId,
        participant.id,
        validatedData
      );

      res.json(submission);
    } catch (error: unknown) {
      if (error instanceof Error) {
        if (error.message.includes("required")) {
          return res.status(400).json({ error: error.message });
        }
        res.status(400).json({ error: error.message });
      } else {
        res.status(400).json({ error: "An unknown error occurred" });
      }
    }
  };

  submitScaleResponse = async (req: Request, res: Response) => {
    try {
      const slideId = getRequiredStringParam(req.params.slideId, "slideId");
      const sessionCode = getRequiredStringParam(req.headers['x-session-code'], "Session code");

      const validatedData = scaleResponseSchema.parse(req.body);
      
      const participant = await this.getOrCreateParticipant(req, sessionCode);

      const response = await this.votingService.submitScaleResponse(
        slideId,
        participant.id,
        validatedData
      );

      res.json(response);
    } catch (error: unknown) {
      if (error instanceof Error) {
        if (error.message.includes("required")) {
          return res.status(400).json({ error: error.message });
        }
        res.status(400).json({ error: error.message });
      } else {
        res.status(400).json({ error: "An unknown error occurred" });
      }
    }
  };

  submitRankingVote = async (req: Request, res: Response) => {
    try {
      const slideId = getRequiredStringParam(req.params.slideId, "slideId");
      const sessionCode = getRequiredStringParam(req.headers['x-session-code'], "Session code");

      const validatedData = rankingVoteSchema.parse(req.body);
      
      const participant = await this.getOrCreateParticipant(req, sessionCode);

      await this.votingService.submitRankingVote(
        slideId,
        participant.id,
        validatedData
      );

      res.json({ message: "Ranking submitted successfully" });
    } catch (error: unknown) {
      if (error instanceof Error) {
        if (error.message.includes("required")) {
          return res.status(400).json({ error: error.message });
        }
        res.status(400).json({ error: error.message });
      } else {
        res.status(400).json({ error: "An unknown error occurred" });
      }
    }
  };

  getResults = async (req: Request, res: Response) => {
    try {
      const slideId = getRequiredStringParam(req.params.slideId, "slideId");
      const results = await this.votingService.getSlideResults(slideId);

      res.json(results);
    } catch (error: unknown) {
      if (error instanceof Error) {
        if (error.message.includes("required")) {
          return res.status(400).json({ error: error.message });
        }
        res.status(400).json({ error: error.message });
      } else {
        res.status(400).json({ error: "An unknown error occurred" });
      }
    }
  };
}