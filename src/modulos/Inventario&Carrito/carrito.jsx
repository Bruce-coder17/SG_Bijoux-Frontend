import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
// Cliente centralizado con Axios y baseURL .../api/v1
import api from "../../services/api";
import { getApiErrorMessage } from "../../services/apiError";
import CheckoutModal from "./checkoutModal";

const STORAGE_KEY = "sg_bijoux_cart_v1";
const CartContext = createContext(null);

function formatPrice(value) {
  return `$${Number(value || 0).toLocaleString("es-CO")}`;
}

function mapearItemsBackend(backendItems = [], prevItems = []) {
  return backendItems.map((it) => {
    const prevMatch = prevItems.find((p) => p.productId === it.product_id);
    return {
      cartItemId: it.id,
      productId: it.product_id,
      name: it.name,
      color: prevMatch?.color || "",
      price: Number(it.unit_price || 0),
      image: it.image_url || "/img/elementos/productos.png",
      stock: Number(it.stock_available ?? 0),
      quantity: Number(it.quantity || 1),
      selected: Boolean(it.selected),
    };
  });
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

  // Cargar carrito desde el backend si el usuario tiene sesión activa
  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (!token) return;

    // baseURL ya incluye /api/v1; el interceptor adjunta el Bearer token automáticamente
    api
      .get("/carrito")
      .then((res) => {
        const data = res.data;
        if (data?.items) {
          setItems((prev) => mapearItemsBackend(data.items, prev));
        }
      })
      .catch((err) => {
        if (err?.response?.status === 401) {
          localStorage.removeItem("access_token");
        }
      });
  }, []);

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
    const existing = items.find((it) => it.productId === productId);
    const currentQty = existing ? Number(existing.quantity) : 0;
    const nextQty = currentQty + Number(qtyToAdd);

    if (nextQty > maxStock) {
      showToast(
        `Solo hay ${maxStock} unidad(es) disponible(s) en inventario.`,
        "error"
      );
      return false;
    }

    setItems((prev) => {
      const match = prev.find((it) => it.productId === productId);
      if (match) {
        return prev.map((it) =>
          it.productId === productId
            ? { ...it, quantity: Number(it.quantity) + Number(qtyToAdd), stock: maxStock, selected: true }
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
          quantity: Number(qtyToAdd),
          selected: true,
        },
      ];
    });

    showToast("Producto agregado al carrito", "success");

    const token = localStorage.getItem("access_token");
    if (token) {
      api
        .post("/carrito/items", {
          product_id: productId,
          quantity: Number(qtyToAdd),
        })
        .then((res) => {
          const data = res.data;
          if (data?.items) {
            setItems((prev) => mapearItemsBackend(data.items, prev));
          }
        })
        .catch(() => { });
    }

    return true;
  };

  // SYS-FR-017: Modificar cantidad respetando stock máximo y mínimo de 1
  const updateQuantity = (productId, nextQuantity) => {
    const qty = Number(nextQuantity);
    if (Number.isNaN(qty) || qty < 1) return;

    const target = items.find((it) => it.productId === productId);
    if (!target) return;

    const limit = Number(target.stock ?? qty);
    if (qty > limit) {
      showToast(
        `No puedes superar las ${limit} unidad(es) disponibles.`,
        "error"
      );
      return;
    }

    setItems((prev) =>
      prev.map((it) =>
        it.productId === productId ? { ...it, quantity: qty } : it
      )
    );

    const token = localStorage.getItem("access_token");
    if (token && target.cartItemId) {
      api
        .patch(`/carrito/items/${target.cartItemId}`, { quantity: qty })
        .then((res) => {
          const data = res.data;
          if (data?.items) {
            setItems((prev) => mapearItemsBackend(data.items, prev));
          }
        })
        .catch(() => { });
    }
  };

  // SYS-FR-017: Seleccionar o deseleccionar un ítem
  const toggleItemSelection = (productId) => {
    const target = items.find((it) => it.productId === productId);
    if (!target) return;
    const nextSelected = !target.selected;

    setItems((prev) =>
      prev.map((it) =>
        it.productId === productId ? { ...it, selected: nextSelected } : it
      )
    );

    const token = localStorage.getItem("access_token");
    if (token && target.cartItemId) {
      api
        .patch(`/carrito/items/${target.cartItemId}`, { selected: nextSelected })
        .then((res) => {
          const data = res.data;
          if (data?.items) {
            setItems((prev) => mapearItemsBackend(data.items, prev));
          }
        })
        .catch(() => { });
    }
  };

  // SYS-FR-017: Eliminar producto del carrito
  const removeItem = (productId) => {
    const target = items.find((it) => it.productId === productId);

    setItems((prev) => prev.filter((it) => it.productId !== productId));

    const token = localStorage.getItem("access_token");
    if (token && target?.cartItemId) {
      api.delete(`/carrito/items/${target.cartItemId}`).catch(() => { });
    }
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
    updateQuantity,
    toggleItemSelection,
    removeItem,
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
  const {
    items,
    updateQuantity,
    toggleItemSelection,
    removeItem,
    selectedItems,
    subtotalSelected,
    showToast,
  } = useCart();

  const navigate = useNavigate();
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const totalUnitsSelected = selectedItems.reduce(
    (acc, it) => acc + Number(it.quantity || 0),
    0
  );

  const handleContinue = () => {
    if (selectedItems.length === 0 || checkoutOpen) return;

    if (!localStorage.getItem("access_token")) {
      showToast("Inicia sesión para continuar con tu compra.", "error");
      navigate("/login");
      return;
    }

    setCheckoutOpen(true);
  };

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

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
          gap: "24px",
          alignItems: "start",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {items.map((item) => (
            <div
              key={item.productId}
              className="card"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "16px",
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <input
                  type="checkbox"
                  checked={Boolean(item.selected)}
                  onChange={() => toggleItemSelection(item.productId)}
                  style={{ width: "16px", height: "16px", accentColor: "var(--primary)" }}
                />
                <img
                  src={item.image}
                  alt={item.name}
                  style={{
                    width: "76px",
                    height: "76px",
                    objectFit: "cover",
                    borderRadius: "var(--radius-small)",
                  }}
                />
                <div>
                  <div style={{ fontFamily: "var(--font-title)", fontSize: "17px", fontWeight: 600 }}>
                    {item.name}
                  </div>
                  {item.color && (
                    <div style={{ color: "var(--text-light)", fontSize: "var(--font-xs)" }}>
                      Color: {item.color}
                    </div>
                  )}
                  <div style={{ color: "var(--primary)", fontWeight: 600, marginTop: "4px" }}>
                    {formatPrice(item.price)}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius-small)",
                  }}
                >
                  <button
                    type="button"
                    onClick={() =>
                      updateQuantity(item.productId, Number(item.quantity) - 1)
                    }
                    disabled={Number(item.quantity) <= 1}
                    style={{
                      background: "transparent",
                      padding: "6px 12px",
                      fontSize: "16px",
                    }}
                  >
                    −
                  </button>
                  <span style={{ padding: "0 10px", fontWeight: 600 }}>
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateQuantity(item.productId, Number(item.quantity) + 1)
                    }
                    style={{
                      background: "transparent",
                      padding: "6px 12px",
                      fontSize: "16px",
                    }}
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removeItem(item.productId)}
                  aria-label="Eliminar producto"
                  style={{
                    background: "transparent",
                    color: "var(--text-light)",
                    padding: "6px",
                    fontSize: "16px",
                  }}
                >
                  <i className="bi bi-trash3" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <aside className="card">
          <h2 style={{ fontSize: "20px", marginBottom: "14px" }}>
            Resumen del pedido
          </h2>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "8px",
              fontSize: "var(--font-sm)",
            }}
          >
            <span style={{ color: "var(--text-light)" }}>Productos seleccionados:</span>
            <strong>{selectedItems.length}</strong>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              paddingBottom: "12px",
              borderBottom: "1px solid var(--border)",
              marginBottom: "12px",
              fontSize: "var(--font-sm)",
            }}
          >
            <span style={{ color: "var(--text-light)" }}>Cantidad total:</span>
            <strong>{totalUnitsSelected}</strong>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "10px",
              fontSize: "var(--font-sm)",
            }}
          >
            <span>Subtotal:</span>
            <strong>{formatPrice(subtotalSelected)}</strong>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: "12px",
              fontSize: "var(--font-xs)",
              color: "var(--text-light)",
            }}
          >
            <span>Envío:</span>
            <span style={{ textAlign: "right" }}>
              Calculado al pagar según la dirección de entrega
            </span>
          </div>

          <div
            style={{
              background: "var(--surface-secondary)",
              borderRadius: "var(--radius-small)",
              padding: "14px 16px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              margin: "14px 0 18px",
            }}
          >
            <span style={{ fontWeight: 600 }}>Total:</span>
            <span
              style={{
                fontFamily: "var(--font-title)",
                color: "var(--primary)",
                fontSize: "20px",
                fontWeight: 700,
              }}
            >
              {formatPrice(subtotalSelected)}
            </span>
          </div>

          <button
            type="button"
            className="btn-primary w-100"
            disabled={selectedItems.length === 0 || checkoutOpen}
            onClick={handleContinue}
            style={{
              fontWeight: 600,
              opacity: selectedItems.length === 0 || checkoutOpen ? 0.55 : 1,
            }}
          >
            {checkoutOpen ? "Completando datos..." : "Continuar Compra"}
          </button>

          <p
            style={{
              textAlign: "center",
              fontSize: "var(--font-xs)",
              marginTop: "10px",
            }}
          >
            Después de confirmar, elegirás tu método de pago y enviarás el soporte.
          </p>
        </aside>
      </div>

      <CheckoutModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        selectedItems={selectedItems}
        subtotal={subtotalSelected}
        showToast={showToast}
        onOrderSuccess={(order, checkoutInfo) => {
          showToast("Pedido confirmado correctamente.", "success");
          navigate("/pago", { state: { order, checkoutInfo } });
        }}
      />
    </div>
  );
}

