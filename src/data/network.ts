
import type {
  NetworkRouter,
  NetworkSession,
} from "../types/network";

export const initialRouters: NetworkRouter[] = [
  {
    id: 1,
    name: "MikroTik-01",
    model: "hAP ac²",
    ipAddress: "192.168.88.1",
    location: "Kakuma 4 North",
    status: "Online",
    connectedUsers: 87,
    firmware: "RouterOS v7",
    lastSeen: new Date().toISOString(),
  },
  {
    id: 2,
    name: "MikroTik-02",
    model: "hEX S",
    ipAddress: "192.168.89.1",
    location: "Kakuma 4 East",
    status: "Online",
    connectedUsers: 52,
    firmware: "RouterOS v7",
    lastSeen: new Date().toISOString(),
  },
  {
    id: 3,
    name: "MikroTik-03",
    model: "hAP lite",
    ipAddress: "192.168.90.1",
    location: "Kakuma Market",
    status: "Offline",
    connectedUsers: 0,
    firmware: "RouterOS v7",
    lastSeen: new Date(
      Date.now() - 3600000
    ).toISOString(),
  },
  {
    id: 4,
    name: "MikroTik-04",
    model: "hAP ax²",
    ipAddress: "192.168.91.1",
    location: "Kakuma 4 Central",
    status: "Online",
    connectedUsers: 38,
    firmware: "RouterOS v7",
    lastSeen: new Date().toISOString(),
  },
];

export const initialSessions: NetworkSession[] = [
  {
    id: 1,
    customerName: "John Otieno",
    routerId: 1,
    deviceName: "Samsung Galaxy",
    ipAddress: "192.168.88.12",
    macAddress: "02:11:22:33:44:51",
    dataUsedMB: 850,
    connectedAt: new Date(
      Date.now() - 7200000
    ).toISOString(),
    status: "Active",
  },
  {
    id: 2,
    customerName: "Mary Achieng",
    routerId: 2,
    deviceName: "iPhone",
    ipAddress: "192.168.89.21",
    macAddress: "02:11:22:33:44:52",
    dataUsedMB: 1250,
    connectedAt: new Date(
      Date.now() - 3600000
    ).toISOString(),
    status: "Active",
  },
  {
    id: 3,
    customerName: "Amina Yusuf",
    routerId: 4,
    deviceName: "Windows Laptop",
    ipAddress: "192.168.91.15",
    macAddress: "02:11:22:33:44:53",
    dataUsedMB: 2450,
    connectedAt: new Date(
      Date.now() - 5400000
    ).toISOString(),
    status: "Active",
  },
];
