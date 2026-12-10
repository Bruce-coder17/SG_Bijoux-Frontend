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

const FORMATO_FILTRO_LABELS = {
    select: "Lista de opciones",
    range: "Precio o medida",
    boolean: "Botón Sí / No",
};

function generarClaveDesdeNombre(texto) {
    return texto
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");
}

export default function TabFiltros() {
    const sesion = obtenerSesionActual();
    const esAdmin = sesion?.rol === "admin";

    const [filtros, setFiltros] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [form, setForm] = useState(FILTRO_VACIO);
    const [editando, setEditando] = useState(false);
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
            const nombreLimpio = form.label.trim();
            const claveFinal = editando
                ? form.key
                : generarClaveDesdeNombre(nombreLimpio);

            if (!claveFinal || claveFinal.length < 2) {
                setError("Escribe un nombre válido de al menos 2 letras.");
                setGuardando(false);
                return;
            }

            const options =
                form.filter_type === "select"
                    ? form.optionsText
                        .split(",")
                        .map((x) => x.trim())
                        .filter(Boolean)
                    : [];

            await catalogoApi.guardarFiltro({
                key: claveFinal,
                label: nombreLimpio,
                filter_type: form.filter_type,
                options: options.length > 0 ? options : null,
                is_active: form.is_active,
                sort_order: Number(form.sort_order || 0),
            });
            setExito("Filtro guardado correctamente.");
            setForm(FILTRO_VACIO);
            setEditando(false);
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
            setError("Este filtro es predeterminado; guárdalo primero para poder administrarlo.");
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

    const formatearOpciones = (opciones) => {
        if (Array.isArray(opciones) && opciones.length > 0) {
            return opciones.join(", ");
        }
        return "—";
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
                            setEditando(false);
                            setMostrarForm((prev) => !prev);
                        }}
                    >
                        <i className="bi bi-sliders" />
                        {mostrarForm ? "Cerrar formulario" : "Nuevo filtro"}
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
                        <label>Nombre del filtro *</label>
                        <input
                            type="text"
                            className="form-control"
                            placeholder="Ej. Material, Color, En promoción"
                            required
                            value={form.label}
                            onChange={(e) => setForm({ ...form, label: e.target.value })}
                        />
                        <small style={{ color: "#6b6257", display: "block", marginTop: "4px" }}>
                            Así aparecerá este filtro en el catálogo para tus clientes.
                        </small>
                    </div>

                    <div className="form-group">
                        <label>¿Cómo elegirá el cliente?</label>
                        <select
                            className="form-control"
                            value={form.filter_type}
                            onChange={(e) => setForm({ ...form, filter_type: e.target.value })}
                        >
                            <option value="select">
                                Escoger de una lista (ej. Oro, Plata, Acero)
                            </option>
                            <option value="boolean">
                                Activar o desactivar (Sí / No)
                            </option>
                            <option value="range">
                                Por precio o medida (mínimo / máximo)
                            </option>
                        </select>
                    </div>

                    {form.filter_type === "select" && (
                        <div className="form-group">
                            <label>Opciones que podrá elegir el cliente</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="Ej. Oro laminado, Plata, Acero inoxidable"
                                value={form.optionsText}
                                onChange={(e) =>
                                    setForm({ ...form, optionsText: e.target.value })
                                }
                            />
                            <small style={{ color: "#6b6257", display: "block", marginTop: "4px" }}>
                                Separa cada opción con una coma (,).
                            </small>
                        </div>
                    )}

                    <button type="submit" className="btn-primary" disabled={guardando}>
                        {guardando
                            ? "Guardando..."
                            : editando
                                ? "Guardar cambios"
                                : "Crear filtro"}
                    </button>
                </form>
            )}

            <div className="admin-table-wrap">
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>Nombre del filtro</th>
                            <th>Cómo funciona</th>
                            <th>Opciones</th>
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
                                    <td>{f.label}</td>
                                    <td>{FORMATO_FILTRO_LABELS[f.filter_type] || f.filter_type}</td>
                                    <td>{formatearOpciones(f.options)}</td>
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
                                                    setEditando(true);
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