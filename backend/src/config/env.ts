import dotenv from "dotenv";

dotenv.config();

export class Environment {
  static get JWT_SECRET() {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET is required");
    return secret;
  }

  static get JWT_REFRESH_SECRET() {
    const secret = process.env.JWT_REFRESH_SECRET;
    if (!secret) throw new Error("JWT_REFRESH_SECRET is required");
    return secret;
  }

  static get JWT_EXPIRES_IN() {
    return process.env.JWT_EXPIRES_IN || "24h";
  }

  static get JWT_REFRESH_EXPIRES_IN() {
    return process.env.JWT_REFRESH_EXPIRES_IN || "30d";
  }

  static get GOOGLE_CLIENT_ID() {
    return process.env.GOOGLE_CLIENT_ID;
  }

  static get GOOGLE_CLIENT_SECRET() {
    return process.env.GOOGLE_CLIENT_SECRET;
  }

  static get FRONTEND_URL() {
    return process.env.FRONTEND_URL || "http://localhost:5173";
  }

  static get AI_API_TYPE() {
    return (
      process.env.AI_API_TYPE ||
      process.env.EXTERNAL_API_TYPE ||
      process.env.AI_PROVIDER ||
      "openai"
    ).toLowerCase();
  }

  static get OPENAI_API_KEY() {
    return process.env.OPENAI_API_KEY;
  }

  static get AI_MODEL() {
    return (
      process.env.AI_MODEL ||
      process.env.OPENAI_MODEL ||
      "gpt-5.4-mini"
    );
  }

  static get OPENAI_BASE_URL() {
    return process.env.OPENAI_BASE_URL;
  }

  static get USE_MOCK_AI() {
    return process.env.USE_MOCK_AI === "true";
  }

  static get DATABASE_URL() {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is required");
    return url;
  }

  static validate() {
    this.JWT_SECRET;
    this.JWT_REFRESH_SECRET;
    this.DATABASE_URL;
  }
}