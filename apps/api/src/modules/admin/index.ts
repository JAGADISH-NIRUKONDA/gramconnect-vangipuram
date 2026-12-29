import { createHash, randomBytes } from "node:crypto";
import express, { type ErrorRequestHandler, type RequestHandler } from "express";
import { verify } from "argon2";
import { rateLimit } from "express-rate-limit";
import type { PrismaClient } from "@prisma/client";
import { requireRoles, USER_ROLES, type AuthenticatedRequest } from "../../middleware/rbac.middleware.ts";
import { sendError, sendSuccess } from "../../utils/api-response.ts";
import { hashPassword, normalizeUsername } from "./credentials.ts";
import { provisionCitizen } from "../citizens/index.ts";

const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const lifetime = 60 * 60 * 1000;

export function authenticateAdmin(db: PrismaClient): RequestHandler {
  return async (req: AuthenticatedRequest, res, next) => {
    const token = req.get("Authorization")?.match(/^Bearer +(adm_[A-Za-z0-9_-]{43})$/i)?.[1];
    const session = token && await db.adminSession.findUnique({
      where: { tokenHash: digest(token), expiresAt: { gt: new Date() } },
      select: { tokenHash: true, admin: { select: { id: true, role: true, isActive: true } } },
    });
    if (!session || !session.admin.isActive || session.admin.role !== USER_ROLES.SUPER_ADMIN) {
      res.set("WWW-Authenticate", "Bearer");
      return sendError(res, 401, "Invalid or expired administrator session");
    }
    req.user = { id: session.admin.id, role: session.admin.role };
    res.locals.tokenHash = session.tokenHash;
    next();
  };
}

export function adminRouter(db: PrismaClient) {
  const router = express.Router();
  const loginLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    handler: (_req, res) => sendError(res, 429, "Too many login attempts"),
  });
  let dummyHash: Promise<string> | undefined;
  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  router.post("/login", loginLimit, express.json({ limit: "4kb" }), async (req, res) => {
    const username = normalizeUsername(req.body?.username);
    const password = req.body?.password;
    if (!username || typeof password !== "string" || !password || password.length > 256) {
      return sendError(res, 400, "Supply a username and password");
    }
    const admin = await db.administrator.findUnique({ where: { username } });
    // Perform a password check even when the username is unknown.
    dummyHash ??= hashPassword(randomBytes(32).toString("hex"));
    const valid = await verify(admin?.passwordHash ?? await dummyHash, password);
    if (!valid || !admin?.isActive || admin.role !== USER_ROLES.SUPER_ADMIN) {
      return sendError(res, 401, "Invalid credentials");
    }
    const token = "adm_" + randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + lifetime);
    await db.$transaction([
      db.adminSession.deleteMany({ where: { expiresAt: { lte: new Date() } } }),
      db.adminSession.create({ data: { tokenHash: digest(token), adminId: admin.id, expiresAt } }),
    ]);
    return sendSuccess(res, 200, "Signed in", { token, expiresAt });
  });

