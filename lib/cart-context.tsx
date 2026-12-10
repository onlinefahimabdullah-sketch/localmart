"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

export type CartItem = {
  id: number;
  name: string;
  price: number;
  image: string | null;
  quantity: number;
  stock_quantity: number;
};

type CartContextType = {
  items: CartItem[];
  loading: boolean;
  addToCart: (product: Omit<CartItem, "quantity">, quantity?: number) => void;
  updateQuantity: (id: number, quantity: number) => void;
  removeFromCart: (id: number) => void;
  clearCart: () => void;
  cartCount: number;
  subtotal: number;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void Promise.resolve().then(() => {
      try {
        const savedCart = localStorage.getItem("localmart-cart");

        if (savedCart) {
          const parsed = JSON.parse(savedCart);

          if (Array.isArray(parsed)) {
            setItems(parsed);
          }
        }
      } catch {
        localStorage.removeItem("localmart-cart");
      } finally {
        setLoading(false);
      }
    });
  }, []);

  useEffect(() => {
    if (!loading) {
      localStorage.setItem("localmart-cart", JSON.stringify(items));
    }
  }, [items, loading]);

  function addToCart(
    product: Omit<CartItem, "quantity">,
    quantity = 1
  ) {
    if (quantity < 1 || product.stock_quantity < 1) return;

    setItems((currentItems) => {
      const existing = currentItems.find((item) => item.id === product.id);

      if (existing) {
        return currentItems.map((item) =>
          item.id === product.id
            ? {
                ...item,
                quantity: Math.min(
                  item.quantity + quantity,
                  product.stock_quantity
                ),
              }
            : item
        );
      }

      return [
        ...currentItems,
        {
          ...product,
          quantity: Math.min(quantity, product.stock_quantity),
        },
      ];
    });
  }

  function updateQuantity(id: number, quantity: number) {
    setItems((currentItems) =>
      currentItems
        .map((item) =>
          item.id === id
            ? {
                ...item,
                quantity: Math.min(
                  Math.max(1, quantity),
                  item.stock_quantity
                ),
              }
            : item
        )
        .filter((item) => item.stock_quantity > 0)
    );
  }

  function removeFromCart(id: number) {
    setItems((currentItems) =>
      currentItems.filter((item) => item.id !== id)
    );
  }

  function clearCart() {
    setItems([]);
  }

  const cartCount = items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const subtotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        loading,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}