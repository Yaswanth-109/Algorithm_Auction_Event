ALTER TABLE "PowerCard" ADD COLUMN "cardCode" VARCHAR(32);

UPDATE "PowerCard"
SET "cardCode" = 'CARD-' || LEFT("id", 27)
WHERE "cardCode" IS NULL;

ALTER TABLE "PowerCard" ALTER COLUMN "cardCode" SET NOT NULL;

CREATE UNIQUE INDEX "PowerCard_eventId_cardCode_version_key"
ON "PowerCard"("eventId", "cardCode", "version");

CREATE INDEX "PowerCard_eventId_cardCode_idx"
ON "PowerCard"("eventId", "cardCode");
