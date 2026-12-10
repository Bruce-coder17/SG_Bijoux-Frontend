// definición de roles, permisos de rutas y opciones del menú en SG Bijoux

// definición de roles, permisos de rutas y opciones del menú en SG Bijoux

// Rutas públicas a las que puede entrar cualquier visitante sin sesión iniciada
export const RUTAS_PUBLICAS = [
  "/",
  "/catalogo",
  "/nosotros",
  "/login",
  "/registro",
  "/recuperar-password",
];

// Rutas permitidas por rol (alineadas con App.jsx y con los roles del sistema)
export const PERMISOS_POR_ROL = {
  admin: [
    "/",
    "/catalogo",
    "/nosotros",
    "/usuarios",
    "/gestion-productos",
    "/gestion-categorias",
    "/reportes",
  ],
  vendedor: [
    "/",
    "/catalogo",
    "/nosotros",
    "/pedidos",
    "/devoluciones",
    "/pqrs",
    "/perfil",
  ],
  cliente: [
    "/",
    "/catalogo",
    "/nosotros",
    "/perfil",
    "/carrito",
    "/mis-pedidos",
    "/notificaciones",
    "/historial",
    "/mis-pqrs",
    "/mis-devoluciones",
  ],
};

// Ruta de aterrizaje tras iniciar sesión según el rol
export const RUTA_INICIO_POR_ROL = {
  admin: "/usuarios",
  vendedor: "/pedidos",
  cliente: "/catalogo",
};

// Etiquetas legibles para mostrar el rol en el menú desplegable del perfil
export const ETIQUETA_ROL = {
  admin: "Administrador",
  vendedor: "Vendedor",
  cliente: "Cliente",
  invitado: "Visitante",
};

/**
 * Normaliza distintos nombres o IDs de rol (del mock local, sessionStorage o JWT del backend)
 * hacia los tres perfiles principales del frontend: "admin", "vendedor" o "cliente".
 */
export function normalizarRol(rolRaw) {
  if (rolRaw === null || rolRaw === undefined) return null;

  // Soporte por si llega ID de rol numérico como en el prototipo anterior (1=Admin, 2=Cliente, 3=Vendedor)
  if (rolRaw === 1 || String(rolRaw).trim() === "1") return "admin";
  if (rolRaw === 2 || String(rolRaw).trim() === "2") return "cliente";
  if (rolRaw === 3 || String(rolRaw).trim() === "3") return "vendedor";

  const limpio = String(rolRaw).trim().toLowerCase();

  if (
    limpio.includes("admin") ||
    limpio.includes("super_admin") ||
    limpio.includes("superadmin")
  ) {
    return "admin";
  }

  if (
    limpio.includes("vend") ||
    limpio.includes("worker") ||
    limpio.includes("trabajador") ||
    limpio.includes("staff")
  ) {
    return "vendedor";
  }

  if (limpio.includes("clien")) {
    return "cliente";
  }

  return limpio;
}

/**
 * Obtiene la sesión activa desde localStorage o sessionStorage.
 * Devuelve null si el usuario no ha iniciado sesión.
 */
export function obtenerSesionActual() {
  try {
    const raw =
      localStorage.getItem("usuarioSG") || sessionStorage.getItem("sesion");
    if (!raw) return null;

    const datos = JSON.parse(raw);
    const rolNormalizado = normalizarRol(
      datos.rol || datos.nombre_rol || datos.role || datos.id_rol
    );

    if (!rolNormalizado) return null;

    return {
      ...datos,
      rol: rolNormalizado,
      nombre: datos.nombre || datos.per_nombre || datos.user_name || "Usuario SG",
    };
  } catch {
    return null;
  }
}

/**
 * Comprueba si la sesión actual tiene permiso para acceder a una ruta determinada.
 */
export function tienePermisoRuta(pathname, sesion = obtenerSesionActual()) {
  if (RUTAS_PUBLICAS.includes(pathname)) {
    return true;
  }

  if (!sesion || !sesion.rol) {
    return false;
  }

  const permitidas = PERMISOS_POR_ROL[sesion.rol] || [];
  return permitidas.includes(pathname);
}

/**
 * Devuelve los enlaces centrales del Navbar y los íconos/acciones según el rol activo.
 * Evita que a un rol le aparezcan secciones que no le corresponden (ej. carrito al admin).
 */
export function obtenerConfiguracionNavbar(rol) {
  if (rol === "admin") {
    return {
      links: [
        { label: "Inicio", path: "/" },
        { label: "Catálogo", path: "/catalogo" },
        { label: "Usuarios", path: "/usuarios" },
        { label: "Reportes", path: "/reportes" },
      ],
      mostrarNotificaciones: true,
      mostrarCarrito: false,
    };
  }

  if (rol === "vendedor") {
    return {
      links: [
        { label: "Inicio", path: "/" },
        { label: "Catálogo", path: "/catalogo" },
        { label: "Pedidos", path: "/pedidos" },
        { label: "Devoluciones", path: "/devoluciones" },
        { label: "PQRS", path: "/pqrs" },
      ],
      mostrarNotificaciones: true,
      mostrarCarrito: false,
    };
  }

  if (rol === "cliente") {
    return {
      links: [
        { label: "Inicio", path: "/" },
        { label: "Catálogo", path: "/catalogo" },
        { label: "Historial", path: "/historial" },
        { label: "Mis Pedidos", path: "/mis-pedidos" },
        { label: "Sobre Nosotros", path: "/nosotros" },
      ],
      mostrarNotificaciones: true,
      mostrarCarrito: true,
    };
  }

  // Visitante sin sesión iniciada
  return {
    links: [
      { label: "Inicio", path: "/" },
      { label: "Catálogo", path: "/catalogo" },
      { label: "Sobre Nosotros", path: "/nosotros" },
    ],
    mostrarNotificaciones: false,
    mostrarCarrito: true,
  };
}