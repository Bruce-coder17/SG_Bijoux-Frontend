import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  actualizarInicio,
  listarProductosCatalogo,
  obtenerInicioPublico,
  subirImagenInicio,
} from "../../services/homeService";
import "./HomePage.css";

const INICIO_BASE = {
  badge_texto: "Nueva Colección 2026",
  hero_titulo: "Accesorios hechos a mano que reflejan tu estilo",
  hero_subtitulo: "Piezas únicas en mostacilla diseñadas con detalle.",
  hero_imagen_url: "",
  precio_desde: "$5000",
  novedades_titulo: "Diseños únicos para momentos especiales",
  novedades_descripcion:
    "Cada joya cuenta una historia. Encuentra la tuya en nuestra colección exclusiva.",
  productos_destacados: [],
};

function obtenerRolActual() {
  try {
    const keys = ["usuarioSG", "user", "usuario", "authUser", "currentUser"];
    for (const k of keys) {
      const raw = localStorage.getItem(k);
      if (raw) {
        const parsed = JSON.parse(raw);
        const candidato =
          parsed?.role_name ||
          parsed?.rol_nombre ||
          parsed?.rol?.nombre ||
          parsed?.rol?.name ||
          parsed?.rol ||
          parsed?.role ||
          parsed?.user?.role_name ||
          parsed?.user?.rol ||
          "";
        if (candidato) return String(candidato).toUpperCase();
      }
    }
    return String(
      localStorage.getItem("role_name") || localStorage.getItem("rol") || ""
    ).toUpperCase();
  } catch {
    return "";
  }
}

