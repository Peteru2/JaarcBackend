-- CreateEnum
CREATE TYPE "DonationStatus" AS ENUM ('PENDING_VERIFICATION', 'CONFIRMED', 'NOT_FOUND');

-- CreateEnum
CREATE TYPE "DonationPurpose" AS ENUM ('GENERAL', 'STUDENT_EXAM_FEE', 'WORKSTATION', 'INTERNET', 'SOLAR_POWER', 'TRAINING_COHORT', 'OTHER');

-- CreateEnum
CREATE TYPE "PartnerOrganisationType" AS ENUM ('COMPANY', 'NGO', 'GOVERNMENT', 'EDUCATIONAL_INSTITUTION', 'RELIGIOUS_ORGANISATION', 'INDIVIDUAL', 'OTHER');

-- CreateEnum
CREATE TYPE "PartnershipSupportType" AS ENUM ('EQUIPMENT', 'FACILITY_USE', 'SPONSORSHIP', 'TRAINING_COLLABORATION', 'CSR', 'OTHER');

-- CreateEnum
CREATE TYPE "PartnershipStatus" AS ENUM ('NEW', 'IN_DISCUSSION', 'AGREED', 'DECLINED');

-- CreateTable
CREATE TABLE "donations" (
    "id" TEXT NOT NULL,
    "referenceNumber" TEXT NOT NULL,
    "donorName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "amount" DECIMAL(15,2) NOT NULL,
    "purpose" "DonationPurpose" NOT NULL,
    "purposeOther" TEXT,
    "senderAccountName" TEXT,
    "transferDate" DATE,
    "message" TEXT,
    "showOnDonorWall" BOOLEAN NOT NULL DEFAULT false,
    "status" "DonationStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "amountReceived" DECIMAL(15,2),
    "adminNotes" TEXT,
    "verifiedById" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "donations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "partnership_enquiries" (
    "id" TEXT NOT NULL,
    "referenceNumber" TEXT NOT NULL,
    "organisationName" TEXT NOT NULL,
    "organisationType" "PartnerOrganisationType" NOT NULL,
    "organisationTypeOther" TEXT,
    "contactPerson" TEXT NOT NULL,
    "contactRole" TEXT,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "website" TEXT,
    "supportTypes" "PartnershipSupportType"[],
    "supportTypeOther" TEXT,
    "message" TEXT NOT NULL,
    "status" "PartnershipStatus" NOT NULL DEFAULT 'NEW',
    "adminNotes" TEXT,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "partnership_enquiries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "donations_referenceNumber_key" ON "donations"("referenceNumber");

-- CreateIndex
CREATE INDEX "donations_status_createdAt_idx" ON "donations"("status", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "donations_createdAt_idx" ON "donations"("createdAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "partnership_enquiries_referenceNumber_key" ON "partnership_enquiries"("referenceNumber");

-- CreateIndex
CREATE INDEX "partnership_enquiries_status_createdAt_idx" ON "partnership_enquiries"("status", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "partnership_enquiries_createdAt_idx" ON "partnership_enquiries"("createdAt" DESC);

-- AddForeignKey
ALTER TABLE "donations" ADD CONSTRAINT "donations_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
