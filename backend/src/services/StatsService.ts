import type { PrismaClient } from "@prisma/client";
import { FlashcardService } from "./FlashcardService.js";

export class StatsService {
  constructor(private prisma: PrismaClient) { }

  async getSlideStats(sessionId: string, slideId: string) {
    try {
      const slide = await this.prisma.slide.findUnique({
        where: { id: slideId, deletedAt: null },
        include: {
          options: {
            where: { deletedAt: null },
          },
          rankings: {
            where: { deletedAt: null },
          },
          submissions: {
            where: {
              participant: { sessionId },
            },
            include: {
              participant: {
                select: {
                  id: true,
                  name: true,
                  isAnonymous: true,
                },
              },
            },
            orderBy: [{ position: "asc" }, { createdAt: "asc" }],
          },
        },
      });

      if (!slide) {
        console.error(`Slide não encontrado: ${slideId}`);
        return {
          totalResponses: 0,
          slideType: "UNKNOWN",
          submissions: [],
          options: [],
          flashcards: [],
        };
      }

      let stats: any = {
        slideId: slide.id,
        slideType: slide.type,
        totalResponses: slide.submissions?.length || 0,
      };

      if (slide.options && slide.options.length > 0) {
        stats.options = slide.options.map((opt: any) => ({
          id: opt.id,
          text: opt.text,
          color: opt.color,
          isCorrect: opt.isCorrect,
          votes: 0,
        }));
      } else {
        stats.options = [];
      }

      const submissions = slide.submissions || [];
      const options = slide.options || [];
      const rankings = slide.rankings || [];

      switch (slide.type) {
        case "MULTIPLE_CHOICE":
          return await this.getMultipleChoiceStats(
            sessionId,
            slideId,
            { ...slide, submissions, options, rankings },
            stats,
          );

        case "QUIZ":
          return await this.getQuizStats(
            sessionId,
            slideId,
            { ...slide, submissions, options, rankings },
            stats,
          );

        case "WORD_CLOUD":
          return await this.getWordCloudStats(
            sessionId,
            slideId,
            { ...slide, submissions, options, rankings },
            stats,
          );

        case "OPEN_ENDED":
          return await this.getOpenEndedStats(
            sessionId,
            slideId,
            { ...slide, submissions, options, rankings },
            stats,
          );

        case "SCALE":
          return await this.getScaleStats(
            sessionId,
            slideId,
            { ...slide, submissions, options, rankings },
            stats,
          );

        case "RANKING":
          return await this.getRankingStats(
            sessionId,
            slideId,
            { ...slide, submissions, options, rankings },
            stats,
          );

        case "FLASHCARD":
          return await this.getFlashcardStats(
            sessionId,
            slideId,
            {
              ...slide,
              submissions: slide.submissions || [],
              options: slide.options || [],
            },
            stats,
          );

        default:
          if (submissions.length > 0) {
            stats.submissions = submissions.map((sub: any) => ({
              id: sub.id,
              text: sub.text,
              participantId: sub.participant?.id,
              participantName: sub.participant?.isAnonymous
                ? "Anônimo"
                : sub.participant?.name || "Participante",
              createdAt: sub.createdAt,
              isAnswered: sub.isAnswered || false,
              answeredAt: sub.answeredAt,
            }));
          } else {
            stats.submissions = [];
          }
          return stats;
      }
    } catch (error) {
      console.error("Error getting slide stats:", error);
      return {
        totalResponses: 0,
        slideType: "UNKNOWN",
        submissions: [],
        options: [],
        flashcards: [],
      };
    }
  }

  private async getMultipleChoiceStats(
    sessionId: string,
    slideId: string,
    slide: any,
    stats: any,
  ) {
    try {
      const submissions = slide.submissions || [];
      const options = slide.options || [];

      const optionVotes: Record<string, number> = {};

      submissions.forEach((s: any) => {
        if (s.optionId) {
          optionVotes[s.optionId] = (optionVotes[s.optionId] || 0) + 1;
        }
      });

      return {
        ...stats,
        totalResponses: submissions.length,
        options: options.map((opt: any) => ({
          id: opt.id,
          text: opt.text,
          votes: optionVotes[opt.id] || 0,
          color: opt.color || "#cccccc",
          isCorrect: opt.isCorrect || false,
        })),
      };
    } catch (error) {
      console.error("Erro em getMultipleChoiceStats:", error);
      return { ...stats, totalResponses: 0, options: [] };
    }
  }

