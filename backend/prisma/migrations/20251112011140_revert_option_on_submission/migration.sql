/*
  Warnings:

  - You are about to drop the `OptionOnSubmission` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."OptionOnSubmission" DROP CONSTRAINT "OptionOnSubmission_optionId_fkey";

-- DropForeignKey
ALTER TABLE "public"."OptionOnSubmission" DROP CONSTRAINT "OptionOnSubmission_submissionId_fkey";

-- AlterTable
ALTER TABLE "submissions" ADD COLUMN     "optionId" TEXT;

-- DropTable
DROP TABLE "public"."OptionOnSubmission";

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "slide_options"("id") ON DELETE SET NULL ON UPDATE CASCADE;
