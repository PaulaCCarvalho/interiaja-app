/*
  Warnings:

  - You are about to drop the column `correctAnswers` on the `flashcard_stats` table. All the data in the column will be lost.
  - You are about to drop the column `wrongAnswers` on the `flashcard_stats` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "flashcard_stats" DROP COLUMN "correctAnswers",
DROP COLUMN "wrongAnswers",
ADD COLUMN     "averageResponseTime" INTEGER,
ADD COLUMN     "lastComprehensionLevel" TEXT,
ADD COLUMN     "masteredCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "reviewBetterCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "reviewCount" INTEGER NOT NULL DEFAULT 0;
