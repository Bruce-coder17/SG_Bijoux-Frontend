import React from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Navbar.css";

export default function Navbar({
  avatarSrc = "/img/elementos/user.png",
}) {
  const navigate = useNavigate();

  const navItems = [
    { label: "Inicio", path: "/" },
    { label: "Catálogo", path: "/catalogo" },
    { label: "Novedades", path: "/catalogo" },
    { label: "Historial", path: "/historial" },
    { label: "Mis Devoluciones", path: "/devoluciones" },
    { label: "Sobre Nosotros", path: "/nosotros" },
  ];

  return (
    <header className="sg-navbar">
      <div className="sg-navbar__container">
        {/* Marca / Logo a la izquierda */}
        <Link to="/" className="sg-navbar__brand">
          SG Bijoux
        </Link>

        {/* Enlaces de navegación centrados */}
        <nav className="sg-navbar__nav" aria-label="Navegación principal">
          <ul className="sg-navbar__list">
            {navItems.map((item) => (
              <li key={item.label} className="sg-navbar__item">
                <Link to={item.path} className="sg-navbar__link">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Acciones a la derecha: Avatar, Notificaciones y Carrito */}
        <div className="sg-navbar__actions">
          <button
            type="button"
            className="sg-navbar__avatar-btn"
            aria-label="Perfil de usuario"
            onClick={() => navigate("/perfil")}
          >
            <img
              src={avatarSrc}
              alt="Foto de perfil"
              className="sg-navbar__avatar"
            />
          </button>

          <button
            type="button"
            className="sg-navbar__icon-btn"
            aria-label="Notificaciones"
            onClick={() => navigate("/notificaciones")}
          >
            <svg
              className="sg-navbar__icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </button>

          <button
            type="button"
            className="sg-navbar__icon-btn"
            aria-label="Carrito de compras"
            onClick={() => navigate("/carrito")}
          >
            <svg
              className="sg-navbar__icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}