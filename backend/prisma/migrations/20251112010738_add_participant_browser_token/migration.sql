/*
  Warnings:

  - You are about to drop the column `optionId` on the `submissions` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[browserToken]` on the table `participants` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[sessionId,browserToken]` on the table `participants` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "public"."submissions" DROP CONSTRAINT "submissions_optionId_fkey";

-- AlterTable
ALTER TABLE "participants" ADD COLUMN     "browserToken" TEXT,
ADD COLUMN     "connectionId" TEXT;

-- AlterTable
ALTER TABLE "submissions" DROP COLUMN "optionId";

-- CreateTable
CREATE TABLE "OptionOnSubmission" (
    "id" TEXT NOT NULL,
    "optionId" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,

    CONSTRAINT "OptionOnSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "participants_browserToken_key" ON "participants"("browserToken");

-- CreateIndex
CREATE UNIQUE INDEX "participants_sessionId_browserToken_key" ON "participants"("sessionId", "browserToken");

-- AddForeignKey
ALTER TABLE "OptionOnSubmission" ADD CONSTRAINT "OptionOnSubmission_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "slide_options"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OptionOnSubmission" ADD CONSTRAINT "OptionOnSubmission_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "submissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
