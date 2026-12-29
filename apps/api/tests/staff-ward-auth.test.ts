import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { readFileSync, unlinkSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import express from "express";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/modules/admin/credentials.ts";
import { staffRouter } from "../src/modules/staff/index.ts";
import { wardAuthRouter } from "../src/modules/ward-auth/index.ts";

const secret = () => randomBytes(32).toString("base64url");

test("staff and ward member authentication, session handling, and cross-role boundaries", async (t) => {
  const file = `staff-ward-test-${randomUUID()}.db`;
  process.env.DATABASE_URL = "file:./" + file;
  const sql = new DatabaseSync("prisma/" + file);
  sql.exec(readFileSync("prisma/migrations/20261229000000_staff_ward_auth/migration.sql", "utf8"));
  sql.close();

  const db = new PrismaClient();
  const app = express();
  app.use("/api/staff", staffRouter(db));
  app.use("/api/ward-member", wardAuthRouter(db));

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

  const staffPassword = secret();
  const wardPassword = secret();
  await db.staffAccount.create({
    data: { username: "staff.one", passwordHash: await hashPassword(staffPassword), fullName: "Staff One" },
  });
  await db.wardMemberAccount.create({
    data: { username: "ward.one", passwordHash: await hashPassword(wardPassword), fullName: "Ward One", wardNumber: 1 },
  });

  await t.test("staff login, /me, cross-role rejection, and logout", async () => {
    const bad = await fetch(url + "/api/staff/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "staff.one", password: "wrong" }),
    });
    assert.equal(bad.status, 401);

    const ok = await fetch(url + "/api/staff/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "staff.one", password: staffPassword }),
    });
    assert.equal(ok.status, 200);
    const { data } = await ok.json() as { data: { token: string } };

    const me = await fetch(url + "/api/staff/me", { headers: { Authorization: `Bearer ${data.token}` } });
    assert.equal(me.status, 200);

    const crossRole = await fetch(url + "/api/ward-member/me", { headers: { Authorization: `Bearer ${data.token}` } });
    assert.equal(crossRole.status, 401);

    const logout = await fetch(url + "/api/staff/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${data.token}` },
    });
    assert.equal(logout.status, 204);

    const afterLogout = await fetch(url + "/api/staff/me", { headers: { Authorization: `Bearer ${data.token}` } });
    assert.equal(afterLogout.status, 401);
  });

  await t.test("ward member login, /me, cross-role rejection, and logout", async () => {
    const ok = await fetch(url + "/api/ward-member/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "ward.one", password: wardPassword }),
    });
    assert.equal(ok.status, 200);
    const { data } = await ok.json() as { data: { token: string } };

    const me = await fetch(url + "/api/ward-member/me", { headers: { Authorization: `Bearer ${data.token}` } });
    assert.equal(me.status, 200);

    const crossRole = await fetch(url + "/api/staff/me", { headers: { Authorization: `Bearer ${data.token}` } });
    assert.equal(crossRole.status, 401);

    const logout = await fetch(url + "/api/ward-member/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${data.token}` },
    });
    assert.equal(logout.status, 204);

    const afterLogout = await fetch(url + "/api/ward-member/me", { headers: { Authorization: `Bearer ${data.token}` } });
    assert.equal(afterLogout.status, 401);
  });
});
