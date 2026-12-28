import express, { type ErrorRequestHandler } from "express";
import { filterByWard, householdReadAccess, requireAccess, requireOwnership, notFound, uuid } from "./access.ts";
import { Prisma, type PrismaClient } from "@prisma/client";

export type { Household } from "@prisma/client";

export function householdRouter(db: PrismaClient) {
  const router = express.Router();

  router.get("/", requireAccess, filterByWard, async (req, res) => {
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

  router.get("/statistics", requireAccess, filterByWard, async (_req, res) => {
    const scope = { in: res.locals.wardIds };
    const [wards, activeHouseholds] = await db.$transaction([
      db.ward.findMany({
        where: { id: scope },
        select: { id: true, _count: { select: { households: true } } },
        orderBy: { wardNumber: "asc" },
      }),
      db.household.count({ where: { wardId: scope, isActive: true } }),
    ]);

    const byWard = wards.map(({ id, _count }) => ({ wardId: id, count: _count.households }));
    const totalHouseholds = byWard.reduce((total, ward) => total + ward.count, 0);
    res.json({
      data: {
        totalHouseholds,
        activeHouseholds,
        inactiveHouseholds: totalHouseholds - activeHouseholds,
        byWard,
      },
    });
  });

  router.get("/:id", householdReadAccess(db), requireOwnership, async (_req, res) => {
    const household = await db.household.findUnique({
      where: { id: res.locals.householdId, wardId: { in: res.locals.wardIds } },
      include: { ward: { select: { id: true, wardNumber: true, name: true } } },
    });
    if (!household) return res.status(404).json(notFound);
    res.json({ data: household });
  });

  const memberFields = { id: true, fullName: true, relationshipToHead: true, isActive: true } as const;

  router.get("/:id/members", householdReadAccess(db), requireOwnership, async (_req, res) => {
    const household = await db.household.findUnique({
      where: { id: res.locals.householdId, wardId: { in: res.locals.wardIds } },
      select: { residents: { select: memberFields } },
    });
    if (!household) return res.status(404).json(notFound);
    res.json({ data: household.residents });
  });

  router.patch("/:id/members/:residentId", requireAccess, requireOwnership, express.json(), async (req, res) => {
    const id = typeof req.params.residentId === "string" ? req.params.residentId.toLowerCase() : "";
    const relationship = req.body?.relationshipToHead;
    const details: Record<string, string> = {};
    if (!uuid.test(id)) details.residentId = "Expected a valid resident UUID.";
    if (typeof relationship !== "string" || !relationship.trim() || Object.keys(req.body).length !== 1) {
      details.relationshipToHead = "Provide only relationshipToHead as a non-empty string.";
    }
    if (Object.keys(details).length) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details });
    }

    const member = await db.resident.update({
      where: {
        id,
        householdId: res.locals.householdId,
        household: { wardId: { in: res.locals.wardIds } },
      },
      data: { relationshipToHead: relationship.trim() },
      select: memberFields,
    });
    res.json({ data: member });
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
        if (err.meta?.modelName === "Resident") {
          return res.status(404).json({ error: "NOT_FOUND", message: "Household member not found." });
        }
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
