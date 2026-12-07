// Servicio de información institucional de la empresa (SYS-FR-035) usando src/services/api.js.
import api from "../../../services/api";

export const INFO_EMPRESA_POR_DEFECTO = {
  sobreNosotros: {
    titulo: "Sobre SG Bijoux",
    descripcion:
      "En SG Bijoux (originalmente llamado Sweet Gift) creemos que cada accesorio cuenta una historia. Nuestro emprendimiento nace de la pasión por la joyería artesanal y el deseo de crear piezas únicas que reflejen la esencia de cada persona. Cada uno de nuestros productos está elaborado cuidadosamente a mano, utilizando mostacillas y materiales seleccionados con dedicación. No buscamos producir en masa, sino ofrecer diseños especiales que transmitan estilo, autenticidad y elegancia.",
    historia:
      "SG Bijoux nació de la convicción de que los detalles más pequeños son los que guardan los recuerdos más grandes. Lo que empezó como una búsqueda por crear el 'regalo dulce' (Sweet Gift) perfecto, se transformó en un proyecto donde cada mostacilla tejida a mano representa tiempo, paciencia y dedicación. No solo creamos accesorios; materializamos sentimientos en piezas únicas que te acompañan en tu día a día.",
    mision:
      "Crear accesorios únicos hechos a mano que resalten la personalidad y estilo de cada cliente.",
    vision:
      "Convertirnos en una marca reconocida por la calidad, originalidad y dedicación en cada pieza.",
    valores:
      "Autenticidad · Creatividad · Calidad artesanal · Pasión por los detalles",
    estadisticas: [
      { numero: "50+", etiqueta: "Clientes felices" },
      { numero: "100%", etiqueta: "Artesanal" },
      { numero: "24/7", etiqueta: "Atención al cliente" },
    ],
  },
  footer: {
    correo: "",
    telefono: "",
    direccion: "",
    horarios: "",
    redesSociales: {
      instagram: "",
      facebook: "",
      tiktok: "",
      whatsapp: "",
    },
  },
};

function limpiarTexto(valor, fallback = "") {
  if (typeof valor !== "string") return fallback;
  return valor.trim();
}

function normalizarEstadisticas(statsRaw) {
  if (!Array.isArray(statsRaw) || statsRaw.length === 0) {
    return INFO_EMPRESA_POR_DEFECTO.sobreNosotros.estadisticas;
  }

  const normalizadas = statsRaw
    .map((item, idx) => {
      const base = INFO_EMPRESA_POR_DEFECTO.sobreNosotros.estadisticas[idx] || {
        numero: "",
        etiqueta: "",
      };
      if (typeof item === "string") {
        return { numero: limpiarTexto(item), etiqueta: base.etiqueta };
      }
      return {
        numero: limpiarTexto(item?.numero ?? item?.valor ?? item?.value, base.numero),
        etiqueta: limpiarTexto(
          item?.etiqueta ?? item?.label ?? item?.titulo,
          base.etiqueta
        ),
      };
    })
    .filter((item) => item.numero || item.etiqueta);

  return normalizadas.length > 0
    ? normalizadas
    : INFO_EMPRESA_POR_DEFECTO.sobreNosotros.estadisticas;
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

  const statsOrigen =
    sobreRaw.estadisticas || sobreRaw.stats || data.estadisticas || data.stats;

  const [stat1, stat2, stat3] = normalizarEstadisticas(statsOrigen);

  return {
    sobreNosotros: {
      titulo:
        limpiarTexto(sobreRaw.titulo || sobreRaw.title) ||
        INFO_EMPRESA_POR_DEFECTO.sobreNosotros.titulo,
      descripcion:
        limpiarTexto(
          sobreRaw.descripcion ||
            sobreRaw.descripcion_corporativa ||
            sobreRaw.description
        ) || INFO_EMPRESA_POR_DEFECTO.sobreNosotros.descripcion,
      historia:
        limpiarTexto(sobreRaw.historia || sobreRaw.history) ||
        INFO_EMPRESA_POR_DEFECTO.sobreNosotros.historia,
      mision:
        limpiarTexto(sobreRaw.mision || sobreRaw.mission) ||
        INFO_EMPRESA_POR_DEFECTO.sobreNosotros.mision,
      vision:
        limpiarTexto(sobreRaw.vision) ||
        INFO_EMPRESA_POR_DEFECTO.sobreNosotros.vision,
      valores:
        limpiarTexto(sobreRaw.valores || sobreRaw.values) ||
        INFO_EMPRESA_POR_DEFECTO.sobreNosotros.valores,
      stat1Numero: stat1?.numero || "50+",
      stat1Etiqueta: stat1?.etiqueta || "Clientes felices",
      stat2Numero: stat2?.numero || "100%",
      stat2Etiqueta: stat2?.etiqueta || "Artesanal",
      stat3Numero: stat3?.numero || "24/7",
      stat3Etiqueta: stat3?.etiqueta || "Atención al cliente",
    },
    footer: {
      correo: limpiarTexto(
        footerRaw.correo || footerRaw.correo_contacto || footerRaw.email
      ),
      telefono: limpiarTexto(footerRaw.telefono || footerRaw.phone),
      direccion: limpiarTexto(
        footerRaw.direccion || footerRaw.direccion_fisica || footerRaw.address
      ),
      horarios: limpiarTexto(
        footerRaw.horarios || footerRaw.horarios_atencion || footerRaw.hours
      ),
      redesSociales: {
        instagram: limpiarTexto(redesRaw.instagram),
        facebook: limpiarTexto(redesRaw.facebook),
        tiktok: limpiarTexto(redesRaw.tiktok),
        whatsapp: limpiarTexto(redesRaw.whatsapp),
      },
    },
  };
}

