import { QueryClientProvider } from "@tanstack/react-query";
import { AppRouter } from "./routes/AppRouter";
import { queryClient } from "./lib/queryClient";
import { useEffect, useState } from "react";
import { websocketService } from "./services/websocketService";
import { SessionProvider } from "./contexts/session/SessionContext";
import { HideResponsesProvider } from "./contexts/hideResponses/HideResponsesProvider";

const App = () => {
  const [isWebSocketInitialized, setIsWebSocketInitialized] = useState(false);

  useEffect(() => {
    const initializeWebSocket = async () => {
      if (isWebSocketInitialized) {
        return;
      }

      try {
        await websocketService.connect();
        setIsWebSocketInitialized(true);
      } catch (error) {
        console.error("Erro ao conectar WebSocket na inicialização:", error);
        setTimeout(() => {
          setIsWebSocketInitialized(false);
        }, 5000);
      }
    };

    initializeWebSocket();

    return () => {};
  }, [isWebSocketInitialized]);

  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <HideResponsesProvider>
          <AppRouter />
        </HideResponsesProvider>
      </SessionProvider>
    </QueryClientProvider>
  );
};

export default App;
