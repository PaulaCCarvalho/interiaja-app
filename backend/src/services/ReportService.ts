import type { PrismaClient } from "@prisma/client";
import type { SessionStatus, SlideType } from "@prisma/client";

export interface DateFilter {
  gte?: Date;
  lte?: Date;
}

export class ReportService {
  constructor(private prisma: PrismaClient) {}

  async getAggregatedStats(
    userId: string,
    presentationIdsArray: string[],
    dateFilter: DateFilter,
  ) {
    const presentations = await this.prisma.presentation.findMany({
      where: {
        createdBy: userId,
        ...(presentationIdsArray.length > 0 &&
          presentationIdsArray[0] !== "all" && {
            id: { in: presentationIdsArray.filter((id) => id !== "all") },
          }),
      },
      include: {
        sessions: {
          where: {
            ...(Object.keys(dateFilter).length > 0 && {
              createdAt: dateFilter,
            }),
          },
          include: {
            participants: {
              include: {
                submissions: {
                  where: {
                    slide: {
                      deletedAt: null
                    }
                  }
                },
                votes: {
                  where: {
                    slide: {
                      deletedAt: null
                    }
                  }
                },
                scaleResponse: {
                  where: {
                    slide: {
                      deletedAt: null
                    }
                  },
                  include: { option: true },
                },
                rankingVote: {
                  where: {
                    item: {
                      slide: {
                        deletedAt: null
                      }
                    }
                  },
                  include: {
                    item: true,
                  },
                },
                flashcardResponses: {
                  where: {
                    flashcard: {
                      slide: {
                        deletedAt: null
                      }
                    }
                  },
                  include: {
                    flashcard: true,
                  },
                },
              },
            },
          },
        },
        slides: {
          where: {
            deletedAt: null
          }
        },
      },
    });

    let totalPresentations = presentations.length;
    let totalSessions = 0;
    let totalParticipants = 0;
    let totalResponses = 0;

    const slideTypeMap = new Map<
      SlideType,
      { count: number; responses: number }
    >();

    const slideResponseMap = new Map<string, number>();
    const sessionStatusMap = new Map<SessionStatus, number>();
    const timelineMap = new Map<
      string,
      {
        sessions: number;
        participants: number;
        responses: number;
        submissions: number;
        votes: number;
        scaleResponses: number;
        rankingVotes: number;
        flashcardResponses: number;
      }
    >();

    const hourlyActivity = new Array(24)
      .fill(0)
      .map((_, i) => ({ hour: i, participants: 0, responses: 0 }));

    const dailyActivity = new Array(7).fill(0).map((_, i) => ({
      day: ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][i],
      participants: 0,
      responses: 0,
    }));

    const topPresentations: any[] = [];
    const topSlides: any[] = [];

    let totalSubmissions = 0;
    let totalVotes = 0;
    let totalScaleResponses = 0;
    let totalRankingVotes = 0;
    let totalFlashcardResponses = 0;

    for (const presentation of presentations) {
      for (const slide of presentation.slides) {
        if (slide.deletedAt) continue;
        if (!slideTypeMap.has(slide.type)) {
          slideTypeMap.set(slide.type, { count: 0, responses: 0 });
        }

        slideTypeMap.get(slide.type)!.count++;
        slideResponseMap.set(slide.id, 0);
      }
    }

