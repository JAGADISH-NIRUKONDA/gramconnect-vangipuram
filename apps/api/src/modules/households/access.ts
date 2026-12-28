import { createHash } from "node:crypto";
import type { RequestHandler } from "express";
import type { PrismaClient } from "@prisma/client";
import { authenticateCitizen } from "../citizens/session.ts";

export const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const checkAccess = (allowOwnership: boolean): RequestHandler => (req, res, next) => {
  const grants = req.method === "PATCH" || req.method === "POST" ? process.env.HOUSEHOLD_WRITE_ACCESS : process.env.HOUSEHOLD_READ_ACCESS;
  const access = JSON.parse(grants || "{}");
  const token = req.get("Authorization")?.match(/^Bearer +([^\s]+)$/i)?.[1];
  const digest = token && createHash("sha256").update(token).digest("hex");
  const owners = allowOwnership ? JSON.parse(process.env.HOUSEHOLD_OWNERSHIP || "{}") : {};
  if (!digest || (!Object.hasOwn(access, digest) && !Object.hasOwn(owners, digest))) {
    return res.set("WWW-Authenticate", "Bearer").status(401).json({ error: "UNAUTHORIZED" });
  }

  const wardIds: unknown = access[digest] ?? [];
  const ownedIds: unknown = owners[digest] ?? [];
  if (!Array.isArray(wardIds) || !wardIds.every(id => typeof id === "string") ||
      !Array.isArray(ownedIds) || !ownedIds.every(id => typeof id === "string") ||
      (!wardIds.length && !ownedIds.length)) {
    return res.status(403).json({ error: "FORBIDDEN" });
  }

  res.locals.digest = digest;
  res.locals.wardIds = wardIds;
  res.locals.ownedIds = ownedIds;
  res.set("Cache-Control", "no-store");
  next();
};

export const requireAccess = checkAccess(false);
export const requireWardOrOwnership = checkAccess(true);

// Only individual household reads accept citizen sessions. Never grant a ward-wide scope.
export function householdReadAccess(db: PrismaClient): RequestHandler {
  const authenticate = authenticateCitizen(db);
  return (req, res, next) => {
    if (!/^Bearer +cit_/i.test(req.get("Authorization") ?? "")) return requireAccess(req, res, next);
    return authenticate(req, res, error => {
      if (error) return next(error);
      res.locals.wardIds = [res.locals.resident.household.wardId];
      next();
    });
  };
}

export const filterByWard: RequestHandler = (req, res, next) => {
  const { wardId } = req.query;
  if (wardId === undefined) return next();
  if (typeof wardId !== "string" || !uuid.test(wardId.toLowerCase())) {
    return res.status(400).json({
      error: "VALIDATION_ERROR",
      details: { wardId: "Expected a single valid ward UUID." },
    });
  }

  const id = wardId.toLowerCase();
  res.locals.wardIds = res.locals.wardIds.includes(id) ? [id] : [];
  next();
};

export const notFound = { error: "NOT_FOUND", message: "Household not found." };
export const requireOwnership: RequestHandler = (req, res, next) => {
  const field = req.method === "POST" ? "householdId" : "id";
  const value = field === "householdId" ? req.body?.householdId : req.params.id;
  const id = typeof value === "string" ? value.toLowerCase() : "";
  if (!uuid.test(id)) {
    return res.status(400).json({
      error: "VALIDATION_ERROR",
      details: { [field]: "Expected a valid household UUID." },
    });
  }

  const owners = JSON.parse(process.env.HOUSEHOLD_OWNERSHIP || "{}");
  const ownedIds: unknown = res.locals.resident ? [res.locals.resident.householdId] : owners[res.locals.digest];
  if (!Array.isArray(ownedIds) || !ownedIds.includes(id)) {
    return res.status(404).json(notFound);
  }

  res.locals.householdId = id;
  next();
};
