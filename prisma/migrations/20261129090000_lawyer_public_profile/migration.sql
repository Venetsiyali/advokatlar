-- AlterTable
ALTER TABLE "LawyerProfile" ADD COLUMN     "bioRu" TEXT,
ADD COLUMN     "fullNameRu" TEXT,
ADD COLUMN     "officeAddress" TEXT,
ADD COLUMN     "publicEmail" TEXT,
ADD COLUMN     "publicPhone" TEXT,
ADD COLUMN     "sameAs" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "searchText" TEXT,
ADD COLUMN     "servesAllRegions" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "telegramUsername" TEXT,
ADD COLUMN     "website" TEXT;

-- CreateIndex
CREATE INDEX "LawyerProfile_servesAllRegions_idx" ON "LawyerProfile"("servesAllRegions");

