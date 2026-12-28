import express, { type ErrorRequestHandler } from "express";
import { Prisma, type PrismaClient } from "@prisma/client";
import { filterByWard, requireAccess, requireOwnership, requireWardOrOwnership, notFound, uuid } from "../households/access.ts";

export type { Resident } from "@prisma/client";

export function residentRouter(db: PrismaClient) {
  const router = express.Router();

  const profile = {
    id: true,
    fullName: true,
    isActive: true,
    household: {
      select: {
        id: true,
        householdNumber: true,
        ward: { select: { id: true, wardNumber: true, name: true } },
      },
    },
  } as const;

  router.get("/", requireAccess, filterByWard, async (req, res) => {
    const { search, householdId, isActive } = req.query;
    const term = typeof search === "string" ? search.trim().toLowerCase() : "";
    const id = typeof householdId === "string" ? householdId.toLowerCase() : undefined;
    const details: Record<string, string> = {};
    if (search !== undefined && (!term || term.length > 100 || term.includes("\0"))) {
      details.search = "Provide one search term of 1 to 100 characters.";
    }
    if (householdId !== undefined && (!id || !uuid.test(id))) {
      details.householdId = "Expected a single valid household UUID.";
    }
    if (isActive !== undefined && isActive !== "true" && isActive !== "false") {
      details.isActive = "Expected true or false.";
    }
    if (Object.keys(details).length) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details });
    }

    const residents = await db.resident.findMany({
      where: {
        household: { wardId: { in: res.locals.wardIds } },
        householdId: id,
        isActive: isActive === undefined ? undefined : isActive === "true",
      },
      select: profile,
    });
    // SQLite LIKE only folds ASCII case, so match Unicode names after ward filtering.
    const data = term ? residents.filter(r => r.fullName.toLowerCase().includes(term)) : residents;
    res.json({ data });
  });

  router.get("/:id", requireWardOrOwnership, async (req, res) => {
    const id = typeof req.params.id === "string" ? req.params.id.toLowerCase() : "";
    if (!uuid.test(id)) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        details: { id: "Expected a valid resident UUID." },
      });
    }

    const resident = await db.resident.findUnique({
      where: {
        id,
        OR: [
          { householdId: { in: res.locals.ownedIds } },
          { household: { wardId: { in: res.locals.wardIds } } },
        ],
      },
      select: profile,
    });
    if (!resident) return res.status(404).json({ error: "NOT_FOUND", message: "Resident not found." });
    res.json({ data: resident });
  });

  router.post("/", requireAccess, express.json(), requireOwnership, async (req, res) => {
    const details: Record<string, string> = {};
    for (const field of ["fullName", "gender", "relationshipToHead"]) {
      const value = req.body[field];
      if (typeof value !== "string" || !value.trim()) {
        details[field] = "A non-empty string is required.";
      }
    }

    const { fullName, dateOfBirth, gender, relationshipToHead } = req.body;
    const birth = new Date(typeof dateOfBirth === "string" ? dateOfBirth : NaN);
    if (typeof dateOfBirth !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) ||
        !Number.isFinite(birth.getTime()) || birth.toISOString().slice(0, 10) !== dateOfBirth ||
        birth.getUTCFullYear() < 1 || birth.getTime() > Date.now()) {
      details.dateOfBirth = "Provide a valid YYYY-MM-DD date no later than today.";
    }
    if (Object.keys(details).length) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details });
    }

    const resident = await db.resident.create({
      data: {
        fullName: fullName.trim(),
        dateOfBirth: birth,
        gender: gender.trim(),
        relationshipToHead: relationshipToHead.trim(),
        household: { connect: { id: res.locals.householdId, wardId: { in: res.locals.wardIds } } },
      },
    });
    res.status(201).json({ data: resident });
  });

  const handleError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof Prisma.PrismaClientKnownRequestError &&
        (err.code === "P2025" || err.code === "P2003")) {
      return res.status(404).json(notFound);
    }
    if (err.type === "entity.parse.failed") {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: { body: "Invalid JSON." } });
    }
    res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
  };
  router.use(handleError);
  return router;
}
