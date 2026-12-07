import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
// Cliente centralizado con Axios y baseURL .../api/v1
import api from "../../services/api";
import { catalogoApi } from "../Productos&Categorías/catalogoApi";
import { useCart } from "./carrito";
import "../Productos&Categorías/catalogo.css";
import "./gestion.css";

export default function GestionCategoriasPage() {
  const navigate = useNavigate();
  const { showToast } = useCart();

  const [categorias, setCategorias] = useState([]);
  const [nuevaCategoria, setNuevaCategoria] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargarCategorias = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const data = await catalogoApi.listarCategorias({ isActive: null });
      setCategorias(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarCategorias();
  }, [cargarCategorias]);

  const handleAgregar = async (e) => {
    e.preventDefault();
    if (!nuevaCategoria.trim()) return;
    setError("");
    try {
      await catalogoApi.crearCategoria({ name: nuevaCategoria.trim() });
      setNuevaCategoria("");
      showToast("Categoría agregada", "success");
      await cargarCategorias();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggle = async (cat) => {
    setError("");
    try {
      if (cat.is_active) {
        await catalogoApi.desactivarCategoria(cat.id);
      } else {
        await catalogoApi.actualizarCategoria(cat.id, { is_active: true });
      }
      await cargarCategorias();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEliminar = async (cat) => {
    if (!window.confirm(`¿Eliminar la categoría "${cat.name}"?`)) return;
    setError("");
    try {
      // baseURL ya incluye /api/v1 y el interceptor envía el Bearer token automáticamente
      await api.delete(`/inventario/categorias/${cat.id}`);
      showToast("Categoría eliminada", "success");
      await cargarCategorias();
    } catch (err) {
      setError(err?.message || "No se pudo eliminar la categoría.");
    }
  };

  return (
    <div className="page-container">
      <h1 className="page-title" style={{ marginBottom: "20px" }}>
        Gestión de Categorías
      </h1>

      {error && <div className="cat-alert cat-alert--error">{error}</div>}

      <form className="gest-cat-add-bar" onSubmit={handleAgregar}>
        <input
          type="text"
          className="form-control"
          placeholder="Nueva categoría"
          value={nuevaCategoria}
          onChange={(e) => setNuevaCategoria(e.target.value)}
        />
        <button type="submit" className="btn-primary">
          Agregar
        </button>
      </form>

      {cargando ? (
        <p>Cargando categorías...</p>
      ) : (
        <div className="gest-cat-list">
          {categorias.map((cat) => (
            <div key={cat.id} className="gest-cat-item">
              <span style={{ fontWeight: 500, fontSize: "15px" }}>{cat.name}</span>

              <div className="gest-cat-item-actions">
                <label className="gest-switch" title={cat.is_active ? "Activa" : "Inactiva"}>
                  <input
                    type="checkbox"
                    checked={Boolean(cat.is_active)}
                    onChange={() => handleToggle(cat)}
                  />
                  <span className="gest-slider" />
                </label>

                <button
                  type="button"
                  className="gest-btn-trash"
                  title="Eliminar categoría"
                  onClick={() => handleEliminar(cat)}
                >
                  <i className="bi bi-trash3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        className="gest-btn gest-btn--primary"
        onClick={() => navigate("/gestion-productos")}
      >
        ← Volver
      </button>
    </div>
  );
}