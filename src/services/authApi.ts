
import { apiRequest } from "./apiClient";

export type AdminRole =
  | "Owner"
  | "Manager"
  | "Cashier"
  | "Support";

export interface AdminUser {
  id: number;
  full_name: string;
  email: string;
  role: AdminRole;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const authApi = {
  async login(email: string, password: string) {
    const response = await apiRequest<
      ApiResponse<AdminUser>
    >("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email,
        password,
      }),
    });

    return response.data;
  },

  async getMe() {
    const response = await apiRequest<
      ApiResponse<AdminUser>
    >("/api/auth/me");

    return response.data;
  },

  async logout() {
    await apiRequest<{
      success: boolean;
      message: string;
    }>("/api/auth/logout", {
      method: "POST",
    });
  },
};
