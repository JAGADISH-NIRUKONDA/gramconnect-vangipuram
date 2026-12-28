CREATE TABLE "wards" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ward_number" INTEGER NOT NULL CHECK (typeof("ward_number") = 'integer' AND "ward_number" > 0),
    "name" TEXT NOT NULL CHECK (length(trim("name")) > 0),
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true CHECK ("is_active" IN (0, 1)),
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

CREATE UNIQUE INDEX "wards_ward_number_key" ON "wards"("ward_number");
