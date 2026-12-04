-- CreateEnum
CREATE TYPE "TrainingFocus" AS ENUM ('ICT_CBT_EXAMS', 'TECH_SKILLS');

-- AlterTable
ALTER TABLE "partnership_enquiries" ADD COLUMN     "studentsToTrain" INTEGER,
ADD COLUMN     "trainingFocus" "TrainingFocus"[];
