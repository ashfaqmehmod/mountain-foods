import { createContext, useContext, useEffect, useState } from "react";

export const GUEST_CART_KEY = "guest_cart";
export const FREE_DELIVERY_THRESHOLD = 2500;
const STANDARD_DELIVERY_FEE = 150;

const CartContext = createContext(null);

function readCartFromStorage() {
  try {
    const raw = window.localStorage.getItem(GUEST_CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function clampToStock(quantity, stockQuantity) {
  // WHY clamp to stock_quantity: Prevents cart increments past live inventory.
  if (typeof stockQuantity === "number" && stockQuantity > 0) {
    return Math.min(quantity, stockQuantity);
  }
  return quantity;
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => readCartFromStorage());
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [lastAddedAt, setLastAddedAt] = useState(0);
  const [toastMessage, setToastMessage] = useState("");

  const openDrawer = () => setIsDrawerOpen(true);
  const closeDrawer = () => setIsDrawerOpen(false);
  const dismissToast = () => setToastMessage("");

  useEffect(() => {
    // WHY sync to localStorage key `guest_cart`: Preserves guest selections
    // across page reloads and across the Login / Sign Up redirect flow.
    window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    if (!toastMessage) {
      return undefined;
    }
    const timer = window.setTimeout(() => setToastMessage(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage, lastAddedAt]);

  function addItem(product, quantity = 1) {
    const addedQty = Math.max(1, Number(quantity) || 1);
    const stockLimit =
      typeof product.stock_quantity === "number" ? product.stock_quantity : null;
    setLastAddedAt(Date.now());
    setToastMessage(
      addedQty > 1
        ? `Added ${addedQty} × "${product.name}" to your cart`
        : `Added "${product.name}" to your cart`
    );
    setItems((prev) => {
      const existing = prev.find((item) => item.product_id === product.product_id);
      if (existing) {
        const nextStock = stockLimit ?? existing.stock_quantity ?? null;
        return prev.map((item) =>
          item.product_id === product.product_id
            ? {
                ...item,
                stock_quantity: nextStock,
                quantity: clampToStock(item.quantity + addedQty, nextStock),
              }
            : item
        );
      }
      return [
        ...prev,
        {
          product_id: product.product_id,
          name: product.name,
          price: Number(product.unit_price),
          quantity: clampToStock(addedQty, stockLimit),
          stock_quantity: stockLimit,
          image_url: product.image_url ?? null,
        },
      ];
    });
  }

  function updateQuantity(productId, delta) {
    setItems((prev) =>
      prev
        .map((item) =>
          item.product_id === productId
            ? {
                ...item,
                quantity: clampToStock(item.quantity + delta, item.stock_quantity),
              }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function removeItem(productId) {
    setItems((prev) => prev.filter((item) => item.product_id !== productId));
  }

  function clearCart() {
    setItems([]);
  }

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const deliveryFee =
    items.length === 0 || subtotal >= FREE_DELIVERY_THRESHOLD
      ? 0
      : STANDARD_DELIVERY_FEE;

  const value = {
    items,
    itemCount,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
    isDrawerOpen,
    openDrawer,
    closeDrawer,
    lastAddedAt,
    toastMessage,
    dismissToast,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used inside <CartProvider>.");
  }
  return context;
}
