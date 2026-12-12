-- Remove appointment slots and links from donations
ALTER TABLE "Donation" DROP CONSTRAINT IF EXISTS "Donation_appointmentSlotId_fkey";
ALTER TABLE "Donation" DROP COLUMN IF EXISTS "appointmentSlotId";
DROP TABLE IF EXISTS "AppointmentSlot";
