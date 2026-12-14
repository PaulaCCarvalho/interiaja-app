/*
  Warnings:

  - You are about to drop the column `isActive` on the `flashcards` table. All the data in the column will be lost.
  - You are about to drop the column `isActive` on the `ranking_items` table. All the data in the column will be lost.
  - You are about to drop the column `isActive` on the `slide_options` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "flashcards" DROP COLUMN "isActive",
ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "ranking_items" DROP COLUMN "isActive",
ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "slide_options" DROP COLUMN "isActive",
ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "slides" ADD COLUMN     "deletedAt" TIMESTAMP(3);
