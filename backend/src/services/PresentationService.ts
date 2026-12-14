import { Prisma, PrismaClient } from "@prisma/client";
import type {
  CreatePresentationInput,
  UpdatePresentationInput,
} from "../utils/validations.js";
import { randomUUID } from "crypto";
import { CHART_COLORS } from "./colors.js";

export class PresentationService {
  constructor(private prisma: PrismaClient) {}

  async createPresentation(
    data: CreatePresentationInput & { createdBy: string },
  ) {
    return this.prisma.presentation.create({
      data: {
        title: data.title,
        createdBy: data.createdBy,
        settings: data.settings ?? Prisma.JsonNull,
      },
      include: {
        slides: {
          where: { deletedAt: null },
          include: {
            options: true,
          },
          orderBy: { position: "asc" },
        },
      },
    });
  }

  async getPresentation(id: string) {
    const presentation = await this.prisma.presentation.findUnique({
      where: { id },
      include: {
        slides: {
          where: { deletedAt: null },
          include: {
            options: {
              where: { deletedAt: null },
              orderBy: {
                position: "asc",
              },
            },
            rankings: {
              where: { deletedAt: null },
              include: {
                votes: {
                  select: {
                    id: true,
                    participantId: true,
                    position: true,
                    createdAt: true,
                  },
                  take: 100,
                },
              },
            },
            flashcards: {
              where: { deletedAt: null },
              include: { stats: true },
            },
          },
          orderBy: { position: "asc" },
        },
      },
    });

    if (!presentation) {
      return null;
    }

    return {
      ...presentation,
      slides: presentation.slides.map((slide: any) => ({
        ...slide,
        submissions: slide.submissions ?? [],
        responses: slide.responses ?? [],
      })),
    };
  }