    const slideIds = Array.from(slideResponseMap.keys());
    if (slideIds.length > 0) {
      const [
        submissionGroups,
        voteGroups,
        scaleGroups,
        rankingVotes,
        flashcardResponses,
      ] = await Promise.all([
        this.prisma.submission.groupBy({
          by: ["slideId"],
          where: {
            slideId: { in: slideIds },
            slide: { deletedAt: null },
          },
          _count: { _all: true },
        }).catch(() => []),
        this.prisma.vote.groupBy({
          by: ["slideId"],
          where: {
            slideId: { in: slideIds },
            slide: { deletedAt: null },
          },
          _count: { _all: true },
        }).catch(() => []),
        this.prisma.scaleResponse.groupBy({
          by: ["slideId"],
          where: {
            slideId: { in: slideIds },
            slide: { deletedAt: null },
          },
          _count: { _all: true },
        }).catch(() => []),
        this.prisma.rankingVote.findMany({
          where: {
            item: {
              slideId: { in: slideIds },
              slide: { deletedAt: null },
            },
          },
          select: {
            item: {
              select: {
                slideId: true,
              },
            },
          },
        }).catch(() => []),
        this.prisma.flashcardResponse.findMany({
          where: {
            flashcard: {
              slideId: { in: slideIds },
              slide: { deletedAt: null },
            },
          },
          select: {
            flashcard: {
              select: {
                slideId: true,
              },
            },
          },
        }).catch(() => []),
      ]);

      for (const group of submissionGroups) {
        slideResponseMap.set(group.slideId, (slideResponseMap.get(group.slideId) || 0) + group._count._all);
      }
      for (const group of voteGroups) {
        slideResponseMap.set(group.slideId, (slideResponseMap.get(group.slideId) || 0) + group._count._all);
      }
      for (const group of scaleGroups) {
        slideResponseMap.set(group.slideId, (slideResponseMap.get(group.slideId) || 0) + group._count._all);
      }
      for (const vote of rankingVotes) {
        const slideId = vote.item?.slideId;
        if (slideId) {
          slideResponseMap.set(slideId, (slideResponseMap.get(slideId) || 0) + 1);
        }
      }
      for (const response of flashcardResponses) {
        const slideId = response.flashcard?.slideId;
        if (slideId) {
          slideResponseMap.set(slideId, (slideResponseMap.get(slideId) || 0) + 1);
        }
      }
    }

    for (const presentation of presentations) {
      let presentationParticipants = 0;
      let presentationResponses = 0;
      let presentationSessions = 0;

      for (const session of presentation.sessions) {
        totalSessions++;
        presentationSessions++;

        sessionStatusMap.set(
          session.status,
          (sessionStatusMap.get(session.status) || 0) + 1,
        );

        const dateKey = session.createdAt.toISOString().split("T")[0] || "";

        if (!timelineMap.has(dateKey)) {
          timelineMap.set(dateKey, {
            sessions: 0,
            participants: 0,
            responses: 0,
            submissions: 0,
            votes: 0,
            scaleResponses: 0,
            rankingVotes: 0,
            flashcardResponses: 0,
          });
        }

        timelineMap.get(dateKey)!.sessions++;

        for (const participant of session.participants) {
          totalParticipants++;
          presentationParticipants++;

          const hour = participant.joinedAt.getHours();
          const day = participant.joinedAt.getDay();

          if (hour >= 0 && hour < 24) {
            hourlyActivity[hour]!.participants++;
          }

          if (day >= 0 && day < 7) {
            dailyActivity[day]!.participants++;
          }
        }

        const [
          submissionsCount,
          votesCount,
          scaleCount,
          rankingCount,
          flashcardCount,
        ] = await Promise.all([
          this.prisma.submission.count({
            where: {
              slide: { deletedAt: null },
              participant: { sessionId: session.id },
            },
          }),
          this.prisma.vote.count({
            where: {
              participant: { sessionId: session.id },
            },
          }).catch(() => 0),
          this.prisma.scaleResponse.count({
            where: {
              slide: { deletedAt: null },
              participant: { sessionId: session.id },
            },
          }),
          this.prisma.rankingVote.count({
            where: {
              participant: { sessionId: session.id },
              item: { slide: { deletedAt: null } },
            },
          }).catch(() => 0),
          this.prisma.flashcardResponse.count({
            where: {
              flashcard: { slide: { deletedAt: null } },
              participant: { sessionId: session.id },
            },
          }).catch(() => 0),
        ]);

        const sCount = submissionsCount || 0;
        const vCount = votesCount || 0;
        const scCount = scaleCount || 0;
        const rCount = rankingCount || 0;
        const fCount = flashcardCount || 0;

        const sessionResponses = sCount + vCount + scCount + rCount + fCount;

        // accumulate totals per type
        totalSubmissions += sCount;
        totalVotes += vCount;
        totalScaleResponses += scCount;
        totalRankingVotes += rCount;
        totalFlashcardResponses += fCount;

        totalResponses += sessionResponses;
        presentationResponses += sessionResponses;

        const sessionHour = session.createdAt.getHours();
        const sessionDay = session.createdAt.getDay();

        if (sessionHour >= 0 && sessionHour < 24) {
          hourlyActivity[sessionHour]!.responses += sessionResponses;
        }

        if (sessionDay >= 0 && sessionDay < 7) {
          dailyActivity[sessionDay]!.responses += sessionResponses;
        }

        const tl = timelineMap.get(dateKey)!;
        tl.participants += session.participants.length;
        tl.responses += sessionResponses;
        tl.submissions += sCount;
        tl.votes += vCount;
        tl.scaleResponses += scCount;
        tl.rankingVotes += rCount;
        tl.flashcardResponses += fCount;
        timelineMap.set(dateKey, tl);
      }

      topPresentations.push({
        id: presentation.id,
        title: presentation.title,
        sessions: presentationSessions,
        participants: presentationParticipants,
        responses: presentationResponses,
      });
    }

