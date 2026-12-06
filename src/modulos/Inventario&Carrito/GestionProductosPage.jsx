import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { catalogoApi } from "../Productos&Categorías/catalogoApi";
import { useCart } from "./carrito";
import "../Productos&Categorías/catalogo.css";
import "./gestion.css";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const LINEAS_OPCIONES = [
  "Naturaleza",
  "Animales",
  "Elegante",
  "Vibrante",
  "Infantil",
  "Logos",
];

const COLORES_OPCIONES = [
  "Azules",
  "Verdes",
  "Rojos",
  "Amarillos",
  "Anaranjados",
  "Blancos",
  "Cafés",
  "Negros",
];

const TAMANOS_OPCIONES = ["Pequeño", "Mediano", "Grande"];

function formatCOP(value) {
  return `$${Number(value || 0).toLocaleString("es-CO")}`;
}

export default function GestionProductosPage() {
  const navigate = useNavigate();
  const { showToast } = useCart();

  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [soloNoDisponibles, setSoloNoDisponibles] = useState(false);

  // Modal Crear / Editar
  const [modalAbierto, setModalAbierto] = useState(false);
  const [productoEditando, setProductoEditando] = useState(null);
  const [form, setForm] = useState({
    name: "",
    price: 0,
    stock: 0,
    category_id: "",
    line: "Elegante",
    color: "Azules",
    size: "Pequeño",
    image_url: "",
    description: "",
    is_active: true,
  });

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const [prods, cats] = await Promise.all([
        catalogoApi.listarProductos({ incluirInactivos: true }),
        catalogoApi.listarCategorias({ isActive: null }),
      ]);
      setProductos(Array.isArray(prods) ? prods : []);
      setCategorias(Array.isArray(cats) ? cats : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const productosVisibles = useMemo(() => {
    if (!soloNoDisponibles) return productos;
    return productos.filter((p) => !p.is_active || Number(p.stock) <= 0);
  }, [productos, soloNoDisponibles]);

  const abrirNuevo = () => {
    setProductoEditando(null);
    setForm({
      name: "",
      price: 0,
      stock: 0,
      category_id: categorias[0]?.id ? String(categorias[0].id) : "",
      line: "Elegante",
      color: "Azules",
      size: "Pequeño",
      image_url: "",
      description: "",
      is_active: true,
    });
    setModalAbierto(true);
  };

  const abrirEditar = (prod) => {
    setProductoEditando(prod);
    setForm({
      name: prod.name || "",
      price: prod.price ?? 0,
      stock: prod.stock ?? 0,
      category_id: prod.category_id ? String(prod.category_id) : "",
      line: prod.line || "Elegante",
      color: prod.color || "Azules",
      size: prod.size || "Pequeño",
      image_url: prod.image_url || "",
      description: prod.description || "",
      is_active: Boolean(prod.is_active),
    });
    setModalAbierto(true);
  };

  const handleGuardar = async (e) => {
    e.preventDefault();
    if (!form.category_id) {
      setError("Debes crear y seleccionar una categoría (aretes, collares o pulseras).");
      return;
    }

    setGuardando(true);
    setError("");
    try {
      if (productoEditando) {
        await catalogoApi.actualizarProducto(productoEditando.id, {
          name: form.name.trim(),
          price: Number(form.price),
          stock: Number(form.stock),
          category_id: Number(form.category_id),
          line: form.line || null,
          color: form.color || null,
          size: form.size || null,
          image_url: form.image_url.trim() || null,
          description: form.description.trim() || null,
          is_active: Boolean(form.is_active),
        });
        showToast("Producto actualizado correctamente", "success");
      } else {
        const skuAuto = `SGB-${Date.now().toString(36).toUpperCase()}`;
        const creado = await catalogoApi.crearProducto({
          sku: skuAuto,
          name: form.name.trim(),
          price: Number(form.price),
          stock: Number(form.stock),
          category_id: Number(form.category_id),
          line: form.line || null,
          color: form.color || null,
          size: form.size || null,
          image_url: form.image_url.trim() || null,
          description: form.description.trim() || null,
        });
        if (!form.is_active && creado?.id) {
          await catalogoApi.actualizarProducto(creado.id, { is_active: false });
        }
        showToast("Producto agregado correctamente", "success");
      }
      setModalAbierto(false);
      await cargarDatos();
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = async (prod) => {
    if (!window.confirm(`¿Eliminar "${prod.name}"?`)) return;
    setError("");
    try {
      const token = localStorage.getItem("access_token");
      const res = await fetch(`${API_BASE_URL}/api/v1/inventario/productos/${prod.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "No se pudo eliminar el producto.");
      }
      showToast("Producto eliminado", "success");
      await cargarDatos();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page-container">
      <div className="gest-header">
        <div>
          <h1 className="page-title">Gestión de Productos</h1>
          <p className="page-description">{productos.length} productos en total</p>
        </div>

        <div className="gest-header-actions">
          <button
            type="button"
            className="gest-btn gest-btn--gold"
            onClick={() => navigate("/gestion-categorias")}
          >
            Gestionar Categorías
          </button>

          <button
            type="button"
            className="gest-btn gest-btn--slate"
            onClick={() => setSoloNoDisponibles((prev) => !prev)}
          >
            {soloNoDisponibles ? "Ver todos" : "Ver no disponibles"}
          </button>

          <button
            type="button"
            className="gest-btn gest-btn--primary"
            onClick={abrirNuevo}
          >
            + Agregar Producto
          </button>
        </div>
      </div>

      {error && <div className="cat-alert cat-alert--error">{error}</div>}

      {cargando ? (
        <p>Cargando productos...</p>
      ) : productosVisibles.length === 0 ? (
        <div className="card">
          <p>
            {soloNoDisponibles
              ? "No hay productos no disponibles."
              : "No hay productos registrados."}
          </p>
        </div>
      ) : (
        <div className="gest-grid">
          {productosVisibles.map((prod) => {
            const disponible = prod.is_active && Number(prod.stock) > 0;
            return (
              <article key={prod.id} className="gest-card">
                <img
                  src={prod.image_url || "/img/elementos/productos.png"}
                  alt={prod.name}
                  className="gest-card-img"
                />
                <div className="gest-card-body">
                  <h3 className="gest-card-title">Nombre: {prod.name}</h3>
                  <p className="gest-card-meta">
                    Categoría: {prod.category_name || prod.category_id}
                  </p>
                  <p className="gest-card-meta">Línea: {prod.line || "—"}</p>
                  <p className="gest-card-meta">Tamaño: {prod.size || "—"}</p>

                  <div className="gest-card-price">{formatCOP(prod.price)}</div>
                  <p className="gest-card-meta">
                    Stock: {prod.stock} • {disponible ? "Disponible" : "No Disponible"}
                  </p>

                  <div className="gest-card-actions">
                    <button
                      type="button"
                      className="gest-btn-card-edit"
                      onClick={() => abrirEditar(prod)}
                    >
                      <i className="bi bi-pencil" />
                      Editar
                    </button>
                    <button
                      type="button"
                      className="gest-btn-trash"
                      title="Eliminar producto"
                      onClick={() => handleEliminar(prod)}
                    >
                      <i className="bi bi-trash3" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modalAbierto && (
        <div className="cat-modal-backdrop" onClick={() => setModalAbierto(false)}>
          <div
            className="cat-modal"
            style={{ maxWidth: "520px" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cat-modal-header">
              <h2>{productoEditando ? "Editar Producto" : "Nuevo Producto"}</h2>
              <button
                type="button"
                className="cat-modal-close"
                onClick={() => setModalAbierto(false)}
              >
                <i className="bi bi-x-lg" />
              </button>
            </div>

            <form onSubmit={handleGuardar}>
              <div className="form-group">
                <label>Nombre del producto</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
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
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Stock</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    required
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div className="form-group">
                  <label>Categoría</label>
                  <select
                    className="form-control"
                    required
                    value={form.category_id}
                    onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                  >
                    <option value="">Selecciona...</option>
                    {categorias.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Línea</label>
                  <select
                    className="form-control"
                    value={form.line}
                    onChange={(e) => setForm({ ...form, line: e.target.value })}
                  >
                    {LINEAS_OPCIONES.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div className="form-group">
                  <label>Color</label>
                  <select
                    className="form-control"
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                  >
                    {COLORES_OPCIONES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Tamaño</label>
                  <select
                    className="form-control"
                    value={form.size}
                    onChange={(e) => setForm({ ...form, size: e.target.value })}
                  >
                    {TAMANOS_OPCIONES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>URL de la imagen</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="https://... o /img/productos/..."
                  value={form.image_url}
                  onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Descripción</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  margin: "12px 0 18px",
                }}
              >
                <label className="gest-switch">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  />
                  <span className="gest-slider" />
                </label>
                <span>Producto disponible</span>
              </div>

              <div style={{ display: "flex", gap: "12px" }}>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ flex: 1 }}
                  disabled={guardando}
                >
                  {guardando
                    ? "Guardando..."
                    : productoEditando
                    ? "Guardar Cambios"
                    : "Agregar Producto"}
                </button>
                <button
                  type="button"
                  className="gest-btn-card-edit"
                  style={{ flex: 1, height: "42px" }}
                  onClick={() => setModalAbierto(false)}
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