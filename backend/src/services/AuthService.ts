import { PrismaClient, type User, AuthProvider } from "@prisma/client";
import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import { JWTService } from "../utils/jwt.js";
import type { TokenPayload, Tokens } from "../utils/jwt.js";

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  email: string;
  name: string;
  password: string;
}

export interface GoogleAuthInput {
  idToken: string;
}

export class AuthService {
  private prisma: PrismaClient;
  private googleClient: OAuth2Client;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
    this.googleClient = new OAuth2Client(
      process.env.GOOGLE_CLIENT_ID!,
      process.env.GOOGLE_CLIENT_SECRET!
    );
  }

  async register(data: RegisterInput) {
    const { email, name, password } = data;

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new Error("User already exists");
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await this.prisma.user.create({
      data: {
        email,
        name,
        password: hashedPassword,
        provider: AuthProvider.LOCAL,
      },
    });

    const tokens = this.generateUserTokens(user);

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        refreshToken: tokens.refreshToken,
        lastLoginAt: new Date(),
      },
    });

    return {
      user: this.sanitizeUser(user),
      tokens,
    };
  }

  async login(data: LoginInput) {
    const { email, password } = data;

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new Error("Invalid credentials");
    }

    if (user.provider === AuthProvider.LOCAL && user.password) {
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        throw new Error("Invalid credentials");
      }
    } else {
      throw new Error("Please use the correct login method");
    }

    const tokens = this.generateUserTokens(user);

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        refreshToken: tokens.refreshToken,
        lastLoginAt: new Date(),
      },
    });

    return {
      user: this.sanitizeUser(user),
      tokens,
    };
  }

  async googleAuth(data: GoogleAuthInput) {
    const { idToken } = data;

    const ticket = await this.googleClient.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID!,
    });

    const payload = ticket.getPayload();

    if (!payload) {
      throw new Error("Invalid Google token");
    }

    const { sub: googleId, email, name, picture } = payload;

    if (!email) {
      throw new Error("Google account email not found");
    }

    const userName = this.getValidUserName(name, email);

    let user = await this.prisma.user.findFirst({
      where: {
        OR: [{ googleId }, { email }],
      },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email,
          name: userName,
          googleId,
          avatar: picture || null,
          provider: AuthProvider.GOOGLE,
        },
      });
    } else {
      if (!user.googleId) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: {
            googleId,
            avatar: picture || null,
            provider: AuthProvider.GOOGLE,
          },
        });
      }
    }

    const tokens = this.generateUserTokens(user);

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        refreshToken: tokens.refreshToken,
        lastLoginAt: new Date(),
      },
    });

    return {
      user: this.sanitizeUser(user),
      tokens,
    };
  }

  async refreshToken(refreshToken: string) {
    const payload = JWTService.verifyRefreshToken(refreshToken);

    const user = await this.prisma.user.findUnique({
      where: {
        id: payload.userId,
        refreshToken,
      },
    });

    if (!user) {
      throw new Error("Invalid refresh token");
    }

    const tokens = this.generateUserTokens(user);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: tokens.refreshToken },
    });

    return {
      user: this.sanitizeUser(user),
      tokens,
    };
  }

  async logout(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });

    return { message: "Logged out successfully" };
  }

  private getValidUserName(
    name: string | undefined | null,
    email: string
  ): string {
    if (name && name.trim().length > 0) {
      return name.trim();
    }

    if (!email || typeof email !== "string" || !email.includes("@")) {
      return "Usuário";
    }
    const emailParts = email.split("@");
    const emailName = emailParts[0] || "";
    if (!emailName) {
      return "Usuário";
    }
    return emailName.charAt(0).toUpperCase() + emailName.slice(1);
  }

  private generateUserTokens(user: User): Tokens {
    const payload: TokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    return JWTService.generateTokens(payload);
  }

  private sanitizeUser(user: User) {
    const { password, refreshToken, ...sanitizedUser } = user;
    return sanitizedUser;
  }
}
