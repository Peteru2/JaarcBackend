/*
  Warnings:

  - A unique constraint covering the columns `[paymentReference]` on the table `donations` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "DonationPurpose" ADD VALUE 'CANDIDATE_SPONSORSHIP';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "DonationStatus" ADD VALUE 'PENDING_PAYMENT';
ALTER TYPE "DonationStatus" ADD VALUE 'FAILED';

-- AlterTable
ALTER TABLE "donations" ADD COLUMN     "candidateCount" INTEGER,
ADD COLUMN     "paidAt" TIMESTAMP(3),
ADD COLUMN     "paymentChannel" TEXT,
ADD COLUMN     "paymentReference" TEXT,
ADD COLUMN     "paystackTransactionId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "donations_paymentReference_key" ON "donations"("paymentReference");