export function InventarioPage({ inventoryItems = [] }) {
  const [query, setQuery] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const visibleStock = useMemo(() => {
    return inventoryItems.filter((item) => {
      const matchesName =
        !query.trim() ||
        String(item.name || "").toLowerCase().includes(query.trim().toLowerCase());
      const available = item.isActive !== false && Number(item.stock ?? 0) > 0;
      const matchesAvail = !onlyAvailable || available;
      return matchesName && matchesAvail;
    });
  }, [inventoryItems, query, onlyAvailable]);

  return (
    <div className="page-container">
      <h1 className="page-title">Inventario</h1>
      <p className="page-description">
        Consulta de existencias y disponibilidad de accesorios terminados.
      </p>

      <div
        className="card"
        style={{
          display: "flex",
          gap: "14px",
          flexWrap: "wrap",
          alignItems: "center",
          marginBottom: "18px",
        }}
      >
        <input
          type="text"
          className="form-control"
          placeholder="Buscar producto en inventario..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ maxWidth: "320px" }}
        />

        <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => setOnlyAvailable(e.target.checked)}
            style={{ accentColor: "var(--primary)" }}
          />
          <span>Solo disponibles</span>
        </label>
      </div>

      {visibleStock.length === 0 ? (
        <div className="card">
          <p>No hay registros de inventario para mostrar.</p>
        </div>
      ) : (
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Disponibilidad</th>
              </tr>
            </thead>
            <tbody>
              {visibleStock.map((prod) => {
                const stockNum = Number(prod.stock ?? 0);
                const isAvail = prod.isActive !== false && stockNum > 0;
                return (
                  <tr key={prod.id ?? prod.productId}>
                    <td>{prod.name}</td>
                    <td>{formatPrice(prod.price)}</td>
                    <td>{stockNum}</td>
                    <td>{isAvail ? "Disponible" : "Agotado / Inactivo"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default CarritoPage;