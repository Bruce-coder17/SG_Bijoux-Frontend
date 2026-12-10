import { Routes, Route } from "react-router-dom";
import Layout from "./footer&navbar/Layout";
import {
  CartProvider,
  CarritoPage,
} from "./modulos/Inventario&Carrito/carrito";

import HomePage from "./modulos/Autenticación&Usuarios/HomePage";
import RutaProtegida from "./modulos/Autenticación&Usuarios/RutaProtegida";
import Login from "./modulos/Autenticación&Usuarios/Login";
import Registro from "./modulos/Autenticación&Usuarios/Registro";
import RecuperarPassword from "./modulos/Autenticación&Usuarios/RecuperarPassword";
import GestionUsuarios from "./modulos/GestionUsuarios/GestionUsuarios";
import HistorialCompras from "./modulos/Comprobantes&Postventa/components/HistorialCompras";
import RegistrarPqrs from "./modulos/Comprobantes&Postventa/components/RegistrarPqrs";
import CatalogoPage from "./modulos/Inventario&Carrito/CatalogoPage";
import AdminCatalogoPage from "./modulos/Productos&Categorías/AdminCatalogoPage";
import GestionProductosPage from "./modulos/Inventario&Carrito/GestionProductosPage";
import GestionCategoriasPage from "./modulos/Inventario&Carrito/GestionCategoriasPage";
import SobreNosotros from "./modulos/Comprobantes&Postventa/components/SobreNosotros";
import PerfilPage from "./modulos/GestionUsuarios/PerfilPage";
import PagoView from "./modulos/Operaciones&Pagos/PagoView";

function PaginaBase({ titulo }) {
  return (
    <div className="page-container">
      <h1 className="page-title">{titulo}</h1>
      <p className="page-description">
        Módulo en proceso de desarrollo.
      </p>

      <div className="card">
        <p>
          Aquí se desarrollará el contenido de esta sección.
        </p>
      </div>
    </div>
  );
}

function App() {
  return (
    <CartProvider>
      <Routes>

        {/* RUTAS DE AUTENTICACIÓN SIN NAVBAR NI FOOTER */}
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/recuperar-password" element={<RecuperarPassword />} />
        
        {/* ESTRUCTURA GENERAL */}
        <Route element={<Layout />}>

          {/* PAGINAS PRINCIPALES (PÚBLICAS) */}
          <Route path="/" element={<HomePage />} />
          <Route path="/catalogo" element={<CatalogoPage />} />
          <Route path="/nosotros" element={<SobreNosotros />} />

          {/* ADMINISTRACION (SOLO ADMIN) */}
          <Route path="/usuarios" element={
            <RutaProtegida> <GestionUsuarios /> </RutaProtegida>
          } />
          <Route path="/inventario" element={
              <RutaProtegida> <AdminCatalogoPage /> </RutaProtegida>
            } />
          <Route path="/gestion-productos" element={
              <RutaProtegida> <GestionProductosPage /> </RutaProtegida>
            } />
          <Route path="/gestion-categorias" element={
              <RutaProtegida> <GestionCategoriasPage /> </RutaProtegida>
            } />
          <Route path="/reportes" element={
              <RutaProtegida> <PaginaBase titulo="Reportes" /> </RutaProtegida>
            } />

          {/* VENDEDOR (SOLO VENDEDOR) */}
          <Route path="/pedidos" element={
              <RutaProtegida> <PaginaBase titulo="Gestión de Pedidos" /> </RutaProtegida>
            } />
          <Route path="/devoluciones" element={
              <RutaProtegida> <PaginaBase titulo="Devoluciones" /> </RutaProtegida>
            } />
          <Route path="/pqrs" element={
              <RutaProtegida> <PaginaBase titulo="PQRS" /> </RutaProtegida>
            } />

          {/* CLIENTE Y PERFIL (PROTEGIDAS) */}
          <Route path="/perfil" element={
              <RutaProtegida> <PerfilPage titulo="Mi Perfil" /> </RutaProtegida>
            } />
          <Route path="/carrito" element={
              <RutaProtegida> <CarritoPage /> </RutaProtegida>
            } />
          <Route path="/mis-pedidos" element={
              <RutaProtegida> <PaginaBase titulo="Mis Pedidos" /> </RutaProtegida>
            } />
          <Route path="/notificaciones" element={
              <RutaProtegida> <PaginaBase titulo="Notificaciones" /> </RutaProtegida>
            } />
          <Route path="/historial" element={
              <RutaProtegida> <HistorialCompras /> </RutaProtegida>
            } />
          <Route path="/mis-pqrs" element={
              <RutaProtegida> <RegistrarPqrs /> </RutaProtegida>
            } />
            <Route path="/pago" element={
              <RutaProtegida> <PagoView /> </RutaProtegida>
            } />

          {/* PAGINA NO ENCONTRADA */}
          <Route path="*" element={<PaginaBase titulo="Página no encontrada" />} />

        </Route>

      </Routes>
    </CartProvider>
  );
}

export default App;