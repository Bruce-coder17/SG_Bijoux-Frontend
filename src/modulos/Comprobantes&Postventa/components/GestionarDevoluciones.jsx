import { useEffect, useState } from "react";
import Layout from "../../../footer&navbar/Layout";
import {
  gestionarDevolucion,
  listarDevolucionesGestion,
} from "../services/devolucionesService";

const ESTADOS_FILTRO = ["TODOS", "PENDIENTE", "APROBADA", "RECHAZADA"];

function estaResueltaDevolucion(dev) {
  if (!dev) return false;
  const estado = String(dev.estado || "").trim().toUpperCase();
  return estado === "APROBADA" || estado === "RECHAZADA" || Boolean(dev.bloqueada);
}

function obtenerObservacionesRegistradas(dev) {
  return dev?.observaciones_vendedor ?? dev?.observaciones ?? "";
}

export default function GestionarDevoluciones() {
  const [devoluciones, setDevoluciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("TODOS");

  const [seleccionada, setSeleccionada] = useState(null);
  const [decision, setDecision] = useState("APROBADA");
  const [observaciones, setObservaciones] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [feedback, setFeedback] = useState({ tipo: "", texto: "" });

  async function cargarDevoluciones() {
    setCargando(true);
    setErrorCarga("");
    try {
      const lista = await listarDevolucionesGestion({ estado: filtroEstado });
      setDevoluciones(lista);
      if (seleccionada) {
        const actualizadaEnLista = lista.find((d) => d.id === seleccionada.id);
        if (actualizadaEnLista) {
          setSeleccionada(actualizadaEnLista);
        }
      }
    } catch (err) {
      setErrorCarga(
        err.message || "Error al consultar las solicitudes de devolución."
      );
      setDevoluciones([]);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDevoluciones();
  }, [filtroEstado]);

  function handleSeleccionar(dev) {
    setSeleccionada(dev);
    const yaResuelta = estaResueltaDevolucion(dev);
    setDecision(
      dev?.estado === "APROBADA" || dev?.estado === "RECHAZADA"
        ? dev.estado
        : "APROBADA"
    );
    setObservaciones(yaResuelta ? obtenerObservacionesRegistradas(dev) : "");
    setFeedback({ tipo: "", texto: "" });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!seleccionada) return;

    const obsLimpias = observaciones.trim();
    if (obsLimpias.length < 3) {
      setFeedback({
        tipo: "error",
        texto:
          "Las observaciones son obligatorias (mínimo 3 caracteres) para justificar la aprobación o el rechazo.",
      });
      return;
    }

    setGuardando(true);
    setFeedback({ tipo: "", texto: "" });

    try {
      const actualizada = await gestionarDevolucion(seleccionada.id, {
        decision,
        observaciones: obsLimpias,
      });

      setDevoluciones((prev) =>
        prev.map((item) => (item.id === actualizada.id ? actualizada : item))
      );
      setSeleccionada(actualizada);
      setObservaciones(obtenerObservacionesRegistradas(actualizada) || obsLimpias);
      setFeedback({
        tipo: "ok",
        texto: `Devolución #${actualizada.id} marcada como ${actualizada.estado || decision}.`,
      });
    } catch (err) {
      if (err?.status === 409) {
        setSeleccionada((prev) =>
          prev ? { ...prev, bloqueada: true } : prev
        );
      }
      setFeedback({
        tipo: "error",
        texto: err.message || "No se pudo guardar la decisión de la devolución.",
      });
    } finally {
      setGuardando(false);
    }
  }

  const resuelta = estaResueltaDevolucion(seleccionada);

  return (
    <Layout>
      <section className="gestion-devoluciones-container">
        <header>
          <h1>Gestión de devoluciones</h1>
          <p>
            Evalúa las solicitudes de devolución, registra observaciones
            obligatorias y emite la aprobación o rechazo definitivo.
          </p>
        </header>

        <div className="devoluciones-filtros">
          <label>
            Estado:
            <select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
            >
              {ESTADOS_FILTRO.map((estado) => (
                <option key={estado} value={estado}>
                  {estado}
                </option>
              ))}
            </select>
          </label>

          <button type="button" onClick={cargarDevoluciones} disabled={cargando}>
            Actualizar lista
          </button>
        </div>

        {cargando && <p>Cargando solicitudes de devolución...</p>}
        {!cargando && errorCarga && <p role="alert">{errorCarga}</p>}

        {!cargando && !errorCarga && devoluciones.length === 0 && (
          <p>No hay solicitudes de devolución para el filtro seleccionado.</p>
        )}

        {!cargando && devoluciones.length > 0 && (
          <div className="devoluciones-grid">
            <ul className="devoluciones-lista">
              {devoluciones.map((dev) => {
                const esActiva = seleccionada?.id === dev.id;
                return (
                  <li key={dev.id}>
                    <button
                      type="button"
                      className={esActiva ? "activa" : ""}
                      onClick={() => handleSeleccionar(dev)}
                    >
                      <strong>Devolución #{dev.id}</strong> — Pedido #{dev.order_id}
                      <span>
                        {" "}
                        [{dev.estado || "PENDIENTE"} · Cant: {dev.cantidad}]
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="devolucion-detalle">
              {!seleccionada ? (
                <p>Selecciona una solicitud de la lista para revisarla.</p>
              ) : (
                <div>
                  <h2>Devolución #{seleccionada.id}</h2>
                  <p>
                    <strong>Pedido:</strong> #{seleccionada.order_id} |{" "}
                    <strong>Producto:</strong> #{seleccionada.product_id} |{" "}
                    <strong>Cantidad:</strong> {seleccionada.cantidad}
                  </p>
                  <p>
                    <strong>Estado actual:</strong>{" "}
                    {seleccionada.estado || "PENDIENTE"}
                  </p>
                  {seleccionada.motivo && (
                    <p>
                      <strong>Motivo del cliente:</strong> {seleccionada.motivo}
                    </p>
                  )}
                  {seleccionada.evidencia_url && (
                    <p>
                      <strong>Evidencia fotográfica:</strong>{" "}
                      <a
                        href={seleccionada.evidencia_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {seleccionada.evidencia_url}
                      </a>
                    </p>
                  )}

                  {resuelta ? (
                    <div>
                      <p role="status">
                        Esta devolución ya fue resuelta de forma definitiva (
                        {seleccionada.estado}) y no admite cambios ni
                        reversiones.
                      </p>
                      <p>
                        <strong>Observaciones registradas:</strong>{" "}
                        {obtenerObservacionesRegistradas(seleccionada) ||
                          "Sin observaciones registradas."}
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit}>
                      <label htmlFor="decision-devolucion">Decisión:</label>
                      <select
                        id="decision-devolucion"
                        value={decision}
                        onChange={(e) => setDecision(e.target.value)}
                      >
                        <option value="APROBADA">APROBADA</option>
                        <option value="RECHAZADA">RECHAZADA</option>
                      </select>

                      <label htmlFor="observaciones-devolucion">
                        Observaciones (obligatorias):
                      </label>
                      <textarea
                        id="observaciones-devolucion"
                        rows={4}
                        value={observaciones}
                        onChange={(e) => setObservaciones(e.target.value)}
                        placeholder="Escribe la justificación obligatoria de aprobación o rechazo..."
                        required
                      />

                      <button type="submit" disabled={guardando}>
                        {guardando ? "Guardando..." : "Guardar decisión definitiva"}
                      </button>
                    </form>
                  )}

                  {feedback.texto && (
                    <p
                      role={feedback.tipo === "error" ? "alert" : "status"}
                    >
                      {feedback.texto}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </Layout>
  );
}