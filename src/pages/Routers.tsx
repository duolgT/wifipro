
import { useState } from "react";
import {
  Router,
  Users,
  WifiOff,
  Activity,
  Search,
  Power,
} from "lucide-react";

import {
  initialRouters,
  initialSessions,
} from "../data/network";

import type {
  NetworkRouter,
  NetworkSession,
} from "../types/network";

export default function Routers() {
  const [routers, setRouters] =
    useState<NetworkRouter[]>(initialRouters);

  const [sessions, setSessions] =
    useState<NetworkSession[]>(initialSessions);

  const [search, setSearch] = useState("");

  const onlineRouters = routers.filter(
    (router) => router.status === "Online"
  ).length;

  const activeSessions = sessions.filter(
    (session) => session.status === "Active"
  );

  const totalDataMB = activeSessions.reduce(
    (total, session) => total + session.dataUsedMB,
    0
  );

  const filteredRouters = routers.filter((router) =>
    `${router.name} ${router.location} ${router.ipAddress}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  function toggleRouter(id: number) {
    setRouters((previous) =>
      previous.map((router) =>
        router.id === id
          ? {
              ...router,
              status:
                router.status === "Online"
                  ? "Offline"
                  : "Online",
              lastSeen: new Date().toISOString(),
            }
          : router
      )
    );
  }

  function disconnectSession(id: number) {
    if (!window.confirm("Disconnect this demo session?")) {
      return;
    }

    setSessions((previous) =>
      previous.map((session) =>
        session.id === id
          ? { ...session, status: "Disconnected" }
          : session
      )
    );
  }

  const summary = [
    {
      title: "Online Routers",
      value: `${onlineRouters} / ${routers.length}`,
      icon: Router,
    },
    {
      title: "Active Sessions",
      value: activeSessions.length.toString(),
      icon: Users,
    },
    {
      title: "Data Used",
      value: `${(totalDataMB / 1024).toFixed(2)} GB`,
      icon: Activity,
    },
    {
      title: "Offline Routers",
      value: (routers.length - onlineRouters).toString(),
      icon: WifiOff,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Network summary */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summary.map(({ title, value, icon: Icon }) => (
          <div
            key={title}
            className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                {title}
              </p>

              <Icon size={22} className="text-blue-600" />
            </div>

            <h3 className="mt-4 text-3xl font-bold text-gray-900">
              {value}
            </h3>
          </div>
        ))}
      </section>

      {/* Routers */}
      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">
              Managed Routers
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Monitor router connectivity and locations.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
            <Search size={18} className="text-gray-400" />

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search routers..."
              aria-label="Search routers"
              className="text-sm outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="p-4">Router</th>
                <th className="p-4">Location</th>
                <th className="p-4">IP Address</th>
                <th className="p-4">Users</th>
                <th className="p-4">Status</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredRouters.map((router) => (
                <tr
                  key={router.id}
                  className="border-b border-gray-100 hover:bg-gray-50"
                >
                  <td className="p-4">
                    <p className="font-semibold">
                      {router.name}
                    </p>
                    <p className="text-xs text-gray-400">
                      {router.model} · {router.firmware}
                    </p>
                  </td>

                  <td className="p-4">
                    {router.location}
                  </td>

                  <td className="p-4 font-mono">
                    {router.ipAddress}
                  </td>

                  <td className="p-4">
                    {router.connectedUsers}
                  </td>

                  <td className="p-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        router.status === "Online"
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {router.status}
                    </span>
                  </td>

                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => toggleRouter(router.id)}
                      className="flex items-center gap-2 text-blue-600 hover:underline"
                    >
                      <Power size={16} />
                      Toggle (Demo)
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredRouters.length === 0 && (
            <p className="py-8 text-center text-gray-500">
              No routers found.
            </p>
          )}
        </div>
      </section>

      {/* Active sessions */}
      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="mb-2 text-xl font-bold">
          Hotspot Sessions
        </h2>

        <p className="mb-6 text-sm text-gray-500">
          View customer devices and disconnect demo sessions.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="p-4">Customer</th>
                <th className="p-4">Device</th>
                <th className="p-4">IP / MAC</th>
                <th className="p-4">Data Used</th>
                <th className="p-4">Status</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>

            <tbody>
              {sessions.map((session) => (
                <tr
                  key={session.id}
                  className="border-b border-gray-100"
                >
                  <td className="p-4 font-medium">
                    {session.customerName}
                  </td>

                  <td className="p-4">
                    {session.deviceName}
                  </td>

                  <td className="p-4">
                    <p className="font-mono">
                      {session.ipAddress}
                    </p>
                    <p className="font-mono text-xs text-gray-400">
                      {session.macAddress}
                    </p>
                  </td>

                  <td className="p-4">
                    {session.dataUsedMB.toLocaleString()} MB
                  </td>

                  <td className="p-4">
                    <span
                      className={
                        session.status === "Active"
                          ? "text-green-600"
                          : "text-gray-500"
                      }
                    >
                      {session.status}
                    </span>
                  </td>

                  <td className="p-4">
                    {session.status === "Active" && (
                      <button
                        type="button"
                        onClick={() =>
                          disconnectSession(session.id)
                        }
                        className="text-red-600 hover:underline"
                      >
                        Disconnect (Demo)
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
