import { useEffect, useState } from "react";
import "./App.css";

const SATISFACTION_LEVELS = [
  { value: "Muy insatisfecho", score: 1 },
  { value: "Insatisfecho", score: 2 },
  { value: "Satisfecho", score: 3 },
  { value: "Muy satisfecho", score: 4 },
];

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[char];
  });

const buildSummaryHtml = (questions, ratings) => {
  const rows = questions
    .map(
      (question) => `
        <tr>
          <td>${escapeHtml(question.title)}</td>
          <td>${escapeHtml(question.section || "Sin sección")}</td>
          <td>${escapeHtml(ratings[question.id] || "")}</td>
        </tr>`,
    )
    .join("");

  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <title>Tu calificación - Gedeón</title>
    <style>
      body { font-family: system-ui, sans-serif; margin: 2rem; color: #1f2937; }
      h1 { font-size: 1.5rem; }
      table { border-collapse: collapse; width: 100%; }
      th, td { border-bottom: 1px solid #e5e7eb; padding: 0.6rem; text-align: left; vertical-align: top; }
      th { background: #f3f4f6; }
    </style>
  </head>
  <body>
    <h1>Resumen de tu calificación</h1>
    <table>
      <thead>
        <tr><th>Pregunta</th><th>Sección</th><th>Nivel de satisfacción</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <p>Gracias por calificar Gedeón.</p>
  </body>
</html>`;
};

function RatingPage() {
  const [questions, setQuestions] = useState([]);
  const [ratings, setRatings] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        const response = await fetch("/api/questions");
        if (!response.ok) {
          throw new Error("No se pudieron cargar las preguntas.");
        }
        const data = await response.json();
        setQuestions(data);
      } catch (error) {
        console.error(error);
        setMessage("No se pudieron cargar las preguntas en este momento.");
      } finally {
        setLoading(false);
      }
    };

    fetchQuestions();
  }, []);

  const handleRate = (questionId, level) => {
    setRatings((current) => ({ ...current, [questionId]: level }));
  };

  const pendingCount = questions.filter((q) => !ratings[q.id]).length;

  const submitRatings = async (event) => {
    event.preventDefault();

    if (pendingCount > 0) {
      setMessage(
        `Falta calificar ${pendingCount} ${pendingCount === 1 ? "pregunta" : "preguntas"}.`,
      );
      return;
    }

    // Se abre la ventana dentro del clic del usuario para evitar el bloqueo de popups.
    const popup = window.open(
      "",
      "gedeon-calificacion",
      "width=720,height=600,scrollbars=yes",
    );
    if (!popup) {
      setMessage(
        "Tu navegador bloqueó la ventana de calificación. Permite las ventanas emergentes e inténtalo de nuevo.",
      );
      return;
    }
    popup.document.write("<p style='font-family:system-ui'>Enviando calificación...</p>");

    const snapshotQuestions = questions;
    const snapshotRatings = { ...ratings };

    setSubmitting(true);
    try {
      const answers = Object.fromEntries(
        snapshotQuestions.map((question) => [question.id, snapshotRatings[question.id]]),
      );
      const response = await fetch("/api/survey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "No se pudo enviar la calificación.");
      }

      popup.document.open();
      popup.document.write(buildSummaryHtml(snapshotQuestions, snapshotRatings));
      popup.document.close();
      setMessage("¡Gracias! Tu calificación fue enviada.");
      setRatings({});
    } catch (error) {
      popup.close();
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app-shell">
      <header className="hero-card">
        <div>
          <p className="eyebrow">Calificación</p>
          <h1>Califica cada pregunta</h1>
          <p className="hero-copy">
            Para cada pregunta, elige el nivel de satisfacción que mejor
            describe tu experiencia.
          </p>
        </div>
        <div className="hero-badge">
          <span>Gedeón</span>
          <strong>Plataforma</strong>
        </div>
      </header>

      {message ? <div className="status-banner">{message}</div> : null}

      <form className="survey-card" onSubmit={submitRatings}>
        <div className="survey-intro">
          <h2>Niveles de satisfacción</h2>
          <p>
            Muy insatisfecho · Insatisfecho · Satisfecho · Muy satisfecho
          </p>
        </div>

        {loading ? (
          <p className="empty-state">Cargando preguntas...</p>
        ) : questions.length === 0 ? (
          <p className="empty-state">No hay preguntas configuradas todavía.</p>
        ) : (
          questions.map((question) => (
            <fieldset key={question.id} className="question-block">
              <legend className="question-title">{question.title}</legend>
              {question.section ? <p>{question.section}</p> : null}
              <div className="choices-row">
                {SATISFACTION_LEVELS.map((level) => (
                  <label key={level.value} className="choice-pill">
                    <input
                      type="radio"
                      name={`rating-${question.id}`}
                      value={level.value}
                      checked={ratings[question.id] === level.value}
                      onChange={() => handleRate(question.id, level.value)}
                    />
                    <span>{level.value}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))
        )}

        {!loading && questions.length > 0 ? (
          <p className="helper-text">
            {pendingCount === 0
              ? "Todas las preguntas están calificadas."
              : `Pendientes: ${pendingCount} de ${questions.length}`}
          </p>
        ) : null}

        <button
          type="submit"
          className="submit-button"
          disabled={submitting || loading || questions.length === 0}
        >
          {submitting ? "Enviando..." : "Calificar"}
        </button>
      </form>
    </div>
  );
}

export default RatingPage;