  async updatePresentation(
    id: string,
    data: UpdatePresentationInput,
    originalBody?: any,
  ) {
    const { ...updateData } = data;
  
    const slidesToProcess = originalBody?.slides || [];
  
    return this.prisma.$transaction(async (tx) => {
      const currentPresentation = await tx.presentation.findUnique({
        where: { id },
        include: {
          slides: {
            where: { deletedAt: null },
            include: {
              options: {
                where: { deletedAt: null },
                orderBy: {
                  position: "asc",
                },
              },
              rankings: {
                where: { deletedAt: null },
              },
              flashcards: {
                where: { deletedAt: null },
                include: { stats: true },
              },
            },
          },
        },
      });
  
      if (!currentPresentation) {
        throw new Error("Apresentação não encontrada");
      }
  
      const existingSlidesMap = new Map(
        currentPresentation.slides.map((s: any) => [s.id, s]),
      );
  
      const incomingSlideIds = new Set(
        slidesToProcess.filter((s: any) => s.id).map((s: any) => s.id),
      );
  
      const presentationUpdateData: any = {};
  
      if (updateData.title !== undefined) {
        presentationUpdateData.title = updateData.title;
      }
  
      if (updateData.settings !== undefined) {
        presentationUpdateData.settings =
          updateData.settings ?? Prisma.JsonNull;
      }
  
      presentationUpdateData.updatedAt = new Date();
  
      await tx.presentation.update({
        where: { id },
        data: presentationUpdateData,
      });
  
      if (!slidesToProcess) {
        return this.getPresentationFromTransaction(tx, id);
      }
  
      for (let i = 0; i < slidesToProcess.length; i++) {
        const incomingSlide = slidesToProcess[i];
        const slideId = incomingSlide.id;
  
        if (!incomingSlide || typeof incomingSlide !== "object" || !slideId) {
          continue;
        }
  
        const existingSlide = existingSlidesMap.get(slideId);
  
        if (existingSlide) {  
          await tx.slide.update({
            where: { id: existingSlide.id, deletedAt: null },
            data: {
              deletedAt: null,
            },
          });
  
          const slideUpdateData: any = {
            position: i,
          };
  
          if (incomingSlide.theme !== undefined) {
            slideUpdateData.theme = incomingSlide.theme;
          }
  
          if (incomingSlide.question !== undefined) {
            slideUpdateData.question = incomingSlide.question;
          }
  
          if (incomingSlide.questionFormatting !== undefined) {
            slideUpdateData.questionFormatting =
              incomingSlide.questionFormatting ?? Prisma.JsonNull;
          }
  
          if (incomingSlide.settings !== undefined) {
            slideUpdateData.settings =
              incomingSlide.settings ?? Prisma.JsonNull;
          }
  
          await tx.slide.update({
            where: { id: existingSlide.id },
            data: slideUpdateData,
          });
  
          if (incomingSlide.type === "FLASHCARD") {
            await this.upsertFlashcards(
              tx,
              existingSlide.id,
              existingSlide.flashcards || [],
              incomingSlide.flashcards || [],
            );
          }
  
          if (
            incomingSlide.type === "MULTIPLE_CHOICE" ||
            incomingSlide.type === "SCALE" ||
            incomingSlide.type === "QUIZ"
          ) {
            await this.upsertOptions(
              tx,
              existingSlide.id,
              existingSlide.options || [],
              incomingSlide.options || [],
            );
          }
  
          if (incomingSlide.type === "RANKING") {
            await this.upsertRankingItems(
              tx,
              existingSlide.id,
              existingSlide.rankings || [],
              incomingSlide.rankings || [],
            );
          }
        } else {  
          const newSlide = await tx.slide.create({
            data: {
              id: slideId,
              presentationId: id,
              type: incomingSlide.type,
              theme: incomingSlide.theme || "default",
              question: incomingSlide.question || "",
              questionFormatting:
                incomingSlide.questionFormatting || Prisma.JsonNull,
              position: i,
              settings: incomingSlide.settings || Prisma.JsonNull,
              deletedAt: null,
            },
          });
  
          if (incomingSlide.type === "FLASHCARD") {
            await this.upsertFlashcards(
              tx,
              newSlide.id,
              [], 
              incomingSlide.flashcards || [],
            );
          }
  
          if (
            incomingSlide.type === "MULTIPLE_CHOICE" ||
            incomingSlide.type === "SCALE" ||
            incomingSlide.type === "QUIZ"
          ) {
            await this.upsertOptions(
              tx,
              newSlide.id,
              [],
              incomingSlide.options || [],
            );
          }
  
          if (incomingSlide.type === "RANKING") {
            await this.upsertRankingItems(
              tx,
              newSlide.id,
              [], 
              incomingSlide.rankings || [],
            );
          }
        }
      }
  
      for (const existingSlide of currentPresentation.slides) {
        if (!incomingSlideIds.has(existingSlide.id)) {
          await tx.slide.update({
            where: { id: existingSlide.id },
            data: {
              deletedAt: new Date(),
            },
          });
  
          if (existingSlide.options?.length) {
            await tx.slideOption.updateMany({
              where: { slideId: existingSlide.id },
              data: { deletedAt: new Date() },
            });
          }
  
          if (existingSlide.flashcards?.length) {
            await tx.flashcard.updateMany({
              where: { slideId: existingSlide.id },
              data: { deletedAt: new Date() },
            });
          }
  
          if (existingSlide.rankings?.length) {
            await tx.rankingItem.updateMany({
              where: { slideId: existingSlide.id },
              data: { deletedAt: new Date() },
            });
          }
        }
      }
  
      const finalPresentation = await this.getPresentationFromTransaction(
        tx,
        id,
      );
      return finalPresentation;
    });
  }
  /**
   * Cria ou atualiza flashcards
   */
  private async upsertFlashcards(
    tx: any,
    slideId: string,
    existingFlashcards: any[],
    incomingFlashcards: any[],
  ) {
    const existingMap = new Map(
      existingFlashcards.map((card) => [card.id, card]),
    );

    for (const incomingCard of incomingFlashcards) {
      if (incomingCard.id && existingMap.has(incomingCard.id)) {
        const existingCard = existingMap.get(incomingCard.id);

        const updateData: any = {};

        if (
          incomingCard.front !== undefined &&
          incomingCard.front !== existingCard.front
        ) {
          updateData.front = incomingCard.front;
        }

        if (
          incomingCard.back !== undefined &&
          incomingCard.back !== existingCard.back
        ) {
          updateData.back = incomingCard.back;
        }

        if (Object.keys(updateData).length > 0) {
          await tx.flashcard.update({
            where: { id: existingCard.id },
            data: updateData,
          });
        }
      } else {
        const newId = randomUUID();

        await tx.flashcard.create({
          data: {
            id: newId,
            slideId: slideId,
            front: incomingCard.front || "",
            back: incomingCard.back || "",
            position: existingFlashcards.length,
            deletedAt: null,
            stats: {
              create: {
                id: randomUUID(),
                totalViews: 0,
                reviewCount: 0,
                reviewBetterCount: 0,
                masteredCount: 0,
              },
            },
          },
        });
      }
    }

    const incomingIds = new Set(
      incomingFlashcards
        .filter((c) => c.id && existingMap.has(c.id))
        .map((c) => c.id),
    );

    let desativados = 0;
    for (const existingCard of existingFlashcards) {
      if (!incomingIds.has(existingCard.id)) {
        await tx.flashcard.update({
          where: { id: existingCard.id },
          data: { deletedAt: new Date() },
        });
        desativados++;
      }
    }
  }

