ALTER TABLE "BloodRequest" ALTER COLUMN "status" DROP DEFAULT;

CREATE TYPE "BloodRequestStatus_new" AS ENUM ('PENDING', 'FULFILLED', 'CANCELLED');

ALTER TABLE "BloodRequest"
    ALTER COLUMN "status" TYPE "BloodRequestStatus_new"
    USING (
        CASE
            WHEN "status"::text IN ('COORDINATING', 'SCHEDULED') THEN 'PENDING'
            ELSE "status"::text
        END
    )::"BloodRequestStatus_new";

DROP TYPE "BloodRequestStatus";
ALTER TYPE "BloodRequestStatus_new" RENAME TO "BloodRequestStatus";

ALTER TABLE "BloodRequest"
    ALTER COLUMN "status" SET DEFAULT 'PENDING',
    DROP COLUMN "coordinatingAt",
    DROP COLUMN "scheduledAt";
