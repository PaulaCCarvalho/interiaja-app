-- AlterTable
ALTER TABLE "ranking_votes" ADD COLUMN     "responseTime" INTEGER;

-- AlterTable
ALTER TABLE "scale_responses" ADD COLUMN     "responseTime" INTEGER;

-- AlterTable
ALTER TABLE "submissions" ADD COLUMN     "responseTime" INTEGER;
