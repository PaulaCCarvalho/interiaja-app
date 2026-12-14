-- CreateTable
CREATE TABLE "open_ended_analyses" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "slideId" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "keyPoints" JSONB NOT NULL,
    "commonThemes" JSONB NOT NULL,
    "quotes" JSONB NOT NULL,
    "recommendations" JSONB NOT NULL,
    "responsesCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "isLatest" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "open_ended_analyses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "open_ended_analyses_sessionId_slideId_idx" ON "open_ended_analyses"("sessionId", "slideId");

-- CreateIndex
CREATE INDEX "open_ended_analyses_isLatest_idx" ON "open_ended_analyses"("isLatest");

-- CreateIndex
CREATE UNIQUE INDEX "open_ended_analyses_sessionId_slideId_version_key" ON "open_ended_analyses"("sessionId", "slideId", "version");

-- AddForeignKey
ALTER TABLE "open_ended_analyses" ADD CONSTRAINT "open_ended_analyses_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "open_ended_analyses" ADD CONSTRAINT "open_ended_analyses_slideId_fkey" FOREIGN KEY ("slideId") REFERENCES "slides"("id") ON DELETE CASCADE ON UPDATE CASCADE;