  private async getQuizStats(
    sessionId: string,
    slideId: string,
    slide: any,
    stats: any,
  ) {
    try {
      const quizSubmissions = slide.submissions || [];

      const totalQuestions = quizSubmissions.length;
      const answeredQuestions = quizSubmissions.filter(
        (s: any) => s.isAnswered,
      ).length;
      const pendingQuestions = totalQuestions - answeredQuestions;

      const sortedSubmissions = [...quizSubmissions].sort((a: any, b: any) => {
        if (a.position !== b.position) {
          return (a.position || 999) - (b.position || 999);
        }
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      });

      return {
        ...stats,
        slideType: "QUIZ",
        totalResponses: totalQuestions,
        totalQuestions,
        answeredQuestions,
        pendingQuestions,
        submissions: sortedSubmissions.map((sub: any, index: number) => ({
          id: sub.id,
          text: sub.text,
          position: sub.position || index + 1,
          participantId: sub.participant?.id,
          participantName: sub.participant?.isAnonymous
            ? "Anônimo"
            : sub.participant?.name || "Participante",
          createdAt: sub.createdAt,
          isAnswered: sub.isAnswered || false,
          answeredAt: sub.answeredAt,
        })),
      };
    } catch (error) {
      console.error("Erro ao buscar stats de quiz:", error);
      return {
        ...stats,
        slideType: "QUIZ",
        totalResponses: 0,
        totalQuestions: 0,
        answeredQuestions: 0,
        pendingQuestions: 0,
        submissions: [],
      };
    }
  }

  private async getWordCloudStats(
    sessionId: string,
    slideId: string,
    slide: any,
    stats: any,
  ) {
    try {
      const wordSubmissions = slide.submissions || [];

      const counts: Record<string, number> = {};
      wordSubmissions.forEach((s: any) => {
        if (s.text) {
          const w = s.text.toLowerCase().trim();
          counts[w] = (counts[w] || 0) + 1;
        }
      });

      return {
        ...stats,
        totalResponses: wordSubmissions.length,
        submissions: Object.entries(counts).map(([text, count], idx) => ({
          id: `word-${idx}`,
          text,
          count,
        })),
      };
    } catch (error) {
      console.error("Erro em getWordCloudStats:", error);
      return { ...stats, totalResponses: 0, submissions: [] };
    }
  }

  private async getOpenEndedStats(
    sessionId: string,
    slideId: string,
    slide: any,
    stats: any,
  ) {
    try {
      const openSubmissions = slide.submissions || [];

      return {
        ...stats,
        totalResponses: openSubmissions.length,
        submissions: openSubmissions.map((s: any) => ({
          id: s.id,
          text: s.text,
          participantId: s.participant?.id,
          participantName: s.participant?.isAnonymous
            ? "Anônimo"
            : s.participant?.name || "Participante",
          createdAt: s.createdAt,
        })),
      };
    } catch (error) {
      console.error("Erro em getOpenEndedStats:", error);
      return { ...stats, totalResponses: 0, submissions: [] };
    }
  }

  private async getScaleStats(
    sessionId: string,
    slideId: string,
    slide: any,
    stats: any,
  ) {
    try {
      const scaleResponses = await this.prisma.scaleResponse.findMany({
        where: {
          slideId,
          slide: { deletedAt: null },
          participant: { sessionId },
        },
        include: {
          option: true,
          participant: {
            select: {
              id: true,
              name: true,
              isAnonymous: true,
            },
          },
        },
      });

      const uniqueParticipants = new Set(
        scaleResponses.map((r: any) => r.participantId)
      ).size;

      const map: Record<
        string,
        { sum: number; count: number; average: number }
      > = {};

      scaleResponses.forEach((r: any) => {
        if (r?.optionId == null) return;

        if (!map[r.optionId]) {
          map[r.optionId] = { sum: 0, count: 0, average: 0 };
        }

        const optionStats = map[r.optionId];
        if (optionStats) {
          optionStats.sum += r.value ?? 0;
          optionStats.count += 1;
          optionStats.average = optionStats.sum / optionStats.count;
        }
      });

      const options = slide.options || [];

      return {
        ...stats,
        totalResponses: uniqueParticipants,
        options: options.map((opt: any) => ({
          id: opt.id,
          text: opt.text,
          average: map[opt.id]?.average || 0,
          totalVotes: map[opt.id]?.count || 0,
          color: opt.color,
        })),
        responses: scaleResponses.map((r: any) => ({
          id: r.id,
          optionId: r.optionId,
          value: r.value,
          participantName: r.participant?.isAnonymous
            ? "Anônimo"
            : r.participant?.name || "Participante",
          createdAt: r.createdAt,
        })),
      };
    } catch (error) {
      console.error("Erro em getScaleStats:", error);
      return { ...stats, totalResponses: 0, options: [], responses: [] };
    }
  }

