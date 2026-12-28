import { PrismaClient } from "@prisma/client";
import { createApp } from "./app.ts";

const db = new PrismaClient();
const app = createApp(db);
const port = Number(process.env.PORT ?? 3000);

await db.$connect();
app.listen(port, () => console.log(`API listening on port ${port}`));
