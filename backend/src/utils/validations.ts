import { z } from "zod";

export const createPresentationSchema = z.object({
  title: z.string().min(1, "Title is required").max(255),
  settings: z
    .object({
      allowAnonymous: z.boolean().default(false),
      defaultTheme: z.string().default("default"),
      requireName: z.boolean().default(true),
      maxParticipants: z.number().nonnegative().optional(),
    })
    .optional()
    .nullable(),
});

export const quizSettingsSchema = z.object({
  anonymity: z.boolean().default(false),
  allowMultipleQuestions: z.boolean().default(true),
  showParticipantName: z.boolean().default(true),
  autoAdvance: z.boolean().default(true),
  maxQuestions: z.number().nonnegative().optional(),
  autoMarkAnswered: z.boolean().default(false),
});

export const multipleChoiceSettingsSchema = z.object({
  maxVotes: z.number().min(1).default(1),
  showResults: z.boolean().default(true),
  randomizeOptions: z.boolean().default(false),
  allowMultipleSelections: z.boolean().default(false),
  layout: z.enum(["bars", "pie", "list"]).default("bars"),
});

export const wordCloudSettingsSchema = z.object({
  maxSubmissions: z.number().nonnegative().optional(),
  maxDisplayWords: z.number().min(1).default(100),
  language: z.string().default("pt-BR"),
  spiral: z.enum(["archimedean", "rectangular"]).default("archimedean"),
  rotation: z.enum(["random", "horizontal"]).default("random"),
  caseSensitive: z.boolean().default(false),
});

export const scaleSettingsSchema = z.object({
  showAverage: z.boolean().default(true),
  showDistribution: z.boolean().default(true),
  maxOptions: z.number().min(2).max(10).default(5),
  scaleRange: z
    .object({
      min: z.number().default(0),
      max: z.number().default(4),
      minLabel: z.string().default("Discordo fortemente"),
      maxLabel: z.string().default("Concordo fortemente"),
    })
    .optional(),
});

export const openEndedSettingsSchema = z.object({
  anonymity: z.boolean().default(true),
  maxLength: z.number().min(1).max(5000).default(200),
  allowMultipleSubmissions: z.boolean().default(false),
  minLength: z.number().min(0).default(0),
  required: z.boolean().default(false),
  description: z.string().optional(),
  instructions: z.string().optional(),
});

export const rankingSettingsSchema = z.object({
  maxItemsToRank: z.number().min(2).max(20).default(10),
  showAveragePosition: z.boolean().default(true),
  allowTies: z.boolean().default(false),
});

export const flashcardSettingsSchema = z.object({
  showFirst: z.enum(["front", "back"]).default("front"),
  autoFlip: z.boolean().default(false),
  flipDelay: z.number().min(1000).max(10000).default(3000),
  showStats: z.boolean().default(false),
});

const slideSettingsSchema = z.union([
  multipleChoiceSettingsSchema,
  wordCloudSettingsSchema,
  scaleSettingsSchema,
  openEndedSettingsSchema,
  rankingSettingsSchema,
  quizSettingsSchema,
  flashcardSettingsSchema,
]);

export const slideOptionSchema = z.object({
  id: z.string().optional(),
  text: z.string().min(1, "Option text is required"),
  value: z.number().optional(),
  color: z.string().optional(),
  isCorrect: z.boolean().optional().default(false),
  position: z.number().default(0),
});

export const quizSubmissionSchema = z.object({
  id: z.string().optional(),
  question: z.string().min(1, "Question is required").max(500),
  participantId: z.string(),
  participantName: z.string(),
  createdAt: z.string().or(z.date()),
  position: z.number().optional(),
  isAnswered: z.boolean().default(false),
  answeredAt: z.string().or(z.date()).optional().nullable(),
});

export const rankingItemSchema = z.object({
  id: z.string().optional(),
  text: z.string().min(1, "Item text is required"),
  position: z.number().default(0),
});

export const flashcardSchema = z.object({
  id: z.string().optional(),
  front: z.string().min(1, "Front text is required"),
  back: z.string().min(1, "Back text is required"),
  position: z.number().default(0),
});

