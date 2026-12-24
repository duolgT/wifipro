export type RouterStatus = "Online" | "Offline";

export type SessionStatus = "Active" | "Disconnected";

export interface NetworkRouter {
  id: number;
  name: string;
  model: string;
  ipAddress: string;
  location: string;
  status: RouterStatus;
  enabled?: boolean;
  connectedUsers: number;
  firmware: string;
  lastSeen: string;
}

export interface NetworkSession {
  id: number;
  customerName: string;
  routerId: number;
  deviceName: string;
  ipAddress: string;
  macAddress: string;
  dataUsedMB: number;
  connectedAt: string;
  status: SessionStatus;
}
