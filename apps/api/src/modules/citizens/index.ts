import { randomBytes } from "node:crypto";
import express, { type ErrorRequestHandler, type RequestHandler } from "express";
import { verify } from "argon2";
import { rateLimit } from "express-rate-limit";
import { Prisma, type PrismaClient } from "@prisma/client";
import { requireRoles, USER_ROLES, type AuthenticatedRequest } from "../../middleware/rbac.middleware.ts";
import { sendError, sendSuccess } from "../../utils/api-response.ts";
import { hashPassword, normalizeUsername } from "../admin/credentials.ts";
import { uuid } from "../households/access.ts";
import { authenticateCitizen, digest, eligible } from "./session.ts";

export function provisionCitizen(db: PrismaClient): RequestHandler {
  return async (req: AuthenticatedRequest, res, next) => {
    if (req.user?.role !== USER_ROLES.SUPER_ADMIN) return sendError(res, 403, "Administrator required");
    const username = normalizeUsername(req.body?.username);
    const { password, residentId } = req.body ?? {};
    if (!username || typeof residentId !== "string" || !uuid.test(residentId.toLowerCase()) ||
        typeof password !== "string" || password.trim().length < 15 || password.length > 256 ||
        /[\r\n\0]/.test(password)) {
      return sendError(res, 400, "Supply a valid resident ID, username and 15–256 character password");
    }
    try {
      const account = await db.citizenAccount.create({
        data: {
          username,
          passwordHash: await hashPassword(password),
          verifiedAt: new Date(),
          verifiedBy: { connect: { id: req.user.id, isActive: true, role: USER_ROLES.SUPER_ADMIN } },
          resident: { connect: { id: residentId.toLowerCase(), ...eligible.resident } },
        },
        select: { id: true, residentId: true, username: true, verifiedAt: true },
      });
      return sendSuccess(res, 201, "Citizen account created", account);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2002" || error.code === "P2014") {
          return sendError(res, 409, "Username or resident already registered");
        }
        if (error.code === "P2025") return sendError(res, 404, "Active resident or administrator not found");
      }
      next(error);
    }
  };
}

export function citizenRouter(db: PrismaClient) {
  const router = express.Router();
  const limit = rateLimit({
    windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true,
    handler: (_req, res) => sendError(res, 429, "Too many login attempts"),
  });
  let dummyHash: Promise<string> | undefined;
  router.post("/login", limit, express.json({ limit: "4kb" }), async (req, res) => {
    res.set("Cache-Control", "no-store");
    const username = normalizeUsername(req.body?.username);
    const password = req.body?.password;
    if (!username || typeof password !== "string" || !password || password.length > 256) {
      return sendError(res, 400, "Supply a username and password");
    }
    const account = await db.citizenAccount.findUnique({
      where: { username, ...eligible }, select: { id: true, passwordHash: true },
    });
    dummyHash ??= hashPassword(randomBytes(32).toString("hex"));
    const valid = await verify(account?.passwordHash ?? await dummyHash, password);
    if (!valid || !account) return sendError(res, 401, "Invalid credentials");

    const token = "cit_" + randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + 3600000);
    await db.$transaction([
      db.citizenSession.deleteMany({ where: { expiresAt: { lte: new Date() } } }),
      db.citizenSession.create({ data: { tokenHash: digest(token), accountId: account.id, expiresAt } }),
    ]);
    return sendSuccess(res, 200, "Signed in", { token, expiresAt });
  });

  router.use(authenticateCitizen(db), requireRoles(USER_ROLES.VILLAGER));
  router.get("/me", (req: AuthenticatedRequest, res) => {
    const { id, fullName, householdId } = res.locals.resident;
    sendSuccess(res, 200, "Citizen profile", { ...req.user, residentId: id, fullName, householdId });
  });
  router.post("/logout", async (_req, res) => {
    await db.citizenSession.deleteMany({ where: { tokenHash: res.locals.tokenHash } });
    res.sendStatus(204);
  });

  const handleError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err.type === "entity.parse.failed" || err.type === "entity.too.large") {
      return sendError(res, 400, "Invalid login request");
    }
    sendError(res, 500, "Citizen request failed");
  };
  router.use(handleError);
  return router;
}
