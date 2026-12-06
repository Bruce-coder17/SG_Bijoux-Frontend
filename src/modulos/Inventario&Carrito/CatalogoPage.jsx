import { useCallback, useEffect, useMemo, useState } from "react";
import { useCart } from "./carrito";
import { obtenerSesionActual } from "../Autenticación&Usuarios/roles";
import { catalogoApi } from "../Productos&Categorías/catalogoApi";
import "../Productos&Categorías/catalogo.css";

function formatCOP(value) {
  return `$${Number(value || 0).toLocaleString("es-CO")}`;
}

export default function CatalogoPage() {
  const { addToCart, showToast } = useCart();
  const sesion = obtenerSesionActual();
  const esAdmin = sesion?.rol === "admin";

  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  // Filtros dinámicos
  const [busqueda, setBusqueda] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState("");
  const [lineaFiltro, setLineaFiltro] = useState("");
  const [colorFiltro, setColorFiltro] = useState("");
  const [tamanoFiltro, setTamanoFiltro] = useState("");
  const [orden, setOrden] = useState("defecto");

  // Modal de detalle (Cliente) y Modal de edición (Admin)
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [productoEditando, setProductoEditando] = useState(null);
  const [formEdit, setFormEdit] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const cargarCatalogo = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const [prods, cats] = await Promise.all([
        catalogoApi.listarProductos({ incluirInactivos: esAdmin }),
        catalogoApi.listarCategorias({ isActive: true }),
      ]);
      setProductos(Array.isArray(prods) ? prods : []);
      setCategorias(Array.isArray(cats) ? cats : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, [esAdmin]);

  useEffect(() => {
    cargarCatalogo();
  }, [cargarCatalogo]);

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
      const detalle = await catalogoApi.obtenerProducto(producto.id, esAdmin);
      setProductoSeleccionado(detalle);
    } catch {
      setProductoSeleccionado(producto);
    }
  };

  const abrirModalEdicion = (producto) => {
    setProductoEditando(producto);
    setFormEdit({
      name: producto.name || "",
      price: producto.price ?? "",
      stock: producto.stock ?? 0,
      category_id: producto.category_id ?? "",
      line: producto.line || "",
      color: producto.color || "",
      size: producto.size || "",
      image_url: producto.image_url || "",
      description: producto.description || "",
      is_active: Boolean(producto.is_active),
    });
  };

  const handleGuardarEdicion = async (e) => {
    e.preventDefault();
    if (!productoEditando || !formEdit) return;
    setGuardando(true);
    setError("");
    try {
      await catalogoApi.actualizarProducto(productoEditando.id, {
        name: formEdit.name.trim(),
        price: Number(formEdit.price),
        stock: Number(formEdit.stock),
        category_id: Number(formEdit.category_id),
        line: formEdit.line.trim() || null,
        color: formEdit.color.trim() || null,
        size: formEdit.size.trim() || null,
        image_url: formEdit.image_url.trim() || null,
        description: formEdit.description.trim() || null,
        is_active: Boolean(formEdit.is_active),
      });
      setProductoEditando(null);
      setFormEdit(null);
      showToast("Producto actualizado correctamente", "success");
      await cargarCatalogo();
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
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
                      className={`cat-badge ${
                        disponible ? "cat-badge--ok" : "cat-badge--off"
                      }`}
                    >
                      {disponible ? "Disponible" : "Agotado"}
                    </span>
                  </div>

                  <div className="cat-card-price">{formatCOP(producto.price)}</div>

                  {esAdmin ? (
                    <button
                      type="button"
                      className="cat-btn-edit"
                      onClick={() => abrirModalEdicion(producto)}
                    >
                      Editar Producto
                    </button>
                  ) : (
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
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal de detalle (Cliente / Visitante) */}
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
                  src={productoSeleccionado.image_url || "/img/elementos/productos.png"}
                  alt={productoSeleccionado.name}
                />
              </div>

              <div>
                <div className="cat-field-row">
                  <div>
                    <span className="cat-field-label">Código (SKU)</span>
                    <span className="cat-field-value">{productoSeleccionado.sku}</span>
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
                    {productoSeleccionado.description || "Sin descripción adicional."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Editar Producto (Admin) */}
      {productoEditando && formEdit && (
        <div
          className="cat-modal-backdrop"
          onClick={() => setProductoEditando(null)}
        >
          <div
            className="cat-modal"
            style={{ maxWidth: "520px" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cat-modal-header">
              <h2>Editar Producto</h2>
              <button
                type="button"
                className="cat-modal-close"
                onClick={() => setProductoEditando(null)}
              >
                <i className="bi bi-x-lg" />
              </button>
            </div>

            <form onSubmit={handleGuardarEdicion}>
              <div className="form-group">
                <label>Nombre del producto</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  value={formEdit.name}
                  onChange={(e) => setFormEdit({ ...formEdit, name: e.target.value })}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div className="form-group">
                  <label>Precio ($)</label>
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    required
                    value={formEdit.price}
                    onChange={(e) => setFormEdit({ ...formEdit, price: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Stock</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    required
                    value={formEdit.stock}
                    onChange={(e) => setFormEdit({ ...formEdit, stock: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div className="form-group">
                  <label>Categoría</label>
                  <select
                    className="form-control"
                    required
                    value={formEdit.category_id}
                    onChange={(e) =>
                      setFormEdit({ ...formEdit, category_id: e.target.value })
                    }
                  >
                    {categorias.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Línea</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formEdit.line}
                    onChange={(e) => setFormEdit({ ...formEdit, line: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div className="form-group">
                  <label>Color</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formEdit.color}
                    onChange={(e) => setFormEdit({ ...formEdit, color: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Tamaño</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formEdit.size}
                    onChange={(e) => setFormEdit({ ...formEdit, size: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>URL de la imagen</label>
                <input
                  type="text"
                  className="form-control"
                  value={formEdit.image_url}
                  onChange={(e) =>
                    setFormEdit({ ...formEdit, image_url: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label>Descripción</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={formEdit.description}
                  onChange={(e) =>
                    setFormEdit({ ...formEdit, description: e.target.value })
                  }
                />
              </div>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  margin: "12px 0 18px",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={formEdit.is_active}
                  onChange={(e) =>
                    setFormEdit({ ...formEdit, is_active: e.target.checked })
                  }
                  style={{ accentColor: "var(--primary)" }}
                />
                <span>Producto disponible</span>
              </label>

              <div style={{ display: "flex", gap: "12px" }}>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ flex: 1 }}
                  disabled={guardando}
                >
                  {guardando ? "Guardando..." : "Guardar Cambios"}
                </button>
                <button
                  type="button"
                  className="cat-btn-edit"
                  style={{ flex: 1, marginTop: 0 }}
                  onClick={() => setProductoEditando(null)}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}