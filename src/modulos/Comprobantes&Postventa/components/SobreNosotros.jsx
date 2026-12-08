import { useEffect, useState } from "react";
import {
  INFO_EMPRESA_POR_DEFECTO,
  obtenerInformacionEmpresa,
  actualizarSobreNosotros,
  validarFormularioSobreNosotros,
} from "../services/empresaService";
import "./SobreNosotros.css";

function obtenerSesionActual() {
  try {
    const raw =
      localStorage.getItem("usuarioSG") ||
      localStorage.getItem("user") ||
      localStorage.getItem("usuario");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function puedeEditarSobreNosotros(sesion) {
  const rol = String(
    sesion?.rol || sesion?.role || sesion?.nombre_rol || ""
  ).toUpperCase();
  return ["SUPER_ADMIN", "ADMINISTRADOR", "ADMIN"].includes(rol);
}

export default function SobreNosotros() {
  const sesion =
    typeof obtenerSesionActual === "function" ? obtenerSesionActual() : null;
  const puedeEditar = puedeEditarSobreNosotros(sesion);

  const [infoEmpresa, setInfoEmpresa] = useState(INFO_EMPRESA_POR_DEFECTO);
  const [formData, setFormData] = useState(INFO_EMPRESA_POR_DEFECTO.sobreNosotros);
  const [errores, setErrores] = useState({});
  const [editando, setEditando] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensajeEstado, setMensajeEstado] = useState(null);

  useEffect(() => {
    let activo = true;

    async function cargarInformacion() {
      setCargando(true);
      setMensajeEstado(null);
      try {
        const datos = await obtenerInformacionEmpresa();
        if (!activo) return;
        setInfoEmpresa(datos);
        setFormData(datos.sobreNosotros);
      } catch (err) {
        if (!activo) return;
        setInfoEmpresa(INFO_EMPRESA_POR_DEFECTO);
        setFormData(INFO_EMPRESA_POR_DEFECTO.sobreNosotros);
        setMensajeEstado({
          tipo: "aviso",
          texto:
            err?.message ||
            "No fue posible consultar el endpoint público; se muestra la información base.",
        });
      } finally {
        if (activo) setCargando(false);
      }
    }

    cargarInformacion();
    return () => {
      activo = false;
    };
  }, []);

  function manejarCambio(e) {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (errores[name]) {
      setErrores((prev) => {
        const copia = { ...prev };
        delete copia[name];
        return copia;
      });
    }
  }

  function iniciarEdicion() {
    if (!puedeEditar) return;
    setFormData({ ...infoEmpresa.sobreNosotros });
    setErrores({});
    setMensajeEstado(null);
    setEditando(true);
  }

  function cancelarEdicion() {
    setFormData({ ...infoEmpresa.sobreNosotros });
    setErrores({});
    setMensajeEstado(null);
    setEditando(false);
  }

  async function manejarGuardar(e) {
    e.preventDefault();
    if (!puedeEditar) return;

    const erroresValidacion = validarFormularioSobreNosotros(formData);
    if (Object.keys(erroresValidacion).length > 0) {
      setErrores(erroresValidacion);
      setMensajeEstado({
        tipo: "error",
        texto: "Revisa los campos obligatorios antes de guardar.",
      });
      return;
    }

    setGuardando(true);
    setMensajeEstado(null);

    try {
      const actualizada = await actualizarSobreNosotros(infoEmpresa, formData);
      setInfoEmpresa(actualizada);
      setFormData(actualizada.sobreNosotros);
      setEditando(false);
      setMensajeEstado({
        tipo: "exito",
        texto: "La información de Sobre nosotros se guardó correctamente.",
      });
    } catch (err) {
      setMensajeEstado({
        tipo: "error",
        texto: err?.message || "Ocurrió un error al guardar los cambios.",
      });
    } finally {
      setGuardando(false);
    }
  }

  const datos = infoEmpresa.sobreNosotros;

  return (
    <div className="sg-about-page">
      <div className="sg-about-top-bar">
        {puedeEditar && !editando && (
          <button
            type="button"
            className="sg-about-btn sg-about-btn--editar"
            onClick={iniciarEdicion}
          >
            Editar Sobre nosotros
          </button>
        )}
      </div>

      {mensajeEstado && (
        <div
          role="alert"
          className={`sg-about-alert sg-about-alert--${mensajeEstado.tipo}`}
        >
          {mensajeEstado.texto}
        </div>
      )}

      {cargando ? (
        <p className="sg-about-loading">Cargando información institucional...</p>
      ) : editando && puedeEditar ? (
        <form className="sg-about-form" onSubmit={manejarGuardar} noValidate>
          <div className="sg-about-field">
            <label htmlFor="sn-titulo">Título *</label>
            <input
              id="sn-titulo"
              name="titulo"
              type="text"
              value={formData.titulo}
              onChange={manejarCambio}
              disabled={guardando}
            />
            {errores.titulo && (
              <span className="sg-about-error">{errores.titulo}</span>
            )}
          </div>

          <div className="sg-about-field">
            <label htmlFor="sn-descripcion">Descripción general *</label>
            <textarea
              id="sn-descripcion"
              name="descripcion"
              rows={4}
              value={formData.descripcion}
              onChange={manejarCambio}
              disabled={guardando}
            />
            {errores.descripcion && (
              <span className="sg-about-error">{errores.descripcion}</span>
            )}
          </div>

          <div className="sg-about-field">
            <label htmlFor="sn-historia">Nuestra historia *</label>
            <textarea
              id="sn-historia"
              name="historia"
              rows={4}
              value={formData.historia}
              onChange={manejarCambio}
              disabled={guardando}
            />
            {errores.historia && (
              <span className="sg-about-error">{errores.historia}</span>
            )}
          </div>

          <div className="sg-about-stats-edit">
            <div className="sg-about-field">
              <label htmlFor="sn-stat1-num">Métrica 1 (número)</label>
              <input
                id="sn-stat1-num"
                name="stat1Numero"
                type="text"
                value={formData.stat1Numero}
                onChange={manejarCambio}
                disabled={guardando}
              />
            </div>
            <div className="sg-about-field">
              <label htmlFor="sn-stat1-lbl">Métrica 1 (etiqueta)</label>
              <input
                id="sn-stat1-lbl"
                name="stat1Etiqueta"
                type="text"
                value={formData.stat1Etiqueta}
                onChange={manejarCambio}
                disabled={guardando}
              />
            </div>

            <div className="sg-about-field">
              <label htmlFor="sn-stat2-num">Métrica 2 (número)</label>
              <input
                id="sn-stat2-num"
                name="stat2Numero"
                type="text"
                value={formData.stat2Numero}
                onChange={manejarCambio}
                disabled={guardando}
              />
            </div>
            <div className="sg-about-field">
              <label htmlFor="sn-stat2-lbl">Métrica 2 (etiqueta)</label>
              <input
                id="sn-stat2-lbl"
                name="stat2Etiqueta"
                type="text"
                value={formData.stat2Etiqueta}
                onChange={manejarCambio}
                disabled={guardando}
              />
            </div>

            <div className="sg-about-field">
              <label htmlFor="sn-stat3-num">Métrica 3 (número)</label>
              <input
                id="sn-stat3-num"
                name="stat3Numero"
                type="text"
                value={formData.stat3Numero}
                onChange={manejarCambio}
                disabled={guardando}
              />
            </div>
            <div className="sg-about-field">
              <label htmlFor="sn-stat3-lbl">Métrica 3 (etiqueta)</label>
              <input
                id="sn-stat3-lbl"
                name="stat3Etiqueta"
                type="text"
                value={formData.stat3Etiqueta}
                onChange={manejarCambio}
                disabled={guardando}
              />
            </div>
          </div>

          <div className="sg-about-values-edit">
            <div className="sg-about-field">
              <label htmlFor="sn-mision">Misión *</label>
              <textarea
                id="sn-mision"
                name="mision"
                rows={3}
                value={formData.mision}
                onChange={manejarCambio}
                disabled={guardando}
              />
              {errores.mision && (
                <span className="sg-about-error">{errores.mision}</span>
              )}
            </div>

            <div className="sg-about-field">
              <label htmlFor="sn-vision">Visión *</label>
              <textarea
                id="sn-vision"
                name="vision"
                rows={3}
                value={formData.vision}
                onChange={manejarCambio}
                disabled={guardando}
              />
              {errores.vision && (
                <span className="sg-about-error">{errores.vision}</span>
              )}
            </div>

            <div className="sg-about-field">
              <label htmlFor="sn-valores">Valores *</label>
              <textarea
                id="sn-valores"
                name="valores"
                rows={3}
                value={formData.valores}
                onChange={manejarCambio}
                disabled={guardando}
              />
              {errores.valores && (
                <span className="sg-about-error">{errores.valores}</span>
              )}
            </div>
          </div>

          <div className="sg-about-actions">
            <button
              type="button"
              className="sg-about-btn sg-about-btn--secundario"
              onClick={cancelarEdicion}
              disabled={guardando}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="sg-about-btn sg-about-btn--primario"
              disabled={guardando}
            >
              {guardando ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      ) : (
        <>
          {/* Sección 1: Encabezado e Introducción */}
          <section className="about-hero">
            <h1 className="hero-title">{datos.titulo}</h1>
            <p className="about-description">{datos.descripcion}</p>
          </section>

          {/* Sección 2: Nuestra Historia y Estadísticas */}
          <section className="history-grid">
            <div className="history-text">
              <h2>Nuestra Historia</h2>
              <p>{datos.historia}</p>
            </div>

            <div className="stats-counter-grid">
              <div className="stat-counter-item">
                <span className="stat-number">{datos.stat1Numero}</span>
                <span className="stat-label">{datos.stat1Etiqueta}</span>
              </div>
              <div className="stat-counter-item">
                <span className="stat-number">{datos.stat2Numero}</span>
                <span className="stat-label">{datos.stat2Etiqueta}</span>
              </div>
              <div className="stat-counter-item">
                <span className="stat-number">{datos.stat3Numero}</span>
                <span className="stat-label">{datos.stat3Etiqueta}</span>
              </div>
            </div>
          </section>

          {/* Sección 3: Nuestros Valores */}
          <section className="values-section">
            <h2 className="section-title">Nuestros Valores</h2>
            <div className="values-grid">
              <article className="value-card">
                <div className="value-icon-wrapper" aria-hidden="true">
                  <i className="fas fa-sparkles" />
                </div>
                <h3>
                  <span className="emoji">💛</span> Misión
                </h3>
                <p>{datos.mision}</p>
              </article>

              <article className="value-card">
                <div className="value-icon-wrapper" aria-hidden="true">
                  <i className="fas fa-gem" />
                </div>
                <h3>
                  <span className="emoji">♾️</span> Visión
                </h3>
                <p>{datos.vision}</p>
              </article>

              <article className="value-card">
                <div className="value-icon-wrapper" aria-hidden="true">
                  <i className="fas fa-leaf" />
                </div>
                <h3>Valores</h3>
                <p>{datos.valores}</p>
              </article>
            </div>
          </section>
        </>
      )}
    </div>
  );
}