export const slideSchema = z.object({
  id: z.string().optional(),
  type: z.string(),
  theme: z.string().optional().nullable(),
  question: z.string().optional().nullable(),
  questionFormatting: z.any().optional().nullable(),
  position: z.number().optional(),
  settings: z.any().optional().nullable(),
  options: z.array(z.any()).optional().default([]),
  submissions: z.array(z.any()).optional().default([]),
  quizSubmissions: z.array(z.any()).optional().default([]),
  responses: z.array(z.any()).optional().default([]),
  rankings: z.array(z.any()).optional().default([]),
  flashcards: z.array(z.any()).optional().default([]),
  scaleRange: z.any().optional().nullable(),
  isActive: z.boolean().optional(),
  createdAt: z.string().or(z.date()).optional(),
  updatedAt: z.string().or(z.date()).optional(),
  presentationId: z.string().optional(),
});

export const createSlideSchema = z
  .object({
    type: z.enum([
      "MULTIPLE_CHOICE",
      "WORD_CLOUD",
      "SCALE",
      "OPEN_ENDED",
      "RANKING",
      "QUIZ",
      "FLASHCARD",
    ]),
    theme: z.string().default("default"),
    question: z.string().default(""),
    questionFormatting: z
      .object({
        fontSize: z.number().default(24),
        fontFamily: z.string().default("Inter, sans-serif"),
        fontWeight: z.enum(["normal", "bold"]).default("normal"),
        textAlign: z.enum(["left", "center", "right"]).default("center"),
        color: z.string().default("#000000"),
        backgroundColor: z.string().default("transparent"),
      })
      .optional(),
    position: z.number().min(0).default(0),
    settings: z.record(z.string(), z.any()).optional(),
    options: z.array(slideOptionSchema).optional().default([]),
    submissions: z.array(z.any()).optional().default([]),
    quizSubmissions: z.array(quizSubmissionSchema).optional().default([]),
    responses: z.array(z.any()).optional().default([]),
    rankings: z.array(rankingItemSchema).optional().default([]),
    flashcards: z.array(flashcardSchema).optional().default([]),
    scaleRange: z
      .object({
        min: z.number().default(0),
        max: z.number().default(4),
        minLabel: z.string().default("Discordo fortemente"),
        maxLabel: z.string().default("Concordo fortemente"),
      })
      .optional(),
  })
  .refine(
    (data) => {
      if (data.type === "MULTIPLE_CHOICE" && data.options.length === 0) {
        return false;
      }
      if (data.type === "SCALE" && data.options.length === 0) {
        return false;
      }
      if (data.type === "RANKING" && data.rankings.length === 0) {
        return false;
      }
      if (data.type === "FLASHCARD" && data.flashcards.length === 0) {
        return false;
      }
      return true;
    },
    {
      message: "Required fields missing for this slide type",
      path: ["type"],
    }
  );

export const updatePresentationSchema = z.object({
  title: z.string().optional(),
  slides: z.array(slideSchema).optional(),
  currentSlideId: z.string().nullable().optional(),
  settings: z.any().nullable().optional(),
  isLive: z.boolean().optional(),
});

export const updateSlideSchema = z.object({
  id: z.string().optional(),
  type: z.string().optional(),
  theme: z.string().optional().nullable(),
  question: z.string().optional().nullable(),
  questionFormatting: z.any().optional().nullable(),
  position: z.number().optional(),
  settings: z.any().optional().nullable(),
  options: z.array(z.any()).optional(),
  submissions: z.array(z.any()).optional(),
  quizSubmissions: z.array(z.any()).optional(),
  responses: z.array(z.any()).optional(),
  rankings: z.array(z.any()).optional(),
  flashcards: z.array(z.any()).optional(),
  scaleRange: z.any().optional().nullable(),
});

export const quizResponseSchema = z
  .object({
    question: z.string().min(1, "Question is required").max(500),
  })
  .or(
    z.object({
      text: z.string().min(1, "Question is required").max(500),
    })
  );

