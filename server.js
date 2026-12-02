import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import pkg from "pg";

const { Pool } = pkg;

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = Number(process.env.PORT || 3001);
const isProduction = process.env.NODE_ENV === "production";

app.use(cors());
app.use(express.json());

const seedQuestions = [
  {
    title: "¿Qué tan claro te pareció el contenido de la plataforma Gedeón?",
    section: "Experiencia general",
    type: "rating",
    options: ["1", "2", "3", "4", "5"],
    required: true,
    order: 1,
  },
  {
    title: "¿Qué aspecto te gustaría mejorar en la plataforma?",
    section: "Mejoras",
    type: "textarea",
    options: [],
    required: false,
    order: 2,
  },
  {
    title: "¿Recomendarías Gedeón a otra congregación?",
    section: "Recomendación",
    type: "radio",
    options: ["Sí", "No", "Tal vez"],
    required: true,
    order: 3,
  },
];

let pool = null;
let useFallback = false;

const createPool = () => {
  if (!process.env.DATABASE_URL) {
    useFallback = true;
    return null;
  }

  pool = new Pool({ connectionString: process.env.DATABASE_URL });
  return pool;
};

const initializeDatabase = async () => {
  if (!process.env.DATABASE_URL) {
    useFallback = true;
    console.warn(
      "DATABASE_URL no configurada. Se usará almacenamiento temporal en memoria.",
    );
    return;
  }

  pool = createPool();

  for (let attempt = 1; attempt <= 10; attempt += 1) {
    try {
      await pool.query("SELECT 1");

      await pool.query(`
        CREATE TABLE IF NOT EXISTS survey_questions (
          id SERIAL PRIMARY KEY,
          title TEXT NOT NULL,
          section TEXT DEFAULT '',
          type TEXT NOT NULL DEFAULT 'text',
          options JSONB DEFAULT '[]'::jsonb,
          required BOOLEAN DEFAULT true,
          "order" INTEGER DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS survey_answers (
          id SERIAL PRIMARY KEY,
          answers JSONB NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      const { rowCount } = await pool.query("SELECT id FROM survey_questions");
      if (rowCount === 0) {
        for (const question of seedQuestions) {
          await pool.query(
            `INSERT INTO survey_questions (title, section, type, options, required, "order") VALUES ($1, $2, $3, $4, $5, $6)`,
            [
              question.title,
              question.section,
              question.type,
              JSON.stringify(question.options),
              question.required,
              question.order,
            ],
          );
        }
      }

      useFallback = false;
      console.log("Base de datos PostgreSQL lista.");
      return;
    } catch (error) {
      if (attempt === 10) {
        useFallback = true;
        console.error(
          "No fue posible conectar a PostgreSQL. Se usará almacenamiento en memoria.",
          error.message,
        );
        return;
      }

      console.warn(
        `Intento ${attempt} de conexión a PostgreSQL fallido. Reintentando...`,
      );
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
};

const memoryStore = {
  questions: [...seedQuestions],
  answers: [],
};

const toQuestionPayload = (row) => ({
  id: row.id,
  title: row.title,
  section: row.section || "",
  type: row.type || "text",
  options: Array.isArray(row.options) ? row.options : [],
  required: row.required,
  order: row.order || 0,
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, mode: useFallback ? "memory" : "postgres" });
});

app.get("/api/questions", async (_req, res) => {
  if (useFallback) {
    res.json(memoryStore.questions);
    return;
  }

  try {
    const result = await pool.query(
      'SELECT id, title, section, type, options, required, "order" FROM survey_questions ORDER BY "order" ASC, id ASC',
    );
    res.json(result.rows.map(toQuestionPayload));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "No se pudieron cargar las preguntas." });
  }
});

app.post("/api/questions", async (req, res) => {
  const {
    title,
    section = "",
    type = "text",
    options = [],
    required = true,
    order = 0,
  } = req.body;

  if (!title?.trim()) {
    return res
      .status(400)
      .json({ message: "El título de la pregunta es obligatorio." });
  }

  if (useFallback) {
    const question = {
      id: Date.now(),
      title: title.trim(),
      section: section.trim(),
      type,
      options: Array.isArray(options) ? options : [],
      required,
      order,
    };
    memoryStore.questions.push(question);
    return res.status(201).json(question);
  }

  try {
    const result = await pool.query(
      `INSERT INTO survey_questions (title, section, type, options, required, "order") VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, title, section, type, options, required, "order"`,
      [
        title.trim(),
        section.trim(),
        type,
        JSON.stringify(options),
        required,
        order,
      ],
    );
    res.status(201).json(toQuestionPayload(result.rows[0]));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "No se pudo crear la pregunta." });
  }
});

app.put("/api/questions/:id", async (req, res) => {
  const { id } = req.params;
  const {
    title,
    section = "",
    type = "text",
    options = [],
    required = true,
    order = 0,
  } = req.body;

  if (!title?.trim()) {
    return res
      .status(400)
      .json({ message: "El título de la pregunta es obligatorio." });
  }

  if (useFallback) {
    const index = memoryStore.questions.findIndex(
      (item) => item.id === Number(id),
    );
    if (index === -1) {
      return res.status(404).json({ message: "Pregunta no encontrada." });
    }
    memoryStore.questions[index] = {
      ...memoryStore.questions[index],
      title: title.trim(),
      section: section.trim(),
      type,
      options: Array.isArray(options) ? options : [],
      required,
      order,
    };
    return res.json(memoryStore.questions[index]);
  }

  try {
    const result = await pool.query(
      `UPDATE survey_questions SET title = $1, section = $2, type = $3, options = $4, required = $5, "order" = $6 WHERE id = $7 RETURNING id, title, section, type, options, required, "order"`,
      [
        title.trim(),
        section.trim(),
        type,
        JSON.stringify(options),
        required,
        order,
        id,
      ],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Pregunta no encontrada." });
    }

    res.json(toQuestionPayload(result.rows[0]));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "No se pudo actualizar la pregunta." });
  }
});

app.delete("/api/questions/:id", async (req, res) => {
  const { id } = req.params;

  if (useFallback) {
    const previousLength = memoryStore.questions.length;
    memoryStore.questions = memoryStore.questions.filter(
      (item) => item.id !== Number(id),
    );
    if (memoryStore.questions.length === previousLength) {
      return res.status(404).json({ message: "Pregunta no encontrada." });
    }
    return res.json({ message: "Pregunta eliminada." });
  }

  try {
    const result = await pool.query(
      "DELETE FROM survey_questions WHERE id = $1",
      [id],
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Pregunta no encontrada." });
    }
    res.json({ message: "Pregunta eliminada." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "No se pudo eliminar la pregunta." });
  }
});

app.post("/api/survey", async (req, res) => {
  const { answers = {} } = req.body;

  if (useFallback) {
    memoryStore.answers.push({ answers, createdAt: new Date().toISOString() });
    return res.status(201).json({ message: "Encuesta enviada correctamente." });
  }

  try {
    await pool.query("INSERT INTO survey_answers (answers) VALUES ($1)", [
      JSON.stringify(answers),
    ]);
    res.status(201).json({ message: "Encuesta enviada correctamente." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "No se pudo guardar la encuesta." });
  }
});

if (isProduction) {
  app.use(express.static(path.join(__dirname, "dist")));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(__dirname, "dist", "index.html"));
  });
}

const startServer = async () => {
  try {
    await initializeDatabase();
    app.listen(port, () => {
      console.log(`Servidor listo en http://localhost:${port}`);
    });
  } catch (error) {
    console.error("No se pudo iniciar el servidor.", error);
    process.exit(1);
  }
};

startServer();
