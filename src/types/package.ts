
export type PackageType =
  | "Time"
  | "Data"
  | "Subscription";

export interface WifiPackage {
  id: number;
  name: string;
  type: PackageType;
  price: number;
  durationHours: number;
  dataLimitGB: number | null;
  downloadMbps: number;
  uploadMbps: number;
  deviceLimit: number;
  active: boolean;
}
