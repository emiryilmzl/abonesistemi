import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Address } from '../types/address';

type AddressState = {
  byUserId: Record<string, Address[]>;
  getAddresses: (userId: string) => Address[];
  addAddress: (address: Address) => void;
  updateAddress: (address: Address) => void;
  deleteAddress: (userId: string, addressId: string) => void;
};

const emptyAddresses: Address[] = [];

export const useAddressStore = create<AddressState>()(
  persist(
    (set, get) => ({
      byUserId: {},

      getAddresses(userId) {
        return get().byUserId[userId] ?? emptyAddresses;
      },

      addAddress(address) {
        set((state) => {
          const current = state.byUserId[address.userId] ?? emptyAddresses;
          const next = address.isDefault
            ? current.map((item) => ({ ...item, isDefault: false }))
            : current;
          return { byUserId: { ...state.byUserId, [address.userId]: [...next, address] } };
        });
      },

      updateAddress(address) {
        set((state) => {
          const current = state.byUserId[address.userId] ?? emptyAddresses;
          return {
            byUserId: {
              ...state.byUserId,
              [address.userId]: current.map((item) => item.id === address.id ? address : item),
            },
          };
        });
      },

      deleteAddress(userId, addressId) {
        set((state) => {
          const current = state.byUserId[userId] ?? emptyAddresses;
          return {
            byUserId: {
              ...state.byUserId,
              [userId]: current.filter((item) => item.id !== addressId),
            },
          };
        });
      },
    }),
    { name: 'address-store' }
  )
);
