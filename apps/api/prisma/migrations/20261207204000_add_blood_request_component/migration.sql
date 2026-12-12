ALTER TABLE "BloodRequest"
ADD COLUMN "component" "BloodComponent" NOT NULL DEFAULT 'WHOLE_BLOOD';

ALTER TABLE "BloodRequest"
ALTER COLUMN "component" DROP DEFAULT;
