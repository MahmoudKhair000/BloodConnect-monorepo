-- Donations are cancelled automatically when a donor is suspended or
-- deactivates their account (only SCHEDULED donations are affected).
ALTER TYPE "DonationStatus" ADD VALUE 'CANCELLED';

ALTER TABLE "Donation" ADD COLUMN "cancelledAt" TIMESTAMP(3);
