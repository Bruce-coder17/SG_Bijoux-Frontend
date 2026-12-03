// Componente guardián que verifica autenticación y permisos por rol antes de renderizar una vista.

import { Navigate, useLocation } from "react-router-dom";
import {
  RUTA_INICIO_POR_ROL,
  obtenerSesionActual,
  tienePermisoRuta,
} from "./roles";

function RutaProtegida({ children }) {
  const location = useLocation();
  const sesion = obtenerSesionActual();

  // Si no ha iniciado sesión, redirige al login guardando la ruta intentada
  if (!sesion || !sesion.rol) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  // Si tiene sesión pero no tiene permiso para la ruta actual, lo envía a su inicio permitido
  if (!tienePermisoRuta(location.pathname, sesion)) {
    const destinoPermitido = RUTA_INICIO_POR_ROL[sesion.rol] || "/";
    return <Navigate to={destinoPermitido} replace />;
  }

  return children;
}

export default RutaProtegida;