function formatearMoneda(valor) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(valor || 0));
}

export default function DetalleCompraModal({ compra, onCerrar, onSolicitarDevolucion }) {
  if (!compra) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <header className="modal-header">
          <div>
            <h2>Comprobante {compra.codigo}</h2>
            <p>
              Pedido #{compra.id} · Fecha: {compra.fecha || "Sin fecha"} · Estado:{" "}
              <strong>{compra.status}</strong>
            </p>
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar detalle">
            Cerrar
          </button>
        </header>

        <section className="modal-body">
          <h3>Productos comprados</h3>
          {compra.items.length === 0 ? (
            <p>No hay detalle de productos registrado para este pedido.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Cantidad</th>
                  <th>Precio unitario</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {compra.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.product_name}</td>
                    <td>{item.quantity}</td>
                    <td>{formatearMoneda(item.unit_price)}</td>
                    <td>{formatearMoneda(item.line_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="resumen-totales">
            <p>
              <strong>Subtotal:</strong> {formatearMoneda(compra.subtotal)}
            </p>
            <p>
              <strong>Envío:</strong> {formatearMoneda(compra.shipping_cost)}
            </p>
            <p>
              <strong>Total:</strong> {formatearMoneda(compra.total)}
            </p>
          </div>

          {compra.shipping && (
            <div className="detalle-envio">
              <h3>Información de envío</h3>
              {compra.shipping.destinatario && (
                <p>
                  <strong>Destinatario:</strong> {compra.shipping.destinatario}
                </p>
              )}
              {compra.shipping.direccion && (
                <p>
                  <strong>Dirección:</strong> {compra.shipping.direccion}
                </p>
              )}
              {compra.shipping.ciudad && (
                <p>
                  <strong>Ciudad:</strong> {compra.shipping.ciudad}
                </p>
              )}
            </div>
          )}
        </section>

        <footer className="modal-footer">
          {typeof onSolicitarDevolucion === "function" && (
            <button
              type="button"
              onClick={() => onSolicitarDevolucion(compra)}
            >
              Solicitar devolución
            </button>
          )}
          <button type="button" onClick={onCerrar}>
            Aceptar
          </button>
        </footer>
      </div>
    </div>
  );
}