import express, { type ErrorRequestHandler } from "express";
import { Prisma, type PrismaClient } from "@prisma/client";

export type { Ward } from "@prisma/client";

export function wardRouter(db: PrismaClient) {
  const router = express.Router();

  router.get("/", async (_req, res) => {
    const wards = await db.ward.findMany({
      select: { id: true, wardNumber: true, name: true, isActive: true },
      orderBy: { wardNumber: "asc" },
    });
    res.json({ data: wards });
  });

  router.get("/:id", async (req, res) => {
    const id = req.params.id.toLowerCase();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        details: { id: "Expected a valid ward UUID." },
      });
    }

    const ward = await db.ward.findUnique({ where: { id } });
    if (!ward) {
      return res.status(404).json({ error: "NOT_FOUND", message: "Ward not found." });
    }
    res.json({ data: ward });
  });

  router.post("/", express.json(), async (req, res) => {
    const { wardNumber, name, description } = req.body ?? {};
    const details: Record<string, string> = {};
    if (!Number.isInteger(wardNumber) || wardNumber < 1 || wardNumber > 2147483647) {
      details.wardNumber = "Expected a positive 32-bit integer.";
    }
    if (typeof name !== "string" || !name.trim()) {
      details.name = "Ward name is required.";
    }
    if (description != null && typeof description !== "string") {
      details.description = "Expected a string.";
    }
    if (Object.keys(details).length) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details });
    }

    const ward = await db.ward.create({
      data: { wardNumber, name: name.trim(), description: description?.trim() },
    });
    res.status(201).json({ data: ward });
  });

  const handleError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return res.status(409).json({ error: "DUPLICATE_WARD_NUMBER" });
    }
    if (err.type === "entity.parse.failed") {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: { body: "Invalid JSON." } });
    }
    res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
  };
  router.use(handleError);
  return router;
}
