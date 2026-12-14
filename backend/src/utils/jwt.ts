import jwt, { type SignOptions } from "jsonwebtoken";
import { Environment } from "../config/env.js";

export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export class JWTService {
  static generateTokens(payload: TokenPayload): Tokens {
    Environment.validate();

    const accessToken = jwt.sign(payload, Environment.JWT_SECRET, {
      expiresIn: Environment.JWT_EXPIRES_IN as any,
    });

    const refreshToken = jwt.sign(payload, Environment.JWT_REFRESH_SECRET, {
      expiresIn: Environment.JWT_REFRESH_EXPIRES_IN as any,
    });

    return { accessToken, refreshToken };
  }

  static verifyAccessToken(token: string): TokenPayload {
    Environment.validate();
    return jwt.verify(token, Environment.JWT_SECRET) as TokenPayload;
  }

  static verifyRefreshToken(token: string): TokenPayload {
    Environment.validate();
    return jwt.verify(token, Environment.JWT_REFRESH_SECRET) as TokenPayload;
  }

  static decodeToken(token: string): TokenPayload | null {
    try {
      return jwt.decode(token) as TokenPayload;
    } catch {
      return null;
    }
  }

  static getTokenExpiration(token: string): Date | null {
    try {
      const decoded = jwt.decode(token) as any;
      if (decoded?.exp) {
        return new Date(decoded.exp * 1000);
      }
      return null;
    } catch {
      return null;
    }
  }

  static isTokenExpired(token: string): boolean {
    const expiration = this.getTokenExpiration(token);
    if (!expiration) return true;
    return Date.now() >= expiration.getTime() - 60000;
  }
}