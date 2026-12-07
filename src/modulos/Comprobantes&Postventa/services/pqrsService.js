// Servicio de PQRS usando el cliente centralizado Axios en src/services/api.js.
import api from "../../../services/api";

export async function registrarPqrs({ tipo, asunto, descripcion, order_id }) {
  const token = localStorage.getItem("access_token");

  if (!token) {
    const error = new Error("Debes iniciar sesión para registrar una PQRS.");
    error.status = 401;
    throw error;
  }

  const body = {
    tipo,
    asunto: asunto.trim(),
    descripcion: descripcion.trim(),
  };

  if (order_id !== "" && order_id !== null && order_id !== undefined) {
    body.order_id = Number(order_id);
  }

  try {
    // baseURL ya apunta a .../api/v1 y el interceptor envía el Bearer token automáticamente
    const respuesta = await api.post("/pqrs", body);
    return respuesta.data;
  } catch (err) {
    const error = new Error(err?.message || "No se pudo registrar la PQRS.");
    error.status = err?.response?.status ?? err?.status;
    throw error;
  }
}

export async function listarMisPqrs() {
  const token = localStorage.getItem("access_token");

  if (!token) {
    const error = new Error("Debes iniciar sesión para consultar tus PQRS.");
    error.status = 401;
    throw error;
  }

  try {
    const respuesta = await api.get("/pqrs");
    const data = respuesta.data;
    return Array.isArray(data) ? data : data?.items || data?.pqrs || [];
  } catch (err) {
    const error = new Error(
      err?.message || "No se pudieron consultar tus PQRS."
    );
    error.status = err?.response?.status ?? err?.status;
    throw error;
  }
}