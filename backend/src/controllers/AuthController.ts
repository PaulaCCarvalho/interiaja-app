import type { Request, Response } from "express";
import type { User } from "@prisma/client";
import { AuthService } from "../services/AuthService.js";

export class AuthController {
  constructor(private authService: AuthService) {}

  register = async (req: Request, res: Response) => {
    try {
      const { email, name, password } = req.body;

      if (!email || !name || !password) {
        return res.status(400).json({
          error: "Email, name and password are required",
        });
      }

      const result = await this.authService.register({
        email,
        name,
        password,
      });

      res.status(201).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };

  login = async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({
          error: "Email and password are required",
        });
      }

      const result = await this.authService.login({
        email,
        password,
      });

      res.json(result);
    } catch (error: any) {
      res.status(401).json({ error: error.message });
    }
  };

  googleAuth = async (req: Request, res: Response) => {
    try {
      const { idToken } = req.body;

      if (!idToken) {
        return res.status(400).json({
          error: "Google ID token is required",
        });
      }

      const result = await this.authService.googleAuth({ idToken });

      res.json(result);
    } catch (error: any) {
      res.status(401).json({ error: error.message });
    }
  };

  refreshToken = async (req: Request, res: Response) => {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        return res.status(400).json({
          error: "Refresh token is required",
        });
      }

      const result = await this.authService.refreshToken(refreshToken);

      res.json(result);
    } catch (error: any) {
      res.status(401).json({ error: error.message });
    }
  };

  logout = async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const result = await this.authService.logout(req.user.id);

      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };

  getProfile = async (req: Request, res: Response) => {
    try {
      const userReq = req.user as User | undefined;

      if (!userReq) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const { password, refreshToken, ...user } = userReq;

      res.json({ user });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };
}
