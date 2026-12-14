import express, { Router } from "express";
import { AuthController } from '../controllers/AuthController.js';
import { authenticateUser } from '../middleware/auth.js';

const router: Router = express.Router();

export default function authRoutes(authController: AuthController) {
  router.post('/register', authController.register);
  router.post('/login', authController.login);
  router.post('/google', authController.googleAuth);
  router.post('/refresh', authController.refreshToken);
  router.post('/logout', authController.logout);
  router.get('/profile', authenticateUser, authController.getProfile);

  return router;
}