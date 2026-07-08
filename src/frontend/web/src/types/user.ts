export type UserRole = 'CUSTOMER' | 'ADMIN';

export type User = {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  createdAt: string;
};
