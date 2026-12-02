import { useEffect, useMemo, useState } from "react";
import "./App.css";

const emptyQuestion = {
  title: "",
  section: "",
  type: "text",
  options: [],
  required: true,
  order: 0,
};

function AdminPage({ onLogout }) {
  const [questions, setQuestions] = useState([]);
  const [message, setMessage] = useState("");
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [formState, setFormState] = useState(emptyQuestion);
  const [loading, setLoading] = useState(true);

  const apiBase = useMemo(() => "", []);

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

  useEffect(() => {
    fetchQuestions();
  }, [apiBase]);

  const handleInputChange = (event) => {
    const { name, value, type, checked } = event.target;
    setFormState((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleOptionsChange = (value) => {
    setFormState((current) => ({
      ...current,
      options: value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    }));
  };

  const saveQuestion = async (event) => {
    event.preventDefault();
    const payload = {
      ...formState,
      order: Number(formState.order || 0),
      options:
        formState.type === "radio" || formState.type === "select"
          ? formState.options
          : [],
    };

    try {
      const method = editingQuestion ? "PUT" : "POST";
      const url = editingQuestion
        ? `${apiBase}/api/questions/${editingQuestion.id}`
        : `${apiBase}/api/questions`;
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "No se pudo guardar la pregunta.");
      }
      setMessage(
        editingQuestion ? "Pregunta actualizada." : "Pregunta creada.",
      );
      setFormState(emptyQuestion);
      setEditingQuestion(null);
      fetchQuestions();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const editQuestion = (question) => {
    setEditingQuestion(question);
    setFormState({ ...question, options: question.options || [] });
  };

  const deleteQuestion = async (id) => {
    try {
      const response = await fetch(`${apiBase}/api/questions/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error("No se pudo eliminar la pregunta.");
      }
      setMessage("Pregunta eliminada.");
      fetchQuestions();
    } catch (error) {
      setMessage(error.message);
    }
  };

  return (
    <div className="app-shell">
      <header className="hero-card">
        <div>
          <p className="eyebrow">Administración</p>
          <h1>Panel de preguntas</h1>
          <p className="hero-copy">
            Gestiona las secciones y preguntas que aparecerán en la encuesta
            pública.
          </p>
        </div>
        <div className="hero-actions">
          {onLogout ? (
            <button type="button" className="secondary-button" onClick={onLogout}>
              Cerrar sesión
            </button>
          ) : null}
          <div className="hero-badge">
            <span>Gedeón</span>
            <strong>Admin</strong>
          </div>
        </div>
      </header>

      {message ? <div className="status-banner">{message}</div> : null}

      <div className="admin-card">
        <div className="survey-intro">
          <h2>Crear o editar preguntas</h2>
          <p>Organiza el contenido de la encuesta para los usuarios.</p>
        </div>

        <form className="admin-form" onSubmit={saveQuestion}>
          <div className="field-row">
            <label>
              Título de la pregunta
              <input
                name="title"
                value={formState.title}
                onChange={handleInputChange}
                required
              />
            </label>
            <label>
              Sección
              <input
                name="section"
                value={formState.section}
                onChange={handleInputChange}
              />
            </label>
          </div>

          <div className="field-row">
            <label>
              Tipo
              <select
                name="type"
                value={formState.type}
                onChange={handleInputChange}
              >
                <option value="text">Texto corto</option>
                <option value="textarea">Texto largo</option>
                <option value="radio">Selección única</option>
                <option value="select">Lista desplegable</option>
                <option value="rating">Calificación</option>
              </select>
            </label>
            <label>
              Orden
              <input
                name="order"
                type="number"
                value={formState.order}
                onChange={handleInputChange}
              />
            </label>
          </div>

          <label>
            Opciones (solo para selección)
            <input
              value={(formState.options || []).join(", ")}
              onChange={(event) => handleOptionsChange(event.target.value)}
              disabled={
                formState.type !== "radio" && formState.type !== "select"
              }
            />
          </label>

          <label className="checkbox-row">
            <input
              name="required"
              type="checkbox"
              checked={formState.required}
              onChange={handleInputChange}
            />
            Requerida
          </label>

          <div className="admin-actions">
            <button type="submit" className="submit-button">
              {editingQuestion ? "Actualizar pregunta" : "Crear pregunta"}
            </button>
            {editingQuestion ? (
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setEditingQuestion(null);
                  setFormState(emptyQuestion);
                }}
              >
                Cancelar
              </button>
            ) : null}
          </div>
        </form>

        <div className="questions-list">
          {loading ? (
            <p className="empty-state">Cargando preguntas...</p>
          ) : (
            questions.map((question) => (
              <article key={question.id} className="question-item">
                <div>
                  <strong>{question.title}</strong>
                  <p>{question.section || "Sin sección"}</p>
                </div>
                <div className="question-item-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => editQuestion(question)}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className="secondary-button danger"
                    onClick={() => deleteQuestion(question.id)}
                  >
                    Borrar
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminPage;