  private async getRankingStats(
    sessionId: string,
    slideId: string,
    slide: any,
    stats: any,
  ) {
    try {
      const votes = await this.prisma.rankingVote.findMany({
        where: {
          item: {
            slideId: slideId,
          },
          participantId: {
            in: await this.prisma.participant
              .findMany({
                where: { sessionId },
                select: { id: true },
              })
              .then((p) => p.map((p) => p.id)),
          },
        },
        include: {
          item: true,
          participant: {
            select: {
              id: true,
              name: true,
              isAnonymous: true,
            },
          },
        },
      });

      // Agrupar votos por participante
      const participantResponses = new Map();
      votes.forEach((v) => {
        if (!participantResponses.has(v.participantId)) {
          participantResponses.set(v.participantId, {
            participantId: v.participantId,
            participantName: v.participant?.name || "Participante",
            rankings: [],
          });
        }
        participantResponses.get(v.participantId).rankings.push({
          itemId: v.itemId,
          position: v.position,
        });
      });

      const totalResponses = participantResponses.size;

      // Agrupar votos por item para calcular médias
      const rankingStats: Record<
        string,
        {
          sum: number;
          count: number;
          average: number;
          positions: number[];
          sumOfInverse: number;
          weightedScore: number;
          consistencyScore: number;
          topVotesCount: number;
        }
      > = {};

      // Inicializar com todos os itens do slide
      (slide.rankings || []).forEach((item: any) => {
        rankingStats[item.id] = {
          sum: 0,
          count: 0,
          average: 0,
          positions: [],
          sumOfInverse: 0,
          weightedScore: 0,
          consistencyScore: 0,
          topVotesCount: 0,
        };
      });

      // Processar votos
      votes.forEach((v: any) => {
        if (!v || !v.itemId || !rankingStats[v.itemId]) return;

        const itemStats = rankingStats[v.itemId];
        if (itemStats) {
          itemStats.sum += v.position;
          itemStats.count += 1;
          itemStats.positions.push(v.position);
          itemStats.sumOfInverse += 1 / v.position;

          if (v.position <= 3) {
            itemStats.topVotesCount += 1;
          }

          itemStats.average = itemStats.sum / itemStats.count;
        }
      });

      // Calcular scores adicionais para cada item
      Object.values(rankingStats).forEach((itemStats) => {
        if (itemStats.count > 0) {
          if (itemStats.positions.length >= 2) {
            const mean = itemStats.average;
            const squaredDiffs = itemStats.positions.map((pos) =>
              Math.pow(pos - mean, 2),
            );
            const variance =
              squaredDiffs.reduce((a, b) => a + b, 0) / itemStats.positions.length;
            const stdDev = Math.sqrt(variance);
            itemStats.consistencyScore = 1 / (1 + stdDev);
          } else {
            itemStats.consistencyScore = 1;
          }

          itemStats.weightedScore =
            itemStats.average * 1.0 +
            (1 - itemStats.sumOfInverse / itemStats.count) * 0.5 +
            (1 - itemStats.consistencyScore) * 0.3 +
            (1 - itemStats.topVotesCount / itemStats.count) * 0.2;
        } else {
          itemStats.weightedScore = 1000;
        }
      });

      // Preparar array para ordenação
      const rankings = (slide.rankings || []).map((item: any) => {
        const itemStats = rankingStats[item.id] || {
          sum: 0,
          count: 0,
          average: 0,
          positions: [],
          sumOfInverse: 0,
          weightedScore: 1000,
          consistencyScore: 0,
          topVotesCount: 0,
        };

        return {
          id: item.id,
          text: item.text,
          averagePosition: Number((itemStats.average || 0).toFixed(2)),
          totalVotes: itemStats.count,
          positions: itemStats.positions,
          color: item.color || this.getOptionColor(item.position || 0),
          sumOfInverse: itemStats.sumOfInverse,
          weightedScore: itemStats.weightedScore,
          consistencyScore: itemStats.consistencyScore,
          topVotesCount: itemStats.topVotesCount,
          originalPosition: item.position || 0,
        };
      });

      // Ordenação
      const sortedRankings = [...rankings].sort((a, b) => {
        if (a.totalVotes > 0 && b.totalVotes === 0) return -1;
        if (a.totalVotes === 0 && b.totalVotes > 0) return 1;

        if (a.totalVotes > 0 && b.totalVotes > 0) {
          if (a.averagePosition !== b.averagePosition) {
            return a.averagePosition - b.averagePosition;
          }
          if (a.sumOfInverse !== b.sumOfInverse) {
            return b.sumOfInverse - a.sumOfInverse;
          }
          if (a.topVotesCount !== b.topVotesCount) {
            return b.topVotesCount - a.topVotesCount;
          }
          if (a.consistencyScore !== b.consistencyScore) {
            return b.consistencyScore - a.consistencyScore;
          }
          if (a.weightedScore !== b.weightedScore) {
            return a.weightedScore - b.weightedScore;
          }
        }

        if (a.originalPosition !== b.originalPosition) {
          return a.originalPosition - b.originalPosition;
        }

        return a.text.localeCompare(b.text);
      });

      return {
        ...stats,
        slideType: "RANKING",
        totalResponses: totalResponses,
        totalVotes: votes.length,
        rankings: sortedRankings.map((r) => ({
          id: r.id,
          text: r.text,
          averagePosition: r.averagePosition,
          totalVotes: r.totalVotes,
          positions: r.positions,
          color: r.color,
        })),
        participants: Array.from(participantResponses.values()),
        votes: votes.map((v: any) => ({
          id: v.id,
          itemId: v.itemId,
          itemText: v.item?.text,
          position: v.position,
          participantId: v.participantId,
          participantName: v.participant?.isAnonymous
            ? "Anônimo"
            : v.participant?.name || "Participante",
          createdAt: v.createdAt,
        })),
      };
    } catch (error) {
      console.error("Erro em getRankingStats:", error);
      return {
        ...stats,
        slideType: "RANKING",
        totalResponses: 0,
        totalVotes: 0,
        rankings: [],
        participants: [],
        votes: [],
      };
    }
  }

