import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma 7 lee la URL de aquí (ya no va en schema.prisma).
// En Neon, prisma migrate deploy necesita la conexión DIRECTA (sin -pooler):
// usa DIRECT_URL si existe; si no, DATABASE_URL.
const databaseUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: databaseUrl,
  },
});
