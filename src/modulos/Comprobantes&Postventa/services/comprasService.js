// Servicio de compras y comprobantes usando el cliente centralizado Axios en src/services/api.js.
import api from "../../../services/api";

function normalizarOrder(raw) {
  const items = Array.isArray(raw.items)
    ? raw.items.map((item, idx) => {
        const cantidad = Number(item.quantity ?? 1);
        const precioUnitario = Number(item.unit_price ?? 0);
        const lineTotal = Number(
          item.line_total ?? cantidad * precioUnitario
        );

        return {
          id: item.id ?? item.product_id ?? idx,
          product_id: item.product_id ?? item.id ?? idx,
          product_name: item.product_name ?? "Producto",
          quantity: cantidad,
          unit_price: precioUnitario,
          line_total: lineTotal,
        };
      })
    : [];

  const fechaRaw = raw.created_at ?? "";
  const fechaCorta =
    typeof fechaRaw === "string" && fechaRaw.length >= 10
      ? fechaRaw.slice(0, 10)
      : String(fechaRaw);

  return {
    id: raw.id,
    codigo: raw.numero_comprobante ?? `PED-${raw.id}`,
    created_at: fechaRaw,
    fecha: fechaCorta,
    status: raw.status ?? "PENDIENTE_PAGO",
    subtotal: Number(raw.subtotal ?? 0),
    shipping_cost: Number(raw.shipping_cost ?? 0),
    total: Number(raw.total ?? 0),
    items,
    shipping: raw.shipping ?? null,
  };
}

export async function obtenerMisCompras({
  fechaInicio = "",
  fechaFin = "",
  estado = "TODOS",
} = {}) {
  const token = localStorage.getItem("access_token");

  if (!token) {
    const error = new Error("Debes iniciar sesión para consultar tu historial.");
    error.status = 401;
    throw error;
  }

  // Construye los parámetros de consulta para /api/v1/compras/mias (baseURL ya incluye /api/v1)
  const params = {};
  if (fechaInicio) params.fecha_inicio = fechaInicio;
  if (fechaFin) params.fecha_fin = fechaFin;
  if (estado && estado !== "TODOS") {
    params.estado = estado;
  }

  try {
    const respuesta = await api.get("/compras/mias", { params });
    const data = respuesta.data;
    const lista = Array.isArray(data) ? data : data?.compras || data?.items || [];
    return lista.map(normalizarOrder);
  } catch (err) {
    const error = new Error(
      err?.message || "No se pudo consultar el historial de compras."
    );
    error.status = err?.response?.status ?? err?.status;
    throw error;
  }
}