import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { obtenerSesionActual } from "../../Autenticación&Usuarios/roles";
import { obtenerMisCompras } from "../services/comprasService";
import DetalleCompraModal from "./DetalleCompraModal";

function formatearMoneda(valor) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 2,
  }).format(Number(valor || 0));
}

export default function HistorialCompras() {
  const navigate = useNavigate();
  const sesion = obtenerSesionActual();

  const [compras, setCompras] = useState([]);
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [estado, setEstado] = useState("TODOS");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [compraSeleccionada, setCompraSeleccionada] = useState(null);

  const cargarHistorial = async (filtrosActuales = {}) => {
    setCargando(true);
    setError("");

    try {
      const datos = await obtenerMisCompras(filtrosActuales);
      setCompras(datos);
    } catch (err) {
      if (err.status === 401) {
        navigate("/login", { replace: true });
        return;
      }
      setError(err.message || "Ocurrió un error al consultar el historial.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    if (!sesion) {
      navigate("/login", { replace: true });
      return;
    }
    cargarHistorial({ fechaInicio, fechaFin, estado });
  }, []);

  const manejarFiltrar = (e) => {
    e.preventDefault();
    if (fechaInicio && fechaFin && fechaInicio > fechaFin) {
      setError("La fecha inicial no puede ser mayor que la fecha final.");
      return;
    }
    cargarHistorial({ fechaInicio, fechaFin, estado });
  };

  const limpiarFiltros = () => {
    setFechaInicio("");
    setFechaFin("");
    setEstado("TODOS");
    setError("");
    cargarHistorial({});
  };

  return (
    <div className="page-container">
      <h1 className="page-title">Historial de Compras</h1>
      <p className="page-description">
        Consulta tus pedidos, comprobantes y estados asociados a tu cuenta.
      </p>

      <form className="card filtros-form" onSubmit={manejarFiltrar}>
        <label>
          Desde
          <input
            type="date"
            value={fechaInicio}
            onChange={(e) => setFechaInicio(e.target.value)}
          />
        </label>

        <label>
          Hasta
          <input
            type="date"
            value={fechaFin}
            onChange={(e) => setFechaFin(e.target.value)}
          />
        </label>

        <label>
          Estado
          <select value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="TODOS">Todos</option>
            <option value="PENDIENTE_PAGO">Pendiente de pago</option>
            <option value="PAGADO">Pagado</option>
            <option value="ENVIADO">Enviado</option>
            <option value="ENTREGADO">Entregado</option>
            <option value="CANCELADO">Cancelado</option>
          </select>
        </label>

        <button type="submit">Filtrar</button>
        <button type="button" onClick={limpiarFiltros}>
          Limpiar
        </button>
      </form>

      {cargando && <p>Cargando historial...</p>}

      {!cargando && error && (
        <div className="card error-box">
          <p>{error}</p>
        </div>
      )}

      {!cargando && !error && compras.length === 0 && (
        <div className="card">
          <p>
            Aún no tienes compras o pedidos registrados con los criterios
            seleccionados.
          </p>
        </div>
      )}

      {!cargando && !error && compras.length > 0 && (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Fecha</th>
                <th>Estado</th>
                <th>Total</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {compras.map((compra) => (
                <tr key={compra.id}>
                  <td>{compra.codigo}</td>
                  <td>{compra.fecha}</td>
                  <td>{compra.status}</td>
                  <td>{formatearMoneda(compra.total)}</td>
                  <td>
                    <button
                      type="button"
                      onClick={() => setCompraSeleccionada(compra)}
                    >
                      Ver detalle
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <DetalleCompraModal
        compra={compraSeleccionada}
        onCerrar={() => setCompraSeleccionada(null)}
      />
    </div>
  );
}