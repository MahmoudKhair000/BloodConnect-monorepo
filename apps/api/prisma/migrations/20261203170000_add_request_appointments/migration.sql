CREATE TABLE "AppointmentSlot" (
    "id" UUID NOT NULL,
    "hospitalId" UUID NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AppointmentSlot_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Donation" ADD COLUMN "appointmentSlotId" UUID;

CREATE INDEX "AppointmentSlot_hospitalId_startsAt_idx"
ON "AppointmentSlot"("hospitalId", "startsAt");

CREATE INDEX "Donation_appointmentSlotId_idx"
ON "Donation"("appointmentSlotId");

ALTER TABLE "AppointmentSlot"
ADD CONSTRAINT "AppointmentSlot_hospitalId_fkey"
FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Donation"
ADD CONSTRAINT "Donation_appointmentSlotId_fkey"
FOREIGN KEY ("appointmentSlotId") REFERENCES "AppointmentSlot"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
