import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { obtenerSesionActual } from "../../Autenticacion&Usuarios/roles";
import {
  gestionarDevolucion,
  listarDevoluciones,
} from "../services/devolucionesService";

function estaResuelta(dev) {
  if (!dev) return false;
  const estado = String(dev.estado || "").trim().toUpperCase();
  return estado === "APROBADA" || estado === "RECHAZADA" || Boolean(dev.bloqueada);
}

export default function GestionarDevoluciones() {
  const navigate = useNavigate();
  const sesion = obtenerSesionActual();

  const [devoluciones, setDevoluciones] = useState([]);
  const [filtroEstado, setFiltroEstado] = useState("TODOS");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [seleccionada, setSeleccionada] = useState(null);
  const [decision, setDecision] = useState("APROBADA");
  const [observaciones, setObservaciones] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [mensajeOk, setMensajeOk] = useState("");
  const [errorGestion, setErrorGestion] = useState("");

  const cargarDevoluciones = async (estadoActual = filtroEstado) => {
    setCargando(true);
    setError("");

    try {
      const datos = await listarDevoluciones({ estado: estadoActual });
      setDevoluciones(datos);
    } catch (err) {
      if (err.status === 401) {
        navigate("/login", { replace: true });
        return;
      }
      setError(
        err.message || "Ocurrió un error al consultar las devoluciones."
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    if (!sesion) {
      navigate("/login", { replace: true });
      return;
    }
    cargarDevoluciones(filtroEstado);
  }, []);

  const manejarFiltrar = (e) => {
    e.preventDefault();
    cargarDevoluciones(filtroEstado);
  };

  const seleccionarSolicitud = (dev) => {
    setSeleccionada(dev);
    setDecision(
      dev.estado === "APROBADA" || dev.estado === "RECHAZADA"
        ? dev.estado
        : "APROBADA"
    );
    setObservaciones(dev.observaciones_vendedor || "");
    setMensajeOk("");
    setErrorGestion("");
  };

  const manejarGuardarDecision = async (e) => {
    e.preventDefault();
    if (!seleccionada) return;

    const obsLimpias = observaciones.trim();
    if (obsLimpias.length < 3) {
      setErrorGestion(
        "Las observaciones son obligatorias (mínimo 3 caracteres) para aprobar o rechazar."
      );
      return;
    }

    setGuardando(true);
    setMensajeOk("");
    setErrorGestion("");

    try {
      const actualizada = await gestionarDevolucion(seleccionada.id, {
        decision,
        observaciones: obsLimpias,
      });

      setDevoluciones((prev) =>
        prev.map((item) => (item.id === actualizada.id ? actualizada : item))
      );
      setSeleccionada(actualizada);
      setObservaciones(actualizada.observaciones_vendedor || obsLimpias);
      setMensajeOk(
        `La devolución #${actualizada.id} fue marcada como ${actualizada.estado} de forma definitiva.`
      );
    } catch (err) {
      if (err.status === 401) {
        navigate("/login", { replace: true });
        return;
      }
      if (err.status === 409) {
        setSeleccionada((prev) =>
          prev ? { ...prev, bloqueada: true } : prev
        );
      }
      setErrorGestion(
        err.message || "No se pudo registrar la decisión de la devolución."
      );
    } finally {
      setGuardando(false);
    }
  };

  const bloqueada = estaResuelta(seleccionada);

  return (
    <div className="page-container">
      <h1 className="page-title">Gestión de Devoluciones</h1>
      <p className="page-description">
        Revisa las solicitudes de devolución, registra observaciones obligatorias y
        emite la aprobación o rechazo definitivo.
      </p>

      <form className="card filtros-form" onSubmit={manejarFiltrar}>
        <label>
          Estado
          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
          >
            <option value="TODOS">Todos</option>
            <option value="PENDIENTE">Pendiente</option>
            <option value="APROBADA">Aprobada</option>
            <option value="RECHAZADA">Rechazada</option>
          </select>
        </label>

        <button type="submit">Filtrar</button>
        <button
          type="button"
          onClick={() => {
            setFiltroEstado("TODOS");
            cargarDevoluciones("TODOS");
          }}
        >
          Limpiar
        </button>
      </form>

      {cargando && <p>Cargando devoluciones...</p>}

      {!cargando && error && (
        <div className="card error-box">
          <p>{error}</p>
        </div>
      )}

      {!cargando && !error && devoluciones.length === 0 && (
        <div className="card">
          <p>
            No hay solicitudes de devolución registradas con los criterios
            seleccionados.
          </p>
        </div>
      )}

      {!cargando && !error && devoluciones.length > 0 && (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Pedido</th>
                <th>Producto</th>
                <th>Cantidad</th>
                <th>Estado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {devoluciones.map((dev) => (
                <tr key={dev.id}>
                  <td>#{dev.id}</td>
                  <td>#{dev.order_id}</td>
                  <td>#{dev.product_id}</td>
                  <td>{dev.cantidad}</td>
                  <td>{dev.estado}</td>
                  <td>
                    <button
                      type="button"
                      onClick={() => seleccionarSolicitud(dev)}
                    >
                      {estaResuelta(dev) ? "Ver resolución" : "Gestionar"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {seleccionada && (
        <div className="card">
          <h2>Detalle de Solicitud #{seleccionada.id}</h2>
          <p>
            <strong>Pedido:</strong> #{seleccionada.order_id} |{" "}
            <strong>Producto:</strong> #{seleccionada.product_id} |{" "}
            <strong>Cantidad:</strong> {seleccionada.cantidad}
          </p>
          <p>
            <strong>Estado actual:</strong> {seleccionada.estado}
          </p>
          <p>
            <strong>Motivo del cliente:</strong> {seleccionada.motivo}
          </p>
          {seleccionada.evidencia_url && (
            <p>
              <strong>Evidencia fotográfica:</strong>{" "}
              <a
                href={seleccionada.evidencia_url}
                target="_blank"
                rel="noreferrer"
              >
                Ver evidencia adjunta
              </a>
            </p>
          )}

          {bloqueada ? (
            <div>
              <p>
                Esta solicitud ya tiene una decisión definitiva (
                <strong>{seleccionada.estado}</strong>) y no puede ser modificada
                ni revertida.
              </p>
              <p>
                <strong>Observaciones registradas:</strong>{" "}
                {seleccionada.observaciones_vendedor ||
                  "Sin observaciones registradas."}
              </p>
            </div>
          ) : (
            <form onSubmit={manejarGuardarDecision}>
              <label>
                Decisión
                <select
                  value={decision}
                  onChange={(e) => setDecision(e.target.value)}
                >
                  <option value="APROBADA">Aprobada</option>
                  <option value="RECHAZADA">Rechazada</option>
                </select>
              </label>

              <label>
                Observaciones (obligatorias)
                <textarea
                  rows={4}
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  placeholder="Escribe las observaciones obligatorias de aprobación o rechazo..."
                  required
                />
              </label>

              <button type="submit" disabled={guardando}>
                {guardando ? "Guardando..." : "Guardar decisión"}
              </button>
            </form>
          )}

          {errorGestion && (
            <div className="error-box">
              <p>{errorGestion}</p>
            </div>
          )}

          {mensajeOk && <p>{mensajeOk}</p>}
        </div>
      )}
    </div>
  );
}