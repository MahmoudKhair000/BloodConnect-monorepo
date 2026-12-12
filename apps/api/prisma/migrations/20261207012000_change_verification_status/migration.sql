ALTER TABLE "Donor" ALTER COLUMN "verificationStatus" DROP DEFAULT;

CREATE TYPE "VerificationStatus_new" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

ALTER TABLE "Donor"
ALTER COLUMN "verificationStatus" TYPE "VerificationStatus_new"
USING (
    CASE "verificationStatus"::text
        WHEN 'UNVERIFIED' THEN 'PENDING'
        WHEN 'PENDING' THEN 'PENDING'
        WHEN 'VERIFIED' THEN 'VERIFIED'
        WHEN 'REJECTED' THEN 'REJECTED'
    END
)::"VerificationStatus_new";

DROP TYPE "VerificationStatus";
ALTER TYPE "VerificationStatus_new" RENAME TO "VerificationStatus";

ALTER TABLE "Donor"
ALTER COLUMN "verificationStatus" SET DEFAULT 'PENDING';
