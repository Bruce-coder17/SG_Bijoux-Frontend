// Cliente HTTP del Módulo 2 (Productos, Categorías y Filtros) usando src/services/api.js.
import api from "../../services/api";

async function request(path, { method = "GET", body = null, params = null, auth = false } = {}) {
  if (auth) {
    const token = localStorage.getItem("access_token");
    if (!token) {
      throw new Error("No hay sesión activa. Inicia sesión nuevamente.");
    }
  }

  try {
    // baseURL ya incluye /api/v1 y el interceptor agrega Authorization: Bearer <token> si existe
    const res = await api.request({
      url: path,
      method,
      data: body ?? undefined,
      params: params ?? undefined,
    });

    if (res.status === 204) return null;
    return res.data;
  } catch (err) {
    throw new Error(err?.message || "Error al comunicarse con el servidor.");
  }
}

export const catalogoApi = {
  // E-011 | SYS-FR-010
  listarCategorias: ({ search = "", isActive = true } = {}) => {
    const params = { limit: 100 };
    if (search.trim()) params.search = search.trim();
    if (isActive !== null && isActive !== undefined) {
      params.is_active = String(isActive);
    }
    return request("/categorias", { params });
  },

  // E-012 | SYS-FR-008
  crearCategoria: (payload) =>
    request("/categorias", { method: "POST", body: payload, auth: true }),

  // E-013 | SYS-FR-009
  actualizarCategoria: (id, payload) =>
    request(`/categorias/${id}`, { method: "PATCH", body: payload, auth: true }),

  // E-013 | SYS-FR-011
  desactivarCategoria: (id) =>
    request(`/categorias/${id}/desactivar`, { method: "PATCH", auth: true }),

  // E-014 | SYS-FR-012
  listarProductos: ({
    q = "",
    categoria = "",
    precioMax = "",
    disponible = null,
    incluirInactivos = false,
  } = {}) => {
    const params = { limit: 100 };
    if (q.trim()) params.q = q.trim();
    if (categoria) params.categoria = categoria;
    if (precioMax) params.precioMax = String(precioMax);
    if (disponible !== null && disponible !== undefined) {
      params.disponible = String(disponible);
    }
    if (incluirInactivos) params.incluir_inactivos = "true";
    return request("/productos", { params });
  },

  // E-015 | SYS-FR-012
  obtenerProducto: (id, incluirInactivos = false) =>
    request(`/productos/${id}`, {
      params: { incluir_inactivos: incluirInactivos },
    }),

  // E-016 | SYS-FR-005
  crearProducto: (payload) =>
    request("/productos", { method: "POST", body: payload, auth: true }),

  // E-017 | SYS-FR-006 / SYS-FR-007
  actualizarProducto: (id, payload) =>
    request(`/productos/${id}`, { method: "PATCH", body: payload, auth: true }),

  // E-018 | SYS-FR-036
  listarFiltros: (onlyActive = true) =>
    request("/filtros", { params: { only_active: onlyActive } }),

  // E-019 | SYS-FR-036
  guardarFiltro: (payload) =>
    request("/filtros", { method: "POST", body: payload, auth: true }),

  // E-019 | SYS-FR-036
  eliminarFiltro: (id) =>
    request(`/filtros/${id}`, { method: "DELETE", auth: true }),
};