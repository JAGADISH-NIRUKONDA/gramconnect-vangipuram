import { hash, argon2id } from "argon2";

export function normalizeUsername(value: unknown) {
  if (typeof value !== "string") return "";
  const name = value.trim().toLowerCase();
  return /^[a-z0-9][a-z0-9._@-]{2,127}$/.test(name) ? name : "";
}

export function hashPassword(password: string) {
  return hash(password, { type: argon2id, memoryCost: 65536, timeCost: 3, parallelism: 1 });
}
