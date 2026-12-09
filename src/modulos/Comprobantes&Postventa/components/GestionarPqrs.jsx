import { useEffect, useState } from "react";
import Layout from "../../../footer&navbar/Layout";
import { gestionarPqrs, listarPqrsGestion } from "../services/pqrsService";

const ESTADOS_PQRS = ["PENDIENTE", "EN_PROCESO", "RESUELTA", "CERRADA"];

function estaBloqueadaPqrs(pqrs) {
  if (!pqrs) return false;
  const tieneRespuesta =
    typeof pqrs.respuesta === "string" && pqrs.respuesta.trim().length > 0;
  const estadoCerrado =
    pqrs.estado === "CERRADA" || pqrs.estado === "RESUELTA" || Boolean(pqrs.bloqueada);
  return tieneRespuesta || estadoCerrado;
}

export default function GestionarPqrs() {
  const [pqrsList, setPqrsList] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");

  const [filtroEstado, setFiltroEstado] = useState("TODOS");
  const [filtroTipo, setFiltroTipo] = useState("TODOS");

  const [seleccionada, setSeleccionada] = useState(null);
  const [respuestaTexto, setRespuestaTexto] = useState("");
  const [nuevoEstado, setNuevoEstado] = useState("EN_PROCESO");
  const [guardando, setGuardando] = useState(false);
  const [mensajeFeedback, setMensajeFeedback] = useState({ tipo: "", texto: "" });

  async function cargarPqrs() {
    setCargando(true);
    setErrorCarga("");
    try {
      const items = await listarPqrsGestion({
        estado: filtroEstado,
        tipo: filtroTipo,
      });
      setPqrsList(items);
    } catch (err) {
      setErrorCarga(err.message || "Error al consultar las PQRS.");
      setPqrsList([]);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarPqrs();
  }, [filtroEstado, filtroTipo]);

  function seleccionarPqrs(pqrs) {
    setSeleccionada(pqrs);
    setRespuestaTexto(pqrs?.respuesta || "");
    setNuevoEstado(pqrs?.estado || "EN_PROCESO");
    setMensajeFeedback({ tipo: "", texto: "" });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!seleccionada) return;

    const respuestaLimpia = respuestaTexto.trim();
    if (respuestaLimpia.length < 3) {
      setMensajeFeedback({
        tipo: "error",
        texto: "Escribe una respuesta válida (mínimo 3 caracteres).",
      });
      return;
    }

    setGuardando(true);
    setMensajeFeedback({ tipo: "", texto: "" });

    try {
      const actualizada = await gestionarPqrs(seleccionada.id, {
        respuesta: respuestaLimpia,
        estado: nuevoEstado,
      });

      setPqrsList((prev) =>
        prev.map((item) => (item.id === actualizada.id ? actualizada : item))
      );
      setSeleccionada(actualizada);
      setRespuestaTexto(actualizada.respuesta || respuestaLimpia);
      setMensajeFeedback({
        tipo: "ok",
        texto: "Respuesta registrada y estado actualizado correctamente.",
      });
    } catch (err) {
      if (err?.status === 409) {
        setSeleccionada((prev) => (prev ? { ...prev, bloqueada: true } : prev));
      }
      setMensajeFeedback({
        tipo: "error",
        texto: err.message || "No se pudo guardar la gestión de la PQRS.",
      });
    } finally {
      setGuardando(false);
    }
  }

  const bloqueada = estaBloqueadaPqrs(seleccionada);

  return (
    <Layout>
      <section className="pqrs-gestion-container">
        <header>
          <h1>Gestión de PQRS</h1>
          <p>Bandeja de solicitudes para responder y actualizar su estado.</p>
        </header>

        <div className="pqrs-filtros">
          <label>
            Estado:
            <select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
            >
              <option value="TODOS">Todos</option>
              {ESTADOS_PQRS.map((estado) => (
                <option key={estado} value={estado}>
                  {estado}
                </option>
              ))}
            </select>
          </label>

          <label>
            Tipo:
            <select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
            >
              <option value="TODOS">Todos</option>
              <option value="PETICION">Petición</option>
              <option value="QUEJA">Queja</option>
              <option value="RECLAMO">Reclamo</option>
              <option value="SUGERENCIA">Sugerencia</option>
            </select>
          </label>

          <button type="button" onClick={cargarPqrs} disabled={cargando}>
            Actualizar bandeja
          </button>
        </div>

        {cargando && <p>Cargando solicitudes PQRS...</p>}
        {!cargando && errorCarga && <p role="alert">{errorCarga}</p>}

        {!cargando && !errorCarga && pqrsList.length === 0 && (
          <p>No hay PQRS registradas para los filtros seleccionados.</p>
        )}

        {!cargando && pqrsList.length > 0 && (
          <div className="pqrs-grid">
            <ul className="pqrs-lista">
              {pqrsList.map((pqrs) => {
                const esActiva = seleccionada?.id === pqrs.id;
                return (
                  <li key={pqrs.id}>
                    <button
                      type="button"
                      className={esActiva ? "activa" : ""}
                      onClick={() => seleccionarPqrs(pqrs)}
                    >
                      <strong>{pqrs.codigo || `PQRS-${pqrs.id}`}</strong> —{" "}
                      {pqrs.asunto}
                      <span>
                        {" "}
                        [{pqrs.tipo} · {pqrs.estado}]
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="pqrs-detalle">
              {!seleccionada ? (
                <p>Selecciona una PQRS de la lista para revisar y responder.</p>
              ) : (
                <div>
                  <h2>
                    {seleccionada.codigo || `PQRS-${seleccionada.id}`} ·{" "}
                    {seleccionada.asunto}
                  </h2>
                  <p>
                    <strong>Tipo:</strong> {seleccionada.tipo} |{" "}
                    <strong>Estado actual:</strong> {seleccionada.estado}
                  </p>
                  {seleccionada.order_id && (
                    <p>
                      <strong>Pedido relacionado:</strong> #{seleccionada.order_id}
                    </p>
                  )}
                  <p>
                    <strong>Descripción del cliente:</strong>
                  </p>
                  <p>{seleccionada.descripcion}</p>

                  {bloqueada ? (
                    <div>
                      <p role="status">
                        Esta PQRS ya tiene una respuesta registrada o está
                        cerrada/resuelta; su respuesta no puede modificarse ni
                        eliminarse.
                      </p>
                      <p>
                        <strong>Respuesta registrada:</strong>{" "}
                        {seleccionada.respuesta || "Sin respuesta registrada."}
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit}>
                      <label htmlFor="respuesta-pqrs">
                        Respuesta (campo único):
                      </label>
                      <textarea
                        id="respuesta-pqrs"
                        rows={4}
                        value={respuestaTexto}
                        onChange={(e) => setRespuestaTexto(e.target.value)}
                        placeholder="Escribe la respuesta para el cliente..."
                        required
                      />

                      <label htmlFor="estado-pqrs">Nuevo estado:</label>
                      <select
                        id="estado-pqrs"
                        value={nuevoEstado}
                        onChange={(e) => setNuevoEstado(e.target.value)}
                      >
                        {ESTADOS_PQRS.map((estado) => (
                          <option key={estado} value={estado}>
                            {estado}
                          </option>
                        ))}
                      </select>

                      <button type="submit" disabled={guardando}>
                        {guardando ? "Guardando..." : "Guardar respuesta y estado"}
                      </button>
                    </form>
                  )}

                  {mensajeFeedback.texto && (
                    <p
                      role={mensajeFeedback.tipo === "error" ? "alert" : "status"}
                    >
                      {mensajeFeedback.texto}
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