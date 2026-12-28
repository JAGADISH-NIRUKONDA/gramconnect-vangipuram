import type { Response } from "express";

export interface ApiSuccessResponse<T = unknown> {
  success: true;
  message: string;
  data?: T;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: unknown;
}

/**
 * Sends a standardized JSON success response.
 */
export function sendSuccess<T>(
  res: Response,
  statusCode: number,
  message: string,
  data?: T
): Response<ApiSuccessResponse<T>> {
  const payload: ApiSuccessResponse<T> = {
    success: true,
    message,
    ...(data !== undefined ? { data } : {}),
  };

  return res.status(statusCode).json(payload);
}

/**
 * Sends a standardized JSON error response without exposing internal details.
 */
export function sendError(
  res: Response,
  statusCode: number,
  message: string,
  errors?: unknown
): Response<ApiErrorResponse> {
  const payload: ApiErrorResponse = {
    success: false,
    message,
    ...(errors !== undefined ? { errors } : {}),
  };

  return res.status(statusCode).json(payload);
}
