import type { CorsOptions } from "cors";

const localOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost",
  "http://127.0.0.1",
];

const configuredOrigins = (process.env.FRONTEND_URL ?? "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

const environmentOrigins =
  process.env.NODE_ENV === "production" ? [] : localOrigins;

export const corsOrigins = [
  ...new Set([...configuredOrigins, ...environmentOrigins]),
];

export const corsOptions: CorsOptions = {
  origin: corsOrigins,
  methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};