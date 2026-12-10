/**
 * Convierte un error de axios en un mensaje legible para el usuario.
 * FastAPI devuelve `detail` como texto (HTTPException) o como lista (validación 422).
 *
 * Solo dice "sin conexión" cuando de verdad no hubo respuesta del servidor.
 * Si un interceptor de api.js reemplaza el error original, también se
 * aprovechan su `detail` o su `message`.
 */
export function getApiErrorMessage(
  error,
  fallback = "No se pudo completar la operación. Intenta de nuevo."
) {
  if (typeof error === "string" && error) return error;

  const response = error?.response;

  if (!response) {
    if (error?.code === "ERR_NETWORK" || error?.request) {
      return "No hay conexión con el servidor.";
    }
    if (typeof error?.detail === "string") return error.detail;
    if (typeof error?.message === "string" && error.message) return error.message;
    return fallback;
  }

  const { status, data } = response;

  if (status === 401) return "Tu sesión expiró. Inicia sesión nuevamente.";
  if (status === 403) return "No tienes permisos para realizar esta acción.";

  const detail = data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((item) => item.msg).join(" ");
  }

  return fallback;
}