import { useEffect, useMemo, useState } from "react";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import SurveyPage from "./SurveyPage.jsx";
import AdminPage from "./AdminPage.jsx";
import RatingPage from "./RatingPage.jsx";
import "./App.css";

const ADMIN_CREDENTIALS = {
  username: "admin",
  password: "Gedeon2026!",
};

function App() {
  const apiBase = useMemo(() => "", []);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  useEffect(() => {
    const savedSession = window.localStorage.getItem("gedeon-admin-auth");
    if (savedSession === "true") {
      setIsAuthenticated(true);
    }
  }, []);

  const handleLogin = (event) => {
    event.preventDefault();

    if (
      username.trim().toLowerCase() === ADMIN_CREDENTIALS.username &&
      password === ADMIN_CREDENTIALS.password
    ) {
      setIsAuthenticated(true);
      setLoginError("");
      window.localStorage.setItem("gedeon-admin-auth", "true");
      return;
    }

    setLoginError("Usuario o contraseña incorrectos.");
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setUsername("");
    setPassword("");
    setLoginError("");
    window.localStorage.removeItem("gedeon-admin-auth");
  };

  return (
    <BrowserRouter>
      <div className="app-shell">
        <nav className="top-nav">
          <div className="nav-links">
            <Link to="/" className="nav-link">
              Encuesta pública
            </Link>
            <Link to="/calificar" className="nav-link">
              Calificar
            </Link>
            <Link to="/admin" className="nav-link">
              Administración
            </Link>
          </div>
          <span className="api-tag">
            {isAuthenticated ? "Acceso: administrador" : "Acceso: invitado"}
          </span>
        </nav>

        <Routes>
          <Route path="/" element={<SurveyPage />} />
          <Route path="/calificar" element={<RatingPage />} />
          <Route
            path="/admin"
            element={
              isAuthenticated ? (
                <AdminPage onLogout={handleLogout} />
              ) : (
                <div className="admin-card login-card">
                  <div className="survey-intro">
                    <p className="eyebrow">Acceso restringido</p>
                    <h2>Ingresar al panel de preguntas</h2>
                    <p>
                      Usa estas credenciales para gestionar la encuesta.
                    </p>
                  </div>

                  <form className="login-form" onSubmit={handleLogin}>
                    <label>
                      Usuario
                      <input
                        name="username"
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
                        placeholder="admin"
                        required
                      />
                    </label>

                    <label>
                      Contraseña
                      <input
                        name="password"
                        type="password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        placeholder="••••••••"
                        required
                      />
                    </label>

                    {loginError ? <p className="inline-error">{loginError}</p> : null}

                    <button type="submit" className="submit-button">
                      Ingresar
                    </button>
                  </form>

                  <p className="helper-text">
                    Usuario: <strong>admin</strong> · Contraseña: <strong>Gedeon2026!</strong>
                  </p>
                </div>
              )
            }
          />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
