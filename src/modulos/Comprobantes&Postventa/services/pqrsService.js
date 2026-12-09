import api from "../../../services/api";

function extraerDetalleError(err, mensajePorDefecto) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string") {
    return detail;
  }
  if (Array.isArray(detail)) {
    return detail.map((d) => d?.msg || JSON.stringify(d)).join(" | ");
  }
  if (detail && typeof detail === "object") {
    return JSON.stringify(detail);
  }
  return err?.message || mensajePorDefecto;
}

export async function registrarPqrs({ tipo, asunto, descripcion, order_id }) {
  try {
    const body = {
      tipo,
      asunto: String(asunto || "").trim(),
      descripcion: String(descripcion || "").trim(),
    };

    if (order_id !== "" && order_id !== null && order_id !== undefined) {
      body.order_id = Number(order_id);
    }

    const { data } = await api.post("/pqrs", body);
    return data;
  } catch (err) {
    const error = new Error(
      extraerDetalleError(err, "No se pudo registrar la PQRS.")
    );
    error.status = err?.response?.status;
    throw error;
  }
}

export async function listarMisPqrs() {
  try {
    const { data } = await api.get("/pqrs");
    if (Array.isArray(data)) return data;
    return data?.items || data?.pqrs || data?.data || [];
  } catch (err) {
    const error = new Error(
      extraerDetalleError(err, "No se pudieron consultar tus PQRS.")
    );
    error.status = err?.response?.status;
    throw error;
  }
}

export async function listarPqrsGestion(filtros = {}) {
  try {
    const params = {};
    if (filtros.estado && filtros.estado !== "TODOS") {
      params.estado = filtros.estado;
    }
    if (filtros.tipo && filtros.tipo !== "TODOS") {
      params.tipo = filtros.tipo;
    }

    const { data } = await api.get("/pqrs", { params });
    if (Array.isArray(data)) return data;
    return data?.items || data?.pqrs || data?.data || [];
  } catch (err) {
    const error = new Error(
      extraerDetalleError(err, "No se pudieron cargar las PQRS.")
    );
    error.status = err?.response?.status;
    throw error;
  }
}

export async function gestionarPqrs(pqrsId, { respuesta, estado }) {
  try {
    const payload = {
      respuesta: String(respuesta || "").trim(),
      estado,
    };

    const { data } = await api.patch(`/pqrs/${pqrsId}`, payload);
    return data;
  } catch (err) {
    const error = new Error(
      extraerDetalleError(err, "No se pudo actualizar la PQRS.")
    );
    error.status = err?.response?.status;
    throw error;
  }
}