import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Link, useNavigate } from "react-router-dom";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const STORAGE_KEY = "sg_bijoux_cart_v1";
const CartContext = createContext(null);

function formatPrice(value) {
  return `$${Number(value || 0).toLocaleString("es-CO")}`;
}

function getAccessToken() {
  return localStorage.getItem("access_token") || "";
}

async function apiRequest(path, { method = "GET", body = null, auth = false } = {}) {
  const headers = { "Content-Type": "application/json" };

  if (auth) {
    const token = getAccessToken();
    if (!token) {
      throw new Error("No hay sesión activa. Inicia sesión nuevamente.");
    }
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detalle = Array.isArray(data?.detail)
      ? data.detail.map((d) => d.msg).join(" | ")
      : data?.detail;
    throw new Error(detalle || "Error al comunicarse con el servidor.");
  }
  return data;
}

function mapBackendCartItem(raw) {
  return {
    id: raw.id,
    productId: raw.product_id,
    sku: raw.sku || "",
    name: raw.name,
    color: raw.color || "",
    price: Number(raw.unit_price ?? raw.price ?? 0),
    image: raw.image_url || "/img/elementos/productos.png",
    stock: Number(raw.stock_available ?? raw.stock ?? 0),
    isActive: raw.is_product_active !== false,
    quantity: Number(raw.quantity ?? 1),
    selected: Boolean(raw.selected),
  };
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
  const [inventoryItems, setInventoryItems] = useState([]);
  const [loadingCart, setLoadingCart] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignorar fallos de almacenamiento local
    }
  }, [items]);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  // E-020 | SYS-FR-013; SYS-FR-014: Consultar inventario en backend
  const refreshInventory = useCallback(
    async ({ productoId = null, soloDisponibles = false } = {}) => {
      const params = new URLSearchParams();
      if (productoId != null) params.set("productoId", String(productoId));
      if (soloDisponibles) params.set("soloDisponibles", "true");
      const query = params.toString() ? `?${params.toString()}` : "";
      const data = await apiRequest(`/api/v1/inventario${query}`);
      const list = Array.isArray(data) ? data : [];
      setInventoryItems(list);
      return list;
    },
    []
  );

  // E-021 | SYS-FR-016; SYS-FR-017: Consultar carrito activo del usuario en backend
  const refreshCart = useCallback(async () => {
    if (!getAccessToken()) return null;
    setLoadingCart(true);
    try {
      const data = await apiRequest("/api/v1/carrito", { auth: true });
      if (data && Array.isArray(data.items)) {
        setItems(data.items.map(mapBackendCartItem));
      }
      return data;
    } finally {
      setLoadingCart(false);
    }
  }, []);

  useEffect(() => {
    refreshInventory().catch(() => {});
    refreshCart().catch(() => {});
  }, [refreshInventory, refreshCart]);

  // E-022 | SYS-FR-016: Agregar producto del catálogo al carrito
  const addToCart = async (product, qtyToAdd = 1) => {
    if (!product) return false;
    const productId = Number(product.id ?? product.productId);
    const maxStock = Number(product.stock ?? product.stock_available ?? 0);
    const isActive =
      product.isActive !== false && product.is_active !== false;

    if (!isActive || maxStock <= 0) {
      showToast("El producto está agotado o no disponible.", "error");
      return false;
    }

    if (getAccessToken()) {
      try {
        const data = await apiRequest("/api/v1/carrito/items", {
          method: "POST",
          auth: true,
          body: JSON.stringify({
            product_id: productId,
            quantity: Number(qtyToAdd),
          }),
        });
        if (data && Array.isArray(data.items)) {
          setItems(data.items.map(mapBackendCartItem));
        }
        showToast("Producto agregado al carrito", "success");
        return true;
      } catch (err) {
        showToast(err.message, "error");
        return false;
      }
    }

    let added = false;
    setItems((prev) => {
      const existing = prev.find((it) => Number(it.productId) === productId);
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
          Number(it.productId) === productId
            ? { ...it, quantity: nextQty, stock: maxStock, selected: true }
            : it
        );
      }

      return [
        ...prev,
        {
          id: `local-${productId}`,
          productId,
          sku: product.sku || "",
          name: product.name,
          color: product.color || "",
          price: Number(product.price || 0),
          image: product.image || product.image_url || "/img/elementos/productos.png",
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

  // E-023 | SYS-FR-017: Modificar cantidad respetando stock máximo y mínimo de 1
  const updateQuantity = async (itemOrProductId, nextQuantity) => {
    const qty = Number(nextQuantity);
    if (Number.isNaN(qty) || qty < 1) return;

    const target = items.find(
      (it) =>
        it.id === itemOrProductId ||
        Number(it.productId) === Number(itemOrProductId)
    );
    if (!target) return;

    if (getAccessToken() && typeof target.id === "number") {
      try {
        const data = await apiRequest(`/api/v1/carrito/items/${target.id}`, {
          method: "PATCH",
          auth: true,
          body: JSON.stringify({ quantity: qty }),
        });
        if (data && Array.isArray(data.items)) {
          setItems(data.items.map(mapBackendCartItem));
        }
        return;
      } catch (err) {
        showToast(err.message, "error");
        return;
      }
    }

    setItems((prev) =>
      prev.map((it) => {
        if (it !== target) return it;
        const limit = Number(it.stock ?? qty);
        if (qty > limit) {
          showToast(
            `No puedes superar las ${limit} unidad(es) disponibles.`,
            "error"
          );
          return it;
        }
        return { ...it, quantity: qty };
      })
    );
  };

  // E-023 | SYS-FR-017: Seleccionar o deseleccionar un ítem
  const toggleItemSelection = async (itemOrProductId) => {
    const target = items.find(
      (it) =>
        it.id === itemOrProductId ||
        Number(it.productId) === Number(itemOrProductId)
    );
    if (!target) return;

    const nextSelected = !Boolean(target.selected);

    if (getAccessToken() && typeof target.id === "number") {
      try {
        const data = await apiRequest(`/api/v1/carrito/items/${target.id}`, {
          method: "PATCH",
          auth: true,
          body: JSON.stringify({ selected: nextSelected }),
        });
        if (data && Array.isArray(data.items)) {
          setItems(data.items.map(mapBackendCartItem));
        }
        return;
      } catch (err) {
        showToast(err.message, "error");
        return;
      }
    }

    setItems((prev) =>
      prev.map((it) =>
        it === target ? { ...it, selected: nextSelected } : it
      )
    );
  };

  // E-024 | SYS-FR-017: Eliminar ítem del carrito
  const removeItem = async (itemOrProductId) => {
    const target = items.find(
      (it) =>
        it.id === itemOrProductId ||
        Number(it.productId) === Number(itemOrProductId)
    );
    if (!target) return;

    if (getAccessToken() && typeof target.id === "number") {
      try {
        await apiRequest(`/api/v1/carrito/items/${target.id}`, {
          method: "DELETE",
          auth: true,
        });
        await refreshCart();
        showToast("Producto eliminado del carrito", "success");
        return;
      } catch (err) {
        showToast(err.message, "error");
        return;
      }
    }

    setItems((prev) => prev.filter((it) => it !== target));
  };

  // E-025 | SYS-FR-016; SYS-FR-017: Confirmar pedido desde ítems seleccionados
  const confirmOrder = async () => {
    if (!getAccessToken()) {
      showToast("Inicia sesión para confirmar tu pedido.", "error");
      return null;
    }

    setSubmittingOrder(true);
    try {
      const order = await apiRequest("/api/v1/pedidos", {
        method: "POST",
        auth: true,
      });
      await Promise.all([refreshCart(), refreshInventory()]);
      showToast(`Pedido #${order.id} creado correctamente.`, "success");
      return order;
    } catch (err) {
      showToast(err.message, "error");
      return null;
    } finally {
      setSubmittingOrder(false);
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
    inventoryItems,
    loadingCart,
    submittingOrder,
    toast,
    showToast,
    clearToast,
    refreshInventory,
    refreshCart,
    addToCart,
    updateQuantity,
    toggleItemSelection,
    removeItem,
    confirmOrder,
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
  const navigate = useNavigate();
  const {
    items,
    loadingCart,
    submittingOrder,
    updateQuantity,
    toggleItemSelection,
    removeItem,
    confirmOrder,
    selectedItems,
    subtotalSelected,
  } = useCart();

  const totalUnitsSelected = selectedItems.reduce(
    (acc, it) => acc + Number(it.quantity || 0),
    0
  );

  const handleCheckout = async () => {
    const createdOrder = await confirmOrder();
    if (createdOrder) {
      navigate("/mis-pedidos");
    }
  };

  if (loadingCart && items.length === 0) {
    return (
      <div className="page-container">
        <div className="card">
          <p>Cargando carrito...</p>
        </div>
      </div>
    );
  }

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
              key={item.id ?? item.productId}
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
                  onChange={() => toggleItemSelection(item.id ?? item.productId)}
                  style={{
                    width: "16px",
                    height: "16px",
                    accentColor: "var(--primary)",
                  }}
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
                  <div
                    style={{
                      fontFamily: "var(--font-title)",
                      fontSize: "17px",
                      fontWeight: 600,
                    }}
                  >
                    {item.name}
                  </div>
                  {item.color && (
                    <div
                      style={{
                        color: "var(--text-light)",
                        fontSize: "var(--font-xs)",
                      }}
                    >
                      Color: {item.color}
                    </div>
                  )}
                  <div
                    style={{
                      color: "var(--primary)",
                      fontWeight: 600,
                      marginTop: "4px",
                    }}
                  >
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
                      updateQuantity(
                        item.id ?? item.productId,
                        Number(item.quantity) - 1
                      )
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
                      updateQuantity(
                        item.id ?? item.productId,
                        Number(item.quantity) + 1
                      )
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
                  onClick={() => removeItem(item.id ?? item.productId)}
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
            <span style={{ color: "var(--text-light)" }}>
              Productos seleccionados:
            </span>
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
            disabled={selectedItems.length === 0 || submittingOrder}
            onClick={handleCheckout}
            style={{
              fontWeight: 600,
              opacity: selectedItems.length === 0 || submittingOrder ? 0.55 : 1,
            }}
          >
            {submittingOrder ? "Confirmando..." : "Continuar Compra"}
          </button>

          <p
            style={{
              textAlign: "center",
              fontSize: "var(--font-xs)",
              marginTop: "10px",
            }}
          >
            El pago se realiza inmediatamente al confirmar la compra.
          </p>
        </aside>
      </div>
    </div>
  );
}

export function InventarioPage({ inventoryItems: externalItems = null }) {
  const { inventoryItems, refreshInventory, addToCart } = useCart();
  const [query, setQuery] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const sourceList = externalItems ?? inventoryItems;

  useEffect(() => {
    if (externalItems == null) {
      refreshInventory({ soloDisponibles: onlyAvailable }).catch(() => {});
    }
  }, [externalItems, onlyAvailable, refreshInventory]);

  const visibleStock = useMemo(() => {
    return (sourceList || []).filter((item) => {
      const matchesName =
        !query.trim() ||
        String(item.name || "")
          .toLowerCase()
          .includes(query.trim().toLowerCase());
      const available =
        item.available ??
        (item.is_active !== false &&
          item.isActive !== false &&
          Number(item.stock ?? 0) > 0);
      const matchesAvail = !onlyAvailable || available;
      return matchesName && matchesAvail;
    });
  }, [sourceList, query, onlyAvailable]);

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

        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            cursor: "pointer",
          }}
        >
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
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {visibleStock.map((prod) => {
                const stockNum = Number(prod.stock ?? 0);
                const isAvail =
                  prod.available ??
                  (prod.is_active !== false &&
                    prod.isActive !== false &&
                    stockNum > 0);
                return (
                  <tr key={prod.id ?? prod.productId}>
                    <td>{prod.name}</td>
                    <td>{formatPrice(prod.price)}</td>
                    <td>{stockNum}</td>
                    <td>{isAvail ? "Disponible" : "Agotado / Inactivo"}</td>
                    <td>
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={!isAvail}
                        onClick={() => addToCart(prod, 1)}
                        style={{
                          padding: "6px 14px",
                          opacity: isAvail ? 1 : 0.5,
                        }}
                      >
                        Agregar
                      </button>
                    </td>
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