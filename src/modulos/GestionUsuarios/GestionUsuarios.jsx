// Módulo 6 - Gestión de Usuarios (SG Bijoux)
import { useCallback, useEffect, useMemo, useState } from "react";
import "./GestionUsuarios.css";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const FORM_INICIAL = {
  per_nombre: "",
  per_apellido: "",
  per_correo: "",
  user_name: "",
  password: "",
  role_name: "CLIENTE",
};

// Helper único para peticiones autenticadas a la API
async function apiFetch(path, options = {}) {
  const token = localStorage.getItem("access_token");
  if (!token) throw new Error("No hay sesión activa. Inicia sesión nuevamente.");

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detalle = Array.isArray(data?.detail)
      ? data.detail.map((d) => d.msg).join(" | ")
      : data?.detail;
    throw new Error(detalle || "Error en la solicitud.");
  }
  return data;
}

function validarPassword(password) {
  if (password.length < 8 || password.length > 16) return "La contraseña debe tener entre 8 y 16 caracteres.";
  if (!/[A-Z]/.test(password)) return "Debe incluir al menos una mayúscula.";
  if (!/[a-z]/.test(password)) return "Debe incluir al menos una minúscula.";
  if (!/[0-9]/.test(password)) return "Debe incluir al menos un número.";
  return "";
}

function obtenerIniciales(nombre, apellido) {
  return `${(nombre || "")[0] || ""}${(apellido || "")[0] || ""}`.toUpperCase() || "U";
}

function GestionUsuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  // Filtros
  const [filtroRol, setFiltroRol] = useState("TODOS");
  const [filtroEstado, setFiltroEstado] = useState("TODOS");
  const [busqueda, setBusqueda] = useState("");

  // Mensajes
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");

  // Modal unificado: null | "crear" | "ver" | "editar"
  const [modal, setModal] = useState(null);
  const [usuarioActivo, setUsuarioActivo] = useState(null);
  const [form, setForm] = useState(FORM_INICIAL);

  // Listar usuarios (GET /api/v1/users)
  const cargarUsuarios = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const data = await apiFetch("/api/v1/users?limit=100");
      setUsuarios(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarUsuarios();
  }, [cargarUsuarios]);

  const resumen = useMemo(() => {
    const upper = (r) => (r || "").toUpperCase();
    return {
      total: usuarios.length,
      admins: usuarios.filter((u) => ["ADMIN", "SUPER_ADMIN"].includes(upper(u.role_name))).length,
      vendedores: usuarios.filter((u) => upper(u.role_name) === "VENDEDOR").length,
      clientes: usuarios.filter((u) => upper(u.role_name) === "CLIENTE").length,
    };
  }, [usuarios]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return usuarios.filter((u) => {
      const rol = (u.role_name || "").toUpperCase();
      if (filtroRol === "ADMIN" && !["ADMIN", "SUPER_ADMIN"].includes(rol)) return false;
      if (filtroRol === "VENDEDOR" && rol !== "VENDEDOR") return false;
      if (filtroRol === "CLIENTE" && rol !== "CLIENTE") return false;
      if (filtroEstado === "ACTIVOS" && !u.is_active) return false;
      if (filtroEstado === "SUSPENDIDOS" && u.is_active) return false;
      if (!q) return true;
      return [u.per_nombre, u.per_apellido, u.per_correo, u.user_name].some((v) =>
        (v || "").toLowerCase().includes(q)
      );
    });
  }, [usuarios, filtroRol, filtroEstado, busqueda]);

  const cerrarModal = () => {
    setModal(null);
    setUsuarioActivo(null);
    setForm(FORM_INICIAL);
  };

  // Abrir modal en modo crear o editar
  const abrirFormulario = (modo, usuario = null) => {
    setError("");
    setExito("");
    setUsuarioActivo(usuario);
    setForm(
      usuario
        ? {
            per_nombre: usuario.per_nombre || "",
            per_apellido: usuario.per_apellido || "",
            per_correo: usuario.per_correo || "",
            user_name: usuario.user_name || "",
            password: "",
            role_name: usuario.role_name || "CLIENTE",
          }
        : FORM_INICIAL
    );
    setModal(modo);
  };

  // Ver usuario (GET /api/v1/users/{user_id})
  const handleVer = async (id) => {
    setError("");
    setModal("ver");
    setUsuarioActivo({ id_usuario: id });
    try {
      const data = await apiFetch(`/api/v1/users/${id}`);
      setUsuarioActivo(data);
    } catch (err) {
      setError(err.message);
    }
  };

  // Guardar Crear (POST /api/v1/users) o Editar (PATCH /api/v1/users/{user_id})
  const handleGuardar = async (e) => {
    e.preventDefault();
    setError("");
    setExito("");

    const payload = {
      per_nombre: form.per_nombre.trim(),
      per_apellido: form.per_apellido.trim(),
      per_correo: form.per_correo.trim().toLowerCase(),
      user_name: form.user_name.trim(),
      role_name: form.role_name,
    };

    if (payload.per_nombre.length < 2 || payload.per_apellido.length < 2) {
      return setError("Nombre y apellido deben tener al menos 2 caracteres.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.per_correo)) {
      return setError("Ingresa un correo electrónico válido.");
    }
    if (payload.user_name.length < 3) {
      return setError("El nombre de usuario debe tener al menos 3 caracteres.");
    }

    if (modal === "crear") {
      const errPwd = validarPassword(form.password);
      if (errPwd) return setError(errPwd);
      payload.password = form.password;
      payload.role_name = form.role_name;
    }

    setGuardando(true);
    try {
      if (modal === "crear") {
        const creado = await apiFetch("/api/v1/users", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setUsuarios((prev) => [creado, ...prev]);
        setExito(`Usuario "${creado.user_name}" creado.`);
      } else {
        const actualizado = await apiFetch(`/api/v1/users/${usuarioActivo.id_usuario}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setUsuarios((prev) =>
          prev.map((u) => (u.id_usuario === usuarioActivo.id_usuario ? actualizado : u))
        );
        setExito(`Usuario "${actualizado.user_name}" actualizado.`);
      }
      cerrarModal();
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  };

  // Activar o suspender (PATCH /api/v1/users/{user_id}/status)
  const handleEstado = async (usuario) => {
    setError("");
    setExito("");
    const nuevoEstado = !usuario.is_active;
    try {
      const actualizado = await apiFetch(`/api/v1/users/${usuario.id_usuario}/status`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: nuevoEstado }),
      });
      setUsuarios((prev) =>
        prev.map((u) => (u.id_usuario === usuario.id_usuario ? actualizado : u))
      );
      setExito(`Usuario "${actualizado.user_name}" ${nuevoEstado ? "activado" : "suspendido"}.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const badgeRol = (rol) => {
    const r = (rol || "").toUpperCase();
    if (r === "ADMIN" || r === "SUPER_ADMIN") return "gu-badge gu-role-admin";
    if (r === "VENDEDOR") return "gu-badge gu-role-vendedor";
    return "gu-badge gu-role-cliente";
  };

  const setCampo = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  return (
    <div className="gu-container">
      <div className="gu-header">
        <div>
          <h1 className="gu-title">Gestión de Usuarios</h1>
          <p className="gu-subtitle">Administra cuentas, roles y estados de acceso de SG Bijoux</p>
        </div>
        <button type="button" className="gu-btn-primary" onClick={() => abrirFormulario("crear")}>
          + Crear usuario
        </button>
      </div>

      {error && !modal && <div className="gu-alert gu-alert-error">{error}</div>}
      {exito && <div className="gu-alert gu-alert-success">{exito}</div>}

      {/* Tarjetas por rol */}
      <div className="gu-stats-grid">
        {[
          ["TODOS", "Total Usuarios", resumen.total, "ALL"],
          ["ADMIN", "Administradores", resumen.admins, "ADM"],
          ["VENDEDOR", "Vendedores", resumen.vendedores, "VEN"],
          ["CLIENTE", "Clientes", resumen.clientes, "CLI"],
        ].map(([clave, titulo, valor, icono]) => (
          <button
            key={clave}
            type="button"
            className={`gu-stat-card ${filtroRol === clave ? "active" : ""}`}
            onClick={() => setFiltroRol(clave)}
          >
            <div>
              <span className="gu-stat-label">{titulo}</span>
              <span className="gu-stat-value">{valor}</span>
            </div>
            <span className="gu-stat-icon">{icono}</span>
          </button>
        ))}
      </div>

      {/* Filtros */}
      <div className="gu-toolbar">
        <div className="gu-search-box">
          <input
            type="text"
            className="gu-search-input"
            placeholder="Buscar por nombre, usuario o correo..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        <div className="gu-filter-group">
          <select className="gu-select" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
            <option value="TODOS">Todos los estados</option>
            <option value="ACTIVOS">Activos</option>
            <option value="SUSPENDIDOS">Suspendidos</option>
          </select>

          {(filtroRol !== "TODOS" || filtroEstado !== "TODOS" || busqueda.trim()) && (
            <button
              type="button"
              className="gu-btn-secondary"
              onClick={() => {
                setFiltroRol("TODOS");
                setFiltroEstado("TODOS");
                setBusqueda("");
              }}
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {/* Tabla */}
      <div className="gu-table-card">
        <div className="gu-table-wrapper">
          <table className="gu-table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Correo electrónico</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan={5} className="gu-empty-state">Cargando usuarios...</td>
                </tr>
              ) : filtrados.length === 0 ? (
                <tr>
                  <td colSpan={5} className="gu-empty-state">No hay usuarios para mostrar.</td>
                </tr>
              ) : (
                filtrados.map((u) => {
                  const esSuperAdmin = (u.role_name || "").toUpperCase() === "SUPER_ADMIN";
                  return (
                    <tr key={u.id_usuario}>
                      <td>
                        <div className="gu-user-cell">
                          <div className="gu-avatar">{obtenerIniciales(u.per_nombre, u.per_apellido)}</div>
                          <div>
                            <span className="gu-user-name">{u.per_nombre} {u.per_apellido}</span>
                            <span className="gu-user-handle">@{u.user_name}</span>
                          </div>
                        </div>
                      </td>
                      <td>{u.per_correo}</td>
                      <td><span className={badgeRol(u.role_name)}>{u.role_name}</span></td>
                      <td>
                        <span className={`gu-badge ${u.is_active ? "gu-status-active" : "gu-status-inactive"}`}>
                          {u.is_active ? "Activo" : "Suspendido"}
                        </span>
                      </td>
                      <td>
                        <div className="gu-actions">
                          <button type="button" className="gu-action-btn" onClick={() => handleVer(u.id_usuario)}>
                            Ver
                          </button>
                          <button
                            type="button"
                            className="gu-action-btn"
                            disabled={esSuperAdmin}
                            onClick={() => abrirFormulario("editar", u)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className={`gu-action-btn ${u.is_active ? "danger" : "success"}`}
                            disabled={esSuperAdmin}
                            onClick={() => handleEstado(u)}
                          >
                            {u.is_active ? "Suspender" : "Activar"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal único para Ver / Crear / Editar */}
      {modal && (
        <div className="gu-modal-backdrop" onClick={cerrarModal}>
          <div className="gu-modal" onClick={(e) => e.stopPropagation()}>
            <div className="gu-modal-header">
              <h2>
                {modal === "ver" && "Detalle del usuario"}
                {modal === "crear" && "Crear nuevo usuario"}
                {modal === "editar" && `Editar @${usuarioActivo?.user_name || ""}`}
              </h2>
              <button type="button" className="gu-modal-close" onClick={cerrarModal}>×</button>
            </div>

            {error && <div className="gu-alert gu-alert-error">{error}</div>}

            {modal === "ver" ? (
              <div className="gu-form-grid">
                <div className="gu-field"><label>ID</label><input readOnly value={usuarioActivo?.id_usuario ?? ""} /></div>
                <div className="gu-field"><label>Usuario</label><input readOnly value={usuarioActivo?.user_name || ""} /></div>
                <div className="gu-field">
                  <label>Nombre completo</label>
                  <input readOnly value={`${usuarioActivo?.per_nombre || ""} ${usuarioActivo?.per_apellido || ""}`} />
                </div>
                <div className="gu-field"><label>Correo</label><input readOnly value={usuarioActivo?.per_correo || ""} /></div>
                <div className="gu-field"><label>Rol</label><input readOnly value={usuarioActivo?.role_name || ""} /></div>
                <div className="gu-field">
                  <label>Estado</label>
                  <input readOnly value={usuarioActivo?.is_active ? "Activo" : "Suspendido"} />
                </div>
                <div className="gu-modal-footer full">
                  <button type="button" className="gu-btn-secondary" onClick={cerrarModal}>Cerrar</button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleGuardar} noValidate>
                <div className="gu-form-grid">
                  <div className="gu-field">
                    <label>Nombre *</label>
                    <input name="per_nombre" value={form.per_nombre} onChange={setCampo} required />
                  </div>
                  <div className="gu-field">
                    <label>Apellido *</label>
                    <input name="per_apellido" value={form.per_apellido} onChange={setCampo} required />
                  </div>
                  <div className="gu-field">
                    <label>Correo *</label>
                    <input name="per_correo" type="email" value={form.per_correo} onChange={setCampo} required />
                  </div>
                  <div className="gu-field">
                    <label>Usuario *</label>
                    <input name="user_name" value={form.user_name} onChange={setCampo} required />
                  </div>
                  {modal === "crear" && (
                    <div className="gu-field">
                      <label>Contraseña *</label>
                      <input name="password" type="password" value={form.password} onChange={setCampo} required />
                    </div>
                  )}
                  <div className="gu-field">
                    <label>Rol *</label>
                    <select name="role_name" value={form.role_name} onChange={setCampo}>
                      <option value="CLIENTE">CLIENTE</option>
                      <option value="VENDEDOR">VENDEDOR</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </div>
                </div>
                <div className="gu-modal-footer">
                  <button type="button" className="gu-btn-secondary" onClick={cerrarModal}>Cancelar</button>
                  <button type="submit" className="gu-btn-primary" disabled={guardando}>
                    {guardando ? "Guardando..." : "Guardar"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default GestionUsuarios;