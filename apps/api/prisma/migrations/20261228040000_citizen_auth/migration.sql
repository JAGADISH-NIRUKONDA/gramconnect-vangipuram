CREATE TABLE "citizen_accounts" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "resident_id" TEXT NOT NULL REFERENCES "residents"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    "username" TEXT NOT NULL CHECK (length(trim("username")) > 0),
    "password_hash" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true CHECK ("is_active" IN (0, 1)),
    "verified_at" DATETIME,
    "verified_by_id" TEXT REFERENCES "administrators"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);
CREATE UNIQUE INDEX "citizen_accounts_resident_id_key" ON "citizen_accounts"("resident_id");
CREATE UNIQUE INDEX "citizen_accounts_username_key" ON "citizen_accounts"("username");

CREATE TABLE "citizen_sessions" (
    "token_hash" TEXT NOT NULL PRIMARY KEY,
    "account_id" TEXT NOT NULL REFERENCES "citizen_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" DATETIME NOT NULL
);
CREATE INDEX "citizen_sessions_account_id_idx" ON "citizen_sessions"("account_id");
CREATE INDEX "citizen_sessions_expires_at_idx" ON "citizen_sessions"("expires_at");
