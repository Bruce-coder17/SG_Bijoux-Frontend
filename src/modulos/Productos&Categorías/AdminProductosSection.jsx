import { useCallback, useEffect, useState } from "react";
import { catalogoApi } from "./catalogoApi";

const PRODUCTO_VACIO = {
    sku: "",
    name: "",
    category_id: "",
    price: "",
    cost: "",
    stock: 0,
    line: "",
    color: "",
    size: "",
    description: "",
    image_url: "",
};

export default function AdminProductosSection() {
    const [productos, setProductos] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [busqueda, setBusqueda] = useState("");
    const [error, setError] = useState("");
    const [exito, setExito] = useState("");

    // [SYS-FR-005] Formulario de registro
    const [mostrarCrear, setMostrarCrear] = useState(false);
    const [formCrear, setFormCrear] = useState(PRODUCTO_VACIO);

    const cargarDatos = useCallback(async () => {
        setCargando(true);
        setError("");
        try {
            const [prods, cats] = await Promise.all([
                catalogoApi.listarProductos({ q: busqueda, incluirInactivos: true }),
                catalogoApi.listarCategorias({ isActive: true }),
            ]);
            setProductos(Array.isArray(prods) ? prods : []);
            setCategorias(Array.isArray(cats) ? cats : []);
        } catch (err) {
            setError(err.message);
        } finally {
            setCargando(false);
        }
    }, [busqueda]);

    useEffect(() => {
        cargarDatos();
    }, [cargarDatos]);

    // [SYS-FR-005] Registrar nuevo producto
    const handleCrearProducto = async (e) => {
        e.preventDefault();
        setGuardando(true);
        setError("");
        setExito("");
        try {
            await catalogoApi.crearProducto({
                sku: formCrear.sku.trim(),
                name: formCrear.name.trim(),
                category_id: Number(formCrear.category_id),
                price: Number(formCrear.price),
                cost: formCrear.cost !== "" ? Number(formCrear.cost) : null,
                stock: Number(formCrear.stock || 0),
                line: formCrear.line.trim() || null,
                color: formCrear.color.trim() || null,
                size: formCrear.size.trim() || null,
                description: formCrear.description.trim() || null,
                image_url: formCrear.image_url.trim() || null,
            });
            setExito("Producto registrado correctamente.");
            setMostrarCrear(false);
            setFormCrear(PRODUCTO_VACIO);
            await cargarDatos();
        } catch (err) {
            setError(err.message);
        } finally {
            setGuardando(false);
        }
    };

    return (
        <section>
            {error && <div className="cat-alert cat-alert--error">{error}</div>}
            {exito && <div className="cat-alert cat-alert--success">{exito}</div>}

            <div className="admin-action-bar">
                <div className="admin-action-buttons">
                    <button
                        type="button"
                        className="cat-btn-admin cat-btn-admin--primary"
                        onClick={() => {
                            setMostrarCrear((prev) => !prev);
                            setError("");
                            setExito("");
                        }}
                    >
                        <i className="bi bi-plus-circle" />
                        {mostrarCrear ? "Cerrar formulario" : "Registrar producto"}
                    </button>
                </div>

                <input
                    type="text"
                    className="cat-pill-input"
                    style={{ width: "260px", paddingLeft: "16px" }}
                    placeholder="Consultar producto por nombre o SKU..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                />
            </div>

            {/* [SYS-FR-005] Formulario de Registro */}
            {mostrarCrear && (
                <form
                    className="card"
                    style={{ marginBottom: "20px" }}
                    onSubmit={handleCrearProducto}
                >
                    <h3 style={{ marginBottom: "16px" }}>Registrar nuevo producto</h3>

                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                            gap: "12px",
                        }}
                    >
                        <div className="form-group">
                            <label>Código SKU (alfanumérico) *</label>
                            <input
                                type="text"
                                className="form-control"
                                required
                                value={formCrear.sku}
                                onChange={(e) =>
                                    setFormCrear({ ...formCrear, sku: e.target.value })
                                }
                            />
                        </div>

                        <div className="form-group">
                            <label>Nombre *</label>
                            <input
                                type="text"
                                className="form-control"
                                required
                                value={formCrear.name}
                                onChange={(e) =>
                                    setFormCrear({ ...formCrear, name: e.target.value })
                                }
                            />
                        </div>

                        <div className="form-group">
                            <label>Categoría *</label>
                            <select
                                className="form-control"
                                required
                                value={formCrear.category_id}
                                onChange={(e) =>
                                    setFormCrear({ ...formCrear, category_id: e.target.value })
                                }
                            >
                                <option value="">Selecciona una categoría</option>
                                {categorias.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label>Precio (COP) *</label>
                            <input
                                type="number"
                                min="1"
                                step="0.01"
                                className="form-control"
                                required
                                value={formCrear.price}
                                onChange={(e) =>
                                    setFormCrear({ ...formCrear, price: e.target.value })
                                }
                            />
                        </div>

                        <div className="form-group">
                            <label>Costo (COP)</label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                className="form-control"
                                value={formCrear.cost}
                                onChange={(e) =>
                                    setFormCrear({ ...formCrear, cost: e.target.value })
                                }
                            />
                        </div>

                        <div className="form-group">
                            <label>Stock *</label>
                            <input
                                type="number"
                                min="0"
                                className="form-control"
                                required
                                value={formCrear.stock}
                                onChange={(e) =>
                                    setFormCrear({ ...formCrear, stock: e.target.value })
                                }
                            />
                        </div>

                        <div className="form-group">
                            <label>Línea</label>
                            <input
                                type="text"
                                className="form-control"
                                value={formCrear.line}
                                onChange={(e) =>
                                    setFormCrear({ ...formCrear, line: e.target.value })
                                }
                            />
                        </div>

                        <div className="form-group">
                            <label>Color</label>
                            <input
                                type="text"
                                className="form-control"
                                value={formCrear.color}
                                onChange={(e) =>
                                    setFormCrear({ ...formCrear, color: e.target.value })
                                }
                            />
                        </div>

                        <div className="form-group">
                            <label>Tamaño</label>
                            <input
                                type="text"
                                className="form-control"
                                value={formCrear.size}
                                onChange={(e) =>
                                    setFormCrear({ ...formCrear, size: e.target.value })
                                }
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Descripción</label>
                        <textarea
                            className="form-control"
                            rows={2}
                            value={formCrear.description}
                            onChange={(e) =>
                                setFormCrear({ ...formCrear, description: e.target.value })
                            }
                        />
                    </div>

                    <div className="form-group">
                        <label>Imagen (URL o espacio reservado para carga futura)</label>
                        <input
                            type="text"
                            className="form-control"
                            placeholder="Espacio reservado para agregar imagen..."
                            value={formCrear.image_url}
                            onChange={(e) =>
                                setFormCrear({ ...formCrear, image_url: e.target.value })
                            }
                        />
                    </div>

                    <button type="submit" className="btn-primary" disabled={guardando}>
                        {guardando ? "Registrando..." : "Guardar producto"}
                    </button>
                </form>
            )}

            {/* Tabla de consulta de productos */}
            <div className="admin-table-wrap">
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>SKU</th>
                            <th>Nombre</th>
                            <th>Categoría</th>
                            <th>Precio</th>
                            <th>Stock</th>
                            <th>Estado</th>
                        </tr>
                    </thead>
                    <tbody>
                        {cargando ? (
                            <tr>
                                <td colSpan={6}>Cargando productos...</td>
                            </tr>
                        ) : productos.length === 0 ? (
                            <tr>
                                <td colSpan={6}>No hay productos registrados.</td>
                            </tr>
                        ) : (
                            productos.map((prod) => (
                                <tr key={prod.id}>
                                    <td>{prod.sku}</td>
                                    <td>{prod.name}</td>
                                    <td>{prod.category_name || prod.category_id}</td>
                                    <td>${Number(prod.price).toLocaleString("es-CO")}</td>
                                    <td>{prod.stock}</td>
                                    <td>
                                        <span
                                            className={`cat-badge ${prod.is_active ? "cat-badge--ok" : "cat-badge--off"
                                                }`}
                                        >
                                            {prod.is_active ? "Activo" : "Suspendido"}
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