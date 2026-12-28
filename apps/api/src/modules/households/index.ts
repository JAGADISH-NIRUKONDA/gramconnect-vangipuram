import { createHash } from "node:crypto";
import express, { type ErrorRequestHandler, type RequestHandler } from "express";
import { Prisma, type PrismaClient } from "@prisma/client";

export type { Household } from "@prisma/client";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function householdRouter(db: PrismaClient) {
  const router = express.Router();

  const requireAccess: RequestHandler = (req, res, next) => {
    const grants = req.method === "PATCH" ? process.env.HOUSEHOLD_WRITE_ACCESS : process.env.HOUSEHOLD_READ_ACCESS;
    const access = JSON.parse(grants || "{}");
    const token = req.get("Authorization")?.match(/^Bearer +([^\s]+)$/i)?.[1];
    const digest = token && createHash("sha256").update(token).digest("hex");
    if (!digest || !Object.hasOwn(access, digest)) {
      return res.set("WWW-Authenticate", "Bearer").status(401).json({ error: "UNAUTHORIZED" });
    }

    const wardIds: unknown = access[digest];
    if (!Array.isArray(wardIds) || !wardIds.length || !wardIds.every(id => typeof id === "string")) {
      return res.status(403).json({ error: "FORBIDDEN" });
    }

    res.locals.digest = digest;
    res.locals.wardIds = wardIds;
    res.set("Cache-Control", "no-store");
    next();
  };

  router.get("/", requireAccess, async (req, res) => {
    const { search } = req.query;
    const term = typeof search === "string" ? search.trim().toLowerCase() : "";
    if (search !== undefined && (!term || term.length > 100 || term.includes("\0"))) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        details: { search: "Provide one search term of 1 to 100 characters." },
      });
    }

    const households = await db.household.findMany({
      where: { wardId: { in: res.locals.wardIds } },
      select: {
        id: true,
        householdNumber: true,
        headName: Boolean(term),
        address: Boolean(term),
        ward: { select: { id: true, wardNumber: true, name: true } },
        isActive: true,
      },
    });
    if (!term) return res.json({ data: households });

    // SQLite LIKE only folds ASCII case. Match literal Unicode text within authorized wards.
    const data = households
      .filter(({ householdNumber, headName, address }) =>
        [householdNumber, headName, address].some(value => value.toLowerCase().includes(term))
      )
      .map(({ headName, address, ...summary }) => summary);
    res.json({ data });
  });

  const notFound = { error: "NOT_FOUND", message: "Household not found." };
  const requireOwnership: RequestHandler = (req, res, next) => {
    const id = typeof req.params.id === "string" ? req.params.id.toLowerCase() : "";
    if (!uuid.test(id)) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        details: { id: "Expected a valid household UUID." },
      });
    }

    const owners = JSON.parse(process.env.HOUSEHOLD_OWNERSHIP || "{}");
    const ownedIds: unknown = owners[res.locals.digest];
    if (!Array.isArray(ownedIds) || !ownedIds.includes(id)) {
      return res.status(404).json(notFound);
    }

    res.locals.householdId = id;
    next();
  };

  router.get("/:id", requireAccess, requireOwnership, async (_req, res) => {
    const household = await db.household.findUnique({
      where: { id: res.locals.householdId, wardId: { in: res.locals.wardIds } },
      include: { ward: { select: { id: true, wardNumber: true, name: true } } },
    });
    if (!household) return res.status(404).json(notFound);
    res.json({ data: household });
  });

  router.patch("/:id", requireAccess, requireOwnership, express.json(), async (req, res) => {
    const { headName, address, isActive } = req.body ?? {};
    const keys = Object.keys(req.body ?? {});
    const details: Record<string, string> = {};
    if (!keys.length || keys.some(key => !["headName", "address", "isActive"].includes(key))) {
      details.body = "Provide one or more of headName, address and isActive only.";
    }
    for (const field of ["headName", "address"]) {
      const value = req.body?.[field];
      if (value !== undefined && (typeof value !== "string" || !value.trim())) {
        details[field] = "A non-empty string is required.";
      }
    }
    if (isActive !== undefined && typeof isActive !== "boolean") {
      details.isActive = "Expected a boolean.";
    }
    if (Object.keys(details).length) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details });
    }

    const household = await db.household.update({
      where: { id: res.locals.householdId, wardId: { in: res.locals.wardIds } },
      data: { headName: headName?.trim(), address: address?.trim(), isActive },
    });
    res.json({ data: household });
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
    if (!uuid.test(id)) {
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

  const handleError: ErrorRequestHandler = (err, req, res, _next) => {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (req.method === "PATCH" && err.code === "P2025") {
        return res.status(404).json(notFound);
      }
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
