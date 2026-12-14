import { PrismaClient } from "@prisma/client";
import type {
  CreateSlideInput,
  UpdateSlideInput,
} from "../utils/validations.js";

export class SlideService {
  constructor(private prisma: PrismaClient) {}

  async createSlide(data: CreateSlideInput & { presentationId: string }) {
    return this.prisma.slide.create({
      data: {
        presentationId: data.presentationId,
        type: data.type,
        theme: data.theme,
        question: data.question || "",
        questionFormatting: data.questionFormatting,
        position: data.position,
        settings: data.settings,
      },
      include: {
        options: true,
      },
    });
  }

  async updateSlide(id: string, data: UpdateSlideInput) {
    return this.prisma.slide.update({
      where: { id },
      data: {
        theme: data?.theme || "default",
        question: data?.question || "",
        questionFormatting: data.questionFormatting,
        position: data.position,
        settings: data.settings,
      },
      include: {
        options: true,
        submissions: true,
      },
    });
  }

  async softDeleteSlide(id: string) {
    return this.prisma.$transaction(async (tx) => {
      const deletedSlide = await tx.slide.update({
        where: { id },
        data: { 
          deletedAt: new Date(),
        },
      });
  
      await tx.slideOption.updateMany({
        where: { slideId: id },
        data: { deletedAt: new Date() },
      });
  
      await tx.rankingItem.updateMany({
        where: { slideId: id },
        data: { deletedAt: new Date() },
      });
  
      await tx.flashcard.updateMany({
        where: { slideId: id },
        data: { deletedAt: new Date() },
      });
      return deletedSlide;
    });
  }
  
  async deleteSlide(id: string) {
    return this.softDeleteSlide(id);
  }

  async reorderSlides(
    presentationId: string,
    slideOrders: { id: string; position: number }[]
  ) {
    const transaction = slideOrders.map(({ id, position }) =>
      this.prisma.slide.update({
        where: { id },
        data: { position },
      })
    );

    return this.prisma.$transaction(transaction);
  }
}
