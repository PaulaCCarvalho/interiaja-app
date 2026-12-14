import { PrismaPg } from "@prisma/adapter-pg";
import "dotenv/config";
import prismaClientPackage, { type PrismaClient } from "@prisma/client";

class PrismaSingleton {
  private static instance: PrismaSingleton;
  public prisma: PrismaClient;

  private constructor() {
    const adapter = new PrismaPg({
      connectionString: process.env.DATABASE_URL!,
    });

    const PrismaClientCtor = (prismaClientPackage as any).PrismaClient as new (
      args: any
    ) => PrismaClient;

    this.prisma = new PrismaClientCtor({
      adapter,
      log: [
        { emit: "event", level: "query" },
        { emit: "stdout", level: "error" },
        { emit: "stdout", level: "info" },
        { emit: "stdout", level: "warn" },
      ],
    });

    this.setupQueryLogging();
  }

  private setupQueryLogging(): void {
    (this.prisma as any).$on("query", (e: any) => {
      const timestamp = new Date().toISOString();
      // console.log(`\x1b[36m[${timestamp}] PRISMA QUERY:\x1b[0m`);
      // console.log(`\x1b[33mQuery:    ${e.query}\x1b[0m`);
      // console.log(`\x1b[35mParams:   ${e.params}\x1b[0m`);
      // console.log(`\x1b[32mDuration: ${e.duration}ms\x1b[0m`);
      // console.log(`\x1b[90m${"-".repeat(256)}\x1b[0m`);
    });
  }

  public static getInstance(): PrismaSingleton {
    if (!PrismaSingleton.instance) {
      PrismaSingleton.instance = new PrismaSingleton();
    }
    return PrismaSingleton.instance;
  }

  public async disconnect(): Promise<void> {
    await this.prisma.$disconnect();
  }
}

export const prisma = PrismaSingleton.getInstance().prisma;
export default PrismaSingleton;
