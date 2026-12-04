import { useCallback, useEffect, useState } from "react";
import { obtenerSesionActual } from "../Autenticación&Usuarios/roles";
import { catalogoApi } from "./catalogoApi";

const FILTRO_VACIO = {
    key: "",
    label: "",
    filter_type: "select",
    optionsText: "",
    is_active: true,
    sort_order: 0,
};

export default function AdminFiltrosSection() {
    const sesion = obtenerSesionActual();
    const esAdmin = sesion?.rol === "admin";

    const [filtros, setFiltros] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [form, setForm] = useState(FILTRO_VACIO);
    const [mostrarForm, setMostrarForm] = useState(false);
    const [error, setError] = useState("");
    const [exito, setExito] = useState("");

    const cargarFiltros = useCallback(async () => {
        setCargando(true);
        setError("");
        try {
            const data = await catalogoApi.listarFiltros(false);
            setFiltros(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(err.message);
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        cargarFiltros();
    }, [cargarFiltros]);

    const handleGuardar = async (e) => {
        e.preventDefault();
        setGuardando(true);
        setError("");
        setExito("");
        try {
            const options = form.optionsText
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean);

            await catalogoApi.guardarFiltro({
                key: form.key.trim(),
                label: form.label.trim(),
                filter_type: form.filter_type,
                options: options.length > 0 ? options : null,
                is_active: form.is_active,
                sort_order: Number(form.sort_order || 0),
            });
            setExito("Filtro guardado correctamente.");
            setForm(FILTRO_VACIO);
            setMostrarForm(false);
            await cargarFiltros();
        } catch (err) {
            setError(err.message);
        } finally {
            setGuardando(false);
        }
    };

    const handleToggleActivo = async (filtro) => {
        setError("");
        setExito("");
        try {
            await catalogoApi.guardarFiltro({
                key: filtro.key,
                label: filtro.label,
                filter_type: filtro.filter_type,
                options: filtro.options,
                is_active: !filtro.is_active,
                sort_order: filtro.sort_order,
            });
            setExito(`Filtro "${filtro.label}" actualizado.`);
            await cargarFiltros();
        } catch (err) {
            setError(err.message);
        }
    };

    const handleEliminar = async (filtro) => {
        if (!filtro.id) {
            setError("Este filtro es predeterminado en memoria; guárdalo primero para administrarlo.");
            return;
        }
        setError("");
        setExito("");
        try {
            await catalogoApi.eliminarFiltro(filtro.id);
            setExito(`Filtro "${filtro.label}" eliminado.`);
            await cargarFiltros();
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <section>
            {error && <div className="cat-alert cat-alert--error">{error}</div>}
            {exito && <div className="cat-alert cat-alert--success">{exito}</div>}

            <div className="admin-action-bar">
                {esAdmin && (
                    <button
                        type="button"
                        className="cat-btn-admin cat-btn-admin--primary"
                        onClick={() => {
                            setForm(FILTRO_VACIO);
                            setMostrarForm((prev) => !prev);
                        }}
                    >
                        <i className="bi bi-sliders" />
                        {mostrarForm ? "Cerrar formulario" : "Crear / Editar filtro"}
                    </button>
                )}
            </div>

            {mostrarForm && esAdmin && (
                <form
                    className="card"
                    style={{ marginBottom: "20px" }}
                    onSubmit={handleGuardar}
                >
                    <div className="form-group">
                        <label>Clave única (ej. color, linea) *</label>
                        <input
                            type="text"
                            className="form-control"
                            required
                            value={form.key}
                            onChange={(e) => setForm({ ...form, key: e.target.value })}
                        />
                    </div>
                    <div className="form-group">
                        <label>Etiqueta visible *</label>
                        <input
                            type="text"
                            className="form-control"
                            required
                            value={form.label}
                            onChange={(e) => setForm({ ...form, label: e.target.value })}
                        />
                    </div>
                    <div className="form-group">
                        <label>Tipo de filtro</label>
                        <select
                            className="form-control"
                            value={form.filter_type}
                            onChange={(e) => setForm({ ...form, filter_type: e.target.value })}
                        >
                            <option value="select">Selección</option>
                            <option value="range">Rango numérico</option>
                            <option value="boolean">Booleano</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label>Opciones separadas por coma (opcional)</label>
                        <input
                            type="text"
                            className="form-control"
                            placeholder="Ej. Dorado, Plateado, Negro"
                            value={form.optionsText}
                            onChange={(e) => setForm({ ...form, optionsText: e.target.value })}
                        />
                    </div>
                    <button type="submit" className="btn-primary" disabled={guardando}>
                        {guardando ? "Guardando..." : "Guardar filtro"}
                    </button>
                </form>
            )}

            <div className="admin-table-wrap">
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>Clave</th>
                            <th>Etiqueta</th>
                            <th>Tipo</th>
                            <th>Estado</th>
                            {esAdmin && <th>Acciones</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {cargando ? (
                            <tr>
                                <td colSpan={esAdmin ? 5 : 4}>Cargando filtros...</td>
                            </tr>
                        ) : (
                            filtros.map((f) => (
                                <tr key={f.key}>
                                    <td>{f.key}</td>
                                    <td>{f.label}</td>
                                    <td>{f.filter_type}</td>
                                    <td>
                                        <span
                                            className={`cat-badge ${f.is_active ? "cat-badge--ok" : "cat-badge--off"
                                                }`}
                                        >
                                            {f.is_active ? "Activo" : "Inactivo"}
                                        </span>
                                    </td>
                                    {esAdmin && (
                                        <td style={{ display: "flex", gap: "8px" }}>
                                            <button
                                                type="button"
                                                className="cat-edit-icon-btn"
                                                title="Editar filtro"
                                                onClick={() => {
                                                    setForm({
                                                        key: f.key,
                                                        label: f.label,
                                                        filter_type: f.filter_type,
                                                        optionsText: Array.isArray(f.options)
                                                            ? f.options.join(", ")
                                                            : "",
                                                        is_active: f.is_active,
                                                        sort_order: f.sort_order || 0,
                                                    });
                                                    setMostrarForm(true);
                                                }}
                                            >
                                                <i className="bi bi-pencil" />
                                            </button>
                                            <button
                                                type="button"
                                                className="cat-btn-admin cat-btn-admin--outline"
                                                style={{ padding: "6px 12px" }}
                                                onClick={() => handleToggleActivo(f)}
                                            >
                                                {f.is_active ? "Desactivar" : "Activar"}
                                            </button>
                                            <button
                                                type="button"
                                                className="cat-btn-admin cat-btn-admin--outline"
                                                style={{ padding: "6px 12px" }}
                                                onClick={() => handleEliminar(f)}
                                            >
                                                Eliminar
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