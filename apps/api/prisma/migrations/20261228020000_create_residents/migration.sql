CREATE TABLE "residents" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "full_name" TEXT NOT NULL CHECK (length(trim("full_name")) > 0),
    "date_of_birth" DATETIME NOT NULL,
    "gender" TEXT NOT NULL CHECK (length(trim("gender")) > 0),
    "household_id" TEXT NOT NULL,
    "relationship_to_head" TEXT NOT NULL CHECK (length(trim("relationship_to_head")) > 0),
    "is_active" BOOLEAN NOT NULL DEFAULT true CHECK ("is_active" IN (0, 1)),
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "residents_household_id_fkey" FOREIGN KEY ("household_id")
        REFERENCES "households" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "residents_household_id_idx" ON "residents"("household_id");
