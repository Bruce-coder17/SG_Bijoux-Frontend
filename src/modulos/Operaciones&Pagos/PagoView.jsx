import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPayment } from "../../services/payments";
import { getApiErrorMessage } from "../../services/apiError";
import { PAYMENT_METHODS, PAYMENT_STATUS_LABELS } from "./paymentMethods";
import "./PagoView.css";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "application/pdf"];

const formatCOP = (value) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

export default function PagoView() {
  // El pedido llega desde el carrito: navigate("/pago", { state: { order } })
  const { state } = useLocation();
  const order = state?.order ?? null;

  const [method, setMethod] = useState(PAYMENT_METHODS[0].value);
  const [reference, setReference] = useState("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [payment, setPayment] = useState(null);

  const selectedMethod = PAYMENT_METHODS.find((item) => item.value === method);

  if (!order) {
    return (
      <div className="sg-m4-page">
        <div className="sg-m4-card sg-m4-center">
          <h2 className="sg-m4-title">Realizar pago</h2>
          <p className="sg-m4-muted">
            No hay un pedido pendiente de pago. Confirma tu compra desde el
            carrito para continuar.
          </p>
          <Link to="/carrito" className="sg-m4-btn sg-m4-btn--inline">
            Ir al carrito
          </Link>
        </div>
      </div>
    );
  }

  if (payment) {
    const usedMethod = PAYMENT_METHODS.find((item) => item.value === payment.method);

    return (
      <div className="sg-m4-page">
        <div className="sg-m4-center sg-m4-header">
          <div className="sg-m4-check">✓</div>
          <h1 className="sg-m4-title">Soporte de pago enviado</h1>
          <p className="sg-m4-muted">
            Un vendedor revisará tu pago. Te avisaremos cuando sea aprobado.
          </p>
        </div>

        <div className="sg-m4-card">
          <dl className="sg-m4-receipt">
            <div>
              <dt>Pedido</dt>
              <dd>#{payment.order_id}</dd>
            </div>
            <div>
              <dt>Estado del pago</dt>
              <dd>{PAYMENT_STATUS_LABELS[payment.status] ?? payment.status}</dd>
            </div>
            <div>
              <dt>Método</dt>
              <dd>{usedMethod?.label ?? payment.method}</dd>
            </div>
            <div>
              <dt>Monto</dt>
              <dd>{formatCOP(payment.amount)}</dd>
            </div>
            <div>
              <dt>Referencia</dt>
              <dd>{payment.reference}</dd>
            </div>
            <div>
              <dt>Archivo adjunto</dt>
              <dd>{payment.has_proof ? "Sí" : "No"}</dd>
            </div>
          </dl>
        </div>

        <div className="sg-m4-actions">
          <Link to="/catalogo" className="sg-m4-btn">
            Seguir comprando
          </Link>
          <Link to="/mis-pedidos" className="sg-m4-btn sg-m4-btn--outline">
            Ver mis pedidos
          </Link>
        </div>
      </div>
    );
  }

  const handleFileChange = (event) => {
    const selected = event.target.files?.[0] ?? null;
    setError("");

    if (!selected) {
      setFile(null);
      return;
    }
    if (!ALLOWED_TYPES.includes(selected.type)) {
      setError("Solo se permiten archivos JPG, PNG o PDF.");
      event.target.value = "";
      setFile(null);
      return;
    }
    if (selected.size > MAX_FILE_BYTES) {
      setError("El archivo supera el máximo de 5 MB.");
      event.target.value = "";
      setFile(null);
      return;
    }
    setFile(selected);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const cleanReference = reference.trim();
    if (cleanReference.length < 3) {
      setError("Ingresa la referencia de tu pago (mínimo 3 caracteres).");
      return;
    }

    setLoading(true);
    try {
      const data = await createPayment({
        orderId: order.id,
        method,
        reference: cleanReference,
        file,
      });
      setPayment(data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sg-m4-page">
      <h1 className="sg-m4-title sg-m4-center">Realizar pago</h1>

      <div className="sg-m4-card">
        <h2 className="sg-m4-subtitle">Resumen del pedido</h2>

        <div className="sg-m4-box">
          <div className="sg-m4-row">
            <span className="sg-m4-muted">Pedido:</span>
            <span>#{order.id}</span>
          </div>
          {(order.items ?? []).map((item, index) => (
            <div key={item.id ?? index} className="sg-m4-row">
              <span className="sg-m4-muted">
                {item.quantity} × {item.product_name}
              </span>
              <span>{formatCOP(item.line_total)}</span>
            </div>
          ))}
          <div className="sg-m4-row sg-m4-row--total">
            <strong>Total a pagar:</strong>
            <strong className="sg-m4-total">{formatCOP(order.total)}</strong>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <h2 className="sg-m4-subtitle">Método de pago</h2>

          <div className="sg-m4-methods" role="radiogroup" aria-label="Método de pago">
            {PAYMENT_METHODS.map((item) => (
              <label
                key={item.value}
                className={`sg-m4-method ${method === item.value ? "sg-m4-method--active" : ""}`}
              >
                <input
                  type="radio"
                  name="method"
                  value={item.value}
                  checked={method === item.value}
                  onChange={() => setMethod(item.value)}
                />
                {item.label}
              </label>
            ))}
          </div>

          <div className="sg-m4-box">
            <div className="sg-m4-bank-title">Transferencia a {selectedMethod.label}</div>
            <div className="sg-m4-row">
              <span className="sg-m4-muted">Titular:</span>
              <span>{selectedMethod.holder}</span>
            </div>
            <div className="sg-m4-row">
              <span className="sg-m4-muted">Cuenta:</span>
              <span>{selectedMethod.account}</span>
            </div>
            <div className="sg-m4-row">
              <span className="sg-m4-muted">Concepto:</span>
              <span>Pedido #{order.id}</span>
            </div>
          </div>

          <label className="sg-m4-label" htmlFor="reference">
            Referencia o comprobante de pago
          </label>
          <textarea
            id="reference"
            className="sg-m4-input"
            rows={3}
            maxLength={255}
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            placeholder="Ingresa el número de referencia de tu transferencia o pago..."
          />

          <label className="sg-m4-label" htmlFor="proof">
            Foto o PDF del comprobante (opcional)
          </label>
          <input
            id="proof"
            type="file"
            className="sg-m4-file"
            accept=".jpg,.jpeg,.png,.pdf"
            onChange={handleFileChange}
          />
          <p className="sg-m4-hint">
            {file ? `Seleccionado: ${file.name}` : "JPG, PNG o PDF, máximo 5 MB."}
          </p>

          <div className="sg-m4-warning">
            ⚠ Al enviar el soporte no podrás cambiar el método de pago hasta que
            un vendedor lo revise.
          </div>

          {error && (
            <div className="sg-m4-error" role="alert">
              {error}
            </div>
          )}

          <button type="submit" className="sg-m4-btn" disabled={loading}>
            {loading ? "Enviando..." : "Enviar soporte de pago"}
          </button>
        </form>
      </div>
    </div>
  );
}