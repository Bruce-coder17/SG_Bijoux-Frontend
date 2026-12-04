import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AdminCategoriasSection from "./AdminCategoriasSection";
import AdminFiltrosSection from "./AdminFiltrosSection";
import AdminProductosSection from "./AdminProductosSection";
import "./catalogo.css";

export default function AdminCatalogoPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const tabInicial = searchParams.get("tab") || "productos";
    const [tab, setTab] = useState(tabInicial);

    useEffect(() => {
        const paramTab = searchParams.get("tab");
        if (paramTab && ["productos", "categorias", "filtros"].includes(paramTab)) {
            setTab(paramTab);
        }
    }, [searchParams]);

    const cambiarTab = (nuevoTab) => {
        setTab(nuevoTab);
        setSearchParams({ tab: nuevoTab });
    };

    return (
        <div className="page-container">
            <div className="cat-header">
                <div>
                    <h1 className="page-title">Inventario, Productos y Categorías</h1>
                    <p className="page-description">
                        Administra productos, categorías y filtros del catálogo de SG Bijoux.
                    </p>
                </div>
            </div>

            <div className="admin-tabs">
                <button
                    type="button"
                    className={`admin-tab-btn ${tab === "productos" ? "is-active" : ""}`}
                    onClick={() => cambiarTab("productos")}
                >
                    <i className="bi bi-box-seam" />
                    Productos
                </button>
                <button
                    type="button"
                    className={`admin-tab-btn ${tab === "categorias" ? "is-active" : ""}`}
                    onClick={() => cambiarTab("categorias")}
                >
                    <i className="bi bi-tags" />
                    Categorías
                </button>
                <button
                    type="button"
                    className={`admin-tab-btn ${tab === "filtros" ? "is-active" : ""}`}
                    onClick={() => cambiarTab("filtros")}
                >
                    <i className="bi bi-sliders" />
                    Filtros
                </button>
            </div>

            {tab === "productos" && <AdminProductosSection />}
            {tab === "categorias" && <AdminCategoriasSection />}
            {tab === "filtros" && <AdminFiltrosSection />}
        </div>
    );
}