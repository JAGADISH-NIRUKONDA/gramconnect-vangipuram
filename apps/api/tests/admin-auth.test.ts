import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { readFileSync, unlinkSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import express from "express";
import { PrismaClient } from "@prisma/client";
import { adminRouter } from "../src/modules/admin/index.ts";
import { requireAccess } from "../src/modules/households/access.ts";
import { requireRoles, USER_ROLES } from "../src/middleware/rbac.middleware.ts";

const secret = () => randomBytes(32).toString("base64url");
const digest = (value: string) => createHash("sha256").update(value).digest("hex");

test("administrator bootstrap, login and session boundaries", async t => {
  const file = `admin-test-${randomUUID()}.db`;
  process.env.DATABASE_URL = "file:./" + file;
  const sql = new DatabaseSync("prisma/" + file);
  sql.exec(readFileSync("prisma/migrations/20261228030000_admin_auth/migration.sql", "utf8"));
  sql.close();
  const db = new PrismaClient();
  const app = express();
  app.use("/api/admin", adminRouter(db));
  app.get("/households", requireAccess, (_req, res) => res.sendStatus(204));
  app.get("/role", (req, _res, next) => {
    Object.assign(req, { user: { id: randomUUID(), role: USER_ROLES.VILLAGER } });
    next();
  }, requireRoles(USER_ROLES.SUPER_ADMIN), (_req, res) => res.sendStatus(204));
  const server = app.listen(0, "127.0.0.1");
  t.after(async () => {
    server.close();
    await db.$disconnect();
    unlinkSync("prisma/" + file);
  });
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address !== "string");
  const url = "http://127.0.0.1:" + address.port;
  const password = secret();
  async function bootstrap(username: string) {
    const child = spawn(process.execPath, ["--experimental-strip-types", "scripts/bootstrap-admin.ts", username]);
    let output = "";
    child.stdout.on("data", data => output += data);
    child.stderr.on("data", data => output += data);
    child.stdin.end(password + "\n");
    const [code] = await once(child, "close");
    assert(!output.includes(password));
    return code;
  }
  const results = await Promise.all([bootstrap("first"), bootstrap("second")]);
  assert.deepEqual(results.sort(), [0, 1]);
  assert.equal(await bootstrap("another"), 1);
  assert.equal(await db.administrator.count(), 1);
  const admin = await db.administrator.findFirstOrThrow();
  assert.match(admin.passwordHash, /^\$argon2id\$/);

  const login = (value: string, username = admin.username) => fetch(url + "/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password: value }),
  });
  const request = (token: string, path = "/api/admin/me", method = "GET") =>
    fetch(url + path, { method, headers: { Authorization: "Bearer " + token, "X-Role": "SUPER_ADMIN" } });
  const signIn = async () => {
    const response = await login(password);
    assert.equal(response.status, 200);
    const { data } = await response.json();
    assert(Date.parse(data.expiresAt) > Date.now());
    return data.token as string;
  };

  await t.test("rejects invalid credentials and non-admin identities", async () => {
    assert.equal((await login(secret())).status, 401);
    assert.equal((await login(password, "missing")).status, 401);
    assert.equal((await fetch(url + "/api/admin/me")).status, 401);
    assert.equal((await fetch(url + "/role")).status, 403);
    const household = "adm_" + secret();
    process.env.HOUSEHOLD_READ_ACCESS = JSON.stringify({ [digest(household)]: [randomUUID()] });
    assert.equal((await request(household, "/households")).status, 204);
    assert.equal((await request(household)).status, 401);
  });

  await t.test("stores only token digests and revokes the current session", async () => {
    const token = await signIn();
    const session = await db.adminSession.findFirstOrThrow();
    assert.equal(session.tokenHash, digest(token));
    const profile = await request(token);
    assert.equal(profile.status, 200);
    assert.deepEqual((await profile.json()).data, { id: admin.id, role: "SUPER_ADMIN" });
    assert.equal((await request(token, "/api/admin/bootstrap", "POST")).status, 404);
    assert.equal((await request(token, "/api/admin/logout", "POST")).status, 204);
    assert.equal((await request(token)).status, 401);
  });

  await t.test("returns role catalog for authenticated super admin", async () => {
    assert.equal((await fetch(url + "/api/admin/roles")).status, 401);
    const token = await signIn();
    const res = await request(token, "/api/admin/roles");
    assert.equal(res.status, 200);
    const raw = await res.text();
    assert.ok(!raw.includes("passwordHash") && !raw.includes("tokenHash") && !raw.includes(token) && !raw.includes(password));
    const body = JSON.parse(raw) as { success: boolean; data: Array<{ key: string; displayName: string }> };
    assert.equal(body.success, true);
    assert.equal(body.data.length, 6);
    assert.deepEqual(
      body.data.map((r) => r.key),
      Object.values(USER_ROLES),
    );
    assert.ok(body.data.every((r) => typeof r.displayName === "string" && r.displayName.length > 0));
  });

  await t.test("returns session overview for authenticated super admin", async () => {
    assert.equal((await fetch(url + "/api/admin/sessions")).status, 401);
    const token = await signIn();
    const res = await request(token, "/api/admin/sessions");
    assert.equal(res.status, 200);
    const raw = await res.text();
    assert.ok(!raw.includes("tokenHash") && !raw.includes(digest(token)) && !raw.includes(token));
    const body = JSON.parse(raw) as {
      success: boolean;
      data: Array<{ createdAt: string; expiresAt: string; status: string }>;
    };
    assert.equal(body.success, true);
    assert.ok(body.data.length >= 1);
    assert.ok(body.data.every((s) => s.createdAt && s.expiresAt && (s.status === "active" || s.status === "expired")));
  });

  await t.test("lists citizen accounts with pagination for authenticated super admin", async () => {
    assert.equal((await fetch(url + "/api/admin/citizens")).status, 401);
    const token = await signIn();
    assert.equal((await request(token, "/api/admin/citizens?page=0")).status, 400);
    assert.equal((await request(token, "/api/admin/citizens?limit=abc")).status, 400);
    const res = await request(token, "/api/admin/citizens?page=1&limit=10");
    assert.equal(res.status, 200);
    const raw = await res.text();
    assert.ok(!raw.includes("passwordHash") && !raw.includes("tokenHash"));
    const body = JSON.parse(raw) as {
      success: boolean;
      data: {
        items: unknown[];
        pagination: { total: number; page: number; limit: number; totalPages: number };
      };
    };
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data.items));
    assert.equal(body.data.pagination.page, 1);
    assert.equal(body.data.pagination.limit, 10);
    assert.equal(typeof body.data.pagination.total, "number");
    assert.equal(typeof body.data.pagination.totalPages, "number");
  });

  await t.test("deactivates citizen account and revokes sessions", async () => {
    const id = randomUUID();
    assert.equal((await fetch(url + `/api/admin/citizens/${id}/deactivate`, { method: "PATCH" })).status, 401);
    const token = await signIn();
    assert.equal((await request(token, "/api/admin/citizens/not-a-uuid/deactivate", "PATCH")).status, 400);
    assert.equal((await request(token, `/api/admin/citizens/${id}/deactivate`, "PATCH")).status, 404);

    const household = await db.household.create({ data: { wardNumber: 1, houseNumber: "1-1" } });
    const resident = await db.resident.create({ data: { householdId: household.id, fullName: "Test Resident" } });
    const account = await db.citizenAccount.create({
      data: {
        residentId: resident.id,
        username: "test-deactivate",
        passwordHash: await hashPassword(secret()),
        isActive: true,
      },
    });
    await db.citizenSession.create({
      data: { tokenHash: digest(secret()), accountId: account.id, expiresAt: new Date(Date.now() + 60_000) },
    });

    const res = await request(token, `/api/admin/citizens/${account.id}/deactivate`, "PATCH");
    assert.equal(res.status, 200);
    const raw = await res.text();
    assert.ok(!raw.includes("passwordHash") && !raw.includes("tokenHash"));
    const body = JSON.parse(raw) as { success: boolean; data: { id: string; isActive: boolean } };
    assert.equal(body.success, true);
    assert.deepEqual(body.data, { id: account.id, isActive: false });
    assert.equal(await db.citizenSession.count({ where: { accountId: account.id } }), 0);
  });

  await t.test("activates citizen account for authenticated super admin", async () => {
    const id = randomUUID();
    assert.equal((await fetch(url + `/api/admin/citizens/${id}/activate`, { method: "PATCH" })).status, 401);
    const token = await signIn();
    assert.equal((await request(token, "/api/admin/citizens/not-a-uuid/activate", "PATCH")).status, 400);
    assert.equal((await request(token, `/api/admin/citizens/${id}/activate`, "PATCH")).status, 404);

    const household = await db.household.create({ data: { wardNumber: 1, houseNumber: "1-2" } });
    const resident = await db.resident.create({ data: { householdId: household.id, fullName: "Test Activate" } });
    const account = await db.citizenAccount.create({
      data: {
        residentId: resident.id,
        username: "test-activate",
        passwordHash: await hashPassword(secret()),
        isActive: false,
      },
    });

    const res = await request(token, `/api/admin/citizens/${account.id}/activate`, "PATCH");
    assert.equal(res.status, 200);
    const raw = await res.text();
    assert.ok(!raw.includes("passwordHash") && !raw.includes("tokenHash"));
    const body = JSON.parse(raw) as { success: boolean; data: { id: string; isActive: boolean } };
    assert.equal(body.success, true);
    assert.deepEqual(body.data, { id: account.id, isActive: true });
  });

  await t.test("searches citizen accounts by username and resident fullName", async () => {
    const token = await signIn();
    assert.equal((await request(token, `/api/admin/citizens?search=${"a".repeat(101)}`)).status, 400);

    const byUsername = await request(token, "/api/admin/citizens?search=test-activate&page=1&limit=5");
    assert.equal(byUsername.status, 200);
    const userBody = await byUsername.json() as {
      data: { items: Array<{ username: string }>; pagination: { total: number; page: number; limit: number } };
    };
    assert.equal(userBody.data.items.length, 1);
    assert.equal(userBody.data.items[0].username, "test-activate");
    assert.equal(userBody.data.pagination.total, 1);

    const byName = await request(token, "/api/admin/citizens?search=Test%20Activate");
    assert.equal(byName.status, 200);
    const nameBody = await byName.json() as { data: { items: Array<{ username: string }>; pagination: { total: number } } };
    assert.equal(nameBody.data.items.length, 1);
    assert.equal(nameBody.data.pagination.total, 1);

    const noMatch = await request(token, "/api/admin/citizens?search=nonexistent-citizen-xyz");
    assert.equal(noMatch.status, 200);
    const emptyBody = await noMatch.json() as { data: { items: unknown[]; pagination: { total: number; totalPages: number } } };
    assert.equal(emptyBody.data.items.length, 0);
    assert.equal(emptyBody.data.pagination.total, 0);
    assert.equal(emptyBody.data.pagination.totalPages, 0);
  });

  await t.test("filters citizen accounts by status and search", async () => {
    const token = await signIn();
    assert.equal((await request(token, "/api/admin/citizens?status=pending")).status, 400);

    const activeRes = await request(token, "/api/admin/citizens?status=ACTIVE&page=1&limit=10");
    assert.equal(activeRes.status, 200);
    const activeBody = await activeRes.json() as {
      data: { items: Array<{ isActive: boolean }>; pagination: { total: number; page: number; limit: number } };
    };
    assert.ok(activeBody.data.items.every((item) => item.isActive === true));

    const inactiveRes = await request(token, "/api/admin/citizens?status=inactive");
    assert.equal(inactiveRes.status, 200);
    const inactiveBody = await inactiveRes.json() as {
      data: { items: Array<{ isActive: boolean }>; pagination: { total: number } };
    };
    assert.ok(inactiveBody.data.items.every((item) => item.isActive === false));

    const combinedRes = await request(token, "/api/admin/citizens?status=active&search=test-activate&page=1&limit=5");
    assert.equal(combinedRes.status, 200);
    const combinedBody = await combinedRes.json() as {
      data: { items: Array<{ username: string; isActive: boolean }>; pagination: { total: number } };
    };
    assert.equal(combinedBody.data.items.length, 1);
    assert.equal(combinedBody.data.items[0].username, "test-activate");
    assert.equal(combinedBody.data.items[0].isActive, true);
    assert.equal(combinedBody.data.pagination.total, 1);
  });

  await t.test("filters citizen accounts by verificationStatus and combined filters", async () => {
    const token = await signIn();
    assert.equal((await request(token, "/api/admin/citizens?verificationStatus=unknown")).status, 400);
    assert.equal((await request(token, "/api/admin/citizens?verificationStatus=verified&verificationStatus=pending")).status, 400);

    const verifiedRes = await request(token, "/api/admin/citizens?verificationStatus=VERIFIED&page=1&limit=10");
    assert.equal(verifiedRes.status, 200);
    const verifiedBody = await verifiedRes.json() as {
      data: { items: Array<{ verifiedAt: string | null }>; pagination: { total: number; page: number; limit: number } };
    };
    assert.ok(verifiedBody.data.items.every((item) => item.verifiedAt !== null));

    const pendingRes = await request(token, "/api/admin/citizens?verificationStatus=pending&status=active&search=test-activate&page=1&limit=5");
    assert.equal(pendingRes.status, 200);
    const pendingBody = await pendingRes.json() as {
      data: { items: Array<{ username: string; verifiedAt: string | null }>; pagination: { total: number } };
    };
    assert.equal(pendingBody.data.items.length, 1);
    assert.equal(pendingBody.data.items[0].username, "test-activate");
    assert.equal(pendingBody.data.items[0].verifiedAt, null);
    assert.equal(pendingBody.data.pagination.total, 1);
  });

  await t.test("sorts citizen accounts by sortBy and sortOrder", async () => {
    const token = await signIn();
    assert.equal((await request(token, "/api/admin/citizens?sortBy=email")).status, 400);
    assert.equal((await request(token, "/api/admin/citizens?sortOrder=random")).status, 400);
    assert.equal((await request(token, "/api/admin/citizens?sortBy=username&sortBy=createdAt")).status, 400);

    const ascRes = await request(token, "/api/admin/citizens?sortBy=username&sortOrder=asc&status=active");
    assert.equal(ascRes.status, 200);
    const ascBody = await ascRes.json() as { data: { items: Array<{ username: string }> } };
    const ascNames = ascBody.data.items.map((i) => i.username);
    assert.deepEqual(ascNames, [...ascNames].sort((a, b) => a.localeCompare(b)));

    const descRes = await request(token, "/api/admin/citizens?sortBy=createdAt&sortOrder=desc");
    assert.equal(descRes.status, 200);
  });

  await t.test("returns citizen account detail for authenticated super admin", async () => {
    const missingId = randomUUID();
    assert.equal((await fetch(url + `/api/admin/citizens/${missingId}`)).status, 401);
    const token = await signIn();
    assert.equal((await request(token, "/api/admin/citizens/not-a-uuid")).status, 400);
    assert.equal((await request(token, `/api/admin/citizens/${missingId}`)).status, 404);

    const account = await db.citizenAccount.findUniqueOrThrow({ where: { username: "test-activate" } });
    const res = await request(token, `/api/admin/citizens/${account.id}`);
    assert.equal(res.status, 200);
    const raw = await res.text();
    assert.ok(!raw.includes("passwordHash") && !raw.includes("tokenHash"));
    const body = JSON.parse(raw) as {
      success: boolean;
      data: { id: string; username: string; resident: { id: string; fullName: string; householdId: string } };
    };
    assert.equal(body.success, true);
    assert.equal(body.data.id, account.id);
    assert.equal(body.data.username, "test-activate");
    assert.ok(body.data.resident.id && body.data.resident.fullName && body.data.resident.householdId);
  });

  await t.test("rejects expired sessions and disabled administrators", async () => {
    const token = await signIn();
    await db.adminSession.update({ where: { tokenHash: digest(token) }, data: { expiresAt: new Date(0) } });
    assert.equal((await request(token)).status, 401);
    const live = await signIn();
    await db.administrator.update({ where: { id: admin.id }, data: { isActive: false } });
    assert.equal((await request(live)).status, 401);
    assert.equal((await login(password)).status, 401);
    assert.equal(await bootstrap("replacement"), 1);
  });
});
