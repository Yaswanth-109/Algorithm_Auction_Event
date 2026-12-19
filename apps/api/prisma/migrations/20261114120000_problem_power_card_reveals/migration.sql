ALTER TYPE "PowerCardEffect" ADD VALUE IF NOT EXISTS 'HINT';
ALTER TYPE "PowerCardEffect" ADD VALUE IF NOT EXISTS 'TEST_CASE_REVEAL';

ALTER TABLE "Problem" ADD COLUMN "hint" TEXT NOT NULL DEFAULT '';

CREATE INDEX "PowerCardActivation_teamCardId_problemId_idx"
ON "PowerCardActivation"("teamCardId", "problemId");

CREATE UNIQUE INDEX "PowerCardActivation_reveal_once_per_algorithm_key"
ON "PowerCardActivation"("teamCardId", "problemId")
WHERE "effectType" IN ('HINT', 'TEST_CASE_REVEAL');
