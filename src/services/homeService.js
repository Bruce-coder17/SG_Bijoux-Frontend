import api from "./api";

export async function obtenerInicioPublico() {
  const response = await api.get("/inicio");
  return response.data;
}

export async function actualizarInicio(payload) {
  const response = await api.patch("/inicio", payload);
  return response.data;
}

export async function listarProductosCatalogo(params = {}) {
  const response = await api.get("/productos", { params });
  return response.data;
}