export function validarFormularioSobreNosotros(formData) {
  const errores = {};

  if (!limpiarTexto(formData?.titulo)) {
    errores.titulo = "El título es obligatorio.";
  }
  if (!limpiarTexto(formData?.descripcion)) {
    errores.descripcion = "La descripción corporativa es obligatoria.";
  }
  if (!limpiarTexto(formData?.historia)) {
    errores.historia = "La historia es obligatoria.";
  }
  if (!limpiarTexto(formData?.mision)) {
    errores.mision = "La misión es obligatoria.";
  }
  if (!limpiarTexto(formData?.vision)) {
    errores.vision = "La visión es obligatoria.";
  }
  if (!limpiarTexto(formData?.valores)) {
    errores.valores = "Los valores son obligatorios.";
  }

  return errores;
}

export async function obtenerInformacionEmpresa() {
  try {
    // baseURL ya apunta a .../api/v1 en src/services/api.js
    const respuesta = await api.get("/empresa");
    return normalizarInfoEmpresa(respuesta.data);
  } catch (err) {
    const error = new Error(
      err?.message || "No se pudo cargar la información de la empresa."
    );
    error.status = err?.response?.status ?? err?.status;
    throw error;
  }
}

export async function actualizarSobreNosotros(infoCompletaActual, formData) {
  const token =
    localStorage.getItem("access_token") ||
    sessionStorage.getItem("access_token");

  if (!token) {
    const error = new Error(
      "Debes iniciar sesión con rol Administrador o Vendedor/Trabajador para editar."
    );
    error.status = 401;
    throw error;
  }

  const payload = {
    sobre_nosotros: {
      titulo: limpiarTexto(formData.titulo),
      descripcion: limpiarTexto(formData.descripcion),
      historia: limpiarTexto(formData.historia),
      mision: limpiarTexto(formData.mision),
      vision: limpiarTexto(formData.vision),
      valores: limpiarTexto(formData.valores),
      estadisticas: [
        {
          numero: limpiarTexto(formData.stat1Numero),
          etiqueta: limpiarTexto(formData.stat1Etiqueta),
        },
        {
          numero: limpiarTexto(formData.stat2Numero),
          etiqueta: limpiarTexto(formData.stat2Etiqueta),
        },
        {
          numero: limpiarTexto(formData.stat3Numero),
          etiqueta: limpiarTexto(formData.stat3Etiqueta),
        },
      ],
    },
    footer: infoCompletaActual?.footer || INFO_EMPRESA_POR_DEFECTO.footer,
  };

  try {
    // El interceptor de api agrega automáticamente el header Authorization: Bearer <token>
    const respuesta = await api.patch("/empresa", payload);
    return normalizarInfoEmpresa(respuesta.data);
  } catch (err) {
    const error = new Error(
      err?.message || "No se pudieron guardar los cambios de Sobre nosotros."
    );
    error.status = err?.response?.status ?? err?.status;
    throw error;
  }
}