import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { readFileSync, readdirSync, unlinkSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import express from "express";
import { PrismaClient } from "@prisma/client";
import { adminRouter } from "../src/modules/admin/index.ts";
import { hashPassword } from "../src/modules/admin/credentials.ts";
import { citizenRouter } from "../src/modules/citizens/index.ts";
import { digest } from "../src/modules/citizens/session.ts";
import { householdRouter } from "../src/modules/households/index.ts";

const secret = () => randomBytes(32).toString("hex");

test("verified citizen accounts", async t => {
  const file = "citizen-test-" + randomUUID() + ".db";
  process.env.DATABASE_URL = "file:./" + file;
  const sql = new DatabaseSync("prisma/" + file);
  for (const name of readdirSync("prisma/migrations").sort()) {
    if (/^\d/.test(name)) sql.exec(readFileSync(`prisma/migrations/${name}/migration.sql`, "utf8"));
  }
  sql.close();
  const db = new PrismaClient();
  const app = express();
  app.use("/api/admin", adminRouter(db));
  app.use("/api/citizen", citizenRouter(db));
  app.use("/api/households", householdRouter(db));
  const server = app.listen(0, "127.0.0.1");
  t.after(async () => {
    server.close();
    await db.$disconnect();
    unlinkSync("prisma/" + file);
  });
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address !== "string");
  const base = "http://127.0.0.1:" + address.port + "/api/";
  async function request(path: string, status: number, token?: string, body?: object) {
    const response = await fetch(base + path, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", "X-Role": "SUPER_ADMIN",
        ...(token && { Authorization: "Bearer " + token }) },
      body: JSON.stringify(body),
    });
    assert.equal(response.status, status, path);
    if (status !== 204) return (await response.json()).data;
  }

  const adminPassword = secret();
  const admin = await db.administrator.create({
    data: { username: "operator", passwordHash: await hashPassword(adminPassword) },
  });
  const { token: adminToken } = await request("admin/login", 200, undefined,
    { username: admin.username, password: adminPassword });
  const ward = await db.ward.create({ data: { name: "North", wardNumber: 1 } });
  const createHome = (householdNumber: string) => db.household.create({
    data: { householdNumber, wardId: ward.id, headName: "Test", address: "Road" },
  });
  const home = await createHome("1");
  const other = await createHome("2");
  const resident = await db.resident.create({ data: {
    householdId: home.id, fullName: "Test", dateOfBirth: new Date("1990-01-01"),
    gender: "Female", relationshipToHead: "Self",
  } });
  const credentials = { username: "citizen", password: secret() };
  const input = { ...credentials, residentId: resident.id, role: "SUPER_ADMIN", householdId: other.id };
  const login = (status = 200) => request("citizen/login", status, undefined, credentials);
  const legacy = secret();
  process.env.HOUSEHOLD_READ_ACCESS = JSON.stringify({ [digest(legacy)]: [ward.id] });
  process.env.HOUSEHOLD_OWNERSHIP = JSON.stringify({ [digest(legacy)]: [home.id] });

  await t.test("only an administrator can attest an existing resident once", async () => {
    await request("admin/citizens", 401, undefined, input);
    await request("admin/citizens", 401, legacy, input);
    await request("admin/citizens", 404, adminToken, { ...input, residentId: randomUUID() });
    await request("admin/citizens", 400, adminToken, { ...input, password: "" });
    const created = await request("admin/citizens", 201, adminToken, input);
    assert(!("passwordHash" in created));
    assert.equal(created.residentId, resident.id);
    const stored = await db.citizenAccount.findFirstOrThrow();
    assert.match(stored.passwordHash, /^\$argon2id\$/);
    assert.equal(stored.verifiedById, admin.id);
    await request("admin/citizens", 409, adminToken, { ...input, username: "someone" });
  });

  await t.test("citizen identity is isolated and follows household reassignment", async () => {
    await request("citizen/login", 401, undefined, { ...credentials, password: secret() });
    await request("citizen/me", 401, adminToken);
    await request("citizen/me", 401, legacy);
    const { token } = await login();
    await request("admin/citizens", 401, token, input);
    const profile = await request("citizen/me", 200, token);
    assert.equal(profile.role, "VILLAGER");
    assert.equal(profile.householdId, home.id);
    await request("households", 401, token);
    await request("households/" + home.id, 200, legacy);
    await request("households/" + home.id, 200, token);
    await request("households/" + other.id, 404, token);
    await db.resident.update({ where: { id: resident.id }, data: { householdId: other.id } });
    await request("households/" + home.id + "/members", 404, token);
    await request("households/" + other.id + "/members", 200, token);
    await request("citizen/logout", 204, token, {});
    await request("citizen/me", 401, token);
    await request("households/" + other.id, 401, token);
  });

  await t.test("expired, disabled and unverified credentials fail closed", async () => {
    const { token } = await login();
    await db.citizenSession.update({ where: { tokenHash: digest(token) }, data: { expiresAt: new Date(0) } });
    await request("citizen/me", 401, token);
    const live = await login();
    await db.resident.update({ where: { id: resident.id }, data: { isActive: false } });
    await login(401);
    await request("citizen/me", 401, live.token);
    await db.resident.update({ where: { id: resident.id }, data: { isActive: true } });
    for (const data of [{ isActive: false }, { isActive: true, verifiedAt: null }]) {
      await db.citizenAccount.update({ where: { residentId: resident.id }, data });
      await login(401);
      await request("citizen/me", 401, live.token);
      await request("households/" + other.id, 401, live.token);
    }
  });
});
