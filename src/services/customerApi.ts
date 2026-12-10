
import { apiRequest } from "./apiClient";

export interface ApiCustomer {
  id: number;
  full_name: string;
  phone: string;
  status: "Active" | "Expired" | "Suspended";
  created_at: string;
  updated_at: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const customerApi = {
  async getAll(): Promise<ApiCustomer[]> {
    const response = await apiRequest<
      ApiResponse<ApiCustomer[]>
    >("/api/customers");

    return response.data;
  },

  async create(data: {
    full_name: string;
    phone: string;
  }): Promise<ApiCustomer> {
    const response = await apiRequest<
      ApiResponse<ApiCustomer>
    >("/api/customers", {
      method: "POST",
      body: JSON.stringify(data),
    });

    return response.data;
  },

  async update(
    id: number,
    data: Partial<
      Pick<
        ApiCustomer,
        "full_name" | "phone" | "status"
      >
    >
  ): Promise<ApiCustomer> {
    const response = await apiRequest<
      ApiResponse<ApiCustomer>
    >(`/api/customers/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });

    return response.data;
  },
};
