
export type CustomerStatus =
  | "Active"
  | "Expired"
  | "Suspended";

export interface Customer {
  id: number;
  name: string;
  phone: string;
  packageName: string;
  status: CustomerStatus;
  expiresAt: string;
}
