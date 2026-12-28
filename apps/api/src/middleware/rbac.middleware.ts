import type { NextFunction, Request, Response } from "express";
import { sendError } from "../utils/api-response.ts";

export const USER_ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  SECRETARY: "SECRETARY",
  SARPANCH: "SARPANCH",
  WARD_MEMBER: "WARD_MEMBER",
  STAFF: "STAFF",
  VILLAGER: "VILLAGER",
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    role: UserRole;
  };
}

/**
 * Restricts route access to authenticated users whose role matches one of the allowed roles.
 */
export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const user = req.user;

    if (!user) {
      sendError(res, 401, "Authentication required");
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      sendError(res, 403, "Insufficient permissions");
      return;
    }

    next();
  };
}
