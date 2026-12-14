// Extensão para o Express. Mantemos apenas o augmentation
// aqui e deixamos o @prisma/client usar os tipos oficiais
// gerados pelo Prisma.
declare namespace Express {
  export interface Request {
    user?: {
      id: string;
      email: string;
      role: string;
    };
    participant?: {
      id: string;
      sessionId: string;
      name: string;
    };
  }
}