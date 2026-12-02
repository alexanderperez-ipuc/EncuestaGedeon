import { useEffect, useMemo, useState } from "react";
import "./App.css";

function SurveyPage() {
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const apiBase = useMemo(() => "", []);

  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        const response = await fetch(`${apiBase}/api/questions`);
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
  }, [apiBase]);

  const handleAnswerChange = (questionId, value) => {
    setAnswers((current) => ({ ...current, [questionId]: value }));
  };

  const submitSurvey = async (event) => {
    event.preventDefault();
    try {
      const response = await fetch(`${apiBase}/api/survey`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "No se pudo enviar la encuesta.");
      }
      setMessage(data.message);
      setAnswers({});
    } catch (error) {
      setMessage(error.message);
    }
  };

  return (
    <div className="app-shell">
      <header className="hero-card">
        <div>
          <p className="eyebrow">Encuesta de satisfacción</p>
          <h1>Tu voz fortalece a Gedeón</h1>
          <p className="hero-copy">
            Ayúdanos a mejorar la experiencia de la plataforma con una encuesta
            clara, breve y útil.
          </p>
        </div>
        <div className="hero-badge">
          <span>Gedeón</span>
          <strong>Plataforma</strong>
        </div>
      </header>

      {message ? <div className="status-banner">{message}</div> : null}

      <form className="survey-card" onSubmit={submitSurvey}>
        <div className="survey-intro">
          <h2>Encuesta de satisfacción</h2>
          <p>
            Responde las preguntas para compartir tu experiencia con la
            plataforma Gedeón.
          </p>
        </div>

        {loading ? (
          <p className="empty-state">Cargando preguntas...</p>
        ) : questions.length === 0 ? (
          <p className="empty-state">No hay preguntas configuradas todavía.</p>
        ) : (
          questions.map((question) => (
            <div key={question.id} className="question-block">
              <label className="question-title">{question.title}</label>
              {question.type === "textarea" ? (
                <textarea
                  rows="4"
                  value={answers[question.id] || ""}
                  onChange={(event) =>
                    handleAnswerChange(question.id, event.target.value)
                  }
                  required={question.required}
                />
              ) : question.type === "radio" ? (
                <div className="choices-row">
                  {(question.options || []).map((option) => (
                    <label key={option} className="choice-pill">
                      <input
                        type="radio"
                        name={`q-${question.id}`}
                        value={option}
                        checked={answers[question.id] === option}
                        onChange={() => handleAnswerChange(question.id, option)}
                        required={question.required}
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              ) : question.type === "select" ? (
                <select
                  value={answers[question.id] || ""}
                  onChange={(event) =>
                    handleAnswerChange(question.id, event.target.value)
                  }
                  required={question.required}
                >
                  <option value="">Selecciona una opción</option>
                  {(question.options || []).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="number"
                  min="1"
                  max="5"
                  value={answers[question.id] || ""}
                  onChange={(event) =>
                    handleAnswerChange(question.id, event.target.value)
                  }
                  required={question.required}
                />
              )}
            </div>
          ))
        )}

        <button type="submit" className="submit-button">
          Enviar encuesta
        </button>
      </form>
    </div>
  );
}

export default SurveyPage;
