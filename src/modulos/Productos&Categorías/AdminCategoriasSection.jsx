import { useCallback, useEffect, useState } from "react";
import { catalogoApi } from "./catalogoApi";

export default function AdminCategoriasSection() {
    const [categorias, setCategorias] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [busqueda, setBusqueda] = useState("");
    const [filtroEstado, setFiltroEstado] = useState("TODAS");
    const [error, setError] = useState("");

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

    return (
        <section>
            {error && <div className="cat-alert cat-alert--error">{error}</div>}

            <div className="admin-action-bar">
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

            <div className="admin-table-wrap">
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Nombre</th>
                            <th>Descripción</th>
                            <th>Estado</th>
                        </tr>
                    </thead>
                    <tbody>
                        {cargando ? (
                            <tr>
                                <td colSpan={4}>Cargando categorías...</td>
                            </tr>
                        ) : categorias.length === 0 ? (
                            <tr>
                                <td colSpan={4}>No hay categorías registradas.</td>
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
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}