import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { obtenerSesionActual } from "../../Autenticación&Usuarios/roles";
import { listarMisPqrs, registrarPqrs } from "../services/pqrsService";

const TIPOS_PQRS = [
  { value: "PETICION", label: "Petición" },
  { value: "QUEJA", label: "Queja" },
  { value: "RECLAMO", label: "Reclamo" },
  { value: "SUGERENCIA", label: "Sugerencia" },
];

export default function RegistrarPqrs() {
  const navigate = useNavigate();
  const sesion = obtenerSesionActual();

  const [tipo, setTipo] = useState("PETICION");
  const [asunto, setAsunto] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [orderId, setOrderId] = useState("");

  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [confirmacion, setConfirmacion] = useState(null);

  const [misPqrs, setMisPqrs] = useState([]);
  const [cargandoLista, setCargandoLista] = useState(true);

  const cargarListado = async () => {
    setCargandoLista(true);
    try {
      const lista = await listarMisPqrs();
      setMisPqrs(lista);
    } catch (err) {
      if (err.status === 401) {
        navigate("/login", { replace: true });
      }
    } finally {
      setCargandoLista(false);
    }
  };

  useEffect(() => {
    if (!sesion) {
      navigate("/login", { replace: true });
      return;
    }
    cargarListado();
  }, []);

  const manejarSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setConfirmacion(null);

    if (!asunto.trim() || !descripcion.trim()) {
      setError("Debes completar el asunto y la descripción de la solicitud.");
      return;
    }

    if (orderId.trim() !== "" && (Number.isNaN(Number(orderId)) || Number(orderId) <= 0)) {
      setError("El ID del pedido relacionado debe ser un número positivo.");
      return;
    }

    setEnviando(true);
    try {
      const creada = await registrarPqrs({
        tipo,
        asunto,
        descripcion,
        order_id: orderId.trim() === "" ? null : Number(orderId),
      });

      setConfirmacion(creada);
      setAsunto("");
      setDescripcion("");
      setOrderId("");
      await cargarListado();
    } catch (err) {
      if (err.status === 401) {
        navigate("/login", { replace: true });
        return;
      }
      setError(err.message || "No fue posible registrar la PQRS.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="page-container">
      <h1 className="page-title">Registrar PQRS</h1>
      <p className="page-description">
        Envía una petición, queja, reclamo o sugerencia asociada a tu cuenta.
      </p>

      <form className="card" onSubmit={manejarSubmit}>
        <label>
          Tipo de solicitud
          <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
            {TIPOS_PQRS.map((op) => (
              <option key={op.value} value={op.value}>
                {op.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Asunto
          <input
            type="text"
            value={asunto}
            onChange={(e) => setAsunto(e.target.value)}
            placeholder="Ej. Consulta sobre estado de entrega"
            maxLength={140}
            required
          />
        </label>

        <label>
          Descripción
          <textarea
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Describe aquí tu solicitud en detalle..."
            rows={5}
            maxLength={3000}
            required
          />
        </label>

        <label>
          ID de pedido relacionado (opcional)
          <input
            type="number"
            min="1"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder="Ej. 12"
          />
        </label>

        <button type="submit" disabled={enviando}>
          {enviando ? "Registrando..." : "Registrar PQRS"}
        </button>
      </form>

      {error && (
        <div className="card error-box">
          <p>{error}</p>
        </div>
      )}

      {confirmacion && (
        <div className="card confirmacion-box">
          <h2>Solicitud registrada</h2>
          <p>
            <strong>Código / ID:</strong> {confirmacion.codigo || confirmacion.id}
          </p>
          <p>
            <strong>Estado:</strong> {confirmacion.estado}
          </p>
          <p>
            <strong>Asunto:</strong> {confirmacion.asunto}
          </p>
        </div>
      )}

      <div className="card">
        <h2>Mis PQRS registradas</h2>
        {cargandoLista ? (
          <p>Cargando solicitudes...</p>
        ) : misPqrs.length === 0 ? (
          <p>Aún no has registrado solicitudes PQRS.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Tipo</th>
                <th>Asunto</th>
                <th>Pedido</th>
                <th>Estado</th>
                <th>Respuesta</th>
              </tr>
            </thead>
            <tbody>
              {misPqrs.map((item) => (
                <tr key={item.id}>
                  <td>{item.codigo || item.id}</td>
                  <td>{item.tipo}</td>
                  <td>{item.asunto}</td>
                  <td>{item.order_id ?? "—"}</td>
                  <td>{item.estado}</td>
                  <td>{item.respuesta || "Pendiente de respuesta"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}