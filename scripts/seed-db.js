import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import dotenv from "dotenv";
import pg from "pg";

const { Pool } = pg;

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaFile = path.join(__dirname, "init-db.sql");

if (!process.env.DATABASE_URL) {
  console.error(
    "DATABASE_URL no está definida. Copia .env.example a .env y configúrala.",
  );
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  try {
    // init-db.sql es la única fuente de verdad del esquema y de los datos iniciales.
    // Todas sus sentencias son idempotentes (IF NOT EXISTS / WHERE NOT EXISTS).
    const sql = await readFile(schemaFile, "utf8");
    await pool.query(sql);

    const { rows } = await pool.query(
      "SELECT COUNT(*)::int AS count FROM survey_questions",
    );
    console.log(
      `Base de datos lista. Preguntas cargadas: ${rows[0].count}`,
    );
  } catch (error) {
    console.error("No se pudo inicializar la base de datos.", error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
