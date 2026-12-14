import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth";
import { addToCart, getCart } from "@/lib/storefront";
import { formatInr } from "@/lib/boutique-catalog";

export type BoutiqueBagItem = {
  id: string;
  productSlug: string;
  name: string;
  variantLabel: string;
  image: string;
  unitPriceInr: number;
  quantity: number;
  backendVariantId?: string;
};

type CartDrawerContextValue = {
  items: BoutiqueBagItem[];
  totalCount: number;
  subtotalInr: number;
  isOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: Omit<BoutiqueBagItem, "id">) => Promise<void>;
  updateQuantity: (id: string, delta: number) => void;
  removeItem: (id: string) => void;
  clearBag: () => void;
};

const STORAGE_KEY = "citrine-boutique-bag-v1";
const CartDrawerContext = createContext<CartDrawerContextValue | null>(null);

export function CartDrawerProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<BoutiqueBagItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const { data: session } = authClient.useSession();

  // SSR-safe load from localStorage after mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          setItems(
            parsed.filter(
              (entry): entry is BoutiqueBagItem =>
                Boolean(entry) &&
                typeof entry === "object" &&
                typeof (entry as BoutiqueBagItem).id === "string" &&
                typeof (entry as BoutiqueBagItem).name === "string" &&
                typeof (entry as BoutiqueBagItem).quantity === "number"
            )
          );
        }
      }
    } catch {
      // Ignore storage read errors in restricted contexts
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage write errors
    }
  }, [hydrated, items]);

  // Reflect server cart item count badge smoothly when authenticated
  const [serverCount, setServerCount] = useState(0);
  useEffect(() => {
    if (!session?.user) {
      setServerCount(0);
      return;
    }
    let active = true;
    void getCart()
      .then(({ cart }) => {
        if (!active) return;
        const count = cart.items.reduce((sum, entry) => sum + entry.quantity, 0);
        setServerCount(count);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [session?.user]);

  const addItem = async (incoming: Omit<BoutiqueBagItem, "id">) => {
    const key = `${incoming.productSlug}::${incoming.variantLabel}`;
    setItems((prev) => {
      const existing = prev.find((item) => item.id === key);
      if (existing) {
        return prev.map((item) =>
          item.id === key ? { ...item, quantity: item.quantity + incoming.quantity } : item
        );
      }
      return [...prev, { ...incoming, id: key }];
    });

    if (session?.user && incoming.backendVariantId) {
      try {
        const result = await addToCart(incoming.backendVariantId, incoming.quantity);
        setServerCount(result.cart.items.reduce((sum, entry) => sum + entry.quantity, 0));
      } catch {
        // Bag drawer still preserves selection locally
      }
    }

    toast.success(`${incoming.name} added to your bag`, {
      description: `${incoming.variantLabel} · ${formatInr(incoming.unitPriceInr * incoming.quantity)}`
    });
    setIsOpen(true);
  };

  const updateQuantity = (id: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const clearBag = () => setItems([]);

  const localCount = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);
  const totalCount = Math.max(localCount, serverCount);
  const subtotalInr = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPriceInr * item.quantity, 0),
    [items]
  );

  return (
    <CartDrawerContext.Provider
      value={{
        items,
        totalCount,
        subtotalInr,
        isOpen,
        openDrawer: () => setIsOpen(true),
        closeDrawer: () => setIsOpen(false),
        addItem,
        updateQuantity,
        removeItem,
        clearBag
      }}
    >
      {children}
    </CartDrawerContext.Provider>
  );
}

export function useCartDrawer() {
  const ctx = useContext(CartDrawerContext);
  if (!ctx) throw new Error("useCartDrawer must be used inside CartDrawerProvider");
  return ctx;
}
