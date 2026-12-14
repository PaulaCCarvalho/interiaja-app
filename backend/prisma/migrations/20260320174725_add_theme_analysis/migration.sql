-- CreateTable
CREATE TABLE "theme_analyses" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "slideId" TEXT NOT NULL,
    "mainThemes" JSONB NOT NULL,
    "insights" JSONB NOT NULL,
    "recommendations" JSONB NOT NULL,
    "wordsAnalyzed" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "isLatest" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "theme_analyses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "theme_analyses_sessionId_slideId_idx" ON "theme_analyses"("sessionId", "slideId");

-- CreateIndex
CREATE INDEX "theme_analyses_isLatest_idx" ON "theme_analyses"("isLatest");

-- CreateIndex
CREATE UNIQUE INDEX "theme_analyses_sessionId_slideId_version_key" ON "theme_analyses"("sessionId", "slideId", "version");

-- AddForeignKey
ALTER TABLE "theme_analyses" ADD CONSTRAINT "theme_analyses_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "theme_analyses" ADD CONSTRAINT "theme_analyses_slideId_fkey" FOREIGN KEY ("slideId") REFERENCES "slides"("id") ON DELETE CASCADE ON UPDATE CASCADE;
