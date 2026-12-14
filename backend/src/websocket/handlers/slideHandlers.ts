import type { RoomService } from "../../services/RoomService.js";
import type { SessionService } from "../../services/SessionService.js";
import type { CustomSocket } from "../../types/socket.js";

export class SlideHandlers {
  constructor(
    private sessionService: SessionService,
    private roomService: RoomService
  ) {}

  async handleChangeSlide(
    socket: CustomSocket,
    data: { sessionId: string; slideId: string }
  ) {
    try {
      const session = await this.sessionService.updateCurrentSlide(
        data.sessionId,
        data.slideId
      );
      if (!session) {
        console.error(
          "Servidor: Sessão não encontrada para change_slide",
          data
        );
        socket.emit("error", { message: "Session not found" });
        return;
      }

      const currentSlide = session.presentation?.slides.find(
        (s: any) => s.id === data.slideId
      );
      if (!currentSlide) {
        console.error("Servidor: Slide não encontrado", data);
        socket.emit("error", { message: "Slide not found" });
        return;
      }

      const slideData = {
        slideId: data.slideId,
        slide: currentSlide,
        sessionId: data.sessionId,
      };

      const payload = {
        ...slideData,
        forceSync: true,
        timestamp: new Date().toISOString(),
      };

      this.roomService.emitToTeachers(data.sessionId, "slide_changed", payload);
      this.roomService.emitToSession(data.sessionId, "slide_changed", payload);

    } catch (error) {
      console.error("Servidor: Erro ao mudar slide:", error);
      socket.emit("error", { message: "Failed to change slide" });
    }
  }
}
