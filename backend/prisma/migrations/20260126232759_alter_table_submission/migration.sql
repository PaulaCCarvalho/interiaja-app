-- AlterTable
ALTER TABLE "submissions" ADD COLUMN     "answeredAt" TIMESTAMP(3),
ADD COLUMN     "isAnswered" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "position" INTEGER;
