import { useCallback, useEffect, useState } from "react";
import { obtenerSesionActual } from "../Autenticación&Usuarios/roles";
import { catalogoApi } from "./catalogoApi";

const FORM_VACIO = { name: "", description: "" };

export default function AdminCategoriasSection() {
    const sesion = obtenerSesionActual();
    const esAdmin = sesion?.rol === "admin";

    const [categorias, setCategorias] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [busqueda, setBusqueda] = useState("");
    const [filtroEstado, setFiltroEstado] = useState("TODAS");
    const [error, setError] = useState("");
    const [exito, setExito] = useState("");

    const [modoForm, setModoForm] = useState(null);
    const [categoriaEditando, setCategoriaEditando] = useState(null);
    const [form, setForm] = useState(FORM_VACIO);

    // [SYS-FR-010] Consultar categorías
    const cargarCategorias = useCallback(async () => {
        setCargando(true);
        setError("");
        try {
            const isActiveParam =
                filtroEstado === "ACTIVAS"
                    ? true
                    : filtroEstado === "INACTIVAS"
                        ? false
                        : null;
            const data = await catalogoApi.listarCategorias({
                search: busqueda,
                isActive: isActiveParam,
            });
            setCategorias(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(err.message);
        } finally {
            setCargando(false);
        }
    }, [busqueda, filtroEstado]);

    useEffect(() => {
        cargarCategorias();
    }, [cargarCategorias]);

    const cerrarFormulario = () => {
        setModoForm(null);
        setCategoriaEditando(null);
        setForm(FORM_VACIO);
    };

    // [SYS-FR-008] Abrir formulario de registro
    const abrirCrear = () => {
        setError("");
        setExito("");
        setCategoriaEditando(null);
        setForm(FORM_VACIO);
        setModoForm("crear");
    };

    // [SYS-FR-009] Abrir formulario de actualización
    const abrirEditar = (cat) => {
        setError("");
        setExito("");
        setCategoriaEditando(cat);
        setForm({
            name: cat.name || "",
            description: cat.description || "",
        });
        setModoForm("editar");
    };

    // [SYS-FR-008 & SYS-FR-009] Guardar creación o actualización
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.name.trim()) {
            setError("El nombre de la categoría es obligatorio.");
            return;
        }

        setGuardando(true);
        setError("");
        setExito("");
        try {
            if (modoForm === "crear") {
                await catalogoApi.crearCategoria({
                    name: form.name.trim(),
                    description: form.description.trim() || null,
                });
                setExito("Categoría registrada correctamente.");
            } else if (modoForm === "editar" && categoriaEditando) {
                await catalogoApi.actualizarCategoria(categoriaEditando.id, {
                    name: form.name.trim(),
                    description: form.description.trim() || null,
                });
                setExito("Categoría actualizada correctamente.");
            }
            cerrarFormulario();
            await cargarCategorias();
        } catch (err) {
            setError(err.message);
        } finally {
            setGuardando(false);
        }
    };

    // [SYS-FR-011] Desactivar (o reactivar) categoría respetando RN-006
    const handleCambiarEstado = async (cat) => {
        setError("");
        setExito("");
        try {
            if (cat.is_active) {
                await catalogoApi.desactivarCategoria(cat.id);
                setExito(`Categoría "${cat.name}" desactivada.`);
            } else {
                await catalogoApi.actualizarCategoria(cat.id, { is_active: true });
                setExito(`Categoría "${cat.name}" reactivada.`);
            }
            await cargarCategorias();
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <section>
            {error && <div className="cat-alert cat-alert--error">{error}</div>}
            {exito && <div className="cat-alert cat-alert--success">{exito}</div>}

            <div className="admin-action-bar">
                <div className="admin-action-buttons">
                    {esAdmin && (
                        <button
                            type="button"
                            className="cat-btn-admin cat-btn-admin--primary"
                            onClick={abrirCrear}
                        >
                            <i className="bi bi-plus-circle" />
                            Registrar categoría
                        </button>
                    )}
                </div>

                <div className="cat-filters-row">
                    <input
                        type="text"
                        className="cat-pill-input"
                        style={{ width: "220px", paddingLeft: "16px" }}
                        placeholder="Consultar categoría..."
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                    />
                    <select
                        className="cat-pill-select"
                        value={filtroEstado}
                        onChange={(e) => setFiltroEstado(e.target.value)}
                    >
                        <option value="TODAS">Todas</option>
                        <option value="ACTIVAS">Activas</option>
                        <option value="INACTIVAS">Inactivas</option>
                    </select>
                </div>
            </div>

            {modoForm && esAdmin && (
                <form className="card" style={{ marginBottom: "20px" }} onSubmit={handleSubmit}>
                    <div className="cat-modal-header">
                        <h3>
                            {modoForm === "crear"
                                ? "Registrar categoría"
                                : `Actualizar categoría: ${categoriaEditando?.name}`}
                        </h3>
                        <button
                            type="button"
                            className="cat-modal-close"
                            onClick={cerrarFormulario}
                        >
                            <i className="bi bi-x-lg" />
                        </button>
                    </div>

                    <div className="form-group">
                        <label>Nombre de la categoría *</label>
                        <input
                            type="text"
                            className="form-control"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            placeholder="Ej. Collares"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Descripción (opcional)</label>
                        <textarea
                            className="form-control"
                            rows={3}
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                            placeholder="Descripción breve de la categoría..."
                        />
                    </div>

                    <div style={{ display: "flex", gap: "10px" }}>
                        <button type="submit" className="btn-primary" disabled={guardando}>
                            {guardando ? "Guardando..." : "Guardar"}
                        </button>
                        <button
                            type="button"
                            className="btn-secondary"
                            onClick={cerrarFormulario}
                        >
                            Cancelar
                        </button>
                    </div>
                </form>
            )}

            <div className="admin-table-wrap">
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Nombre</th>
                            <th>Descripción</th>
                            <th>Estado</th>
                            {esAdmin && <th>Acciones</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {cargando ? (
                            <tr>
                                <td colSpan={esAdmin ? 5 : 4}>Cargando categorías...</td>
                            </tr>
                        ) : categorias.length === 0 ? (
                            <tr>
                                <td colSpan={esAdmin ? 5 : 4}>No hay categorías registradas.</td>
                            </tr>
                        ) : (
                            categorias.map((cat) => (
                                <tr key={cat.id}>
                                    <td>{cat.id}</td>
                                    <td>{cat.name}</td>
                                    <td>{cat.description || "—"}</td>
                                    <td>
                                        <span
                                            className={`cat-badge ${cat.is_active ? "cat-badge--ok" : "cat-badge--off"
                                                }`}
                                        >
                                            {cat.is_active ? "Activa" : "Inactiva"}
                                        </span>
                                    </td>
                                    {esAdmin && (
                                        <td style={{ display: "flex", gap: "8px" }}>
                                            <button
                                                type="button"
                                                className="cat-edit-icon-btn"
                                                title="Actualizar categoría"
                                                onClick={() => abrirEditar(cat)}
                                            >
                                                <i className="bi bi-pencil" />
                                            </button>
                                            <button
                                                type="button"
                                                className="cat-btn-admin cat-btn-admin--outline"
                                                style={{ padding: "6px 12px" }}
                                                onClick={() => handleCambiarEstado(cat)}
                                            >
                                                {cat.is_active ? "Desactivar" : "Activar"}
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}