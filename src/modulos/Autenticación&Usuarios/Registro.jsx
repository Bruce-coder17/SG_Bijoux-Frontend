// Pantalla de registro de cliente (SYS-FR-001 / E-001) conectada a POST /api/v1/auth/register.

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Login.css";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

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

function extraerMensajeError(data) {
  if (typeof data?.detail === "string") {
    return data.detail;
  }

  if (Array.isArray(data?.detail) && data.detail.length > 0) {
    return data.detail
      .map((item) => {
        const campo = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : "";
        return campo ? `${campo}: ${item.msg}` : item.msg;
      })
      .join(" | ");
  }

  return "No fue posible completar el registro. Verifica los datos ingresados.";
}

function Registro() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [confirmarPassword, setConfirmarPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [mostrarConfirmar, setMostrarConfirmar] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");
  const [cargando, setCargando] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setExito("");

    const fullNameLimpio = fullName.trim();
    const correoLimpio = email.trim().toLowerCase();
    const telefonoLimpio = phone.trim();
    const direccionLimpia = address.trim();
    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (fullNameLimpio.length < 3) {
      setError("Por favor ingresa tu nombre completo (mínimo 3 caracteres).");
      return;
    }

    if (!regexEmail.test(correoLimpio)) {
      setError("Por favor ingresa un correo electrónico válido.");
      return;
    }

    if (!telefonoLimpio) {
      setError("Por favor ingresa tu número de teléfono.");
      return;
    }

    if (!direccionLimpia) {
      setError("Por favor ingresa tu dirección.");
      return;
    }

    if (password.length < 8 || password.length > 16) {
      setError("La contraseña debe tener entre 8 y 16 caracteres.");
      return;
    }

    if (password !== confirmarPassword) {
      setError("Las contraseñas no coinciden. Revisa ambos campos.");
      return;
    }

    setCargando(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          full_name: fullNameLimpio,
          email: correoLimpio,
          password,
          phone: telefonoLimpio,
          address: direccionLimpia,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(extraerMensajeError(data));
        setCargando(false);
        return;
      }

      setExito(
        data?.message ||
          "¡Cuenta creada con éxito! Redirigiendo al inicio de sesión..."
      );

      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1200);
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

      {/* Lado derecho: Tarjeta de registro */}
      <section className="sg-login-panel">
        <div className="sg-login-card">
          <div className="sg-login-heading">
            <h2>Crear Cuenta</h2>
            <p>Únete a nuestra comunidad</p>
          </div>

          <form onSubmit={handleSubmit} className="sg-login-form" noValidate>
            {error && (
              <div className="sg-login-error" role="alert">
                {error}
              </div>
            )}

            {exito && (
              <div className="sg-login-success" role="status">
                {exito}
              </div>
            )}

            <div className="sg-input-group">
              <label htmlFor="fullName">Nombre completo</label>
              <input
                type="text"
                id="fullName"
                name="full_name"
                placeholder="Tu nombre completo"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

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
              <label htmlFor="phone">Teléfono</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                placeholder="Ej. 3001234567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>

            <div className="sg-input-group">
              <label htmlFor="address">Dirección</label>
              <input
                type="text"
                id="address"
                name="address"
                placeholder="Tu dirección de residencia"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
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
                  placeholder="Entre 8 y 16 caracteres"
                  minLength={8}
                  maxLength={16}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="sg-eye-btn"
                  aria-label={
                    mostrarPassword
                      ? "Ocultar contraseña"
                      : "Mostrar contraseña"
                  }
                  onClick={() => setMostrarPassword((prev) => !prev)}
                >
                  <IconoOjo visible={mostrarPassword} />
                </button>
              </div>
            </div>

            <div className="sg-input-group">
              <label htmlFor="confirmarPassword">Confirmar contraseña</label>
              <div className="sg-password-wrapper">
                <input
                  type={mostrarConfirmar ? "text" : "password"}
                  id="confirmarPassword"
                  name="confirmarPassword"
                  placeholder="Repite tu contraseña"
                  minLength={8}
                  maxLength={16}
                  value={confirmarPassword}
                  onChange={(e) => setConfirmarPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="sg-eye-btn"
                  aria-label={
                    mostrarConfirmar
                      ? "Ocultar confirmación de contraseña"
                      : "Mostrar confirmación de contraseña"
                  }
                  onClick={() => setMostrarConfirmar((prev) => !prev)}
                >
                  <IconoOjo visible={mostrarConfirmar} />
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="sg-submit-btn sg-register-btn"
              disabled={cargando}
            >
              {cargando ? "Creando cuenta..." : "Crear cuenta"}
            </button>
          </form>

          <p className="sg-register-text">
            ¿Ya tienes cuenta?{" "}
            <Link to="/login" className="sg-register-link">
              Inicia sesión
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}

export default Registro;