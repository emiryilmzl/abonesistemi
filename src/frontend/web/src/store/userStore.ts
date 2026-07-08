import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import axios from 'axios';
import { api } from '../api';
import { useCartStore } from './cartStore';
import type { User } from '../types/user';
import { mockUsers, mockPasswords } from '../data/mockUsers';

type UserState = {
  currentUser: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  requestRegistration: (fullName: string, email: string, password: string) => Promise<void>;
  completeRegistration: (email: string, code: string) => Promise<boolean>;
  logout: () => void;
};

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      currentUser: null,

      async login(email, password) {
        try {
          const { data } = await api.post('/auth/login', { email, password });
          if (!data.success) return false;
          localStorage.setItem('accessToken', data.data.accessToken);
          localStorage.setItem('refreshToken', data.data.refreshToken);
          const user = mapApiUser(data.data.user);
          useCartStore.getState().setActiveUser(user.id, true);
          set({ currentUser: user });
          return true;
        } catch {
          const user = mockUsers.find(u => u.email === email);
          if (!user) return false;
          if (mockPasswords[email] !== password) return false;
          useCartStore.getState().setActiveUser(user.id, true);
          set({ currentUser: user });
          return true;
        }
      },

      async requestRegistration(fullName, email, password) {
        try {
          const { data } = await api.post('/auth/register', { fullName, email, password });
          if (!data.success) throw new Error(data.message ?? 'Kayit kodu gonderilemedi.');
        } catch (error) {
          throw new Error(readApiError(error, 'Kayit kodu gonderilemedi.'));
        }
      },

      async completeRegistration(email, code) {
        try {
          const { data } = await api.post('/auth/complete-registration', { email, code });
          if (!data.success) throw new Error(data.message ?? 'Kod dogrulanamadi.');
          localStorage.setItem('accessToken', data.data.accessToken);
          localStorage.setItem('refreshToken', data.data.refreshToken);
          const user = mapApiUser(data.data.user);
          useCartStore.getState().setActiveUser(user.id, true);
          set({ currentUser: user });
          return true;
        } catch (error) {
          throw new Error(readApiError(error, 'Kod dogrulanamadi.'));
        }
      },

      logout() {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        useCartStore.getState().setActiveUser(null);
        set({ currentUser: null });
      },
    }),
    { name: 'user-store' }
  )
);

function mapApiUser(user: {
  id: string;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  roles?: string[];
}): User {
  const primaryRole = user.roles?.some(role => role.toUpperCase() === 'ADMIN') ? 'ADMIN' : 'CUSTOMER';
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phoneNumber ?? undefined,
    role: primaryRole,
    createdAt: new Date().toISOString().slice(0, 10),
  };
}

function readApiError(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string } | undefined;
    return data?.message ?? fallback;
  }
  return error instanceof Error ? error.message : fallback;
}
