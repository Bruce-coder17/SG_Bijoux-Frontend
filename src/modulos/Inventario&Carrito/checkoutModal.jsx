import React, { useEffect, useState } from "react";
import api from "../../services/api";
import { getApiErrorMessage } from "../../services/apiError";
import "./checkoutModal.css";

function formatPrice(value) {
  return `$${Number(value || 0).toLocaleString("es-CO")}`;
}

export default function CheckoutModal({
  isOpen,
  onClose,
  selectedItems = [],
  subtotal = 0,
  onOrderSuccess,
  showToast,
}) {
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [shippingData, setShippingData] = useState({
    nombre: "",
    telefono: "",
    localidad: "",
    barrio: "",
    direccion: "",
    infoAdicional: "",
  });

  const [paymentMethod, setPaymentMethod] = useState("Nequi");
  const [paymentReference, setPaymentReference] = useState("");
  const [receiptFile, setReceiptFile] = useState(null);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    setLoadingProfile(true);

    api
      .get("/users/me")
      .then(({ data }) => {
        if (!active) return;
        const user = data?.cliente || data?.user || data?.data || data || {};
        setShippingData({
          nombre: user.nombre || user.name || "",
          telefono: user.telefono || user.phone || "",
          localidad: user.localidad || "",
          barrio: user.barrio || "",
          direccion: user.direccion || user.address || "",
          infoAdicional: user.info_adicional || user.referencia_direccion || "",
        });
      })
      .catch((err) => {
        if (active) {
          showToast?.(getApiErrorMessage(err), "error");
        }
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, showToast]);

  if (!isOpen) return null;

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setShippingData((prev) => ({ ...prev, [name]: value }));
  };

  const handleConfirmCheckout = async (e) => {
    e.preventDefault();
    if (submitting || selectedItems.length === 0) return;

    setSubmitting(true);
    try {
      const itemsPayload = selectedItems.map((it) => ({
        product_id: it.productId,
        quantity: Number(it.quantity),
        unit_price: Number(it.price),
      }));

      const { data: orderData } = await api.post("/pedidos", {
        items: itemsPayload,
        subtotal: Number(subtotal),
      });

      const orderId = orderData?.id ?? orderData?.pedido?.id ?? orderData?.data?.id;

      if (orderId) {
        await api.put(`/pedidos/${orderId}/envio`, {
          nombre_destinatario: shippingData.nombre,
          telefono: shippingData.telefono,
          localidad: shippingData.localidad,
          barrio: shippingData.barrio,
          direccion: shippingData.direccion,
          info_adicional: shippingData.infoAdicional,
        });
      }

      if (orderId && (receiptFile || paymentReference.trim())) {
        const formData = new FormData();
        formData.append("pedido_id", String(orderId));
        formData.append("medio", paymentMethod);
        if (paymentReference.trim()) {
          formData.append("referencia", paymentReference.trim());
        }
        if (receiptFile) {
          formData.append("soporte", receiptFile);
        }

        await api.post("/pagos", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      onOrderSuccess?.(orderData, {
        shippingData,
        paymentMethod,
        paymentReference,
      });
      onClose();
    } catch (err) {
      showToast?.(getApiErrorMessage(err), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Datos de envío y método de pago"
      className="checkout-modal-overlay"
      onClick={onClose}
    >
      <div
        className="card checkout-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="checkout-modal-header">
          <h2 className="checkout-modal-title">
            Confirmar envío y método de pago
          </h2>
          <button
            type="button"
            className="checkout-modal-close"
            onClick={onClose}
            aria-label="Cerrar ventana"
          >
            &times;
          </button>
        </div>

        {loadingProfile ? (
          <p className="checkout-modal-loading">
            Consultando tus datos de perfil...
          </p>
        ) : (
          <form onSubmit={handleConfirmCheckout}>
            <div className="checkout-section">
              <h3 className="checkout-section-title">
                1. Datos del cliente y dirección de entrega
              </h3>

              <div className="checkout-field">
                <label className="form-label">Nombre completo</label>
                <input
                  type="text"
                  name="nombre"
                  className="form-control"
                  value={shippingData.nombre}
                  onChange={handleFieldChange}
                  required
                />
              </div>

              <div className="checkout-grid-3 checkout-field">
                <div>
                  <label className="form-label">Teléfono</label>
                  <input
                    type="tel"
                    name="telefono"
                    className="form-control"
                    value={shippingData.telefono}
                    onChange={handleFieldChange}
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Localidad</label>
                  <input
                    type="text"
                    name="localidad"
                    className="form-control"
                    value={shippingData.localidad}
                    onChange={handleFieldChange}
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Barrio</label>
                  <input
                    type="text"
                    name="barrio"
                    className="form-control"
                    value={shippingData.barrio}
                    onChange={handleFieldChange}
                    required
                  />
                </div>
              </div>

              <div className="checkout-field">
                <label className="form-label">Dirección</label>
                <input
                  type="text"
                  name="direccion"
                  className="form-control"
                  value={shippingData.direccion}
                  onChange={handleFieldChange}
                  required
                />
              </div>

              <div>
                <label className="form-label">Información adicional de envío</label>
                <input
                  type="text"
                  name="infoAdicional"
                  className="form-control"
                  placeholder="Conjunto, apartamento, portería o punto de referencia"
                  value={shippingData.infoAdicional}
                  onChange={handleFieldChange}
                />
              </div>
            </div>

            <div className="checkout-section">
              <h3 className="checkout-section-title">2. Métodos de pago</h3>

              <div className="checkout-payment-list">
                {["Nequi", "Bancolombia", "Daviplata"].map((medio) => (
                  <label
                    key={medio}
                    className={`checkout-payment-option ${
                      paymentMethod === medio ? "is-selected" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={medio}
                      checked={paymentMethod === medio}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="checkout-radio"
                    />
                    <span>{medio}</span>
                  </label>
                ))}
              </div>

              <div className="checkout-grid-2 checkout-payment-extra">
                <div>
                  <label className="form-label">Referencia de transferencia</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Ej. M12345678"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label">Soporte de pago</label>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    className="form-control"
                    onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                  />
                </div>
              </div>
            </div>

            <div className="checkout-total-box">
              <span>Total a pagar:</span>
              <strong className="checkout-total-amount">
                {formatPrice(subtotal)}
              </strong>
            </div>

            <div className="checkout-actions">
              <button
                type="button"
                className="checkout-btn-cancel"
                onClick={onClose}
                disabled={submitting}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={submitting}
              >
                {submitting ? "Procesando..." : "Confirmar compra"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}