const formatRoleDisplayName = (role: string) =>
  role
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

  router.use(authenticateAdmin(db), requireRoles(USER_ROLES.SUPER_ADMIN));
  router.get("/citizens", async (req, res) => {
    const rawPage = req.query.page;
    const rawLimit = req.query.limit;
    const page = rawPage === undefined ? 1 : Number(rawPage);
    const limit = rawLimit === undefined ? 20 : Number(rawLimit);
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
      return sendError(res, 400, "Invalid pagination parameters");
    }
    const rawSearch = req.query.search;
    if (rawSearch !== undefined && typeof rawSearch !== "string") {
      return sendError(res, 400, "Invalid search parameter");
    }
    const search = typeof rawSearch === "string" ? rawSearch.trim() : "";
    if (search.length > 100) {
      return sendError(res, 400, "Invalid search parameter");
    }
    const rawStatus = req.query.status;
    if (rawStatus !== undefined && typeof rawStatus !== "string") {
      return sendError(res, 400, "Invalid status parameter");
    }
    const normalizedStatus = typeof rawStatus === "string" ? rawStatus.trim().toLowerCase() : undefined;
    if (normalizedStatus !== undefined && normalizedStatus !== "active" && normalizedStatus !== "inactive") {
      return sendError(res, 400, "Invalid status parameter");
    }
    const rawVerificationStatus = req.query.verificationStatus;
    if (rawVerificationStatus !== undefined && typeof rawVerificationStatus !== "string") {
      return sendError(res, 400, "Invalid verificationStatus parameter");
    }
    const normalizedVerification =
      typeof rawVerificationStatus === "string" ? rawVerificationStatus.trim().toLowerCase() : undefined;
    if (
      normalizedVerification !== undefined &&
      normalizedVerification !== "verified" &&
      normalizedVerification !== "pending"
    ) {
      return sendError(res, 400, "Invalid verificationStatus parameter");
    }
    const rawSortBy = req.query.sortBy;
    if (rawSortBy !== undefined && typeof rawSortBy !== "string") {
      return sendError(res, 400, "Invalid sortBy parameter");
    }
    const sortBy = rawSortBy === undefined ? "createdAt" : rawSortBy.trim();
    if (sortBy !== "createdAt" && sortBy !== "username") {
      return sendError(res, 400, "Invalid sortBy parameter");
    }
    const rawSortOrder = req.query.sortOrder;
    if (rawSortOrder !== undefined && typeof rawSortOrder !== "string") {
      return sendError(res, 400, "Invalid sortOrder parameter");
    }
    const sortOrder = rawSortOrder === undefined ? "desc" : rawSortOrder.trim().toLowerCase();
    if (sortOrder !== "asc" && sortOrder !== "desc") {
      return sendError(res, 400, "Invalid sortOrder parameter");
    }
    const where = {
      ...(normalizedStatus !== undefined ? { isActive: normalizedStatus === "active" } : {}),
      ...(normalizedVerification !== undefined
        ? { verifiedAt: normalizedVerification === "verified" ? { not: null } : null }
        : {}),
      ...(search
        ? {
            OR: [
              { username: { contains: search } },
              { resident: { fullName: { contains: search } } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      db.citizenAccount.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        select: {
          id: true,
          username: true,
          isActive: true,
          verifiedAt: true,
          createdAt: true,
          resident: { select: { fullName: true, householdId: true } },
        },
      }),
      db.citizenAccount.count({ where }),
    ]);
    sendSuccess(res, 200, "Citizen accounts", {
      items,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  });
  router.post("/citizens", express.json({ limit: "4kb" }), provisionCitizen(db));
  router.get("/citizens/:id", async (req, res) => {
    const id = req.params.id;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      return sendError(res, 400, "Invalid citizen account ID");
    }
    const account = await db.citizenAccount.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        isActive: true,
        verifiedAt: true,
        createdAt: true,
        updatedAt: true,
        resident: {
          select: {
            id: true,
            fullName: true,
            dateOfBirth: true,
            gender: true,
            householdId: true,
            relationshipToHead: true,
          },
        },
      },
    });
    if (!account) {
      return sendError(res, 404, "Citizen account not found");
    }
    sendSuccess(res, 200, "Citizen account", account);
  });
  router.patch("/citizens/:id/deactivate", async (req, res) => {
    const id = req.params.id;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      return sendError(res, 400, "Invalid citizen account ID");
    }
    const existing = await db.citizenAccount.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      return sendError(res, 404, "Citizen account not found");
    }
    const [updated] = await db.$transaction([
      db.citizenAccount.update({
        where: { id },
        data: { isActive: false },
        select: { id: true, isActive: true },
      }),
      db.citizenSession.deleteMany({ where: { accountId: id } }),
    ]);
    sendSuccess(res, 200, "Citizen account deactivated", updated);
  });
  router.patch("/citizens/:id/activate", async (req, res) => {
    const id = req.params.id;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      return sendError(res, 400, "Invalid citizen account ID");
    }
    const existing = await db.citizenAccount.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      return sendError(res, 404, "Citizen account not found");
    }
    const updated = await db.citizenAccount.update({
      where: { id },
      data: { isActive: true },
      select: { id: true, isActive: true },
    });
    sendSuccess(res, 200, "Citizen account activated", updated);
  });
  router.get("/me", (req: AuthenticatedRequest, res) => {
    sendSuccess(res, 200, "Administrator profile", req.user);
  });
  router.get("/stats", async (_req, res) => {
    const [
      totalCitizens,
      activeCitizens,
      verifiedCitizens,
      totalHouseholds,
      totalWards,
      totalResidents,
    ] = await Promise.all([
      db.citizenAccount.count(),
      db.citizenAccount.count({ where: { isActive: true } }),
      db.citizenAccount.count({ where: { verifiedAt: { not: null } } }),
      db.household.count(),
      db.ward.count(),
      db.resident.count(),
    ]);
    sendSuccess(res, 200, "Administrator statistics", {
      totalCitizens,
      activeCitizens,
      inactiveCitizens: totalCitizens - activeCitizens,
      verifiedCitizens,
      pendingCitizens: totalCitizens - verifiedCitizens,
      totalHouseholds,
      totalWards,
      totalResidents,
    });
  });
  router.get("/roles", (_req, res) => {
    const roles = Object.values(USER_ROLES).map((key) => ({
      key,
      displayName: formatRoleDisplayName(key),
    }));
    sendSuccess(res, 200, "Role catalog", roles);
  });
  router.get("/sessions", async (req: AuthenticatedRequest, res) => {
    const now = new Date();
    const rows = await db.adminSession.findMany({
      where: { adminId: req.user!.id },
      select: { createdAt: true, expiresAt: true },
      orderBy: { createdAt: "desc" },
    });
    const sessions = rows.map((session) => ({
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
      status: session.expiresAt > now ? "active" : "expired",
    }));
    sendSuccess(res, 200, "Administrator sessions", sessions);
  });
  router.post("/logout", async (_req, res) => {
    await db.adminSession.deleteMany({ where: { tokenHash: res.locals.tokenHash } });
    res.sendStatus(204);
  });

  const handleError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err.type === "entity.parse.failed" || err.type === "entity.too.large") {
      return sendError(res, 400, "Invalid login request");
    }
    sendError(res, 500, "Administrator request failed");
  };
  router.use(handleError);
  return router;
}
