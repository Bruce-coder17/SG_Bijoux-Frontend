import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

const STORAGE_KEY = "sg_bijoux_cart_v1";
const CartContext = createContext(null);

function formatPrice(value) {
  return `$${Number(value || 0)}`;
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [toast, setToast] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignorar fallos de almacenamiento local
    }
  }, [items]);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
  };

  const clearToast = () => setToast(null);

  // SYS-FR-016: Agregar unidad al carrito validando stock disponible
  const addToCart = (product, qtyToAdd = 1) => {
    if (!product) return false;
    const maxStock = Number(product.stock ?? 0);
    const isActive = product.isActive !== false;

    if (!isActive || maxStock <= 0) {
      showToast("El producto está agotado o no disponible.", "error");
      return false;
    }

    const productId = product.id ?? product.productId;
    let added = false;

    setItems((prev) => {
      const existing = prev.find((it) => it.productId === productId);
      const currentQty = existing ? Number(existing.quantity) : 0;
      const nextQty = currentQty + Number(qtyToAdd);

      if (nextQty > maxStock) {
        showToast(
          `Solo hay ${maxStock} unidad(es) disponible(s) en inventario.`,
          "error"
        );
        return prev;
      }

      added = true;
      if (existing) {
        return prev.map((it) =>
          it.productId === productId
            ? { ...it, quantity: nextQty, stock: maxStock, selected: true }
            : it
        );
      }

      return [
        ...prev,
        {
          productId,
          name: product.name,
          color: product.color || "",
          price: Number(product.price || 0),
          image: product.image || "/img/elementos/productos.png",
          stock: maxStock,
          quantity: nextQty,
          selected: true,
        },
      ];
    });

    if (added) {
      showToast("Producto agregado al carrito", "success");
    }
    return added;
  };

  const totalCartUnits = useMemo(
    () => items.reduce((acc, it) => acc + Number(it.quantity || 0), 0),
    [items]
  );

  const selectedItems = useMemo(
    () => items.filter((it) => Boolean(it.selected)),
    [items]
  );

  const subtotalSelected = useMemo(
    () =>
      selectedItems.reduce(
        (acc, it) => acc + Number(it.price || 0) * Number(it.quantity || 0),
        0
      ),
    [selectedItems]
  );

  const value = {
    items,
    toast,
    showToast,
    clearToast,
    addToCart,
    totalCartUnits,
    selectedItems,
    subtotalSelected,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
      {toast && (
        <div
          role="status"
          onClick={clearToast}
          style={{
            position: "fixed",
            top: "84px",
            right: "24px",
            zIndex: 999,
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-medium)",
            padding: "12px 18px",
            boxShadow: "var(--shadow-medium)",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            cursor: "pointer",
          }}
        >
          <span
            style={{
              width: "20px",
              height: "20px",
              borderRadius: "50%",
              background: toast.type === "error" ? "#FEE2E2" : "#DCFCE7",
              color: toast.type === "error" ? "var(--danger)" : "#15803D",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "12px",
              fontWeight: 700,
            }}
          >
            {toast.type === "error" ? "!" : "✓"}
          </span>
          <span style={{ fontSize: "var(--font-sm)", color: "var(--text)" }}>
            {toast.message}
          </span>
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart debe utilizarse dentro de CartProvider");
  }
  return ctx;
}

export function CarritoPage() {
  const { items } = useCart();

  if (items.length === 0) {
    return (
      <div className="page-container">
        <div style={{ textAlign: "center", padding: "56px 16px" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              margin: "0 auto 14px",
              border: "2px solid var(--secondary)",
              borderRadius: "var(--radius-small)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--primary-dark)",
              fontSize: "20px",
            }}
          >
            <i className="bi bi-bag" />
          </div>
          <h2 style={{ marginBottom: "8px" }}>Tu carrito está vacío</h2>
          <p style={{ marginBottom: "22px" }}>
            Agrega productos a tu carrito para continuar con tu compra
          </p>
          <Link
            to="/catalogo"
            className="btn-primary"
            style={{ display: "inline-block", fontWeight: 600 }}
          >
            Explorar Productos
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <h1 className="page-title">Carrito de Compras</h1>
      <div className="card">
        <p>Productos en carrito: {items.length}</p>
      </div>
    </div>
  );
}

export default CarritoPage;