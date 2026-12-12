-- CreateEnum
CREATE TYPE "Category" AS ENUM ('tech', 'food', 'travel', 'books', 'life');

-- AlterTable
ALTER TABLE "Post" ADD COLUMN     "category" "Category" NOT NULL DEFAULT 'life';

-- CreateIndex
CREATE INDEX "Post_category_createdAt_idx" ON "Post"("category", "createdAt");

