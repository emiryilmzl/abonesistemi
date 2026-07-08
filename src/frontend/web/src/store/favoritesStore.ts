import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type FavoritesState = {
  byUserId: Record<string, string[]>;
  getFavorites: (userId: string) => string[];
  isFavorite: (userId: string, productId: string) => boolean;
  toggleFavorite: (userId: string, productId: string) => void;
};

const emptyFavorites: string[] = [];

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      byUserId: {},

      getFavorites(userId) {
        return get().byUserId[userId] ?? emptyFavorites;
      },

      isFavorite(userId, productId) {
        return get().getFavorites(userId).includes(productId);
      },

      toggleFavorite(userId, productId) {
        set((state) => {
          const current = state.byUserId[userId] ?? emptyFavorites;
          const next = current.includes(productId)
            ? current.filter((id) => id !== productId)
            : [...current, productId];
          return { byUserId: { ...state.byUserId, [userId]: next } };
        });
      },
    }),
    { name: 'favorites-store' }
  )
);
