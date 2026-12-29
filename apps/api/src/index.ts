import express from "express";
import { PrismaClient } from "@prisma/client";
import { adminRouter } from "./modules/admin/index.ts";
import { citizenRouter } from "./modules/citizens/index.ts";
import { householdRouter } from "./modules/households/index.ts";
import { residentRouter } from "./modules/residents/index.ts";
import { staffRouter } from "./modules/staff/index.ts";
import { wardAuthRouter } from "./modules/ward-auth/index.ts";
import { wardRouter } from "./modules/wards/index.ts";

const app = express();
const db = new PrismaClient();
const port = Number(process.env.PORT ?? 3000);

app.use("/api/admin", adminRouter(db));
app.use("/api/citizen", citizenRouter(db));
app.use("/api/wards", wardRouter(db));
app.use("/api/households", householdRouter(db));
app.use("/api/residents", residentRouter(db));
app.use("/api/staff", staffRouter(db));
app.use("/api/ward-member", wardAuthRouter(db));

app.get("/health", async (_req, res) => {
  try {
    await db.$queryRaw`SELECT 1`;
    res.json({ status: "ok" });
  } catch {
    res.status(503).json({ status: "unavailable" });
  }
});

await db.$connect();
app.listen(port, () => console.log(`API listening on port ${port}`));
