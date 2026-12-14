import type { User, Participant } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      user?: User;
      participant?: Participant;
    }
  }
}

export {};
