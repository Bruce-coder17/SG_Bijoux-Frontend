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

const CAMPOS_EDITABLES = [
    { key: "sku", label: "Código (SKU)", type: "text" },
    { key: "name", label: "Nombre", type: "text" },
    { key: "category_id", label: "Categoría", type: "select_categoria" },
    { key: "price", label: "Precio (COP)", type: "number" },
    { key: "cost", label: "Costo (COP)", type: "number" },
    { key: "stock", label: "Stock", type: "number" },
    { key: "line", label: "Línea", type: "text" },
    { key: "color", label: "Color", type: "text" },
    { key: "size", label: "Tamaño", type: "text" },
    { key: "description", label: "Descripción", type: "textarea" },
];

function formatCOP(value) {
    return `$${Number(value || 0).toLocaleString("es-CO")}`;
}

export default function TabProductos() {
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

    // [SYS-FR-006] Ficha de detalle con edición dinámica por campo
    const [productoActivo, setProductoActivo] = useState(null);
    const [campoEditando, setCampoEditando] = useState(null);
    const [valorCampo, setValorCampo] = useState("");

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

    // [SYS-FR-006] Iniciar edición de un solo campo
    const iniciarEdicionCampo = (key) => {
        setCampoEditando(key);
        setValorCampo(productoActivo?.[key] ?? "");
    };

    // [SYS-FR-006] Guardar campo editado
    const guardarCampoEditado = async (key) => {
        if (!productoActivo) return;
        setGuardando(true);
        setError("");
        setExito("");
        try {
            let valorFinal = valorCampo;
            if (["category_id", "stock"].includes(key)) {
                valorFinal = Number(valorCampo);
            } else if (["price", "cost"].includes(key)) {
                valorFinal = valorCampo === "" ? null : Number(valorCampo);
            } else {
                valorFinal = String(valorCampo).trim() || null;
            }

            const actualizado = await catalogoApi.actualizarProducto(productoActivo.id, {
                [key]: valorFinal,
            });
            setProductoActivo(actualizado);
            setCampoEditando(null);
            setExito("Campo actualizado correctamente.");
            await cargarDatos();
        } catch (err) {
            setError(err.message);
        } finally {
            setGuardando(false);
        }
    };

    // [SYS-FR-007] Suspender o reactivar lógicamente un producto
    const handleToggleEstado = async (prod) => {
        setError("");
        setExito("");
        try {
            const actualizado = await catalogoApi.actualizarProducto(prod.id, {
                is_active: !prod.is_active,
            });
            if (productoActivo?.id === prod.id) {
                setProductoActivo(actualizado);
            }
            setExito(
                actualizado.is_active
                    ? `Producto "${prod.name}" reactivado.`
                    : `Producto "${prod.name}" suspendido.`
            );
            await cargarDatos();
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

            <p className="cat-count-label">
                {cargando
                    ? "Cargando productos..."
                    : `Mostrando ${productos.length} producto(s)`}
            </p>

            {/* Grilla visual de tarjetas igual a la vista de edición */}
            {!cargando && productos.length === 0 ? (
                <div className="card">
                    <p>No hay productos registrados.</p>
                </div>
            ) : (
                <div className="cat-grid">
                    {productos.map((prod) => {
                        const disponible = prod.is_active && Number(prod.stock) > 0;
                        return (
                            <article key={prod.id} className="cat-card">
                                <div
                                    className="cat-card-img-wrap"
                                    onClick={() => {
                                        setProductoActivo(prod);
                                        setCampoEditando(null);
                                    }}
                                >
                                    <img
                                        src={prod.image_url || "/img/elementos/productos.png"}
                                        alt={prod.name}
                                        className="cat-card-img"
                                    />
                                </div>

                                <div className="cat-card-body">
                                    <h3
                                        className="cat-card-title"
                                        onClick={() => {
                                            setProductoActivo(prod);
                                            setCampoEditando(null);
                                        }}
                                    >
                                        {prod.name}
                                    </h3>

                                    <div className="cat-badges">
                                        {prod.color && (
                                            <span className="cat-badge">{prod.color}</span>
                                        )}
                                        <span
                                            className={`cat-badge ${prod.is_active ? "cat-badge--ok" : "cat-badge--off"
                                                }`}
                                        >
                                            {!prod.is_active
                                                ? "Suspendido"
                                                : disponible
                                                    ? "Disponible"
                                                    : "Agotado"}
                                        </span>
                                    </div>

                                    <div className="cat-card-price">{formatCOP(prod.price)}</div>

                                    <button
                                        type="button"
                                        className="cat-btn-edit"
                                        onClick={() => {
                                            setProductoActivo(prod);
                                            setCampoEditando(null);
                                        }}
                                    >
                                        Editar Producto
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {/* [SYS-FR-006 & SYS-FR-007] Sección / Modal desplegable para editar campos y suspender */}
            {productoActivo && (
                <div
                    className="cat-modal-backdrop"
                    onClick={() => setProductoActivo(null)}
                >
                    <div className="cat-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="cat-modal-header">
                            <h3>Administrar Producto: {productoActivo.name}</h3>
                            <button
                                type="button"
                                className="cat-modal-close"
                                onClick={() => setProductoActivo(null)}
                            >
                                <i className="bi bi-x-lg" />
                            </button>
                        </div>

                        <div className="cat-detail-grid">
                            <div>
                                <div className="cat-image-placeholder">
                                    {productoActivo.image_url ? (
                                        <img
                                            src={productoActivo.image_url}
                                            alt={productoActivo.name}
                                        />
                                    ) : (
                                        <>
                                            <i
                                                className="bi bi-image"
                                                style={{ fontSize: "36px", marginBottom: "8px" }}
                                            />
                                            <span>Espacio reservado para imagen del producto</span>
                                        </>
                                    )}
                                </div>

                                <div className="cat-field-row" style={{ marginTop: "10px" }}>
                                    <div style={{ flex: 1 }}>
                                        <span className="cat-field-label">URL Imagen</span>
                                        {campoEditando === "image_url" ? (
                                            <div style={{ display: "flex", gap: "6px", marginTop: "4px" }}>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    value={valorCampo}
                                                    onChange={(e) => setValorCampo(e.target.value)}
                                                />
                                                <button
                                                    type="button"
                                                    className="btn-primary"
                                                    style={{ padding: "6px 12px" }}
                                                    disabled={guardando}
                                                    onClick={() => guardarCampoEditado("image_url")}
                                                >
                                                    OK
                                                </button>
                                            </div>
                                        ) : (
                                            <span className="cat-field-value">
                                                {productoActivo.image_url || "Sin imagen asignada"}
                                            </span>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        className="cat-edit-icon-btn"
                                        title="Editar imagen"
                                        onClick={() => iniciarEdicionCampo("image_url")}
                                    >
                                        <i className="bi bi-pencil" />
                                    </button>
                                </div>

                                <div style={{ marginTop: "16px" }}>
                                    <button
                                        type="button"
                                        className="cat-btn-admin cat-btn-admin--outline"
                                        style={{ width: "100%", justifyContent: "center" }}
                                        onClick={() => handleToggleEstado(productoActivo)}
                                    >
                                        {productoActivo.is_active
                                            ? "Suspender producto"
                                            : "Reactivar producto"}
                                    </button>
                                </div>
                            </div>

                            <div>
                                {CAMPOS_EDITABLES.map((campo) => {
                                    const estaEditando = campoEditando === campo.key;
                                    const valorActual =
                                        campo.key === "category_id"
                                            ? productoActivo.category_name || productoActivo.category_id
                                            : productoActivo[campo.key];

                                    return (
                                        <div key={campo.key} className="cat-field-row">
                                            <div style={{ flex: 1 }}>
                                                <span className="cat-field-label">{campo.label}</span>
                                                {estaEditando ? (
                                                    <div
                                                        style={{
                                                            display: "flex",
                                                            gap: "6px",
                                                            marginTop: "4px",
                                                        }}
                                                    >
                                                        {campo.type === "select_categoria" ? (
                                                            <select
                                                                className="form-control"
                                                                value={valorCampo}
                                                                onChange={(e) => setValorCampo(e.target.value)}
                                                            >
                                                                {categorias.map((c) => (
                                                                    <option key={c.id} value={c.id}>
                                                                        {c.name}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        ) : campo.type === "textarea" ? (
                                                            <textarea
                                                                className="form-control"
                                                                rows={2}
                                                                value={valorCampo}
                                                                onChange={(e) => setValorCampo(e.target.value)}
                                                            />
                                                        ) : (
                                                            <input
                                                                type={campo.type}
                                                                className="form-control"
                                                                value={valorCampo}
                                                                onChange={(e) => setValorCampo(e.target.value)}
                                                            />
                                                        )}
                                                        <button
                                                            type="button"
                                                            className="btn-primary"
                                                            style={{ padding: "6px 12px" }}
                                                            disabled={guardando}
                                                            onClick={() => guardarCampoEditado(campo.key)}
                                                        >
                                                            Guardar
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <span className="cat-field-value">
                                                        {valorActual !== null &&
                                                            valorActual !== undefined &&
                                                            valorActual !== ""
                                                            ? String(valorActual)
                                                            : "—"}
                                                    </span>
                                                )}
                                            </div>

                                            <button
                                                type="button"
                                                className="cat-edit-icon-btn"
                                                title={`Editar ${campo.label}`}
                                                onClick={() => iniciarEdicionCampo(campo.key)}
                                            >
                                                <i className="bi bi-pencil" />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}