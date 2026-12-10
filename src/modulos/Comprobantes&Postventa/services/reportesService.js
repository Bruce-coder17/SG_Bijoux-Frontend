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

function normalizarProductoTop(item, index) {
  return {
    id: item?.product_id ?? item?.id ?? index,
    nombre:
      item?.product_name ??
      item?.nombre ??
      item?.producto ??
      `Producto #${item?.product_id ?? item?.id ?? index}`,
    unidades_vendidas: Number(
      item?.unidades_vendidas ?? item?.cantidad_vendida ?? item?.cantidad ?? 0
    ),
    ingresos: Number(item?.ingresos ?? item?.total_ingresos ?? item?.total ?? 0),
    ganancia: Number(
      item?.ganancia ?? item?.ganancia_neta ?? item?.utilidad ?? 0
    ),
  };
}

function normalizarReporteVentas(raw) {
  const topRaw = Array.isArray(raw?.top_productos)
    ? raw.top_productos
    : Array.isArray(raw?.productos_mas_vendidos)
    ? raw.productos_mas_vendidos
    : Array.isArray(raw?.top_products)
    ? raw.top_products
    : [];

  return {
    total_ventas: Number(
      raw?.total_ventas ?? raw?.cantidad_ventas ?? raw?.num_ventas ?? 0
    ),
    ingresos: Number(
      raw?.ingresos ?? raw?.ingresos_totales ?? raw?.total_ingresos ?? 0
    ),
    costos: Number(
      raw?.costos ?? raw?.costos_totales ?? raw?.total_costos ?? 0
    ),
    ganancia_neta: Number(
      raw?.ganancia_neta ??
        raw?.ganancia ??
        raw?.utilidad_neta ??
        raw?.resultado_neto ??
        0
    ),
    top_productos: topRaw.map(normalizarProductoTop),
  };
}

export async function obtenerReporteVentas({
  fecha_inicio = "",
  fecha_fin = "",
  product_id = "",
  category_id = "",
} = {}) {
  try {
    const params = {};
    if (fecha_inicio) params.fecha_inicio = fecha_inicio;
    if (fecha_fin) params.fecha_fin = fecha_fin;
    if (product_id !== "" && product_id !== null && product_id !== undefined) {
      params.product_id = Number(product_id);
    }
    if (
      category_id !== "" &&
      category_id !== null &&
      category_id !== undefined
    ) {
      params.category_id = Number(category_id);
    }

    const { data } = await api.get("/reportes/ventas", { params });
    return normalizarReporteVentas(data);
  } catch (err) {
    const error = new Error(
      extraerDetalleError(err, "No se pudo consultar el reporte de ventas.")
    );
    error.status = err?.response?.status;
    throw error;
  }
}