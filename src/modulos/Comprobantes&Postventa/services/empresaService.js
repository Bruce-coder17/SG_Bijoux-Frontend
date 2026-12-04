const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export const INFO_EMPRESA_POR_DEFECTO = {
  sobreNosotros: {
    titulo: "Sobre Nosotros",
    subtitulo: "Conoce nuestra historia, misión y visión en SG Bijoux",
    descripcion:
      "Somos una marca dedicada a ofrecer piezas y accesorios cuidadosamente seleccionados para acompañar tu estilo diario.",
    mision:
      "Brindar productos de calidad con una atención cercana, transparente y confiable en cada compra.",
    vision:
      "Consolidarnos como una tienda referente por su confianza, experiencia de compra y servicio postventa.",
    historia:
      "Nuestra historia nació con el propósito de crear un espacio accesible y cuidando cada detalle desde el primer contacto hasta la entrega.",
  },
  footer: {
    direccion: "",
    telefono: "",
    correo: "",
    horarios: "",
    redesSociales: {
      facebook: "",
      instagram: "",
      tiktok: "",
      whatsapp: "",
    },
  },
};

function limpiarTexto(valor, fallback = "") {
  if (typeof valor !== "string") return fallback;
  return valor.trim();
}

export function normalizarInfoEmpresa(raw = {}) {
  const data = raw?.data && typeof raw.data === "object" ? raw.data : raw || {};
  const sobreRaw =
    data.sobre_nosotros || data.sobreNosotros || data.about || data;
  const footerRaw = data.footer || data.contacto || data;
  const redesRaw =
    footerRaw.redes_sociales ||
    footerRaw.redesSociales ||
    data.redes_sociales ||
    data.redesSociales ||
    {};

  return {
    sobreNosotros: {
      titulo:
        limpiarTexto(sobreRaw.titulo || sobreRaw.title) ||
        INFO_EMPRESA_POR_DEFECTO.sobreNosotros.titulo,
      subtitulo:
        limpiarTexto(sobreRaw.subtitulo || sobreRaw.subtitle) ||
        INFO_EMPRESA_POR_DEFECTO.sobreNosotros.subtitulo,
      descripcion:
        limpiarTexto(
          sobreRaw.descripcion ||
            sobreRaw.descripcion_corporativa ||
            sobreRaw.description
        ) || INFO_EMPRESA_POR_DEFECTO.sobreNosotros.descripcion,
      mision:
        limpiarTexto(sobreRaw.mision || sobreRaw.mission) ||
        INFO_EMPRESA_POR_DEFECTO.sobreNosotros.mision,
      vision:
        limpiarTexto(sobreRaw.vision) ||
        INFO_EMPRESA_POR_DEFECTO.sobreNosotros.vision,
      historia:
        limpiarTexto(sobreRaw.historia || sobreRaw.history) ||
        INFO_EMPRESA_POR_DEFECTO.sobreNosotros.historia,
    },
    footer: {
      direccion: limpiarTexto(
        footerRaw.direccion || footerRaw.direccion_fisica || footerRaw.address
      ),
      telefono: limpiarTexto(footerRaw.telefono || footerRaw.phone),
      correo: limpiarTexto(
        footerRaw.correo || footerRaw.correo_contacto || footerRaw.email
      ),
      horarios: limpiarTexto(
        footerRaw.horarios || footerRaw.horarios_atencion || footerRaw.hours
      ),
      redesSociales: {
        facebook: limpiarTexto(redesRaw.facebook),
        instagram: limpiarTexto(redesRaw.instagram),
        tiktok: limpiarTexto(redesRaw.tiktok),
        whatsapp: limpiarTexto(redesRaw.whatsapp),
      },
    },
  };
}

export function validarFormularioSobreNosotros(sobreNosotros) {
  const errores = {};

  if (!limpiarTexto(sobreNosotros?.titulo)) {
    errores.titulo = "El título de la sección es obligatorio.";
  }
  if (!limpiarTexto(sobreNosotros?.descripcion)) {
    errores.descripcion = "La descripción corporativa es obligatoria.";
  }
  if (!limpiarTexto(sobreNosotros?.mision)) {
    errores.mision = "La misión es obligatoria.";
  }
  if (!limpiarTexto(sobreNosotros?.vision)) {
    errores.vision = "La visión es obligatoria.";
  }

  return errores;
}

export async function obtenerInformacionEmpresa() {
  const respuesta = await fetch(`${API_BASE_URL}/api/v1/empresa`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!respuesta.ok) {
    let detalle = "No se pudo cargar la información de la empresa.";
    try {
      const errData = await respuesta.json();
      if (errData?.detail) {
        detalle =
          typeof errData.detail === "string"
            ? errData.detail
            : JSON.stringify(errData.detail);
      }
    } catch {
      // Mantiene mensaje por defecto
    }
    const error = new Error(detalle);
    error.status = respuesta.status;
    throw error;
  }

  const data = await respuesta.json();
  return normalizarInfoEmpresa(data);
}

export async function actualizarSobreNosotros(infoCompletaActual, nuevosDatosSobreNosotros) {
  const token =
    localStorage.getItem("access_token") || sessionStorage.getItem("access_token");

  if (!token) {
    const error = new Error(
      "Debes iniciar sesión con rol Administrador o Vendedor para editar."
    );
    error.status = 401;
    throw error;
  }

  const payload = {
    sobre_nosotros: {
      titulo: limpiarTexto(nuevosDatosSobreNosotros.titulo),
      subtitulo: limpiarTexto(nuevosDatosSobreNosotros.subtitulo),
      descripcion: limpiarTexto(nuevosDatosSobreNosotros.descripcion),
      mision: limpiarTexto(nuevosDatosSobreNosotros.mision),
      vision: limpiarTexto(nuevosDatosSobreNosotros.vision),
      historia: limpiarTexto(nuevosDatosSobreNosotros.historia),
    },
    footer: infoCompletaActual?.footer || INFO_EMPRESA_POR_DEFECTO.footer,
  };

  const respuesta = await fetch(`${API_BASE_URL}/api/v1/empresa`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!respuesta.ok) {
    let detalle = "No se pudieron guardar los cambios de Sobre nosotros.";
    try {
      const errData = await respuesta.json();
      if (errData?.detail) {
        detalle =
          typeof errData.detail === "string"
            ? errData.detail
            : JSON.stringify(errData.detail);
      }
    } catch {
      // Mantiene mensaje por defecto
    }
    const error = new Error(detalle);
    error.status = respuesta.status;
    throw error;
  }

  const data = await respuesta.json();
  return normalizarInfoEmpresa(data);
}