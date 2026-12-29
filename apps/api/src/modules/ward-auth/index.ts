import { createHash, randomBytes } from "node:crypto";
import express, { type ErrorRequestHandler, type RequestHandler } from "express";
import { verify } from "argon2";
import { rateLimit } from "express-rate-limit";
import type { PrismaClient } from "@prisma/client";
import { requireRoles, USER_ROLES, type AuthenticatedRequest } from "../../middleware/rbac.middleware.ts";
import { sendError, sendSuccess } from "../../utils/api-response.ts";
import { hashPassword, normalizeUsername } from "../admin/credentials.ts";

const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const lifetime = 8 * 60 * 60 * 1000;

export function authenticateWardMember(db: PrismaClient): RequestHandler {
  return async (req: AuthenticatedRequest, res, next) => {
    const token = req.get("Authorization")?.match(/^Bearer +(wrd_[A-Za-z0-9_-]{43})$/i)?.[1];
    const session = token && await db.wardMemberSession.findUnique({
      where: { tokenHash: digest(token), expiresAt: { gt: new Date() } },
      select: {
        tokenHash: true,
        account: {
          select: { id: true, username: true, fullName: true, wardNumber: true, role: true, isActive: true },
        },
      },
    });
    if (!session || !session.account.isActive || session.account.role !== USER_ROLES.WARD_MEMBER) {
      res.set("WWW-Authenticate", "Bearer");
      return sendError(res, 401, "Invalid or expired ward member session");
    }
    req.user = { id: session.account.id, role: USER_ROLES.WARD_MEMBER };
    res.locals.wardMemberProfile = {
      id: session.account.id,
      username: session.account.username,
      fullName: session.account.fullName,
      wardNumber: session.account.wardNumber,
      role: session.account.role,
    };
    res.locals.tokenHash = session.tokenHash;
    next();
  };
}

export function wardAuthRouter(db: PrismaClient) {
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
    const account = await db.wardMemberAccount.findUnique({ where: { username } });
    dummyHash ??= hashPassword(randomBytes(32).toString("hex"));
    const valid = await verify(account?.passwordHash ?? await dummyHash, password);
    if (!valid || !account?.isActive || account.role !== USER_ROLES.WARD_MEMBER) {
      return sendError(res, 401, "Invalid credentials");
    }
    const token = "wrd_" + randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + lifetime);
    await db.$transaction([
      db.wardMemberSession.deleteMany({ where: { expiresAt: { lte: new Date() } } }),
      db.wardMemberSession.create({ data: { tokenHash: digest(token), accountId: account.id, expiresAt } }),
    ]);
    return sendSuccess(res, 200, "Signed in", { token, expiresAt });
  });

  router.use(authenticateWardMember(db), requireRoles(USER_ROLES.WARD_MEMBER));
  router.get("/me", (_req, res) => {
    sendSuccess(res, 200, "Ward member profile", res.locals.wardMemberProfile);
  });
  router.post("/logout", async (_req, res) => {
    await db.wardMemberSession.deleteMany({ where: { tokenHash: res.locals.tokenHash } });
    res.sendStatus(204);
  });

  const handleError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err.type === "entity.parse.failed" || err.type === "entity.too.large") {
      return sendError(res, 400, "Invalid login request");
    }
    sendError(res, 500, "Ward member request failed");
  };
  router.use(handleError);
  return router;
}