    for (const presentation of presentations) {
      for (const slide of presentation.slides) {
        const responses = slideResponseMap.get(slide.id) || 0;

        slideTypeMap.get(slide.type)!.responses += responses;

        if (responses > 0) {
          topSlides.push({
            id: slide.id,
            type: slide.type,
            question: slide.question,
            responses,
            presentationId: presentation.id,
            presentationTitle: presentation.title,
          });
        }
      }
    }

    topPresentations.sort((a, b) => b.responses - a.responses);
    topSlides.sort((a, b) => b.responses - a.responses);

    const mostActiveHour = hourlyActivity.reduce((max, curr) =>
      curr.participants > max.participants ? curr : max,
    ).hour;

    const mostActiveDay = dailyActivity.reduce((max, curr) =>
      curr.participants > max.participants ? curr : max,
    ).day;

    return {
      totalPresentations,
      totalSessions,
      totalParticipants,
      totalResponses,
      responseCountsByType: {
        submissions: totalSubmissions,
        votes: totalVotes,
        scaleResponses: totalScaleResponses,
        rankingVotes: totalRankingVotes,
        flashcardResponses: totalFlashcardResponses,
      },
      averageParticipantsPerSession:
        totalSessions > 0 ? totalParticipants / totalSessions : 0,
      averageResponsesPerSession:
        totalSessions > 0 ? totalResponses / totalSessions : 0,
      responseRate:
        totalParticipants > 0 ? totalResponses / totalParticipants : 0,
      mostActiveHour,
      mostActiveDay,
      topPresentations: topPresentations.slice(0, 10),
      topSlides: topSlides.slice(0, 20),
      timelineData: Array.from(timelineMap.entries())
        .map(([date, data]) => ({ date, ...data }))
        .sort((a, b) => a.date.localeCompare(b.date)),
      slideTypeDistribution: Array.from(slideTypeMap.entries()).map(
        ([type, data]) => ({
          type,
          count: data.count,
          responses: data.responses,
        }),
      ),
      sessionStatusDistribution: Array.from(sessionStatusMap.entries()).map(
        ([status, count]) => ({
          status,
          count,
        }),
      ),
      hourlyActivity,
      dailyActivity,
    };
  }

  async getSessionsReport(
    userId: string,
    presentationIdsArray: string[],
    statusArray: SessionStatus[],
    dateFilter: DateFilter,
    sortBy: string,
    sortOrder: string,
  ) {
    const sessions = await this.prisma.session.findMany({
      where: {
        presentation: {
          createdBy: userId,
        },
        ...(presentationIdsArray.length > 0 &&
          presentationIdsArray[0] !== "all" && {
            presentationId: {
              in: presentationIdsArray.filter((id) => id !== "all"),
            },
          }),
        ...(statusArray.length > 0 && {
          status: { in: statusArray as SessionStatus[] },
        }),
        ...(Object.keys(dateFilter).length > 0 && {
          createdAt: dateFilter,
        }),
      },
      include: {
        presentation: {
          select: {
            id: true,
            title: true,
          },
        },
        participants: {
          include: {
            submissions: {
              select: {
                id: true,
                slideId: true,
              },
            },
            votes: {
              select: {
                id: true,
                slideId: true,
              },
            },
            scaleResponse: {
              select: {
                id: true,
                slideId: true,
              },
            },
            rankingVote: {
              select: {
                id: true,
                item: {
                  select: {
                    slideId: true,
                  },
                },
              },
            },
            flashcardResponses: {
              select: {
                id: true,
                flashcard: {
                  select: {
                    slideId: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy:
        sortBy === "date"
          ? { createdAt: sortOrder as "asc" | "desc" }
          : undefined,
    });

    const sessionsWithStats = sessions.map((session) => {
      let totalResponses = 0;
      const uniqueSlidesWithResponses = new Set<string>();

      for (const participant of session.participants) {
        totalResponses += participant.submissions?.length || 0;
        participant.submissions?.forEach((sub) => {
          if (sub.slideId) uniqueSlidesWithResponses.add(sub.slideId);
        });

        totalResponses += participant.votes?.length || 0;
        participant.votes?.forEach((vote) => {
          if (vote.slideId) uniqueSlidesWithResponses.add(vote.slideId);
        });

        totalResponses += participant.scaleResponse?.length || 0;
        participant.scaleResponse?.forEach((scale) => {
          if (scale.slideId) uniqueSlidesWithResponses.add(scale.slideId);
        });

        totalResponses += participant.rankingVote?.length || 0;
        participant.rankingVote?.forEach((ranking) => {
          if (ranking.item?.slideId) {
            uniqueSlidesWithResponses.add(ranking.item.slideId);
          }
        });

        totalResponses += participant.flashcardResponses?.length || 0;
        participant.flashcardResponses?.forEach((flashcard) => {
          if (flashcard.flashcard?.slideId) {
            uniqueSlidesWithResponses.add(flashcard.flashcard.slideId);
          }
        });
      }

      return {
        id: session.id,
        code: session.code,
        presentationId: session.presentationId,
        presentation: session.presentation,
        status: session.status,
        createdAt: session.createdAt,
        endedAt: session.endedAt,
        lastActivityAt: session.lastActivityAt,
        participants: session.participants.map((p) => ({
          id: p.id,
          name: p.name,
          isAnonymous: p.isAnonymous,
          joinedAt: p.joinedAt,
          lastActive: p.lastActive,
        })),
        metadata: {
          totalResponses,
          slidesWithResponses: uniqueSlidesWithResponses.size,
          duration: session.endedAt
            ? Math.round(
                (session.endedAt.getTime() - session.createdAt.getTime()) /
                  (1000 * 60),
              )
            : 0,
          totalParticipants: session.participants.length,
        },
        _count: {
          participants: session.participants.length,
        },
      };
    });

    let filteredSessions = sessionsWithStats;

    if (sortBy === "participants") {
      filteredSessions.sort((a, b) =>
        sortOrder === "desc"
          ? b.metadata.totalParticipants - a.metadata.totalParticipants
          : a.metadata.totalParticipants - b.metadata.totalParticipants,
      );
    } else if (sortBy === "responses") {
      filteredSessions.sort((a, b) =>
        sortOrder === "desc"
          ? b.metadata.totalResponses - a.metadata.totalResponses
          : a.metadata.totalResponses - b.metadata.totalResponses,
      );
    }

    return filteredSessions;
  }

  async getSessionDetails(userId: string, sessionId: string) {
    const session = await this.prisma.session.findFirst({
      where: {
        id: sessionId,
        presentation: {
          createdBy: userId,
        },
      },
      include: {
        presentation: {
          include: {
            slides: {
              where: {
                deletedAt: null
              },
              include: {
                options: {
                  where: {
                    deletedAt: null 
                  }
                },
                rankings: {
                  where: {
                    deletedAt: null
                  }
                },
                flashcards: {
                  where: {
                    deletedAt: null
                  }
                },
              },
              orderBy: { position: "asc" },
            },
          },
        },
        participants: {
          select: {
            id: true,
            name: true,
            isAnonymous: true,
            joinedAt: true,
            lastActive: true,
          },
        },
      },
    });

    return session;
  }

  async getSlideResponses(userId: string, sessionId: string, slideId: string, types?: string[] | null) {
    const session = await this.prisma.session.findFirst({
      where: {
        id: sessionId,
        presentation: {
          createdBy: userId,
        },
      },
    });

    if (!session) {
      throw new Error("Sessão não encontrada");
    }

    const normalize = (s: string) => s.toLowerCase().replace(/s$/, "");
    const typesSet = types && types.length > 0
      ? new Set(types.map((t) => normalize(t)))
      : null;

    const includeSubmissions = !typesSet || typesSet.has("submission") || typesSet.has("submission");
    const includeScale = !typesSet || typesSet.has("scale") || typesSet.has("scaleresponse") || typesSet.has("scaleResponse".toLowerCase());
    const includeRanking = !typesSet || typesSet.has("ranking") || typesSet.has("rankingvote");
    const includeFlashcard = !typesSet || typesSet.has("flashcard") || typesSet.has("flashcardresponse");
    const includeVotes = !typesSet || typesSet.has("vote") || typesSet.has("votes");

    const [
      submissions,
      scaleResponses,
      rankingVotes,
      flashcardResponses,
      votes,
    ] = await Promise.all([
      includeSubmissions
        ? this.prisma.submission.findMany({
            where: {
              slideId,
              slide: { deletedAt: null },
              participant: {
                sessionId,
              },
            },
            include: {
              participant: {
                select: {
                  id: true,
                  name: true,
                  isAnonymous: true,
                },
              },
              option: {
                select: {
                  id: true,
                  text: true,
                },
              },
            },
            orderBy: {
              createdAt: "asc",
            },
          })
        : Promise.resolve([]),

      includeScale
        ? this.prisma.scaleResponse.findMany({
            where: {
              slideId,
              slide: { deletedAt: null },
              participant: {
                sessionId,
              },
            },
            include: {
              participant: {
                select: {
                  id: true,
                  name: true,
                  isAnonymous: true,
                },
              },
              option: {
                select: {
                  id: true,
                  text: true,
                },
              },
            },
            orderBy: {
              createdAt: "asc",
            },
          })
        : Promise.resolve([]),

      includeRanking
        ? this.prisma.rankingVote.findMany({
            where: {
              item: {
                slideId,
                slide: { deletedAt: null },
              },
              participant: {
                sessionId,
              },
            },
            include: {
              participant: {
                select: {
                  id: true,
                  name: true,
                  isAnonymous: true,
                },
              },
              item: {
                select: {
                  id: true,
                  text: true,
                },
              },
            },
            orderBy: {
              createdAt: "asc",
            },
          })
        : Promise.resolve([]),

      includeFlashcard
        ? this.prisma.flashcardResponse.findMany({
            where: {
              flashcard: {
                slideId,
                slide: { deletedAt: null },
              },
              participant: {
                sessionId,
              },
            },
            include: {
              participant: {
                select: {
                  id: true,
                  name: true,
                  isAnonymous: true,
                },
              },
              flashcard: {
                select: {
                  id: true,
                  front: true,
                  back: true,
                },
              },
            },
            orderBy: {
              createdAt: "asc",
            },
          })
        : Promise.resolve([]),

      includeVotes
        ? this.prisma.vote.findMany({
            where: {
              slideId,
              slide: { deletedAt: null },
              participant: {
                sessionId,
              },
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
            orderBy: {
              createdAt: "asc",
            },
          })
        : Promise.resolve([]),
    ]);

    const slide = await this.prisma.slide.findUnique({
      where: { id: slideId },
      select: {
        id: true,
        type: true,
        question: true,
      },
    });

    const formattedResponses: any[] = [];

    submissions.forEach((sub) => {
      formattedResponses.push({
        id: sub.id,
        participantId: sub.participant.id,
        participantName: sub.participant.isAnonymous
          ? "Anônimo"
          : sub.participant.name,
        isAnonymous: sub.participant.isAnonymous,
        slideId,
        slideType: slide?.type,
        question: slide?.question,
        response: {
          type: "submission",
          optionId: sub.optionId,
          option: sub.option,
          text: sub.text,
          value: sub.value,
          isAnswered: sub.isAnswered,
        },
        timestamp: sub.createdAt,
      });
    });
    
    scaleResponses.forEach((res) => {
      formattedResponses.push({
        id: res.id,
        participantId: res.participant.id,
        participantName: res.participant.isAnonymous
          ? "Anônimo"
          : res.participant.name,
        isAnonymous: res.participant.isAnonymous,
        slideId,
        slideType: slide?.type,
        question: slide?.question,
        response: {
          type: "scale",
          optionId: res.optionId,
          option: res.option,
          value: res.value,
        },
        timestamp: res.createdAt,
      });
    });

    rankingVotes.forEach((vote) => {
      formattedResponses.push({
        id: vote.id,
        participantId: vote.participant.id,
        participantName: vote.participant.isAnonymous
          ? "Anônimo"
          : vote.participant.name,
        isAnonymous: vote.participant.isAnonymous,
        slideId,
        slideType: slide?.type,
        question: slide?.question,
        response: {
          type: "ranking",
          itemId: vote.itemId,
          item: vote.item,
          position: vote.position,
        },
        timestamp: vote.createdAt,
      });
    });

    flashcardResponses.forEach((resp) => {
      formattedResponses.push({
        id: resp.id,
        participantId: resp.participant.id,
        participantName: resp.participant.isAnonymous
          ? "Anônimo"
          : resp.participant.name,
        isAnonymous: resp.participant.isAnonymous,
        slideId,
        slideType: slide?.type,
        question: slide?.question,
        response: {
          type: "flashcard",
          flashcardId: resp.flashcardId,
          flashcard: resp.flashcard,
          comprehensionLevel: resp.comprehensionLevel,
          responseTime: resp.responseTime,
        },
        timestamp: resp.createdAt,
      });
    });

    votes.forEach((vote) => {
      formattedResponses.push({
        id: vote.id,
        participantId: vote.participant.id,
        participantName: vote.participant.isAnonymous
          ? "Anônimo"
          : vote.participant.name,
        isAnonymous: vote.participant.isAnonymous,
        slideId,
        slideType: slide?.type,
        question: slide?.question,
        response: {
          type: "vote",
          optionIds: vote.optionIds,
        },
        timestamp: vote.createdAt,
      });
    });

    formattedResponses.sort(
      (a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
    );

    return formattedResponses;
  }

  async getSlideSessionsFull(userId: string, slideId: string) {
    const slide = await this.prisma.slide.findFirst({
      where: {
        id: slideId,
        deletedAt: null,
        presentation: {
          createdBy: userId,
        },
      },
    });

    if (!slide) {
      throw new Error("Slide não encontrado");
    }

    const sessions = await this.prisma.session.findMany({
      where: {
        presentationId: slide.presentationId,
        OR: [
          {
            participants: {
              some: {
                submissions: {
                  some: {
                    slideId: slideId,
                  },
                },
              },
            },
          },
          {
            participants: {
              some: {
                votes: {
                  some: {
                    slideId: slideId,
                  },
                },
              },
            },
          },
          {
            participants: {
              some: {
                scaleResponse: {
                  some: {
                    slideId: slideId,
                  },
                },
              },
            },
          },
          {
            participants: {
              some: {
                rankingVote: {
                  some: {
                    item: {
                      slideId: slideId,
                    },
                  },
                },
              },
            },
          },
          {
            participants: {
              some: {
                flashcardResponses: {
                  some: {
                    flashcard: {
                      slideId: slideId,
                    },
                  },
                },
              },
            },
          },
        ],
      },
      include: {
        presentation: {
          select: {
            id: true,
            title: true,
          },
        },
        participants: {
          select: {
            id: true,
            name: true,
            isAnonymous: true,
            joinedAt: true,
            lastActive: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const sessionsWithStats = await Promise.all(
      sessions.map(async (session) => {
        let slideResponses = 0;

        const submissionsCount = await this.prisma.submission.count({
          where: {
            slideId,
            slide: { deletedAt: null },
            participant: {
              sessionId: session.id,
            },
          },
        });
        slideResponses += submissionsCount;

        const votesCount = await this.prisma.vote.count({
          where: {
            slideId,
            slide: { deletedAt: null },
            participant: {
              sessionId: session.id,
            },
          },
        });
        slideResponses += votesCount;

        const scaleCount = await this.prisma.scaleResponse.count({
          where: {
            slideId,
            slide: { deletedAt: null },
            participant: {
              sessionId: session.id,
            },
          },
        });
        slideResponses += scaleCount;

        const rankingCount = await this.prisma.rankingVote.count({
          where: {
            item: {
              slideId,
              slide: { deletedAt: null },
            },
            participant: {
              sessionId: session.id,
            },
          },
        });
        slideResponses += rankingCount;

        const flashcardCount = await this.prisma.flashcardResponse.count({
          where: {
            flashcard: {
              slideId,
              slide: { deletedAt: null },
            },
            participant: {
              sessionId: session.id,
            },
          },
        });
        slideResponses += flashcardCount;

        const participants = await this.prisma.participant.findMany({
          where: { sessionId: session.id },
          include: {
            _count: {
              select: {
                submissions: true,
                votes: true,
                scaleResponse: true,
                rankingVote: true,
                flashcardResponses: true,
              },
            },
          },
        });

        const totalResponses = participants.reduce(
          (acc, p) =>
            acc +
            p._count.submissions +
            p._count.votes +
            p._count.scaleResponse +
            p._count.rankingVote +
            p._count.flashcardResponses,
          0,
        );

        return {
          ...session,
          metadata: {
            totalResponses,
            slidesWithResponses: 0,
            duration: session.endedAt
              ? Math.round(
                  (session.endedAt.getTime() - session.createdAt.getTime()) /
                    (1000 * 60),
                )
              : 0,
            totalParticipants: participants.length,
            slideResponses,
          },
          _count: {
            participants: session.participants.length,
          },
        };
      }),
    );

    return sessionsWithStats;
  }
}
