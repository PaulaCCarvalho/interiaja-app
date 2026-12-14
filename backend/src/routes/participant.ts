import express, { Router } from "express";
import { VotingController } from '../controllers/VotingController.js';
import { authenticateParticipant } from '../middleware/auth.js';

const router: Router = express.Router();

export default function participantRoutes(votingController: VotingController) {
  router.use(authenticateParticipant);
  
  router.post('/slides/:slideId/vote', votingController.submitVote);
  router.post('/slides/:slideId/submit', votingController.submitOpenEnded);
  router.post('/slides/:slideId/scale', votingController.submitScaleResponse);
  router.post('/slides/:slideId/ranking', votingController.submitRankingVote);
  router.get('/slides/:slideId/results', votingController.getResults);

  return router;
}