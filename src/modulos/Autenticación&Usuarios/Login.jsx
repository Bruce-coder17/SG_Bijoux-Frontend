// Pantalla de inicio de sesión (SYS-FR-002 / E-002) preparada para conectar con POST /api/v1/auth/login.

import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { RUTA_INICIO_POR_ROL, normalizarRol } from "./roles";
import "./Login.css";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

/**
 * Decodifica el payload de un token JWT sin librerías externas.
 * Retorna null si el token no tiene formato válido.
 */
function decodificarPayloadJwt(token) {
  try {
    if (!token || typeof token !== "string") return null;
    const partes = token.split(".");
    if (partes.length !== 3) return null;

    // Convierte Base64URL a Base64 estándar
    const base64 = partes[1].replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join("")
    );

    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

function IconoOjo({ visible }) {
  if (visible) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      >
        <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    );
  }

  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [mostrarPassword, setMostrarPassword] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  // Si el usuario venía redirigido por RutaProtegida, guardamos esa ruta previa
  const rutaPrevia = location.state?.from || null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const correoLimpio = email.trim().toLowerCase();

    // Validaciones alineadas con LoginRequest del backend (password de 8 a 16 caracteres)
    if (!correoLimpio) {
      setError("Por favor ingresa tu correo electrónico.");
      return;
    }

    if (password.length < 8 || password.length > 16) {
      setError("La contraseña debe tener entre 8 y 16 caracteres.");
      return;
    }

    setCargando(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: correoLimpio,
          password,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const mensajeError =
          typeof data?.detail === "string"
            ? data.detail
            : "Correo electrónico o contraseña incorrectos.";
        setError(mensajeError);
        setCargando(false);
        return;
      }

      const accessToken = data?.access_token;
      if (!accessToken) {
        setError("No se recibió un token de acceso válido del servidor.");
        setCargando(false);
        return;
      }

      // Extraemos claims del JWT emitido por authenticate_user (sub, role, jti, exp)
      const payload = decodificarPayloadJwt(accessToken);
      const rolNormalizado = normalizarRol(payload?.role) || "cliente";
      const nombreDerivado = correoLimpio.split("@")[0] || "Usuario SG";

      const datosSesion = {
        id_usuario: payload?.sub ? Number(payload.sub) : null,
        nombre: nombreDerivado,
        correo: correoLimpio,
        rol: rolNormalizado,
        jti: payload?.jti || null,
        expires_in: data?.expires_in || null,
      };

      localStorage.setItem("access_token", accessToken);
      localStorage.setItem("usuarioSG", JSON.stringify(datosSesion));

      const destino = rutaPrevia || RUTA_INICIO_POR_ROL[rolNormalizado] || "/";
      navigate(destino, { replace: true });
    } catch {
      setError(
        "No fue posible conectar con el servidor. Verifica que el backend esté activo."
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="sg-login-screen">
      {/* Lado izquierdo: Identidad de marca SG Bijoux */}
      <section className="sg-login-brand">
        <div className="sg-brand-content">
          <h1 className="sg-brand-title">SG Bijoux</h1>
          <p className="sg-brand-subtitle">
            Joyería artesanal que refleja tu elegancia y personalidad única
          </p>
          <div className="sg-brand-divider" aria-hidden="true">
            <span className="sg-divider-line" />
            <span className="sg-divider-star">✦</span>
            <span className="sg-divider-line" />
          </div>
        </div>
        <div className="sg-brand-curve" aria-hidden="true" />
      </section>

      {/* Lado derecho: Tarjeta de inicio de sesión */}
      <section className="sg-login-panel">
        <div className="sg-login-card">
          <div className="sg-login-heading">
            <h2>Bienvenido</h2>
            <p>Inicia sesión para continuar</p>
          </div>

          <form onSubmit={handleSubmit} className="sg-login-form" noValidate>
            {error && (
              <div className="sg-login-error" role="alert">
                {error}
              </div>
            )}

            <div className="sg-input-group">
              <label htmlFor="correo">Correo electrónico</label>
              <input
                type="email"
                id="correo"
                name="email"
                placeholder="ejemplo@correo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="sg-input-group">
              <label htmlFor="password">Contraseña</label>
              <div className="sg-password-wrapper">
                <input
                  type={mostrarPassword ? "text" : "password"}
                  id="password"
                  name="password"
                  placeholder="Mínimo 8 caracteres"
                  minLength={8}
                  maxLength={16}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="sg-eye-btn"
                  aria-label={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  onClick={() => setMostrarPassword((prev) => !prev)}
                >
                  <IconoOjo visible={mostrarPassword} />
                </button>
              </div>
            </div>

            <div className="sg-forgot-row">
              <Link to="/recuperar-password" className="sg-forgot-link">
                ¿Olvidaste tu contraseña?
              </Link>
            </div>

            <button
              type="submit"
              className="sg-submit-btn"
              disabled={cargando}
            >
              {cargando ? "Entrando..." : "Entrar"}
            </button>
          </form>

          <p className="sg-register-text">
            ¿No tienes cuenta?{" "}
            <Link to="/registro" className="sg-register-link">
              Crear cuenta
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}

export default Login;