ALTER TABLE "Donor" ADD COLUMN "lastDonated" TIMESTAMP(3);

UPDATE "Donor" AS donor
SET "lastDonated" = donations."lastDonated"
FROM (
    SELECT
        "donorId",
        MAX(COALESCE("collectedAt", "donatedAt")) AS "lastDonated"
    FROM "Donation"
    WHERE "status" IN ('COLLECTED', 'VERIFIED', 'EXPIRED')
       OR ("status" = 'REJECTED' AND "collectedAt" IS NOT NULL)
    GROUP BY "donorId"
) AS donations
WHERE donor."id" = donations."donorId";
