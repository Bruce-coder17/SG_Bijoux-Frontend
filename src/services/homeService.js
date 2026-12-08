import api from "./api";

function extraerMensajeError(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (Array.isArray(detail)) {
    return detail.map((d) => d.msg).join(" | ");
  }
  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }
  return err?.message || fallback;
}

export async function obtenerInicioPublico() {
  try {
    const response = await api.get("/inicio");
    return response.data;
  } catch (err) {
    throw new Error(extraerMensajeError(err, "No se pudo cargar la página de inicio."));
  }
}

export async function actualizarInicio(payload) {
  try {
    const response = await api.patch("/inicio", payload);
    return response.data;
  } catch (err) {
    throw new Error(extraerMensajeError(err, "No se pudo actualizar la página de inicio."));
  }
}

export async function subirImagenInicio(archivo) {
  try {
    const formData = new FormData();
    formData.append("file", archivo);
    const response = await api.post("/inicio/imagen", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  } catch (err) {
    throw new Error(extraerMensajeError(err, "No se pudo subir la imagen."));
  }
}

export async function listarProductosCatalogo(params = {}) {
  try {
    const response = await api.get("/productos", { params });
    return response.data;
  } catch (err) {
    throw new Error(extraerMensajeError(err, "No se pudieron cargar los productos."));
  }
}