import type { Request, Response, NextFunction } from "express";
import { JWTService } from "../utils/jwt.js";
import { prisma } from "../config/prismaSingleton.js";

export const authenticateUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "Access token required",
        code: "TOKEN_REQUIRED",
      });
    }

    const token = authHeader.substring(7);

    let payload;
    try {
      payload = JWTService.verifyAccessToken(token);
    } catch (error: any) {
      if (error.name === "TokenExpiredError") {
        return res.status(401).json({
          error: "Token expired",
          code: "TOKEN_EXPIRED",
        });
      }

      return res.status(401).json({
        error: "Invalid token",
        code: "INVALID_TOKEN",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    });

    if (!user) {
      return res.status(401).json({
        error: "User not found",
        code: "USER_NOT_FOUND",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    res.status(500).json({
      error: "Authentication failed",
      code: "AUTH_FAILED",
    });
  }
};

export const authenticateParticipant = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const participantId = req.headers["x-participant-id"] as string;
    const sessionCode = req.headers["x-session-code"] as string;

    if (participantId) {
      const participant = await prisma.participant.findUnique({
        where: { id: participantId },
        include: {
          session: {
            include: { presentation: true },
          },
        },
      });

      if (participant) {
        req.participant = participant;
        return next();
      }
    }

    if (sessionCode) return next();

    return res.status(401).json({
      error: "Session code or participant ID required",
      code: "SESSION_REQUIRED",
    });
  } catch (error) {
    console.error("Participant authentication error:", error);
    res.status(401).json({
      error: "Participant authentication failed",
      code: "PARTICIPANT_AUTH_FAILED",
    });
  }
};