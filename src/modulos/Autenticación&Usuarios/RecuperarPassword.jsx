// Pantalla de recuperación de contraseña en dos pasos (E-003 / SYS-FR-003 / RN-03).
// Paso 1: envía solo el correo para solicitar el código de 6 dígitos (vigente 30 min).
// Paso 2: envía correo + código de un solo uso + nueva contraseña (8-16 chars, mayúscula, minúscula y número).
import { useState } from "react";
import { Link } from "react-router-dom";
import "./Login.css";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

// Extrae mensajes legibles desde respuestas de error de FastAPI (string o detalle 422).
function extraerMensajeError(data) {
  if (typeof data?.detail === "string") return data.detail;
  if (Array.isArray(data?.detail) && data.detail.length > 0) {
    return data.detail.map((item) => item.msg || "Dato inválido").join(" | ");
  }
  return "No fue posible procesar la recuperación de contraseña.";
}

// Valida la política de contraseña definida en RN-01 (8 a 16 caracteres, mayúscula, minúscula y número).
function validarNuevaPassword(password) {
  if (password.length < 8 || password.length > 16) {
    return "La nueva contraseña debe tener entre 8 y 16 caracteres.";
  }
  if (!/[A-Z]/.test(password)) {
    return "La nueva contraseña debe incluir al menos una letra mayúscula.";
  }
  if (!/[a-z]/.test(password)) {
    return "La nueva contraseña debe incluir al menos una letra minúscula.";
  }
  if (!/[0-9]/.test(password)) {
    return "La nueva contraseña debe incluir al menos un número.";
  }
  return "";
}

// Ícono para alternar la visibilidad de la nueva contraseña.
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
  // Estados del flujo en dos pasos: "solicitar" (Paso 1) y "confirmar" (Paso 2)
  const [paso, setPaso] = useState("solicitar");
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

    // Validación básica de formato de correo en ambos pasos
    if (!regexEmail.test(correoLimpio)) {
      setError("Por favor ingresa un correo electrónico válido.");
      return;
    }

    // Validaciones del Paso 2 antes de enviar al backend
    if (paso === "confirmar") {
      const codigoLimpio = recoveryCode.trim();
      if (codigoLimpio.length < 4) {
        setError("Ingresa el código de verificación enviado a tu correo.");
        return;
      }

      const errorPassword = validarNuevaPassword(newPassword);
      if (errorPassword) {
        setError(errorPassword);
        return;
      }
    }

    setCargando(true);

    // En Paso 1 solo se envía el correo; en Paso 2 se envían correo, código y nueva contraseña
    const payload =
      paso === "solicitar"
        ? { email: correoLimpio }
        : {
            email: correoLimpio,
            recovery_code: recoveryCode.trim(),
            new_password: newPassword,
          };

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

      // Avanza al Paso 2 cuando el backend confirma envío de verificación
      if (paso === "solicitar" && data?.step === "verification_sent") {
        setPaso("confirmar");
        setExito(
          data?.message ||
            "Si el correo está registrado, enviamos un código de verificación válido por 30 minutos."
        );
        return;
      }

      // Confirma cambio de contraseña y limpia campos sensibles
      if (data?.step === "password_updated") {
        setExito(data?.message || "Contraseña actualizada correctamente. Ya puedes iniciar sesión.");
        setPaso("solicitar");
        setRecoveryCode("");
        setNewPassword("");
        return;
      }

      setError("Respuesta inesperada del servidor al procesar la solicitud.");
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
                    placeholder="Código de 6 dígitos"
                    maxLength={10}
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
                      placeholder="8 a 16 chars (mayúscula, minúscula y número)"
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
              {cargando
                ? "Procesando..."
                : paso === "solicitar"
                ? "Solicitar código"
                : "Restablecer contraseña"}
            </button>

            {paso === "confirmar" && (
              <button
                type="button"
                className="sg-register-text"
                style={{ background: "none", border: "none", width: "100%", cursor: "pointer" }}
                onClick={() => {
                  setPaso("solicitar");
                  setRecoveryCode("");
                  setNewPassword("");
                  setError("");
                  setExito("");
                }}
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