export const studentResponseSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("MULTIPLE_CHOICE"),
    response: z.object({
      optionId: z.string().or(z.array(z.string())),
      text: z.string().optional(),
      value: z.number().optional(),
    }),
  }),
  z.object({
    type: z.literal("QUIZ"),
    response: quizResponseSchema,
  }),
  z.object({
    type: z.literal("WORD_CLOUD"),
    response: z.object({
      text: z.string().min(1, "Text is required").max(100),
    }),
  }),
  z.object({
    type: z.literal("OPEN_ENDED"),
    response: z.object({
      text: z.string().min(1, "Text is required").max(1000),
    }),
  }),
  z.object({
    type: z.literal("SCALE"),
    response: z.object({
      optionId: z.string(),
      value: z.number().min(0),
    }),
  }),
  z.object({
    type: z.literal("RANKING"),
    response: z.object({
      rankings: z
        .array(
          z.object({
            itemId: z.string(),
            position: z.number().min(1),
          })
        )
        .min(1),
    }),
  }),
  z.object({
    type: z.literal("FLASHCARD"),
    response: z.object({
      cardId: z.string(),
      isCorrect: z.boolean(),
    }),
  }),
]);

export const markQuizAnsweredSchema = z.object({
  sessionId: z.string(),
  slideId: z.string(),
  questionId: z.string(),
});

export const getQuizQuestionsSchema = z.object({
  sessionId: z.string(),
  slideId: z.string(),
});

export const quizQuestionWithPositionSchema = quizSubmissionSchema.extend({
  position: z.number().min(1),
});

export const quizStatsSchema = z.object({
  totalQuestions: z.number().min(0),
  answeredQuestions: z.number().min(0),
  pendingQuestions: z.number().min(0),
  questions: z.array(quizQuestionWithPositionSchema),
});

export const createOptionSchema = z.object({
  text: z.string().min(1, "Option text is required"),
  value: z.number().optional(),
  color: z.string().optional(),
  isCorrect: z.boolean().optional().default(false),
  position: z.number().default(0),
});

export const voteSchema = z.object({
  optionIds: z.array(z.string()).min(1, "At least one option is required"),
});

export const submissionSchema = z.object({
  text: z.string().min(1, "Text is required").max(1000),
});

export const scaleResponseSchema = z.object({
  optionId: z.string(),
  value: z.number().min(0),
});

export const quizQuestionSchema = z.object({
  question: z.string().min(1, "Question is required").max(500),
  participantName: z.string().optional(),
  isAnonymous: z.boolean().default(false),
});

export const rankingVoteSchema = z.object({
  rankings: z.array(
    z.object({
      itemId: z.string(),
      position: z.number().min(1),
    })
  ),
});

export const joinSessionSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  isAnonymous: z.boolean().default(false),
  browserToken: z.string().optional(),
  connectionId: z.string().optional(),
});

export type CreatePresentationInput = z.infer<typeof createPresentationSchema>;
export type UpdatePresentationInput = z.infer<typeof updatePresentationSchema>;
export type CreateSlideInput = z.infer<typeof createSlideSchema>;
export type UpdateSlideInput = z.infer<typeof updateSlideSchema>;
export type SlideInput = z.infer<typeof slideSchema>;
export type VoteInput = z.infer<typeof voteSchema>;
export type SubmissionInput = z.infer<typeof submissionSchema>;
export type ScaleResponseInput = z.infer<typeof scaleResponseSchema>;
export type RankingVoteInput = z.infer<typeof rankingVoteSchema>;
export type JoinSessionInput = z.infer<typeof joinSessionSchema>;
export type QuizSettingsInput = z.infer<typeof quizSettingsSchema>;
export type StudentResponseInput = z.infer<typeof studentResponseSchema>;
export type QuizResponseInput = z.infer<typeof quizResponseSchema>;
export type MarkQuizAnsweredInput = z.infer<typeof markQuizAnsweredSchema>;
export type GetQuizQuestionsInput = z.infer<typeof getQuizQuestionsSchema>;
export type QuizStatsInput = z.infer<typeof quizStatsSchema>;
export type QuizQuestionWithPosition = z.infer<
  typeof quizQuestionWithPositionSchema
>;