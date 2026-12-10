// Los valores deben coincidir con el enum PaymentMethod del backend.
// Reemplazar "POR_DEFINIR" por los datos reales de las cuentas de SG Bijoux.
export const PAYMENT_METHODS = [
  { value: "NEQUI", label: "Nequi", holder: "SG Bijoux", account: "POR_DEFINIR" },
  { value: "DAVIPLATA", label: "Daviplata", holder: "SG Bijoux", account: "POR_DEFINIR" },
  { value: "BANCOLOMBIA", label: "Bancolombia", holder: "SG Bijoux", account: "POR_DEFINIR" },
];

// Etiquetas para el estado del pago que devuelve el backend (PaymentStatus).
export const PAYMENT_STATUS_LABELS = {
  PENDIENTE: "Pendiente",
  EN_VERIFICACION: "En verificación",
  APROBADO: "Aprobado",
  RECHAZADO: "Rechazado",
};