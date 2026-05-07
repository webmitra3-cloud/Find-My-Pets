import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface CartItem {
  productId: string;
  vendorId: string;
  name: string;
  image?: string;
  price: number;
  quantity: number;
  stock: number;
}

interface AddItemResult {
  ok: boolean;
  vendorConflict?: boolean;
}

interface CartStore {
  items: CartItem[];
  addItem: (item: Omit<CartItem, 'quantity'>, quantity?: number) => AddItemResult;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  itemCount: () => number;
  subtotal: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (item, quantity = 1) => {
        const currentItems = get().items;
        const foreignVendorExists = currentItems.some((currentItem) => currentItem.vendorId !== item.vendorId);
        if (foreignVendorExists) {
          return { ok: false, vendorConflict: true };
        }

        const existing = currentItems.find((currentItem) => currentItem.productId === item.productId);
        const nextQuantity = Math.max(1, quantity);

        if (existing) {
          set({
            items: currentItems.map((currentItem) =>
              currentItem.productId === item.productId
                ? {
                    ...currentItem,
                    quantity: Math.min(currentItem.quantity + nextQuantity, item.stock),
                    stock: item.stock
                  }
                : currentItem
            )
          });
          return { ok: true };
        }

        set({
          items: [...currentItems, { ...item, quantity: Math.min(nextQuantity, item.stock) }]
        });
        return { ok: true };
      },
      updateQuantity: (productId, quantity) => {
        const nextQuantity = Math.max(1, quantity);
        set({
          items: get().items.map((item) =>
            item.productId === productId ? { ...item, quantity: Math.min(nextQuantity, item.stock) } : item
          )
        });
      },
      removeItem: (productId) => {
        set({ items: get().items.filter((item) => item.productId !== productId) });
      },
      clearCart: () => set({ items: [] }),
      itemCount: () => get().items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal: () => Number(get().items.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2))
    }),
    {
      name: 'pawportal-cart',
      storage: createJSONStorage(() => localStorage)
    }
  )
);
