const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

async function parsearErrorHttp(respuesta, mensajePorDefecto) {
  let detalle = mensajePorDefecto;
  try {
    const data = await respuesta.json();
    if (data?.detail) {
      detalle =
        typeof data.detail === "string"
          ? data.detail
          : Array.isArray(data.detail)
          ? data.detail.map((d) => d.msg || JSON.stringify(d)).join(" | ")
          : JSON.stringify(data.detail);
    }
  } catch {
    // Mantiene el mensaje por defecto si la respuesta no es JSON
  }

  const error = new Error(detalle);
  error.status = respuesta.status;
  return error;
}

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

  const respuesta = await fetch(`${API_BASE_URL}/api/v1/pqrs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  if (!respuesta.ok) {
    throw await parsearErrorHttp(
      respuesta,
      "No se pudo registrar la PQRS."
    );
  }

  return respuesta.json();
}

export async function listarMisPqrs() {
  const token = localStorage.getItem("access_token");

  if (!token) {
    const error = new Error("Debes iniciar sesión para consultar tus PQRS.");
    error.status = 401;
    throw error;
  }

  const respuesta = await fetch(`${API_BASE_URL}/api/v1/pqrs`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  if (!respuesta.ok) {
    throw await parsearErrorHttp(
      respuesta,
      "No se pudieron consultar tus PQRS."
    );
  }

  const data = await respuesta.json();
  return Array.isArray(data) ? data : data.items || data.pqrs || [];
}