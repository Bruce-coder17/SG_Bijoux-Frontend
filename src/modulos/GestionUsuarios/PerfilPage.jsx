import { useEffect, useState } from "react";
import api from "../../services/api";
import { obtenerSesionActual } from "../Autenticación&Usuarios/roles";
import "./PerfilPage.css";

export default function PerfilPage() {
  const sesion = obtenerSesionActual();
  const [form, setForm] = useState({
    per_nombre: "",
    per_apellido: "",
    per_correo: "",
    per_telefono: "",
    per_direccion: "",
    current_password: "",
    new_password: "",
  });
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let activo = true;
    async function cargarPerfil() {
      try {
        const res = await api.get("/users/me");
        if (!activo) return;
        const u = res.data || {};
        setForm((prev) => ({
          ...prev,
          per_nombre: u.per_nombre ?? "",
          per_apellido: u.per_apellido ?? "",
          per_correo: u.per_correo ?? "",
          per_telefono: u.per_telefono ?? "",
          per_direccion: u.per_direccion ?? "",
        }));
      } catch (err) {
        if (activo) setError(err.message || "No se pudo cargar el perfil.");
      } finally {
        if (activo) setCargando(false);
      }
    }
    cargarPerfil();
    return () => {
      activo = false;
    };
  }, []);

  if (sesion?.rol && sesion.rol !== "cliente") {
    return (
      <div className="perfil-page">
        <div className="perfil-card">
          <p className="perfil-subtitle">
            Esta sección está disponible solo para clientes.
          </p>
        </div>
      </div>
    );
  }

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setMensaje(null);
    setError(null);

    if (form.new_password && !form.current_password.trim()) {
      setError("Debes ingresar tu contraseña actual para cambiarla.");
      return;
    }

    setGuardando(true);
    try {
      const payload = {
        per_nombre: form.per_nombre.trim(),
        per_apellido: form.per_apellido.trim(),
        per_correo: form.per_correo.trim(),
        per_telefono: form.per_telefono.trim(),
        per_direccion: form.per_direccion.trim(),
      };
      if (form.new_password) {
        payload.current_password = form.current_password;
        payload.new_password = form.new_password;
      }

      await api.patch("/users/me", payload);
      setForm((prev) => ({ ...prev, current_password: "", new_password: "" }));
      setMensaje("Perfil actualizado correctamente.");
    } catch (err) {
      setError(err.message || "No se pudo actualizar el perfil.");
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <div className="perfil-page">
        <div className="perfil-card">
          <p className="perfil-subtitle">Cargando perfil...</p>
        </div>
      </div>
    );
  }

  const nombreCompleto =
    `${form.per_nombre.trim()} ${form.per_apellido.trim()}`.trim() ||
    "Tu nombre";
  const iniciales =
    `${form.per_nombre.trim().charAt(0)}${form.per_apellido.trim().charAt(0)}`
      .toUpperCase() || "SG";

  return (
    <div className="perfil-page">
      <div className="perfil-layout">
        {/* Vista previa en tiempo real del perfil */}
        <aside className="perfil-preview-card" aria-label="Vista previa del perfil">
          <div className="perfil-preview-badge">Vista previa</div>
          <div className="perfil-avatar">{iniciales}</div>
          <h2 className="perfil-preview-name">{nombreCompleto}</h2>
          <span className="perfil-preview-role">Cliente SG Bijoux</span>

          <div className="perfil-preview-details">
            <div className="perfil-preview-item">
              <span className="perfil-preview-label">Correo</span>
              <span className="perfil-preview-value">
                {form.per_correo.trim() || "Sin correo registrado"}
              </span>
            </div>
            <div className="perfil-preview-item">
              <span className="perfil-preview-label">Teléfono</span>
              <span className="perfil-preview-value">
                {form.per_telefono.trim() || "Sin teléfono registrado"}
              </span>
            </div>
            <div className="perfil-preview-item">
              <span className="perfil-preview-label">Dirección de entrega</span>
              <span className="perfil-preview-value">
                {form.per_direccion.trim() || "Sin dirección registrada"}
              </span>
            </div>
          </div>
        </aside>

        {/* Formulario de edición */}
        <div className="perfil-card">
          <div className="perfil-header">
            <h1 className="perfil-title">Mi Perfil</h1>
            <p className="perfil-subtitle">
              Consulta y actualiza tus datos personales y de contacto.
            </p>
          </div>

          {mensaje && (
            <div className="perfil-alert perfil-alert--exito">{mensaje}</div>
          )}
          {error && (
            <div className="perfil-alert perfil-alert--error">{error}</div>
          )}

          <form onSubmit={onSubmit} className="perfil-form">
            <div className="perfil-grid-2">
              <div className="perfil-field">
                <label htmlFor="per_nombre">Nombres</label>
                <input
                  id="per_nombre"
                  name="per_nombre"
                  value={form.per_nombre}
                  onChange={onChange}
                  required
                />
              </div>

              <div className="perfil-field">
                <label htmlFor="per_apellido">Apellidos</label>
                <input
                  id="per_apellido"
                  name="per_apellido"
                  value={form.per_apellido}
                  onChange={onChange}
                  required
                />
              </div>
            </div>

            <div className="perfil-grid-2">
              <div className="perfil-field">
                <label htmlFor="per_correo">Correo electrónico</label>
                <input
                  id="per_correo"
                  type="email"
                  name="per_correo"
                  value={form.per_correo}
                  onChange={onChange}
                  required
                />
              </div>

              <div className="perfil-field">
                <label htmlFor="per_telefono">Teléfono</label>
                <input
                  id="per_telefono"
                  name="per_telefono"
                  value={form.per_telefono}
                  onChange={onChange}
                  required
                />
              </div>
            </div>

            <div className="perfil-field">
              <label htmlFor="per_direccion">Dirección</label>
              <input
                id="per_direccion"
                name="per_direccion"
                value={form.per_direccion}
                onChange={onChange}
                required
              />
            </div>

            <hr className="perfil-divider" />
            <p className="perfil-section-label">Cambiar contraseña (opcional)</p>

            <div className="perfil-grid-2">
              <div className="perfil-field">
                <label htmlFor="current_password">Contraseña actual</label>
                <input
                  id="current_password"
                  type="password"
                  name="current_password"
                  value={form.current_password}
                  onChange={onChange}
                />
              </div>

              <div className="perfil-field">
                <label htmlFor="new_password">Nueva contraseña</label>
                <input
                  id="new_password"
                  type="password"
                  name="new_password"
                  value={form.new_password}
                  onChange={onChange}
                />
              </div>
            </div>

            <div className="perfil-actions">
              <button type="submit" className="perfil-btn" disabled={guardando}>
                {guardando ? "Guardando..." : "Guardar cambios"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}