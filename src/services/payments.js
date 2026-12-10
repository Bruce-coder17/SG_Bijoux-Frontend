import api from "./api";

/**
 * E-028 (SYS-FR-023 y SYS-FR-024): registra el método de pago y su soporte.
 * Envía multipart/form-data porque el soporte (imagen o PDF) es opcional.
 */
export async function createPayment({ orderId, method, reference, file }) {
  const form = new FormData();
  form.append("order_id", orderId);
  form.append("method", method);
  form.append("reference", reference);
  if (file) {
    form.append("file", file);
  }

  const { data } = await api.post("/pagos", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}