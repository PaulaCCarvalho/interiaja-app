import type { PrismaClient, SlideType } from "@prisma/client";

interface ParticipantRanking {
  participantId: string;
  name: string;
  score: number;
  details: {
    totalResponses: number;
    correctAnswers: number;
    incorrectAnswers: number;
    averageResponseTime: number;
    fastestResponseTime: number | null;
    lastResponseAt: string | null;
  };
  responses: ResponseSummary[];
  metadata?: any;
}

interface ResponseSummary {
  slideId: string;
  slideType: string;
  slideQuestion: string;
  responseTime: number | null;
  respondedAt: string;
  isCorrect: boolean;
  score: number;
}

interface RankingScoreWeights {
  correctness: number;
  responseTime: number;
  participation: number;
}

export class RankingService {
  constructor(private prisma: PrismaClient) {}

  async getSessionRanking(sessionId: string): Promise<ParticipantRanking[]> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        presentation: {
          include: {
            slides: {
              where: { deletedAt: null },
              include: {
                options: { where: { deletedAt: null } },
                rankings: { where: { deletedAt: null } },
                flashcards: { where: { deletedAt: null } },
              },
            },
          },
        },
        participants: {
          include: {
            submissions: {
              include: { option: true },
            },
            votes: true,
            scaleResponse: {
              include: { option: true },
            },
            rankingVote: {
              include: { item: true },
            },
            flashcardResponses: {
              include: { flashcard: true },
            },
          },
        },
      },
    });

    if (!session) {
      throw new Error("Sessão não encontrada");
    }

    const { presentation } = session;
    const slides = presentation.slides;

    // Criar Set com IDs dos slides desta apresentação para filtro rápido
    const slideIds = new Set(slides.map((s: any) => s.id));

    // Filtrar participantes: apenas os que pertencem a ESTA sessão
    const participants = session.participants.filter(
      (p) => p.sessionId === sessionId
    );

    // Para cada participante, filtrar respostas que pertencem a slides DESTA apresentação
    const filteredParticipants = participants.map((p) => ({
      ...p,
      submissions: p.submissions.filter((s: any) => slideIds.has(s.slideId)),
      votes: p.votes.filter((v: any) => slideIds.has(v.slideId)),
      scaleResponse: p.scaleResponse.filter((r: any) => slideIds.has(r.slideId)),
      rankingVote: p.rankingVote.filter((v: any) => {
        return v.item && slideIds.has(v.item.slideId);
      }),
      flashcardResponses: p.flashcardResponses.filter((r: any) => {
        return r.flashcard && slideIds.has(r.flashcard.slideId);
      }),
    }));

    const participantScores: Map<string, ParticipantRanking> = new Map();

    filteredParticipants.forEach((p) => {
      participantScores.set(p.id, {
        participantId: p.id,
        name: p.isAnonymous ? `Participante ${p.name.split(" ")[0]}` : p.name,
        score: 0,
        details: {
          totalResponses: 0,
          correctAnswers: 0,
          incorrectAnswers: 0,
          averageResponseTime: 0,
          fastestResponseTime: null,
          lastResponseAt: null,
        },
        responses: [],
        metadata: {
          slideScores: [],
        },
      });
    });

    // Itera sobre cada slide para calcular a contribuição no score
    for (const slide of slides) {
      await this.processSlideScores(slide, filteredParticipants, participantScores);
    }

    // Calcula o score final e estatísticas
    const finalRanking = Array.from(participantScores.values()).map((p) => {
      // Calcula estatísticas de tempo
      const responseTimes = p.responses
        .filter((r) => r.responseTime !== null && r.responseTime > 0)
        .map((r) => r.responseTime as number);

      if (responseTimes.length > 0) {
        const avgTime =
          responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
        p.details.averageResponseTime = Math.round(avgTime);
        p.details.fastestResponseTime = Math.min(...responseTimes);
      }

      // Última resposta
      if (p.responses.length > 0) {
        const lastResponse = p.responses.sort(
          (a, b) =>
            new Date(b.respondedAt).getTime() -
            new Date(a.respondedAt).getTime(),
        )[0];
        p.details.lastResponseAt = lastResponse.respondedAt;
      }

      // O score bruto é a soma das pontuações de cada slide
      const rawScore = p.responses.reduce((sum, r) => sum + r.score, 0);

      // Bônus de participação - apenas para quem tem acertos (MULTIPLE_CHOICE e FLASHCARD)
      const hasCorrectAnswers = p.details.correctAnswers > 0;
      const participationBonus = hasCorrectAnswers
        ? p.details.totalResponses * 2
        : 0;

      // Score final: pontuação base + bônus de participação
      p.score = Math.round(rawScore + participationBonus);

      // Limpa os metadados brutos
      delete p.metadata;

      return p;
    });

    // Filtra participantes sem nenhuma resposta
    const participantsWithResponses = finalRanking.filter(
      (p) => p.details.totalResponses > 0,
    );

    // Ordena do maior para o menor score, desempate por tempo médio
    return participantsWithResponses.sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return a.details.averageResponseTime - b.details.averageResponseTime;
    });
  }

  /**
   * Processa a pontuação de um slide específico para todos os participantes.
   */
  private async processSlideScores(
    slide: any,
    participants: any[],
    participantScores: Map<string, ParticipantRanking>,
  ) {
    const weights = this.getWeightsForSlideType(slide.type as SlideType);

    for (const participant of participants) {
      const pScore = participantScores.get(participant.id)!;
      let result: {
        score: number;
        responseTime: number | null;
        isCorrect: boolean;
        respondedAt: Date | null;
      } = { score: 0, responseTime: null, isCorrect: false, respondedAt: null };

      switch (slide.type) {
        case "MULTIPLE_CHOICE":
          result = this.scoreMultipleChoice(slide, participant, weights);
          break;

        case "QUIZ":
          result = this.scoreQuiz(slide, participant, weights);
          break;

        case "WORD_CLOUD":
          result = this.scoreWordCloud(slide, participant, weights);
          break;

        case "OPEN_ENDED":
          result = this.scoreOpenEnded(slide, participant, weights);
          break;

        case "SCALE":
          result = this.scoreScale(slide, participant, weights);
          break;

        case "RANKING":
          result = await this.scoreRanking(slide, participant, weights);
          break;

        case "FLASHCARD":
          result = this.scoreFlashcard(slide, participant, weights);
          break;
      }

      // Registra a resposta se houve participação
      if (result.score > 0 || result.respondedAt !== null) {
        pScore.details.totalResponses += 1;

        // Apenas MULTIPLE_CHOICE e FLASHCARD têm acerto/erro
        const typesWithCorrectAnswer = ["MULTIPLE_CHOICE", "FLASHCARD"];

        if (typesWithCorrectAnswer.includes(slide.type)) {
          if (result.isCorrect) {
            pScore.details.correctAnswers += 1;
          } else if (result.score === 0 && result.respondedAt !== null) {
            pScore.details.incorrectAnswers += 1;
          }
        }

        // Adiciona ao histórico de respostas
        pScore.responses.push({
          slideId: slide.id,
          slideType: slide.type,
          slideQuestion: slide.question || "",
          responseTime: result.responseTime,
          respondedAt:
            result.respondedAt?.toISOString() || new Date().toISOString(),
          isCorrect: result.isCorrect,
          score: result.score,
        });

        participantScores.set(participant.id, pScore);
      }
    }
  }

  /**
   * Define os pesos para cada tipo de slide.
   */
  private getWeightsForSlideType(type: SlideType): RankingScoreWeights {
    switch (type) {
      // Com acerto/erro e tempo
      case "MULTIPLE_CHOICE":
        return { correctness: 100, responseTime: 20, participation: 0 };

      // Com tempo, sem acerto/erro
      case "QUIZ":
        return { correctness: 0, responseTime: 15, participation: 10 };
      case "WORD_CLOUD":
        return { correctness: 0, responseTime: 10, participation: 5 };
      case "OPEN_ENDED":
        return { correctness: 0, responseTime: 10, participation: 10 };
      case "SCALE":
        return { correctness: 0, responseTime: 10, participation: 10 };
      case "RANKING":
        return { correctness: 0, responseTime: 10, participation: 10 };

      // Com acerto/erro, sem tempo
      case "FLASHCARD":
        return { correctness: 50, responseTime: 0, participation: 10 };

      default:
        return { correctness: 0, responseTime: 0, participation: 10 };
    }
  }

  /**
   * Calcula bônus por tempo de resposta.
   * Quanto mais rápido, maior o bônus (diminui a cada 5 segundos).
   */
  private calculateTimeBonus(
    responseTime: number | null,
    maxBonus: number,
  ): number {
    if (responseTime === null || responseTime <= 0 || maxBonus <= 0) return 0;
    return Math.max(0, maxBonus - Math.floor(responseTime / 5));
  }

  // ============================================================
  // MÚLTIPLA ESCOLHA
  // ============================================================
  private scoreMultipleChoice(
    slide: any,
    participant: any,
    weights: RankingScoreWeights,
  ): {
    score: number;
    responseTime: number | null;
    isCorrect: boolean;
    respondedAt: Date | null;
  } {
    const submission = participant.submissions.find(
      (s: any) => s.slideId === slide.id,
    );
    if (!submission) {
      return { score: 0, responseTime: null, isCorrect: false, respondedAt: null };
    }

    const correctOption = slide.options.find((o: any) => o.isCorrect);
    let score = 0;
    let isCorrect = false;

    const responseTime = submission.responseTime
      ? Math.round(submission.responseTime / 1000)
      : null;

    if (submission.optionId === correctOption?.id) {
      score += weights.correctness;
      isCorrect = true;

      if (responseTime !== null && responseTime > 0) {
        const timeBonus = Math.max(
          0,
          weights.responseTime - Math.floor(responseTime / 5),
        );
        score += timeBonus;
      }
    }

    return { score, responseTime, isCorrect, respondedAt: submission.createdAt };
  }

  // ============================================================
  // QUIZ - 10 pts por pergunta, com tempo
  // ============================================================
  private scoreQuiz(
    slide: any,
    participant: any,
    weights: RankingScoreWeights,
  ): {
    score: number;
    responseTime: number | null;
    isCorrect: boolean;
    respondedAt: Date | null;
  } {
    const submissions = participant.submissions.filter(
      (s: any) => s.slideId === slide.id && s.text,
    );

    if (submissions.length === 0) {
      return { score: 0, responseTime: null, isCorrect: false, respondedAt: null };
    }

    // 10 pts por pergunta enviada
    let score = submissions.length * weights.participation;

    // Melhor tempo de resposta para bônus
    let bestResponseTime: number | null = null;
    let lastRespondedAt: Date | null = null;

    for (const sub of submissions) {
      const subTime = sub.responseTime
        ? Math.round(sub.responseTime / 1000)
        : null;
      if (subTime !== null && (bestResponseTime === null || subTime < bestResponseTime)) {
        bestResponseTime = subTime;
      }
      if (!lastRespondedAt || sub.createdAt > lastRespondedAt) {
        lastRespondedAt = sub.createdAt;
      }
    }

    // Bônus por tempo
    if (bestResponseTime !== null && bestResponseTime > 0) {
      score += this.calculateTimeBonus(bestResponseTime, weights.responseTime);
    }

    return {
      score,
      responseTime: bestResponseTime,
      isCorrect: false,
      respondedAt: lastRespondedAt,
    };
  }

  // ============================================================
  // WORD CLOUD - 5 pts + 2 por submissão extra, com tempo
  // ============================================================
  private scoreWordCloud(
    slide: any,
    participant: any,
    weights: RankingScoreWeights,
  ): {
    score: number;
    responseTime: number | null;
    isCorrect: boolean;
    respondedAt: Date | null;
  } {
    const submissions = participant.submissions.filter(
      (s: any) => s.slideId === slide.id && s.text,
    );

    if (submissions.length === 0) {
      return { score: 0, responseTime: null, isCorrect: false, respondedAt: null };
    }

    // 5 pts base + 2 pts por submissão extra (ilimitado)
    let score = weights.participation + ((submissions.length - 1) * 2);

    // Melhor tempo de resposta
    let bestResponseTime: number | null = null;
    let lastRespondedAt: Date | null = null;

    for (const sub of submissions) {
      const subTime = sub.responseTime
        ? Math.round(sub.responseTime / 1000)
        : null;
      if (subTime !== null && (bestResponseTime === null || subTime < bestResponseTime)) {
        bestResponseTime = subTime;
      }
      if (!lastRespondedAt || sub.createdAt > lastRespondedAt) {
        lastRespondedAt = sub.createdAt;
      }
    }

    // Bônus por tempo
    if (bestResponseTime !== null && bestResponseTime > 0) {
      score += this.calculateTimeBonus(bestResponseTime, weights.responseTime);
    }

    return {
      score,
      responseTime: bestResponseTime,
      isCorrect: false,
      respondedAt: lastRespondedAt,
    };
  }

  // ============================================================
  // OPEN ENDED - 10 pts, com tempo
  // ============================================================
  private scoreOpenEnded(
    slide: any,
    participant: any,
    weights: RankingScoreWeights,
  ): {
    score: number;
    responseTime: number | null;
    isCorrect: boolean;
    respondedAt: Date | null;
  } {
    const submission = participant.submissions.find(
      (s: any) => s.slideId === slide.id && s.text,
    );

    if (!submission || !submission.text || submission.text.trim().length === 0) {
      return { score: 0, responseTime: null, isCorrect: false, respondedAt: null };
    }

    let score = weights.participation;

    const responseTime = submission.responseTime
      ? Math.round(submission.responseTime / 1000)
      : null;

    // Bônus por tempo
    if (responseTime !== null && responseTime > 0) {
      score += this.calculateTimeBonus(responseTime, weights.responseTime);
    }

    return {
      score,
      responseTime,
      isCorrect: false,
      respondedAt: submission.createdAt,
    };
  }

  // ============================================================
  // SCALE - 10 pts, com tempo
  // ============================================================
  private scoreScale(
    slide: any,
    participant: any,
    weights: RankingScoreWeights,
  ): {
    score: number;
    responseTime: number | null;
    isCorrect: boolean;
    respondedAt: Date | null;
  } {
    const scaleResponses = participant.scaleResponse.filter(
      (r: any) => r.slideId === slide.id,
    );

    if (scaleResponses.length === 0) {
      return { score: 0, responseTime: null, isCorrect: false, respondedAt: null };
    }

    // 10 pts por participar
    let score = weights.participation;

    // Melhor tempo de resposta
    let bestResponseTime: number | null = null;
    let lastRespondedAt: Date | null = null;

    for (const r of scaleResponses) {
      const rTime = r.responseTime
        ? Math.round(r.responseTime / 1000)
        : null;
      if (rTime !== null && (bestResponseTime === null || rTime < bestResponseTime)) {
        bestResponseTime = rTime;
      }
      if (!lastRespondedAt || r.createdAt > lastRespondedAt) {
        lastRespondedAt = r.createdAt;
      }
    }

    // Bônus por tempo
    if (bestResponseTime !== null && bestResponseTime > 0) {
      score += this.calculateTimeBonus(bestResponseTime, weights.responseTime);
    }

    return {
      score,
      responseTime: bestResponseTime,
      isCorrect: false,
      respondedAt: lastRespondedAt,
    };
  }

  // ============================================================
  // RANKING - 10 pts, com tempo
  // ============================================================
  private async scoreRanking(
    slide: any,
    participant: any,
    weights: RankingScoreWeights,
  ): Promise<{
    score: number;
    responseTime: number | null;
    isCorrect: boolean;
    respondedAt: Date | null;
  }> {
    const participantVotes = participant.rankingVote.filter((v: any) =>
      slide.rankings.some((item: any) => item.id === v.itemId),
    );

    if (participantVotes.length === 0) {
      return { score: 0, responseTime: null, isCorrect: false, respondedAt: null };
    }

    let score = weights.participation;

    // Usa o primeiro voto para tempo
    const firstVote = participantVotes.reduce((earliest: any, current: any) =>
      earliest.createdAt < current.createdAt ? earliest : current,
    );

    const responseTime = firstVote?.responseTime
      ? Math.round(firstVote.responseTime / 1000)
      : null;

    // Bônus por tempo
    if (responseTime !== null && responseTime > 0) {
      score += this.calculateTimeBonus(responseTime, weights.responseTime);
    }

    return {
      score,
      responseTime,
      isCorrect: false,
      respondedAt: firstVote?.createdAt || null,
    };
  }

  // ============================================================
  // FLASHCARD
  // ============================================================
  private scoreFlashcard(
    slide: any,
    participant: any,
    weights: RankingScoreWeights,
  ): {
    score: number;
    responseTime: number | null;
    isCorrect: boolean;
    respondedAt: Date | null;
  } {
    const response = participant.flashcardResponses.find((r: any) =>
      slide.flashcards.some((f: any) => f.id === r.flashcardId),
    );

    if (!response) {
      return { score: 0, responseTime: null, isCorrect: false, respondedAt: null };
    }

    let score = weights.participation;
    let isCorrect = false;

    switch (response.comprehensionLevel) {
      case "MASTERED":
        score += weights.correctness;
        isCorrect = true;
        break;
      case "REVIEW_BETTER":
        score += weights.correctness / 2;
        break;
    }

    const responseTime = response.responseTime
      ? Math.round(response.responseTime / 1000)
      : null;

    return { score, responseTime, isCorrect, respondedAt: response.createdAt };
  }
}