  // Adicionar método auxiliar para cores
  private getOptionColor(index: number): string {
    const colors = [
      "#3b82f6", "#ef4444", "#22c55e", "#f97316", "#8b5cf6",
      "#06b6d4", "#eab308", "#ec4899", "#10b981", "#6366f1"
    ];
    return colors[index % colors.length];
  }
  private async getFlashcardStats(
    sessionId: string,
    slideId: string,
    slide: any,
    stats: any,
  ) {
    try {
      const flashcardService = new FlashcardService(this.prisma);
      const aggregatedStats = await flashcardService.getSlideAggregatedStats(
        slideId,
        sessionId,
      );

      return {
        ...stats,
        ...aggregatedStats,
        slideType: "FLASHCARD",
        lastUpdate: new Date().toISOString(),
      };
    } catch (error) {
      console.error("Erro em getFlashcardStats:", error);
      return {
        ...stats,
        slideType: "FLASHCARD",
        totalCards: 0,
        totalViews: 0,
        totalReview: 0,
        totalReviewBetter: 0,
        totalMastered: 0,
        overallAccuracy: 0,
        flashcards: [],
      };
    }
  }
  async debugSlideStats(sessionId: string, slideId: string) {
    try {
      const stats = await this.getSlideStats(sessionId, slideId);
      return stats;
    } catch (error) {
      console.error("Erro no debug:", error);
      return null;
    }
  }
}