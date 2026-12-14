import { PrismaClient } from "@prisma/client";
import { SessionManagementService } from "../services/SessionManegementService.js";

export class ExpireSessionsJob {
  private managementService: SessionManagementService;
  private interval: NodeJS.Timeout | null = null;

  constructor(prisma: PrismaClient) {
    this.managementService = new SessionManagementService(prisma);
  }

  start() {
    // Executar imediatamente ao iniciar
    this.run();

    // Configurar intervalo para executar a cada 2 dias
    const TWO_DAYS = 2 * 24 * 60 * 60 * 1000;
    this.interval = setInterval(() => {
      this.run();
    }, TWO_DAYS);

    console.log(`Job de expiração de sessões iniciado (execução a cada 2 dias)`);
  }

  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
      console.log("Job de expiração de sessões parado");
    }
  }

  private async run() {
    try {
      console.log("Executando job de expiração de sessões...");
      const expiredCount = await this.managementService.expireInactiveSessions();
      console.log(`Job concluído: ${expiredCount} sessões expiradas por inatividade (2 dias)`);
    } catch (error) {
      console.error("Erro no job de expiração:", error);
    }
  }
}