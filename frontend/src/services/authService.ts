import api from './api';
import { User } from '../types';

export const authService = {
  async login(emailOrPhone: string, password: string): Promise<{ user: User; token: string }> {
    const res = await api.post<{ user: User; token: string }>('/api/auth/login', { emailOrPhone, password });
    if (res?.token) {
      localStorage.setItem('md_auth_token', res.token);
    }
    return {
      user: res.user,
      token: res.token,
    };
  },

  async register(userData: {
    name: string;
    phone: string;
    password: string;
    email?: string;
    vehicleModel?: string;
    vehicleNumber?: string;
  }): Promise<{ user: User; token: string }> {
    const res = await api.post<{ user: User; token: string }>('/api/auth/register', userData);
    if (res?.token) {
      localStorage.setItem('md_auth_token', res.token);
    }
    return {
      user: res.user,
      token: res.token,
    };
  },

  async getCurrentUser(): Promise<User> {
    const res = await api.get<{ user: User }>('/api/auth/me');
    return res.user;
  },

  async updateProfile(data: Partial<User>): Promise<User> {
    const res = await api.put<{ user: User }>('/api/auth/profile', data);
    return res.user;
  },

  async logout(): Promise<void> {
    localStorage.removeItem('md_auth_token');
  },
};

