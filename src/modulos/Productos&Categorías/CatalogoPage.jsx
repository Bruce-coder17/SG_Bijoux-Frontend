import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { obtenerSesionActual } from "../Autenticación&Usuarios/roles";
import { useCart } from "../Inventario&Carrito/carrito";
import { catalogoApi } from "./catalogoApi";
import "./Catalogo.css";

function formatCOP(value) {
    return `$${Number(value || 0).toLocaleString("es-CO")}`;
}

export default function CatalogoPage() {
    const navigate = useNavigate();
    const { addToCart } = useCart();
    const sesion = obtenerSesionActual();
    const esGestor = sesion?.rol === "admin" || sesion?.rol === "vendedor";

    const [productos, setProductos] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    // Filtros dinámicos (SYS-FR-012 / SYS-FR-036)
    const [busqueda, setBusqueda] = useState("");
    const [categoriaFiltro, setCategoriaFiltro] = useState("");
    const [lineaFiltro, setLineaFiltro] = useState("");
    const [colorFiltro, setColorFiltro] = useState("");
    const [tamanoFiltro, setTamanoFiltro] = useState("");
    const [orden, setOrden] = useState("defecto");

    // Modal de detalle al oprimir un producto (punto 2)
    const [productoSeleccionado, setProductoSeleccionado] = useState(null);

    useEffect(() => {
        let activo = true;
        async function cargar() {
            setCargando(true);
            setError("");
            try {
                const [prods, cats] = await Promise.all([
                    catalogoApi.listarProductos(),
                    catalogoApi.listarCategorias({ isActive: true }),
                ]);
                if (!activo) return;
                setProductos(Array.isArray(prods) ? prods : []);
                setCategorias(Array.isArray(cats) ? cats : []);
            } catch (err) {
                if (activo) setError(err.message);
            } finally {
                if (activo) setCargando(false);
            }
        }
        cargar();
        return () => {
            activo = false;
        };
    }, []);

    // Opciones dinámicas de línea, color y tamaño basadas en los productos del backend
    const opciones = useMemo(() => {
        const unicos = (campo) =>
            [...new Set(productos.map((p) => p[campo]).filter(Boolean))].sort();
        return {
            lineas: unicos("line"),
            colores: unicos("color"),
            tamanos: unicos("size"),
        };
    }, [productos]);

    const productosFiltrados = useMemo(() => {
        const q = busqueda.trim().toLowerCase();
        const lista = productos.filter((p) => {
            if (q) {
                const match = [p.name, p.sku, p.color, p.line, p.description].some((v) =>
                    (v || "").toLowerCase().includes(q)
                );
                if (!match) return false;
            }
            if (categoriaFiltro && String(p.category_id) !== String(categoriaFiltro)) {
                return false;
            }
            if (lineaFiltro && p.line !== lineaFiltro) return false;
            if (colorFiltro && p.color !== colorFiltro) return false;
            if (tamanoFiltro && p.size !== tamanoFiltro) return false;
            return true;
        });

        if (orden === "precio_asc") {
            return [...lista].sort((a, b) => Number(a.price) - Number(b.price));
        }
        if (orden === "precio_desc") {
            return [...lista].sort((a, b) => Number(b.price) - Number(a.price));
        }
        return lista;
    }, [productos, busqueda, categoriaFiltro, lineaFiltro, colorFiltro, tamanoFiltro, orden]);

    const abrirDetalle = async (producto) => {
        try {
            const detalle = await catalogoApi.obtenerProducto(producto.id);
            setProductoSeleccionado(detalle);
        } catch {
            setProductoSeleccionado(producto);
        }
    };

    return (
        <div className="page-container">
            <div className="cat-header">
                <div>
                    <h1 className="page-title">Catálogo de Joyas</h1>
                    <p className="page-description">
                        Explora nuestra colección completa de joyería artesanal
                    </p>
                </div>

                {/* Botones visibles únicamente para Admin y Vendedor */}
                {esGestor && (
                    <div className="cat-header-actions">
                        <button
                            type="button"
                            className="cat-btn-admin cat-btn-admin--primary"
                            onClick={() => navigate("/catalogo/administrar?tab=productos")}
                        >
                            <i className="bi bi-box-seam" />
                            Administrar Catálogo
                        </button>
                        <button
                            type="button"
                            className="cat-btn-admin cat-btn-admin--outline"
                            onClick={() => navigate("/catalogo/administrar?tab=filtros")}
                        >
                            <i className="bi bi-sliders" />
                            Administrar Filtros
                        </button>
                    </div>
                )}
            </div>

            {/* Barra de Filtros */}
            <section className="cat-filters-card" aria-label="Filtros del catálogo">
                <div className="cat-filters-title">
                    <i className="bi bi-sliders2" />
                    <span>Filtros</span>
                </div>

                <div className="cat-filters-row">
                    <div className="cat-filter-search">
                        <i className="bi bi-search" />
                        <input
                            type="text"
                            className="cat-pill-input"
                            placeholder="Buscar producto"
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                        />
                    </div>

                    <select
                        className="cat-pill-select"
                        value={categoriaFiltro}
                        onChange={(e) => setCategoriaFiltro(e.target.value)}
                    >
                        <option value="">Todas las categorías</option>
                        {categorias.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>

                    <select
                        className="cat-pill-select"
                        value={lineaFiltro}
                        onChange={(e) => setLineaFiltro(e.target.value)}
                    >
                        <option value="">Todas las líneas</option>
                        {opciones.lineas.map((l) => (
                            <option key={l} value={l}>
                                {l}
                            </option>
                        ))}
                    </select>

                    <select
                        className="cat-pill-select"
                        value={colorFiltro}
                        onChange={(e) => setColorFiltro(e.target.value)}
                    >
                        <option value="">Todos los colores</option>
                        {opciones.colores.map((c) => (
                            <option key={c} value={c}>
                                {c}
                            </option>
                        ))}
                    </select>

                    <select
                        className="cat-pill-select"
                        value={tamanoFiltro}
                        onChange={(e) => setTamanoFiltro(e.target.value)}
                    >
                        <option value="">Todos los tamaños</option>
                        {opciones.tamanos.map((t) => (
                            <option key={t} value={t}>
                                {t}
                            </option>
                        ))}
                    </select>

                    <select
                        className="cat-pill-select"
                        value={orden}
                        onChange={(e) => setOrden(e.target.value)}
                    >
                        <option value="defecto">Por defecto</option>
                        <option value="precio_asc">Menor precio</option>
                        <option value="precio_desc">Mayor precio</option>
                    </select>
                </div>
            </section>

            {error && <div className="cat-alert cat-alert--error">{error}</div>}

            <p className="cat-count-label">
                {cargando
                    ? "Cargando productos..."
                    : `Mostrando ${productosFiltrados.length} producto(s)`}
            </p>

            {!cargando && productosFiltrados.length === 0 ? (
                <div className="card">
                    <p>No se encontraron productos con los filtros seleccionados.</p>
                </div>
            ) : (
                <div className="cat-grid">
                    {productosFiltrados.map((producto) => {
                        const disponible = producto.is_active && Number(producto.stock) > 0;
                        return (
                            <article key={producto.id} className="cat-card">
                                <div
                                    className="cat-card-img-wrap"
                                    onClick={() => abrirDetalle(producto)}
                                >
                                    <img
                                        src={producto.image_url || "/img/elementos/productos.png"}
                                        alt={producto.name}
                                        className="cat-card-img"
                                    />
                                </div>

                                <div className="cat-card-body">
                                    <h3
                                        className="cat-card-title"
                                        onClick={() => abrirDetalle(producto)}
                                    >
                                        {producto.name}
                                    </h3>

                                    <div className="cat-badges">
                                        {producto.color && (
                                            <span className="cat-badge">{producto.color}</span>
                                        )}
                                        <span
                                            className={`cat-badge ${disponible ? "cat-badge--ok" : "cat-badge--off"
                                                }`}
                                        >
                                            {disponible ? "Disponible" : "Agotado"}
                                        </span>
                                    </div>

                                    <div className="cat-card-price">{formatCOP(producto.price)}</div>

                                    <button
                                        type="button"
                                        className="cat-btn-cart"
                                        disabled={!disponible}
                                        onClick={() =>
                                            addToCart({
                                                id: producto.id,
                                                name: producto.name,
                                                color: producto.color,
                                                price: producto.price,
                                                image: producto.image_url,
                                                stock: producto.stock,
                                                isActive: producto.is_active,
                                            })
                                        }
                                    >
                                        <i className="bi bi-cart3" />
                                        Agregar al carrito
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {/* Modal de detalle completo del producto según el MR */}
            {productoSeleccionado && (
                <div
                    className="cat-modal-backdrop"
                    onClick={() => setProductoSeleccionado(null)}
                >
                    <div className="cat-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="cat-modal-header">
                            <h2>{productoSeleccionado.name}</h2>
                            <button
                                type="button"
                                className="cat-modal-close"
                                onClick={() => setProductoSeleccionado(null)}
                            >
                                <i className="bi bi-x-lg" />
                            </button>
                        </div>

                        <div className="cat-detail-grid">
                            <div className="cat-image-placeholder">
                                <img
                                    src={
                                        productoSeleccionado.image_url ||
                                        "/img/elementos/productos.png"
                                    }
                                    alt={productoSeleccionado.name}
                                />
                            </div>

                            <div>
                                <div className="cat-field-row">
                                    <div>
                                        <span className="cat-field-label">Código (SKU)</span>
                                        <span className="cat-field-value">
                                            {productoSeleccionado.sku}
                                        </span>
                                    </div>
                                </div>
                                <div className="cat-field-row">
                                    <div>
                                        <span className="cat-field-label">Categoría</span>
                                        <span className="cat-field-value">
                                            {productoSeleccionado.category_name ||
                                                `Categoría #${productoSeleccionado.category_id}`}
                                        </span>
                                    </div>
                                </div>
                                <div className="cat-field-row">
                                    <div>
                                        <span className="cat-field-label">Línea</span>
                                        <span className="cat-field-value">
                                            {productoSeleccionado.line || "No especificada"}
                                        </span>
                                    </div>
                                </div>
                                <div className="cat-field-row">
                                    <div>
                                        <span className="cat-field-label">Color</span>
                                        <span className="cat-field-value">
                                            {productoSeleccionado.color || "No especificado"}
                                        </span>
                                    </div>
                                </div>
                                <div className="cat-field-row">
                                    <div>
                                        <span className="cat-field-label">Tamaño</span>
                                        <span className="cat-field-value">
                                            {productoSeleccionado.size || "No especificado"}
                                        </span>
                                    </div>
                                </div>
                                <div className="cat-field-row">
                                    <div>
                                        <span className="cat-field-label">Stock disponible</span>
                                        <span className="cat-field-value">
                                            {productoSeleccionado.stock} unidad(es)
                                        </span>
                                    </div>
                                </div>
                                <div className="cat-field-row">
                                    <div>
                                        <span className="cat-field-label">Precio</span>
                                        <span className="cat-card-price">
                                            {formatCOP(productoSeleccionado.price)}
                                        </span>
                                    </div>
                                </div>
                                <div style={{ marginTop: "12px" }}>
                                    <span className="cat-field-label">Descripción</span>
                                    <p style={{ fontSize: "var(--font-sm)" }}>
                                        {productoSeleccionado.description ||
                                            "Sin descripción adicional."}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}