import { useEffect, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { obtenerSesionActual } from "../Autenticación&Usuarios/roles";
import TabCategorias from "./TabCategorias";
import TabFiltros from "./TabFiltros";
import TabProductos from "./TabProductos";
import "./catalogo.css";

const TABS_VALIDOS = ["productos", "categorias", "filtros"];

export default function GestionProductos() {
    const sesion = obtenerSesionActual();
    const [searchParams, setSearchParams] = useSearchParams();
    const tabInicial = TABS_VALIDOS.includes(searchParams.get("tab"))
        ? searchParams.get("tab")
        : "productos";
    const [tab, setTab] = useState(tabInicial);

    useEffect(() => {
        const paramTab = searchParams.get("tab");
        if (paramTab && TABS_VALIDOS.includes(paramTab)) {
            setTab(paramTab);
        }
    }, [searchParams]);

    // Solo visible para ADMIN y SUPER_ADMIN (normalizados a "admin" en roles.js)
    if (!sesion || sesion.rol !== "admin") {
        return <Navigate to="/" replace />;
    }

    const cambiarTab = (nuevoTab) => {
        setTab(nuevoTab);
        setSearchParams({ tab: nuevoTab });
    };

    return (
        <div className="page-container">
            <div className="cat-header">
                <div>
                    <h1 className="page-title">Gestión de Productos</h1>
                    <p className="page-description">
                        Administra productos, categorías y filtros del catálogo de SG Bijoux.
                    </p>
                </div>
            </div>

            {/* 3 viñetas tipo hoja de carpeta */}
            <div className="folder-wrapper">
                <div className="folder-tabs" role="tablist" aria-label="Gestión del catálogo">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === "productos"}
                        className={`folder-tab ${tab === "productos" ? "is-active" : ""}`}
                        onClick={() => cambiarTab("productos")}
                    >
                        <i className="bi bi-box-seam" />
                        <span>Gestionar Productos</span>
                    </button>

                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === "categorias"}
                        className={`folder-tab ${tab === "categorias" ? "is-active" : ""}`}
                        onClick={() => cambiarTab("categorias")}
                    >
                        <i className="bi bi-tags" />
                        <span>Gestionar Categorías</span>
                    </button>

                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === "filtros"}
                        className={`folder-tab ${tab === "filtros" ? "is-active" : ""}`}
                        onClick={() => cambiarTab("filtros")}
                    >
                        <i className="bi bi-sliders" />
                        <span>Gestionar Filtros</span>
                    </button>
                </div>

                <div className="folder-sheet" role="tabpanel">
                    {tab === "productos" && <TabProductos />}
                    {tab === "categorias" && <TabCategorias />}
                    {tab === "filtros" && <TabFiltros />}
                </div>
            </div>
        </div>
    );
}