export default function HomePage() {
  const navigate = useNavigate();
  const rol = obtenerRolActual();
  const puedeEditar = ["SUPER_ADMIN"].includes(rol);

  const [inicio, setInicio] = useState(INICIO_BASE);
  const [productosDisponibles, setProductosDisponibles] = useState([]);
  const [indiceCarrusel, setIndiceCarrusel] = useState(0);
  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [subiendoImagen, setSubiendoImagen] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [form, setForm] = useState({ ...INICIO_BASE, productos_destacados_ids: [] });

  const cargarDatos = useCallback(async () => {
    try {
      const data = await obtenerInicioPublico();
      if (data && typeof data === "object") setInicio((prev) => ({ ...prev, ...data }));
    } catch {
      setInicio(INICIO_BASE);
    }

    if (puedeEditar) {
      try {
        const prods = await listarProductosCatalogo();
        setProductosDisponibles(Array.isArray(prods) ? prods : prods?.items || []);
      } catch {
        setProductosDisponibles([]);
      }
    }
  }, [puedeEditar]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const destacados = inicio.productos_destacados || [];

  const tarjetasVisibles = useMemo(() => {
    if (!destacados.length) return [];
    const visibles = Math.min(4, destacados.length);
    return Array.from({ length: visibles }, (_, i) => 
      destacados[(indiceCarrusel + i) % destacados.length]);
  }, [destacados, indiceCarrusel]);

  const siguiente = useCallback(() => {
    if (!destacados.length) return;
    setIndiceCarrusel((prev) => (prev + 1) % destacados.length);
  }, [destacados.length]);

  const anterior = () => {
    if (!destacados.length) return;
    setIndiceCarrusel((prev) => (prev - 1 + destacados.length) % destacados.length);
  };

  useEffect(() => {
    if (destacados.length <= 1 || editando) return;
    const interval = setInterval(siguiente, 3500);
    return () => clearInterval(interval);
  }, [destacados.length, editando, siguiente]);

  const abrirEditor = () => {
    if (!puedeEditar) return;
    setMensaje(null);
    setForm({
      badge_texto: inicio.badge_texto || "",
      hero_titulo: inicio.hero_titulo || "",
      hero_subtitulo: inicio.hero_subtitulo || "",
      hero_imagen_url: inicio.hero_imagen_url || "",
      precio_desde: inicio.precio_desde || "",
      novedades_titulo: inicio.novedades_titulo || "",
      novedades_descripcion: inicio.novedades_descripcion || "",
      productos_destacados_ids: destacados.map((p) => p.id),
    });
    setEditando(true);
  };

  const manejarImagen = async (e) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    setMensaje(null);
    setSubiendoImagen(true);
    try {
      const res = await subirImagenInicio(archivo);
      if (res?.hero_imagen_url) {
        setForm((prev) => ({ ...prev, hero_imagen_url: res.hero_imagen_url }));
        setMensaje({ tipo: "exito", texto: "Imagen cargada. Guarda para aplicar los cambios." });
      }
    } catch (err) {
      setMensaje({ tipo: "error", texto: err.message });
    } finally {
      setSubiendoImagen(false);
    }
  };

  const toggleProducto = (id) => {
    setForm((prev) => {
      const existe = prev.productos_destacados_ids.includes(id);
      return {
        ...prev,
        productos_destacados_ids: existe
          ? prev.productos_destacados_ids.filter((item) => item !== id)
          : [...prev.productos_destacados_ids, id],
      };
    });
  };

  const guardar = async (e) => {
    e.preventDefault();
    if (!puedeEditar) return;
    setMensaje(null);

    if (!form.hero_titulo.trim() || !form.hero_subtitulo.trim() || !form.novedades_titulo.trim()) {
      setMensaje({ tipo: "error", texto: "Completa los campos obligatorios antes de guardar." });
      return;
    }

    setGuardando(true);
    try {
      const actualizada = await actualizarInicio(form);
      setInicio((prev) => ({ ...prev, ...actualizada }));
      setIndiceCarrusel(0);
      setEditando(false);
      setMensaje({ tipo: "exito", texto: "Página de inicio actualizada correctamente." });
    } catch (err) {
      setMensaje({ tipo: "error", texto: err.message });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <main className="sg-home">
      {puedeEditar && (
        <div className="sg-home-toolbar">
          <button type="button" className="sg-home-btn" onClick={editando ? () => 
            setEditando(false) : abrirEditor}>
            {editando ? "Cancelar" : "Editar inicio"}
          </button>
        </div>
      )}

      {mensaje && <div className={`sg-home-alert sg-home-alert--${mensaje.tipo}`}>{mensaje.texto}</div>}

      {editando && puedeEditar ? (
        <form className="sg-home-form" onSubmit={guardar}>
          <h2>Editar Página de Inicio (SYS-FR-021)</h2>

          <label>
            Etiqueta superior
            <input value={form.badge_texto} onChange={(e) => 
              setForm({ ...form, badge_texto: e.target.value })} />
          </label>

          <label>
            Título principal *
            <input value={form.hero_titulo} onChange={(e) => 
              setForm({ ...form, hero_titulo: e.target.value })} />
          </label>

          <label>
            Introducción *
            <textarea rows={3} value={form.hero_subtitulo} onChange={(e) => 
              setForm({ ...form, hero_subtitulo: e.target.value })} />
          </label>

          <label>
            Subir imagen principal
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={manejarImagen} disabled={subiendoImagen} />
          </label>

          <label>
            URL imagen principal
            <input value={form.hero_imagen_url} onChange={(e) => 
              setForm({ ...form, hero_imagen_url: e.target.value })} />
          </label>

          <label>
            Precio desde
            <input value={form.precio_desde} onChange={(e) => 
              setForm({ ...form, precio_desde: e.target.value })} />
          </label>

          <label>
            Título sección novedades *
            <input value={form.novedades_titulo} onChange={(e) => 
              setForm({ ...form, novedades_titulo: e.target.value })} />
          </label>

          <label>
            Descripción novedades *
            <textarea rows={2} value={form.novedades_descripcion} onChange={(e) => 
              setForm({ ...form, novedades_descripcion: e.target.value })} />
          </label>

          <div className="sg-home-productos-selector">
            <strong>Productos destacados en el carrusel:</strong>
            <div className="sg-home-productos-lista">
              {productosDisponibles.map((prod) => (
                <label key={prod.id} className="sg-home-producto-item">
                  <input
                    type="checkbox"
                    checked={form.productos_destacados_ids.includes(prod.id)}
                    onChange={() => toggleProducto(prod.id)}
                  />
                  <span>{prod.name}</span>
                </label>
              ))}
            </div>
          </div>

          <button type="submit" className="sg-home-btn" disabled={guardando || subiendoImagen}>
            {guardando ? "Guardando..." : "Guardar"}
          </button>
        </form>
      ) : (
        <>
          <section className="sg-hero">
            <div className="sg-hero-texto">
              <span className="sg-hero-badge">• {inicio.badge_texto}</span>
              <h1>{inicio.hero_titulo}</h1>
              <p>{inicio.hero_subtitulo}</p>
              <div className="sg-hero-acciones">
                <button type="button" className="sg-btn-primario" onClick={() => navigate("/catalogo")}>
                  Explorar Catálogo
                </button>
                <button type="button" className="sg-btn-secundario" onClick={() => navigate("/nosotros")}>
                  Conoce Más
                </button>
              </div>
            </div>
            <div className="sg-hero-visual">
              {inicio.hero_imagen_url && <img src={inicio.hero_imagen_url} alt={inicio.hero_titulo} />}
              <span className="sg-precio-tag">Desde {inicio.precio_desde}</span>
            </div>
          </section>

          <section className="sg-destacados">
            <h2>Productos Destacados</h2>
            <div className="sg-carrusel">
              <button type="button" className="sg-carrusel-btn" onClick={anterior} aria-label="Anterior">‹</button>
              <div className="sg-carrusel-grid">
                {tarjetasVisibles.map((prod) => (
                  <article key={`${prod.id}-${indiceCarrusel}`} className="sg-producto-card">
                    <img src={prod.image_url || ""} alt={prod.name} />
                    <div className="sg-producto-nombre">{prod.name}</div>
                  </article>
                ))}
              </div>
              <button type="button" className="sg-carrusel-btn" onClick={siguiente} aria-label="Siguiente">›</button>
            </div>
          </section>

          <section className="sg-novedades-banner">
            <h2>{inicio.novedades_titulo}</h2>
            <p>{inicio.novedades_descripcion}</p>
            <button type="button" className="sg-banner-btn" onClick={() => navigate("/catalogo")}>
              Ver todas las Joyas
            </button>
          </section>
        </>
      )}
    </main>
  );
}