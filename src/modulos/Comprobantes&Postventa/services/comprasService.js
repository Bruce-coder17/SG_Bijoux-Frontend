const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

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

  const params = new URLSearchParams();
  if (fechaInicio) params.append("fecha_inicio", fechaInicio);
  if (fechaFin) params.append("fecha_fin", fechaFin);
  if (estado && estado !== "TODOS") {
    params.append("estado", estado);
  }

  const query = params.toString() ? `?${params.toString()}` : "";
  const respuesta = await fetch(`${API_BASE_URL}/api/v1/compras/mias${query}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  if (!respuesta.ok) {
    let detalle = "No se pudo consultar el historial de compras.";
    try {
      const errData = await respuesta.json();
      if (errData?.detail) {
        detalle =
          typeof errData.detail === "string"
            ? errData.detail
            : JSON.stringify(errData.detail);
      }
    } catch {
      // Mantiene el mensaje por defecto si el cuerpo no es JSON
    }

    const error = new Error(detalle);
    error.status = respuesta.status;
    throw error;
  }

  const data = await respuesta.json();
  const lista = Array.isArray(data) ? data : data.compras || data.items || [];
  return lista.map(normalizarOrder);
}