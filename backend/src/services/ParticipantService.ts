import type { PrismaClient } from "@prisma/client";

export class ParticipantService {
  constructor(private prisma: PrismaClient) {}

  async getSessionParticipantCount(sessionId: string): Promise<number> {
    try {
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
      const participants = await this.prisma.participant.findMany({
        where: {
          sessionId,
          lastActive: { gte: fiveMinutesAgo },
        },
        select: {
          browserToken: true,
          name: true,
          lastActive: true,
        },
      });

      const uniqueTokens = new Set<string>();
      participants.forEach((p: any) => {
        const token =
          p.browserToken ||
          `legacy-${p.name}-${p.lastActive?.getTime() ?? Date.now()}`;
        uniqueTokens.add(token);
      });

      const count = uniqueTokens.size;

      return count;
    } catch (error) {
      return 0;
    }
  }

  async sendCurrentSlideToParticipant(socket: any, sessionId: string) {
    try {
      const sessionWithSlides = await this.prisma.session.findUnique({
        where: { id: sessionId },
        include: {
          presentation: {
            include: {
              slides: {
                where: { 
                  deletedAt: null 
                },
                include: {
                  options: {
                    where: { deletedAt: null }
                  },
                  rankings: {
                    where: { deletedAt: null }
                  },
                  flashcards: {
                    where: { deletedAt: null }
                  },
                },
              }
            },
          },
        },
      });

      if (!sessionWithSlides?.presentation?.slides?.length) {
        return null;
      }

      let currentSlide = null;
      if (sessionWithSlides.currentSlideId) {
        currentSlide = sessionWithSlides.presentation.slides.find(
          (s: any) => s.id === sessionWithSlides.currentSlideId
        );
        if (!currentSlide) {
          currentSlide = sessionWithSlides.presentation.slides[0];
          await this.prisma.session.update({
            where: { id: sessionId },
            data: { currentSlideId: currentSlide?.id },
          });
        }
      } else {
        currentSlide = sessionWithSlides.presentation.slides[0];
        await this.prisma.session.update({
          where: { id: sessionId },
          data: { currentSlideId: currentSlide?.id },
        });
      }

      if (currentSlide) {
        const slideData = {
          slideId: currentSlide.id,
          slide: {
            ...currentSlide,
            options: currentSlide.options || [],
            rankings: currentSlide.rankings || [],
          },
        };

        socket.emit("slide_changed", slideData);

        return currentSlide.id;
      }
    } catch (error) {
      console.error("Erro ao enviar slide atual para participante:", error);
    }
    return null;
  }
}
