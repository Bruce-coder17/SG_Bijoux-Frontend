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

export async function solicitarDevolucion({
  order_id,
  product_id,
  cantidad,
  motivo,
  evidencia_url,
}) {
  try {
    const payload = {
      order_id: Number(order_id),
      product_id: Number(product_id),
      cantidad: Number(cantidad),
      motivo: String(motivo || "").trim(),
      evidencia_url: String(evidencia_url || "").trim(),
    };

    const { data } = await api.post("/devoluciones", payload);
    return data;
  } catch (err) {
    const error = new Error(
      extraerDetalleError(err, "No se pudo registrar la solicitud de devolución.")
    );
    error.status = err?.response?.status;
    throw error;
  }
}

export async function listarMisDevoluciones() {
  try {
    const { data } = await api.get("/devoluciones");
    if (Array.isArray(data)) return data;
    return data?.items || data?.devoluciones || data?.data || [];
  } catch (err) {
    const error = new Error(
      extraerDetalleError(err, "No se pudieron consultar las devoluciones.")
    );
    error.status = err?.response?.status;
    throw error;
  }
}