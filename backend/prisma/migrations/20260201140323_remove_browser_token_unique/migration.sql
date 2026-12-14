-- DropIndex
DROP INDEX "participants_browserToken_key";

-- DropIndex
DROP INDEX "participants_sessionId_browserToken_key";

-- CreateIndex
CREATE INDEX "participants_sessionId_browserToken_idx" ON "participants"("sessionId", "browserToken");
