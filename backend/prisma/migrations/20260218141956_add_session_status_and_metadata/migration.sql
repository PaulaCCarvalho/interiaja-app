/*
  Warnings:

  - You are about to drop the column `isActive` on the `sessions` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('ACTIVE', 'ARCHIVED', 'EXPIRED', 'CLOSED');

-- AlterTable
ALTER TABLE "sessions" DROP COLUMN "isActive",
ADD COLUMN     "archivedAt" TIMESTAMP(3),
ADD COLUMN     "expiresAt" TIMESTAMP(3),
ADD COLUMN     "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "metadata" JSONB,
ADD COLUMN     "status" "SessionStatus" NOT NULL DEFAULT 'ACTIVE';
