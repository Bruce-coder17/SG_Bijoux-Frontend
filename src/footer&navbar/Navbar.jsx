// Barra de navegación dinámica según el rol del usuario y menú desplegable de perfil.

import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ETIQUETA_ROL,
  RUTA_INICIO_POR_ROL,
  obtenerConfiguracionNavbar,
  obtenerSesionActual,
} from "../modulos/Autenticación&Usuarios/roles";
import { limpiarSesionLocal } from "../modulos/Autenticación&Usuarios/sesion";
import "./Navbar.css";

export default function Navbar({ avatarSrc = "/img/elementos/user.png" }) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [sesion, setSesion] = useState(() => obtenerSesionActual());

  const menuRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Actualiza la sesión en el Navbar cada vez que cambia la ruta
  useEffect(() => {
    setSesion(obtenerSesionActual());
    setMenuAbierto(false);
  }, [location.pathname]);

  // Cierra el menú desplegable si el usuario hace clic fuera del contenedor
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuAbierto(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const rolActual = sesion?.rol || null;
  const configNav = obtenerConfiguracionNavbar(rolActual);

  // Cierra la sesión en el frontend sin depender del backend y redirige a /login.
  const handleCerrarSesion = () => {
    setMenuAbierto(false);
    limpiarSesionLocal();
    sessionStorage.removeItem("sesion");
    setSesion(null);
    navigate("/login", { replace: true });
  };

  const irARuta = (ruta) => {
    setMenuAbierto(false);
    navigate(ruta);
  };

  return (
    <header className="sg-navbar">
      <div className="sg-navbar__container">
        {/* Marca / Logo a la izquierda */}
        <Link to="/" className="sg-navbar__brand">
          SG Bijoux
        </Link>

        {/* Enlaces de navegación dinámicos según el rol */}
        <nav className="sg-navbar__nav" aria-label="Navegación principal">
          <ul className="sg-navbar__list">
            {configNav.links.map((item) => (
              <li key={`${item.label}-${item.path}`} className="sg-navbar__item">
                <Link to={item.path} className="sg-navbar__link">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Acciones a la derecha: Avatar con menú desplegable, Notificaciones y Carrito */}
        <div className="sg-navbar__actions" ref={menuRef}>
          <div className="sg-navbar__profile-wrapper">
            <button type="button" className="sg-navbar__avatar-btn" aria-label="Menú de perfil de usuario"
              aria-expanded={menuAbierto} onClick={() => setMenuAbierto((prev) => !prev)} >
              <img
                src={avatarSrc}
                alt="Foto de perfil"
                className="sg-navbar__avatar"
              />
            </button>

            {menuAbierto && (
              <div className="sg-navbar__dropdown" role="menu">
                {/* Encabezado con información de la sesión actual */}
                <div className="sg-navbar__dropdown-header">
                  <span className="sg-navbar__dropdown-name">
                    {sesion ? sesion.nombre : "Invitado"}
                  </span>
                  <span className="sg-navbar__dropdown-role">
                    {ETIQUETA_ROL[rolActual || "invitado"]}
                  </span>
                </div>

                {sesion ? (
                  <>
                    <button
                      type="button"
                      className="sg-navbar__dropdown-item"
                      onClick={() =>
                        irARuta(RUTA_INICIO_POR_ROL[rolActual] || "/")
                      }
                    >
                      Mi panel principal
                    </button>

                    {rolActual === "cliente" && (
                      <button type="button" className="sg-navbar__dropdown-item"
                        onClick={() => irARuta("/perfil")}>
                        Actualizar perfil
                      </button>
                    )}

                    {rolActual === "admin" && (
                      <>
                        <button type="button" className="sg-navbar__dropdown-item" onClick={() => irARuta("/usuarios")}>
                          Gestión de usuarios
                        </button>
                        <button type="button" className="sg-navbar__dropdown-item" onClick={() => irARuta("/gestion-productos")}>
                          Gestionar productos
                        </button>
                        <button type="button" className="sg-navbar__dropdown-item" onClick={() => irARuta("/gestion-categorias")}>
                          Gestionar categorías
                        </button>
                      </>
                    )}

                    {(rolActual === "SUPER_ADMIN" || rolActual === "admin") && (
                      <button
                        type="button"
                        className="sg-navbar__dropdown-item"
                        onClick={() => irARuta("/nosotros")}
                      >
                        Sobre nosotros
                      </button>
                    )}

                    {rolActual === "vendedor" && (
                      <>
                        <button type="button" className="sg-navbar__dropdown-item" onClick={() => irARuta("/pedidos")} >
                          Gestión de pedidos
                        </button>
                        <button type="button" className="sg-navbar__dropdown-item" onClick={() => irARuta("/devoluciones")} >
                          Devoluciones y PQRS
                        </button>
                      </>
                    )}

                    {rolActual === "cliente" && (
                      <>
                        <button type="button" className="sg-navbar__dropdown-item" onClick={() => irARuta("/mis-pedidos")} >
                          Mis pedidos
                        </button>
                        <button type="button" className="sg-navbar__dropdown-item" onClick={() => irARuta("/historial")}>
                          Historial de compras
                        </button>
                      </>
                    )}

                    <hr className="sg-navbar__dropdown-divider" />

                    <button type="button" className="sg-navbar__dropdown-item sg-navbar__dropdown-item--danger" onClick={handleCerrarSesion} >
                      Cerrar sesión
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" className="sg-navbar__dropdown-item" onClick={() => irARuta("/login")}>
                      Iniciar sesión
                    </button>
                    <button type="button" className="sg-navbar__dropdown-item" onClick={() => irARuta("/registro")}>
                      Crear cuenta
                    </button>
                    <button
                      type="button"
                      className="sg-navbar__dropdown-item"
                      onClick={() => irARuta("/recuperar-password")}
                    >
                      Recuperar contraseña
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Notificaciones: visible para usuarios con sesión activa */}
          {configNav.mostrarNotificaciones && (
            <button type="button" className="sg-navbar__icon-btn"
              aria-label="Notificaciones" onClick={() => navigate("/notificaciones")} >
              <svg className="sg-navbar__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" >
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            </button>
          )}

          {/* Carrito: visible solo para clientes o visitantes (no para admin ni vendedor) */}
          {configNav.mostrarCarrito && (
            <button type="button" className="sg-navbar__icon-btn" aria-label="Carrito de compras"
              onClick={() => navigate("/carrito")} >
              <svg className="sg-navbar__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" >
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}