// Cliente HTTP del Módulo 2 (Productos, Categorías y Filtros) alineado con GestionUsuarios.jsx
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

async function request(path, { method = "GET", body = null, auth = false } = {}) {
const headers = { "Content-Type": "application/json" };

if (auth) {
    const token = localStorage.getItem("access_token");
    if (!token) {
    throw new Error("No hay sesión activa. Inicia sesión nuevamente.");
    }
    headers.Authorization = `Bearer ${token}`;
}

const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
});

if (res.status === 204) return null;

const data = await res.json().catch(() => ({}));
if (!res.ok) {
    const detalle = Array.isArray(data?.detail)
    ? data.detail.map((d) => d.msg).join(" | ")
    : data?.detail;
    throw new Error(detalle || "Error al comunicarse con el servidor.");
}

return data;
}

export const catalogoApi = {
  // E-011 | SYS-FR-010
listarCategorias: ({ search = "", isActive = true } = {}) => {
    const params = new URLSearchParams({ limit: "100" });
    if (search.trim()) params.set("search", search.trim());
    if (isActive !== null && isActive !== undefined) {
    params.set("is_active", String(isActive));
    }
    return request(`/api/v1/categorias?${params.toString()}`);
},

  // E-012 | SYS-FR-008
crearCategoria: (payload) =>
    request("/api/v1/categorias", { method: "POST", body: payload, auth: true }),

  // E-013 | SYS-FR-009
actualizarCategoria: (id, payload) =>
    request(`/api/v1/categorias/${id}`, { method: "PATCH", body: payload, auth: true }),

  // E-013 | SYS-FR-011
desactivarCategoria: (id) =>
    request(`/api/v1/categorias/${id}/desactivar`, { method: "PATCH", auth: true }),

  // E-014 | SYS-FR-012
listarProductos: ({ q = "", categoria = "", precioMax = "", disponible = null, incluirInactivos = false } = {}) => {
    const params = new URLSearchParams({ limit: "100" });
    if (q.trim()) params.set("q", q.trim());
    if (categoria) params.set("categoria", categoria);
    if (precioMax) params.set("precioMax", String(precioMax));
    if (disponible !== null && disponible !== undefined) {
      params.set("disponible", String(disponible));
    }
    if (incluirInactivos) params.set("incluir_inactivos", "true");
    return request(`/api/v1/productos?${params.toString()}`);
},

  // E-015 | SYS-FR-012
obtenerProducto: (id, incluirInactivos = false) =>
    request(`/api/v1/productos/${id}?incluir_inactivos=${incluirInactivos}`),

  // E-016 | SYS-FR-005
crearProducto: (payload) =>
    request("/api/v1/productos", { method: "POST", body: payload, auth: true }),

  // E-017 | SYS-FR-006 / SYS-FR-007
actualizarProducto: (id, payload) =>
    request(`/api/v1/productos/${id}`, { method: "PATCH", body: payload, auth: true }),

  // E-018 | SYS-FR-036
listarFiltros: (onlyActive = true) =>
    request(`/api/v1/filtros?only_active=${onlyActive}`),

  // E-019 | SYS-FR-036
guardarFiltro: (payload) =>
    request("/api/v1/filtros", { method: "POST", body: payload, auth: true }),

  // E-019 | SYS-FR-036
eliminarFiltro: (id) =>
    request(`/api/v1/filtros/${id}`, { method: "DELETE", auth: true }),
};