-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SUPER_ADMIN', 'FINANCE', 'EDITOR');

-- CreateEnum
CREATE TYPE "InvestmentStatus" AS ENUM ('RECEIVED', 'UNDER_REVIEW', 'KYC_COMPLETED', 'AGREEMENT_EXECUTED', 'PAYMENT_CONFIRMED', 'APPROVED', 'DECLINED');

-- CreateEnum
CREATE TYPE "ReturnFrequency" AS ENUM ('MONTHLY', 'QUARTERLY', 'BI_ANNUALLY', 'ANNUALLY');

-- CreateEnum
CREATE TYPE "IdentificationType" AS ENUM ('INTERNATIONAL_PASSPORT', 'NIN', 'DRIVERS_LICENCE', 'VOTERS_CARD', 'CORPORATE_DOCUMENTS');

-- CreateEnum
CREATE TYPE "InvestmentPurpose" AS ENUM ('FIXED_RETURN', 'EDUCATIONAL_INFRASTRUCTURE', 'DIGITAL_EDUCATION', 'TECHNOLOGY_DEVELOPMENT', 'FACILITY_EXPANSION', 'OTHER');

-- CreateEnum
CREATE TYPE "FundSource" AS ENUM ('PERSONAL_SAVINGS', 'BUSINESS_INCOME', 'INVESTMENT_PROCEEDS', 'SALARY', 'CORPORATE_FUNDS', 'OTHER');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('BANK_TRANSFER', 'OTHER');

-- CreateEnum
CREATE TYPE "InvestorCategory" AS ENUM ('INDIVIDUAL', 'BUSINESS', 'INSTITUTION', 'PARTNERSHIP', 'OTHER');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "role" "Role" NOT NULL DEFAULT 'EDITOR';

-- CreateTable
CREATE TABLE "investment_applications" (
    "id" TEXT NOT NULL,
    "referenceNumber" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "dateOfBirth" DATE NOT NULL,
    "address" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "occupation" TEXT NOT NULL,
    "nationality" TEXT NOT NULL,
    "stateOfResidence" TEXT NOT NULL,
    "identificationType" "IdentificationType" NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "amountInWords" TEXT NOT NULL,
    "returnFrequency" "ReturnFrequency" NOT NULL,
    "durationMonths" INTEGER NOT NULL,
    "withdrawalAcknowledged" BOOLEAN NOT NULL,
    "purposes" "InvestmentPurpose"[],
    "purposeOther" TEXT,
    "fundSources" "FundSource"[],
    "fundSourceOther" TEXT,
    "fundsLawfulConfirmed" BOOLEAN NOT NULL,
    "paymentMethod" "PaymentMethod" NOT NULL,
    "paymentMethodOther" TEXT,
    "investorCategory" "InvestorCategory" NOT NULL,
    "investorCategoryOther" TEXT,
    "registeredName" TEXT,
    "rcNumber" TEXT,
    "authorizedRepresentative" TEXT,
    "representativePosition" TEXT,
    "signatureName" TEXT NOT NULL,
    "declaredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "InvestmentStatus" NOT NULL DEFAULT 'RECEIVED',
    "amountApproved" DECIMAL(15,2),
    "approvedPlan" "ReturnFrequency",
    "approvedTermMonths" INTEGER,
    "approvedReturnRate" DECIMAL(5,2),
    "kycCompleted" BOOLEAN NOT NULL DEFAULT false,
    "agreementExecuted" BOOLEAN NOT NULL DEFAULT false,
    "paymentConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "adminNotes" TEXT,
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3),
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "investment_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reference_counters" (
    "key" TEXT NOT NULL,
    "value" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "reference_counters_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "investment_applications_referenceNumber_key" ON "investment_applications"("referenceNumber");

-- CreateIndex
CREATE INDEX "investment_applications_status_createdAt_idx" ON "investment_applications"("status", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "investment_applications_createdAt_idx" ON "investment_applications"("createdAt" DESC);

-- AddForeignKey
ALTER TABLE "investment_applications" ADD CONSTRAINT "investment_applications_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
