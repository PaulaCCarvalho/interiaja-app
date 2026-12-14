-- CreateTable
CREATE TABLE "flashcard_responses" (
    "id" TEXT NOT NULL,
    "flashcardId" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "comprehensionLevel" TEXT NOT NULL,
    "responseTime" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "version" INTEGER NOT NULL DEFAULT 1,
    "previousResponseId" TEXT,

    CONSTRAINT "flashcard_responses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "flashcard_responses_previousResponseId_key" ON "flashcard_responses"("previousResponseId");

-- CreateIndex
CREATE INDEX "flashcard_responses_flashcardId_participantId_createdAt_idx" ON "flashcard_responses"("flashcardId", "participantId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "flashcard_responses_flashcardId_participantId_version_key" ON "flashcard_responses"("flashcardId", "participantId", "version");

-- AddForeignKey
ALTER TABLE "flashcard_responses" ADD CONSTRAINT "flashcard_responses_flashcardId_fkey" FOREIGN KEY ("flashcardId") REFERENCES "flashcards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flashcard_responses" ADD CONSTRAINT "flashcard_responses_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
