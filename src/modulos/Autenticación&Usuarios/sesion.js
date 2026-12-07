// Utilidad centralizada para cerrar sesión en SG Bijoux (SYS-FR-034 / E-004).
// Limpia los datos locales de sesión y notifica al backend mediante src/services/api.js sin bloquear el cierre.

import api from "../../services/api";

// Elimina token y datos de sesión almacenados en el navegador.
export function limpiarSesionLocal() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("usuarioSG");
}

// Ejecuta el cierre de sesión: intenta invalidar el token en el backend y siempre limpia localStorage.
export async function cerrarSesion({ navigate, redirectTo = "/login" } = {}) {
  const token = localStorage.getItem("access_token");

  if (token) {
    try {
      // baseURL ya incluye /api/v1 y el interceptor adjunta el Bearer token automáticamente
      await api.post("/auth/logout");
    } catch {
      // Ignoramos errores de red/backend para garantizar que el usuario siempre pueda salir en el frontend.
    }
  }

  limpiarSesionLocal();

  if (typeof navigate === "function") {
    navigate(redirectTo, { replace: true });
  } else {
    window.location.replace(redirectTo);
  }
}