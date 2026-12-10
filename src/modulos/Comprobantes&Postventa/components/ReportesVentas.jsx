import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { obtenerSesionActual } from "../../Autenticacion&Usuarios/roles";
import { obtenerReporteVentas } from "../services/reportesService";

const REPORTE_VACIO = {
  total_ventas: 0,
  ingresos: 0,
  costos: 0,
  ganancia_neta: 0,
  top_productos: [],
};

function formatearMoneda(valor) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 2,
  }).format(Number(valor || 0));
}

export default function ReportesVentas() {
  const navigate = useNavigate();
  const sesion = obtenerSesionActual();

  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [productId, setProductId] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const [reporte, setReporte] = useState(REPORTE_VACIO);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargarReporte = async (filtrosActuales = {}) => {
    if (
      filtrosActuales.fecha_inicio &&
      filtrosActuales.fecha_fin &&
      filtrosActuales.fecha_inicio > filtrosActuales.fecha_fin
    ) {
      setError("La fecha inicial no puede ser mayor que la fecha final.");
      setCargando(false);
      return;
    }

    setCargando(true);
    setError("");

    try {
      const data = await obtenerReporteVentas(filtrosActuales);
      setReporte(data);
    } catch (err) {
      if (err.status === 401) {
        navigate("/login", { replace: true });
        return;
      }
      setError(
        err.message || "Ocurrió un error al consultar el reporte de ventas."
      );
      setReporte(REPORTE_VACIO);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    if (!sesion) {
      navigate("/login", { replace: true });
      return;
    }
    cargarReporte({});
  }, []);

  const manejarFiltrar = (e) => {
    e.preventDefault();
    if (fechaInicio && fechaFin && fechaInicio > fechaFin) {
      setError("La fecha inicial no puede ser mayor que la fecha final.");
      return;
    }
    cargarReporte({
      fecha_inicio: fechaInicio,
      fecha_fin: fechaFin,
      product_id: productId,
      category_id: categoryId,
    });
  };

  const limpiarFiltros = () => {
    setFechaInicio("");
    setFechaFin("");
    setProductId("");
    setCategoryId("");
    setError("");
    cargarReporte({});
  };

  const sinMovimientos =
    !cargando &&
    !error &&
    Number(reporte.total_ventas || 0) === 0 &&
    Number(reporte.ingresos || 0) === 0 &&
    reporte.top_productos.length === 0;

  return (
    <div className="page-container">
      <h1 className="page-title">Reportes de Ventas</h1>
      <p className="page-description">
        Consulta ventas, ingresos, costos, ganancia o pérdida neta y productos
        más vendidos dentro de un período.
      </p>

      <form className="card filtros-form" onSubmit={manejarFiltrar}>
        <label>
          Fecha inicio
          <input
            type="date"
            value={fechaInicio}
            max={fechaFin || undefined}
            onChange={(e) => setFechaInicio(e.target.value)}
          />
        </label>

        <label>
          Fecha fin
          <input
            type="date"
            value={fechaFin}
            min={fechaInicio || undefined}
            onChange={(e) => setFechaFin(e.target.value)}
          />
        </label>

        <label>
          ID Producto (opcional)
          <input
            type="number"
            min="1"
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            placeholder="Ej. 1"
          />
        </label>

        <label>
          ID Categoría (opcional)
          <input
            type="number"
            min="1"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            placeholder="Ej. 2"
          />
        </label>

        <button type="submit" disabled={cargando}>
          Generar reporte
        </button>
        <button type="button" onClick={limpiarFiltros} disabled={cargando}>
          Limpiar
        </button>
      </form>

      {cargando && <p>Cargando reporte de ventas...</p>}

      {!cargando && error && (
        <div className="card error-box">
          <p>{error}</p>
        </div>
      )}

      {!cargando && !error && (
        <>
          {sinMovimientos && (
            <div className="card">
              <p>
                No hay ventas ni movimientos registrados en el período
                seleccionado; se muestran valores en cero ($0).
              </p>
            </div>
          )}

          <div className="card">
            <h2>Resumen financiero</h2>
            <p>
              <strong>Total de ventas:</strong> {reporte.total_ventas}
            </p>
            <p>
              <strong>Ingresos:</strong> {formatearMoneda(reporte.ingresos)}
            </p>
            <p>
              <strong>Costos:</strong> {formatearMoneda(reporte.costos)}
            </p>
            <p>
              <strong>
                {reporte.ganancia_neta < 0
                  ? "Pérdida neta:"
                  : "Ganancia neta:"}
              </strong>{" "}
              {formatearMoneda(reporte.ganancia_neta)}
            </p>
          </div>

          <div className="card">
            <h2>Productos más vendidos</h2>
            {reporte.top_productos.length === 0 ? (
              <p>Sin productos vendidos en este rango ($0).</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Unidades vendidas</th>
                    <th>Ingresos</th>
                    <th>Ganancia</th>
                  </tr>
                </thead>
                <tbody>
                  {reporte.top_productos.map((prod) => (
                    <tr key={prod.id}>
                      <td>{prod.nombre}</td>
                      <td>{prod.unidades_vendidas}</td>
                      <td>{formatearMoneda(prod.ingresos)}</td>
                      <td>{formatearMoneda(prod.ganancia)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}