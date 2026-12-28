import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { PrismaClient } from "@prisma/client";
import { hashPassword, normalizeUsername } from "../src/modules/admin/credentials.ts";

const db = new PrismaClient();

async function readPassword() {
  if (!process.stdin.isTTY) {
    let input = "";
    process.stdin.setEncoding("utf8");
    for await (const chunk of process.stdin) {
      input += chunk;
      if (input.length > 258) return "";
    }
    return input.replace(/\r?\n$/, "");
  }

  const silent = new Writable({ write(_chunk, _encoding, done) { done(); } });
  const prompt = createInterface({ input: process.stdin, output: silent, terminal: true, historySize: 0 });
  try {
    process.stderr.write("Password (hidden): ");
    const first = await prompt.question("");
    process.stderr.write("\nConfirm password: ");
    return first === await prompt.question("") ? first : "";
  } finally {
    prompt.close();
    process.stderr.write("\n");
  }
}

async function bootstrap() {
  const username = normalizeUsername(process.argv[2]);
  if (!username || process.argv.length !== 3) {
    throw new Error("Usage: npm run admin:bootstrap -- <username>");
  }
  if (await db.administrator.count()) throw new Error("Administrator already exists.");
  const password = await readPassword();
  if (password.trim().length < 15 || password.length > 256 || /[\r\n\0]/.test(password)) {
    throw new Error("Supply a matching single-line password of 15–256 characters.");
  }
  const passwordHash = await hashPassword(password);
  await db.$transaction(async tx => {
    if (await tx.administrator.count()) throw new Error("Administrator already exists.");
    await tx.administrator.create({ data: { username, passwordHash } });
  });
  console.log("Initial SUPER_ADMIN created.");
}

try {
  await bootstrap();
} catch (error) {
  console.error(error instanceof Error && error.name === "Error" ? error.message : "Bootstrap failed. Check database setup.");
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
