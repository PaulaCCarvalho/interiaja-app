import { api } from "../lib/axiosConfig";
import type {
  AuthResponse,
  GoogleAuthData,
  LoginData,
  RegisterData,
  User,
} from "../types/auth";

export const authService = {
  async register(data: RegisterData): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/auth/register", data);
    return response.data;
  },

  async login(data: LoginData): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/auth/login", data);
    return response.data;
  },

  async googleAuth(data: GoogleAuthData): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/auth/google", data);
    return response.data;
  },

  async refreshToken(refreshToken: string): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/auth/refresh", {
      refreshToken,
    });
    return response.data;
  },

  async logout(): Promise<{ message: string }> {
    const response = await api.post<{ message: string }>("/auth/logout");
    return response.data;
  },

  async getProfile(): Promise<{ user: User }> {
    const response = await api.get<{ user: User }>("/auth/profile");
    return response.data;
  },
};
