CREATE TABLE "staff_accounts" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "username" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'STAFF',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

CREATE UNIQUE INDEX "staff_accounts_username_key" ON "staff_accounts"("username");

CREATE TABLE "staff_sessions" (
    "token_hash" TEXT NOT NULL PRIMARY KEY,
    "account_id" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" DATETIME NOT NULL,
    CONSTRAINT "staff_sessions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "staff_accounts" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "staff_sessions_account_id_idx" ON "staff_sessions"("account_id");
CREATE INDEX "staff_sessions_expires_at_idx" ON "staff_sessions"("expires_at");

CREATE TABLE "ward_member_accounts" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "username" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "ward_number" INTEGER NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'WARD_MEMBER',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

CREATE UNIQUE INDEX "ward_member_accounts_username_key" ON "ward_member_accounts"("username");

CREATE TABLE "ward_member_sessions" (
    "token_hash" TEXT NOT NULL PRIMARY KEY,
    "account_id" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" DATETIME NOT NULL,
    CONSTRAINT "ward_member_sessions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "ward_member_accounts" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "ward_member_sessions_account_id_idx" ON "ward_member_sessions"("account_id");
CREATE INDEX "ward_member_sessions_expires_at_idx" ON "ward_member_sessions"("expires_at");
