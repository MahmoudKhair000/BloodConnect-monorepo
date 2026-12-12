-- Add the required Hospital -> HospitalInventory relation.
ALTER TABLE "Hospital" ADD COLUMN "inventoryId" UUID;

-- Create inventories for any hospitals that do not have one yet.
INSERT INTO "HospitalInventory" ("id", "hospitalId", "createdAt", "updatedAt")
SELECT gen_random_uuid(), hospital."id", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "Hospital" hospital
LEFT JOIN "HospitalInventory" inventory
  ON inventory."hospitalId" = hospital."id"
WHERE inventory."id" IS NULL;

-- Point every hospital at its existing inventory.
UPDATE "Hospital" hospital
SET "inventoryId" = inventory."id"
FROM "HospitalInventory" inventory
WHERE inventory."hospitalId" = hospital."id";

-- Ensure every inventory has all blood group/component stock rows.
INSERT INTO "InventoryStock"
("id", "inventoryId", "bloodGroup", "component", "availableUnits", "reservedUnits", "updatedAt")
SELECT gen_random_uuid(),
       inventory."id",
       blood_group,
       blood_component,
       0,
       0,
       CURRENT_TIMESTAMP
FROM "HospitalInventory" inventory
CROSS JOIN (VALUES
    ('A_POSITIVE'::"BloodGroup"),
    ('A_NEGATIVE'::"BloodGroup"),
    ('B_POSITIVE'::"BloodGroup"),
    ('B_NEGATIVE'::"BloodGroup"),
    ('AB_POSITIVE'::"BloodGroup"),
    ('AB_NEGATIVE'::"BloodGroup"),
    ('O_POSITIVE'::"BloodGroup"),
    ('O_NEGATIVE'::"BloodGroup")
) AS groups(blood_group)
CROSS JOIN (VALUES
    ('WHOLE_BLOOD'::"BloodComponent"),
    ('RED_CELLS'::"BloodComponent"),
    ('PLATELETS'::"BloodComponent"),
    ('PLASMA'::"BloodComponent")
) AS components(blood_component)
ON CONFLICT ("inventoryId", "bloodGroup", "component") DO NOTHING;

ALTER TABLE "Hospital" ALTER COLUMN "inventoryId" SET NOT NULL;

CREATE UNIQUE INDEX "Hospital_inventoryId_key" ON "Hospital"("inventoryId");

ALTER TABLE "Hospital"
ADD CONSTRAINT "Hospital_inventoryId_fkey"
FOREIGN KEY ("inventoryId") REFERENCES "HospitalInventory"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "HospitalInventory"
DROP CONSTRAINT "HospitalInventory_hospitalId_fkey";

DROP INDEX "HospitalInventory_hospitalId_key";

ALTER TABLE "HospitalInventory" DROP COLUMN "hospitalId";
