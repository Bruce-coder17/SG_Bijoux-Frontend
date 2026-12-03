// Pantalla de recuperación de contraseña en dos pasos (SYS-FR-003 / E-003)
// Conectada a POST /api/v1/auth/password-recovery sin datos quemados.
import { useState } from "react";
import { Link } from "react-router-dom";
import "./Login.css";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

// Extrae mensajes de error de FastAPI (texto plano o lista de validación 422).
function extraerMensajeError(data) {
  if (typeof data?.detail === "string") return data.detail;
  if (Array.isArray(data?.detail) && data.detail.length > 0) {
    return data.detail.map((item) => item.msg || "Dato inválido").join(" | ");
  }
  return "No fue posible procesar la recuperación de contraseña.";
}

// Ícono compacto para alternar visibilidad de la nueva contraseña.
function IconoOjo({ visible }) {
  return visible ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function RecuperarPassword() {
  const [paso, setPaso] = useState("solicitar"); // "solicitar" = paso 1, "confirmar" = paso 2
  const [email, setEmail] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setExito("");

    const correoLimpio = email.trim().toLowerCase();
    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // Valida el correo en ambos pasos antes de consultar el endpoint
    if (!regexEmail.test(correoLimpio)) {
      setError("Por favor ingresa un correo electrónico válido.");
      return;
    }

    // En el paso 2 exige código real y nueva contraseña dentro del rango permitido (8 a 16)
    if (paso === "confirmar") {
      if (recoveryCode.trim().length < 4) {
        setError("Ingresa un código de recuperación válido (mínimo 4 caracteres).");
        return;
      }
      if (newPassword.length < 8 || newPassword.length > 16) {
        setError("La nueva contraseña debe tener entre 8 y 16 caracteres.");
        return;
      }
    }

    setCargando(true);

    // En paso 1 enviamos valores mínimos para cumplir las reglas Pydantic del schema y disparar el código;
    // en paso 2 enviamos los valores reales ingresados por el usuario.
    const payload =
      paso === "solicitar"
        ? { email: correoLimpio, recovery_code: "0000", new_password: "TempPassword1" }
        : { email: correoLimpio, recovery_code: recoveryCode.trim(), new_password: newPassword };

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/password-recovery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(extraerMensajeError(data));
        return;
      }

      // Avanza al paso 2 cuando se solicita el código o el backend responde verification_sent
      if (paso === "solicitar" || data?.step === "verification_sent") {
        setPaso("confirmar");
        setExito(data?.message || "Código enviado. Ingresa el código de verificación y tu nueva contraseña.");
        return;
      }

      // Restablecimiento exitoso: limpia campos sensibles y regresa al estado inicial
      setExito(data?.message || "Contraseña restablecida con éxito. Ya puedes iniciar sesión.");
      setPaso("solicitar");
      setRecoveryCode("");
      setNewPassword("");
    } catch {
      setError("No fue posible conectar con el servidor. Verifica que el backend esté activo.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="sg-login-screen">
      {/* Columna izquierda con identidad de marca SG Bijoux */}
      <section className="sg-login-brand">
        <div className="sg-brand-content">
          <h1 className="sg-brand-title">SG Bijoux</h1>
          <p className="sg-brand-subtitle">Joyería artesanal que refleja tu elegancia y personalidad única</p>
          <div className="sg-brand-divider" aria-hidden="true">
            <span className="sg-divider-line" />
            <span className="sg-divider-star">✦</span>
            <span className="sg-divider-line" />
          </div>
        </div>
        <div className="sg-brand-curve" aria-hidden="true" />
      </section>

      {/* Columna derecha con formulario de recuperación en dos pasos */}
      <section className="sg-login-panel">
        <div className="sg-login-card">
          <div className="sg-login-heading">
            <h2>Recuperar Contraseña</h2>
            <p>
              {paso === "solicitar"
                ? "Paso 1: ingresa tu correo para solicitar el código"
                : "Paso 2: ingresa tu código y tu nueva contraseña"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="sg-login-form" noValidate>
            {error && <div className="sg-login-error" role="alert">{error}</div>}
            {exito && <div className="sg-login-success" role="status">{exito}</div>}

            <div className="sg-input-group">
              <label htmlFor="correo">Correo electrónico</label>
              <input
                type="email"
                id="correo"
                name="email"
                placeholder="ejemplo@correo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={paso === "confirmar"}
                required
              />
            </div>

            {paso === "confirmar" && (
              <>
                <div className="sg-input-group">
                  <label htmlFor="recoveryCode">Código de recuperación</label>
                  <input
                    type="text"
                    id="recoveryCode"
                    name="recovery_code"
                    placeholder="Mínimo 4 caracteres"
                    minLength={4}
                    value={recoveryCode}
                    onChange={(e) => setRecoveryCode(e.target.value)}
                    required
                  />
                </div>

                <div className="sg-input-group">
                  <label htmlFor="newPassword">Nueva contraseña</label>
                  <div className="sg-password-wrapper">
                    <input
                      type={mostrarPassword ? "text" : "password"}
                      id="newPassword"
                      name="new_password"
                      placeholder="Entre 8 y 16 caracteres"
                      minLength={8}
                      maxLength={16}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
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
              </>
            )}

            <button type="submit" className="sg-submit-btn sg-register-btn" disabled={cargando}>
              {cargando ? "Procesando..." : paso === "solicitar" ? "Solicitar código" : "Restablecer contraseña"}
            </button>

            {paso === "confirmar" && (
              <button
                type="button"
                className="sg-register-text"
                style={{ background: "none", border: "none", width: "100%", cursor: "pointer" }}
                onClick={() => { setPaso("solicitar"); setError(""); setExito(""); }}
              >
                Cambiar correo
              </button>
            )}
          </form>

          <p className="sg-register-text">
            ¿Recordaste tu contraseña?{" "}
            <Link to="/login" className="sg-register-link">Volver a iniciar sesión</Link>
          </p>
        </div>
      </section>
    </div>
  );
}

export default RecuperarPassword;