  /**
   * Cria ou atualiza opções
   */
  private async upsertOptions(
    tx: any,
    slideId: string,
    existingOptions: any[],
    incomingOptions: any[],
  ) {
    const existingMap = new Map(existingOptions.map((opt) => [opt.id, opt]));

    for (let j = 0; j < incomingOptions.length; j++) {
      const incomingOpt = incomingOptions[j];
      if (incomingOpt.id && existingMap.has(incomingOpt.id)) {
        const existingOpt = existingMap.get(incomingOpt.id);

        const updateData: any = {
          position: j,
        };

        if (
          incomingOpt.text !== undefined &&
          incomingOpt.text !== existingOpt.text
        ) {
          updateData.text = incomingOpt.text;
        }

        if (
          incomingOpt.color !== undefined &&
          incomingOpt.color !== existingOpt.color
        ) {
          updateData.color = incomingOpt.color;
        }

        if (
          incomingOpt.isCorrect !== undefined &&
          incomingOpt.isCorrect !== existingOpt.isCorrect
        ) {
          updateData.isCorrect = incomingOpt.isCorrect;
        }

        updateData.deletedAt = null;

        await tx.slideOption.update({
          where: { id: existingOpt.id },
          data: {...updateData, deletedAt: null},
        });
      }
      else if (incomingOpt.id && !existingMap.has(incomingOpt.id)) {
        const existingInDb = await tx.slideOption.findUnique({
          where: { id: incomingOpt.id },
        });

        if (existingInDb) {
          await tx.slideOption.update({
            where: { id: incomingOpt.id },
            data: {
              text: incomingOpt.text || "",
              color: incomingOpt.color || "#3b82f6",
              isCorrect: incomingOpt.isCorrect ?? false,
              position: j,
              deletedAt: null,
            },
          });
        } else {
          await tx.slideOption.create({
            data: {
              id: incomingOpt.id,
              slideId: slideId,
              text: incomingOpt.text || `Opção ${j + 1}`,
              value: 0,
              color: incomingOpt.color || CHART_COLORS[j % CHART_COLORS.length],
              isCorrect: incomingOpt.isCorrect || false,
              position: j,
              deletedAt: null,
            },
          });
        }
      }
      else {
        const newId = randomUUID();
        await tx.slideOption.create({
          data: {
            id: newId,
            slideId: slideId,
            text: incomingOpt.text || `Opção ${j + 1}`,
            value: 0,
            color: incomingOpt.color || CHART_COLORS[j % CHART_COLORS.length],
            isCorrect: incomingOpt.isCorrect || false,
            position: j,
            deletedAt: null,
          },
        });
      }
    }

    const incomingIds = new Set(
      incomingOptions.filter((o) => o.id).map((o) => o.id),
    );

    let desativadas = 0;
    for (const existingOpt of existingOptions) {
      if (!incomingIds.has(existingOpt.id)) {
        await tx.slideOption.update({
          where: { id: existingOpt.id },
          data: { deletedAt: new Date() },
        });
        desativadas++;
      }
    }
  }

  /**
   * Cria ou atualiza rankings
   */
  private async upsertRankingItems(
    tx: any,
    slideId: string,
    existingRankings: any[],
    incomingRankings: any[],
  ) {
    const existingMap = new Map(
      existingRankings.map((item) => [item.id, item]),
    );

    for (const incomingItem of incomingRankings) {
      if (!incomingItem || !incomingItem.id) {
        continue;
      }

      const existingItem = existingMap.get(incomingItem.id);

      if (existingItem) {
        if (
          incomingItem.text !== undefined &&
          incomingItem.text !== existingItem.text
        ) {
          await tx.rankingItem.update({
            where: { id: existingItem.id },
            data: { text: incomingItem.text },
          });
        }
      } else {
        const newId = randomUUID();
        await tx.rankingItem.create({
          data: {
            id: newId,
            slideId: slideId,
            text: incomingItem.text || "",
            position: incomingItem.position || 0,
            deletedAt: null,
          },
        });
      }
    }

    const incomingIds = new Set(
      incomingRankings
        .filter((i) => i.id && existingMap.has(i.id))
        .map((i) => i.id),
    );

    let desativados = 0;

    for (const existingItem of existingRankings) {
      if (!incomingIds.has(existingItem.id)) {
        await tx.rankingItem.update({
          where: { id: existingItem.id },
          data: { deletedAt: new Date() },
        });
        desativados++;
      }
    }
  }

  private async getPresentationFromTransaction(tx: any, id: string) {
    const presentation = await tx.presentation.findUnique({
      where: { id },
      include: {
        slides: {
          where: {
            deletedAt: null,
          },
          include: {
            options: {
              where: { deletedAt: null },
              orderBy: {
                position: "asc",
              },
            },
            rankings: {
              where: { deletedAt: null },
              include: {
                votes: {
                  select: {
                    id: true,
                    participantId: true,
                    position: true,
                    createdAt: true,
                  },
                  take: 100,
                },
              },
            },
            flashcards: {
              where: { deletedAt: null },
              include: { stats: true },
            },
          },
          orderBy: { position: "asc" },
        },
      },
    });

    if (!presentation) {
      return null;
    }

    return {
      ...presentation,
      slides: presentation.slides.map((slide: any) => ({
        ...slide,
        submissions: slide.submissions ?? [],
        responses: slide.responses ?? [],
      })),
    };
  }

  async deletePresentation(id: string) {
    return this.prisma.presentation.delete({
      where: { id },
    });
  }

  async getUserPresentations(userId: string) {
    return this.prisma.presentation.findMany({
      where: { createdBy: userId },
      include: {
        slides: {
          where: { deletedAt: null },
          select: {
            id: true,
            type: true,
            question: true,
            position: true,
          },
          orderBy: { position: "asc" },
        },
        _count: {
          select: { participants: true, sessions: true },
        },
      },
      orderBy: { updatedAt: "desc" },
    });
  }
}
