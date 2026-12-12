ALTER TABLE "BloodRequest"
    ADD COLUMN "pendingAt" TIMESTAMP(3),
    ADD COLUMN "coordinatingAt" TIMESTAMP(3),
    ADD COLUMN "scheduledAt" TIMESTAMP(3),
    ADD COLUMN "fulfilledAt" TIMESTAMP(3),
    ADD COLUMN "cancelledAt" TIMESTAMP(3);

ALTER TABLE "Donation"
    ADD COLUMN "scheduledAt" TIMESTAMP(3),
    ADD COLUMN "collectedAt" TIMESTAMP(3),
    ADD COLUMN "verifiedAt" TIMESTAMP(3),
    ADD COLUMN "rejectedAt" TIMESTAMP(3),
    ADD COLUMN "expiredAt" TIMESTAMP(3);