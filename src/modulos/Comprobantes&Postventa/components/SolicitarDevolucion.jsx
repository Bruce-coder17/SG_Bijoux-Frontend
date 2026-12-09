import { useEffect, useState } from "react";
import Layout from "../../../footer&navbar/Layout";
import { listarMisCompras } from "../services/comprasService";
import {
  listarMisDevoluciones,
  solicitarDevolucion,
} from "../services/devolucionesService";

export default function SolicitarDevolucion({ compraInicial = null }) {
  const [compras, setCompras] = useState([]);
  const [devoluciones, setDevoluciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");

  const [orderId, setOrderId] = useState(compraInicial?.id ? String(compraInicial.id) : "");
  const [productId, setProductId] = useState("");
  const [cantidad, setCantidad] = useState(1);
  const [motivo, setMotivo] = useState("");
  const [evidenciaUrl, setEvidenciaUrl] = useState("");

  const [enviando, setEnviando] = useState(false);
  const [feedback, setFeedback] = useState({ tipo: "", texto: "" });

  async function cargarDatos() {
    setCargando(true);
    setErrorCarga("");
    try {
      const [comprasData, devolucionesData] = await Promise.all([
        listarMisCompras(),
        listarMisDevoluciones(),
      ]);
      const listaCompras = Array.isArray(comprasData) ? comprasData : [];
      setCompras(listaCompras);
      setDevoluciones(Array.isArray(devolucionesData) ? devolucionesData : []);

      if (!orderId && listaCompras.length > 0) {
        setOrderId(String(listaCompras[0].id));
      }
    } catch (err) {
      setErrorCarga(
        err.message || "No se pudo cargar la información de compras y devoluciones."
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDatos();
  }, []);

  const compraSeleccionada = compras.find(
    (c) => String(c.id) === String(orderId)
  );
  const itemsCompra = Array.isArray(compraSeleccionada?.items)
    ? compraSeleccionada.items
    : Array.isArray(compraSeleccionada?.detalles)
    ? compraSeleccionada.detalles
    : [];

  const itemSeleccionado = itemsCompra.find(
    (item) =>
      String(item.product_id ?? item.producto_id ?? item.id) ===
      String(productId)
  );

  const cantidadMaxima = Number(
    itemSeleccionado?.cantidad ?? itemSeleccionado?.quantity ?? 0
  );

  useEffect(() => {
    if (itemsCompra.length > 0) {
      const primerId =
        itemsCompra[0].product_id ?? itemsCompra[0].producto_id ?? itemsCompra[0].id;
      setProductId(String(primerId));
      setCantidad(1);
    } else {
      setProductId("");
    }
  }, [orderId, compras]);

  async function handleSubmit(e) {
    e.preventDefault();
    setFeedback({ tipo: "", texto: "" });

    const cantNum = Number(cantidad);
    const motivoLimpio = motivo.trim();
    const evidenciaLimpia = evidenciaUrl.trim();

    if (!orderId) {
      setFeedback({ tipo: "error", texto: "Selecciona una compra válida." });
      return;
    }
    if (!productId) {
      setFeedback({ tipo: "error", texto: "Selecciona el producto a devolver." });
      return;
    }
    if (!Number.isInteger(cantNum) || cantNum <= 0) {
      setFeedback({
        tipo: "error",
        texto: "La cantidad a devolver debe ser un número entero mayor a 0.",
      });
      return;
    }
    if (cantidadMaxima > 0 && cantNum > cantidadMaxima) {
      setFeedback({
        tipo: "error",
        texto: `La cantidad (${cantNum}) no puede superar las unidades compradas (${cantidadMaxima}).`,
      });
      return;
    }
    if (motivoLimpio.length < 5) {
      setFeedback({
        tipo: "error",
        texto: "Ingresa un motivo de devolución claro (mínimo 5 caracteres).",
      });
      return;
    }
    if (!evidenciaLimpia) {
      setFeedback({
        tipo: "error",
        texto: "Adjunta la URL o referencia de evidencia fotográfica.",
      });
      return;
    }

    setEnviando(true);
    try {
      const creada = await solicitarDevolucion({
        order_id: Number(orderId),
        product_id: Number(productId),
        cantidad: cantNum,
        motivo: motivoLimpio,
        evidencia_url: evidenciaLimpia,
      });

      setDevoluciones((prev) => [creada, ...prev]);
      setMotivo("");
      setEvidenciaUrl("");
      setCantidad(1);
      setFeedback({
        tipo: "ok",
        texto: `Solicitud de devolución #${creada.id ?? ""} registrada correctamente.`,
      });
    } catch (err) {
      setFeedback({
        tipo: "error",
        texto: err.message || "No se pudo registrar la devolución.",
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Layout>
      <section className="devoluciones-container">
        <header>
          <h1>Solicitar devolución</h1>
          <p>
            Selecciona una compra elegible, indica el producto, la cantidad, el
            motivo y la evidencia fotográfica[cite: 2, 3].
          </p>
        </header>

        {cargando && <p>Cargando compras y devoluciones...</p>}
        {!cargando && errorCarga && <p role="alert">{errorCarga}</p>}

        {!cargando && !errorCarga && (
          <form onSubmit={handleSubmit} className="devolucion-form">
            <label htmlFor="devolucion-compra">Compra / Pedido:</label>
            <select
              id="devolucion-compra"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              required
            >
              <option value="">Selecciona una compra</option>
              {compras.map((compra) => (
                <option key={compra.id} value={compra.id}>
                  Pedido #{compra.id}
                  {compra.numero_comprobante
                    ? ` (${compra.numero_comprobante})`
                    : ""}
                  {compra.estado ? ` - ${compra.estado}` : ""}
                </option>
              ))}
            </select>

            <label htmlFor="devolucion-producto">Producto involucrado:</label>
            <select
              id="devolucion-producto"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              required
            >
              <option value="">Selecciona un producto</option>
              {itemsCompra.map((item) => {
                const idProd = item.product_id ?? item.producto_id ?? item.id;
                const nombreProd =
                  item.nombre ??
                  item.producto_nombre ??
                  item.product_name ??
                  `Producto #${idProd}`;
                const cantProd = item.cantidad ?? item.quantity ?? 1;
                return (
                  <option key={idProd} value={idProd}>
                    {nombreProd} (Comprado: {cantProd})
                  </option>
                );
              })}
            </select>

            <label htmlFor="devolucion-cantidad">
              Cantidad a devolver
              {cantidadMaxima > 0 ? ` (máx. ${cantidadMaxima})` : ""}:
            </label>
            <input
              id="devolucion-cantidad"
              type="number"
              min={1}
              max={cantidadMaxima > 0 ? cantidadMaxima : undefined}
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              required
            />

            <label htmlFor="devolucion-motivo">Motivo de devolución:</label>
            <textarea
              id="devolucion-motivo"
              rows={3}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Describe el motivo de la devolución..."
              required
            />

            <label htmlFor="devolucion-evidencia">
              Evidencia fotográfica (URL o enlace):
            </label>
            <input
              id="devolucion-evidencia"
              type="text"
              value={evidenciaUrl}
              onChange={(e) => setEvidenciaUrl(e.target.value)}
              placeholder="https://..."
              required
            />

            <button type="submit" disabled={enviando}>
              {enviando ? "Enviando solicitud..." : "Enviar solicitud de devolución"}
            </button>
          </form>
        )}

        {feedback.texto && (
          <p role={feedback.tipo === "error" ? "alert" : "status"}>
            {feedback.texto}
          </p>
        )}

        <section className="mis-devoluciones">
          <h2>Mis solicitudes de devolución</h2>
          {devoluciones.length === 0 ? (
            <p>Aún no has registrado solicitudes de devolución.</p>
          ) : (
            <ul>
              {devoluciones.map((dev) => (
                <li key={dev.id}>
                  <strong>Solicitud #{dev.id}</strong> — Pedido #{dev.order_id} ·
                  Producto #{dev.product_id} · Cantidad: {dev.cantidad} ·
                  Estado: <strong>{dev.estado || "PENDIENTE"}</strong>
                  {dev.motivo && <p>Motivo: {dev.motivo}</p>}
                  {dev.observaciones && (
                    <p>Observaciones del vendedor: {dev.observaciones}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </section>
    </Layout>
  );
}