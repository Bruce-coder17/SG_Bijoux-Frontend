function formatearMoneda(valor) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 2,
  }).format(Number(valor || 0));
}

export default function DetalleCompraModal({ compra, onCerrar }) {
  if (!compra) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="card modal-content">
        <div className="modal-header">
          <h2>Detalle de compra ({compra.codigo})</h2>
          <button type="button" onClick={onCerrar}>
            Cerrar
          </button>
        </div>

        <p>
          <strong>Fecha:</strong> {compra.fecha}
        </p>
        <p>
          <strong>Estado:</strong> {compra.status}
        </p>

        {compra.shipping && (
          <div>
            <h3>Envío</h3>
            <p>
              <strong>Destinatario:</strong> {compra.shipping.recipient_name} —{" "}
              {compra.shipping.city} ({compra.shipping.address})
            </p>
            {compra.shipping.status && (
              <p>
                <strong>Estado de envío:</strong> {compra.shipping.status}
              </p>
            )}
          </div>
        )}

        <h3>Ítems del pedido</h3>
        {compra.items.length === 0 ? (
          <p>No hay ítems asociados a este pedido.</p>
        ) : (
          <ul>
            {compra.items.map((item) => (
              <li key={item.id}>
                {item.product_name} — {item.quantity} x{" "}
                {formatearMoneda(item.unit_price)} ={" "}
                <strong>{formatearMoneda(item.line_total)}</strong>
              </li>
            ))}
          </ul>
        )}

        <hr />
        <p>
          <strong>Subtotal:</strong> {formatearMoneda(compra.subtotal)}
        </p>
        <p>
          <strong>Costo de envío:</strong> {formatearMoneda(compra.shipping_cost)}
        </p>
        <p>
          <strong>Total:</strong> {formatearMoneda(compra.total)}
        </p>
      </div>
    </div>
  );
}