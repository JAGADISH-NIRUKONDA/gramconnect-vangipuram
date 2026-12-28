CREATE TABLE "households" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "household_number" TEXT NOT NULL CHECK (length(trim("household_number")) > 0),
    "head_name" TEXT NOT NULL CHECK (length(trim("head_name")) > 0),
    "address" TEXT NOT NULL CHECK (length(trim("address")) > 0),
    "ward_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true CHECK ("is_active" IN (0, 1)),
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "households_ward_id_fkey" FOREIGN KEY ("ward_id")
        REFERENCES "wards" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "households_household_number_key" ON "households"("household_number");
CREATE INDEX "households_ward_id_idx" ON "households"("ward_id");
