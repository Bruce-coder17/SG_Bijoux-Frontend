// Utilidad centralizada para cerrar sesión en SG Bijoux (SYS-FR-034 / E-004).
// Limpia los datos locales de sesión y notifica al backend si está disponible sin bloquear el cierre.

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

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
      // Si el backend está caído o cambió de ruta, el catch evita que se quede colgado.
      await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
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