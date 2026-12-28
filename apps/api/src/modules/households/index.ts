import { createHash } from "node:crypto";
import express, { type ErrorRequestHandler } from "express";
import { Prisma, type PrismaClient } from "@prisma/client";

export type { Household } from "@prisma/client";

export function householdRouter(db: PrismaClient) {
  const router = express.Router();

  router.get("/", async (req, res) => {
    const access = JSON.parse(process.env.HOUSEHOLD_READ_ACCESS || "{}");
    const token = req.get("Authorization")?.match(/^Bearer +([^\s]+)$/i)?.[1];
    const digest = token && createHash("sha256").update(token).digest("hex");
    if (!digest || !Object.hasOwn(access, digest)) {
      return res.set("WWW-Authenticate", "Bearer").status(401).json({ error: "UNAUTHORIZED" });
    }

    const wardIds: unknown = access[digest];
    if (!Array.isArray(wardIds) || !wardIds.length || !wardIds.every(id => typeof id === "string")) {
      return res.status(403).json({ error: "FORBIDDEN" });
    }

    const households = await db.household.findMany({
      where: { wardId: { in: wardIds } },
      select: {
        id: true,
        householdNumber: true,
        ward: { select: { id: true, wardNumber: true, name: true } },
        isActive: true,
      },
    });
    res.set("Cache-Control", "no-store").json({ data: households });
  });

  router.post("/", express.json(), async (req, res) => {
    const details: Record<string, string> = {};
    for (const field of ["householdNumber", "headName", "address", "wardId"]) {
      const value = req.body?.[field];
      if (typeof value !== "string" || !value.trim()) {
        details[field] = "A non-empty string is required.";
      }
    }
    if (Object.keys(details).length) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details });
    }

    const { householdNumber, headName, address, wardId } = req.body;
    const id = wardId.trim().toLowerCase();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        details: { wardId: "Expected a valid ward UUID." },
      });
    }

    const household = await db.household.create({
      data: {
        householdNumber: householdNumber.trim(),
        headName: headName.trim(),
        address: address.trim(),
        ward: { connect: { id } },
      },
    });
    res.status(201).json({ data: household });
  });

  const handleError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === "P2025" || err.code === "P2003") {
        return res.status(404).json({ error: "NOT_FOUND", message: "Ward not found." });
      }
      if (err.code === "P2002") {
        return res.status(409).json({ error: "DUPLICATE_HOUSEHOLD_NUMBER" });
      }
    }
    if (err.type === "entity.parse.failed") {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: { body: "Invalid JSON." } });
    }
    res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
  };
  router.use(handleError);
  return router;
}
