import { createHash } from "node:crypto";
import type { RequestHandler } from "express";
import type { PrismaClient } from "@prisma/client";
import { USER_ROLES, type AuthenticatedRequest } from "../../middleware/rbac.middleware.ts";
import { sendError } from "../../utils/api-response.ts";

export const digest = (token: string) => createHash("sha256").update(token).digest("hex");

export const eligible = {
  isActive: true,
  verifiedAt: { not: null },
  verifiedById: { not: null },
  resident: { isActive: true, household: { isActive: true } },
};

export function authenticateCitizen(db: PrismaClient): RequestHandler {
  return async (req: AuthenticatedRequest, res, next) => {
    res.set("Cache-Control", "no-store");
    const token = req.get("Authorization")?.match(/^Bearer +(cit_[A-Za-z0-9_-]{43})$/i)?.[1];
    const session = token && await db.citizenSession.findUnique({
      where: { tokenHash: digest(token), expiresAt: { gt: new Date() }, account: eligible },
      select: {
        tokenHash: true,
        accountId: true,
        account: { select: { resident: { select: {
          id: true, fullName: true, householdId: true, household: { select: { wardId: true } },
        } } } },
      },
    });
    if (!session) {
      res.set("WWW-Authenticate", "Bearer");
      return sendError(res, 401, "Invalid or expired citizen session");
    }
    req.user = { id: session.accountId, role: USER_ROLES.VILLAGER };
    res.locals.tokenHash = session.tokenHash;
    res.locals.resident = session.account.resident;
    next();
  };
}
