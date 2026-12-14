import express, { type Express } from "express";
import cors from "cors";
import routes from "./routes/index.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { createServer } from "http";
import { SessionService } from "./services/SessionService.js";
import { SocketServer } from "./websocket/SocketServer.js";
import { prisma } from "./config/prismaSingleton.js";
import { ExpireSessionsJob } from "./jobs/expireSessionsJob.js";
import { corsOptions } from "./config/cors.js";

const app: Express = express();
const server = createServer(app);
const sessionService = new SessionService(prisma);
const socketServer = new SocketServer(server, sessionService, prisma);

// Iniciar job de expiração de sessões (2 dias)
const expireJob = new ExpireSessionsJob(prisma);
expireJob.start();

app.use(cors(corsOptions));
app.use(express.json());
app.use("/", routes);
app.use(errorHandler);

const PORT: number = Number(process.env.PORT) || 3000;

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`WebSocket server is active`);
});

process.on("SIGTERM", () => {
  console.log("SIGTERM recebido, encerrando...");
  expireJob.stop();
  prisma.$disconnect();
  server.close(() => {
    console.log("Servidor encerrado");
    process.exit(0);
  });
});

export { socketServer };
export default app;
