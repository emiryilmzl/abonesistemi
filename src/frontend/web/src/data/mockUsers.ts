import type { User } from '../types/user';

export const mockUsers: User[] = [
  { id: 'user-1', fullName: 'Ahmet Yılmaz', email: 'ahmet@example.com', phone: '0532 111 22 33', role: 'CUSTOMER', createdAt: '2025-11-01' },
  { id: 'user-2', fullName: 'Elif Demir', email: 'elif@example.com', phone: '0533 444 55 66', role: 'CUSTOMER', createdAt: '2025-12-15' },
  { id: 'user-3', fullName: 'Mehmet Kaya', email: 'mehmet@example.com', phone: '0534 777 88 99', role: 'CUSTOMER', createdAt: '2026-01-20' },
  { id: 'admin-1', fullName: 'Admin Kullanıcı', email: 'admin@site.com', phone: '0530 000 00 00', role: 'ADMIN', createdAt: '2025-10-01' },
];

export const mockPasswords: Record<string, string> = {
  'ahmet@example.com': '123456',
  'elif@example.com': '123456',
  'mehmet@example.com': '123456',
  'admin@site.com': 'admin123',
};
