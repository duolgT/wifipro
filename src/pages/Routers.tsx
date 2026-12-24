import { useState, type FormEvent } from "react";
import { Router, Plus, Search } from "lucide-react";
import { useWiFiProStore } from "../store/useWiFiProStore";
import { operationsApi, errorText, type RouterLive } from "../services/operationsApi";
export default function Routers() {
  const routers = useWiFiProStore((s) => s.routers),
    refresh = useWiFiProStore((s) => s.fetchCustomers);
  const [search, setSearch] = useState(""),
    [show, setShow] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [live, setLive] = useState<{ id: number; data: RouterLive; checkedAt: string } | null>(
    null,
  );
  const [form, setForm] = useState({ name: "", model: "", ipAddress: "", location: "" });
  const filtered = routers.filter((r) =>
    `${r.name} ${r.location} ${r.ipAddress}`.toLowerCase().includes(search.toLowerCase()),
  );
  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await operationsApi.router(form);
      await refresh();
      setShow(false);
      setForm({ name: "", model: "", ipAddress: "", location: "" });
      setMessage("Router inventory record saved.");
    } catch (e) {
      setMessage(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  async function toggle(id: number, enabled: boolean) {
    try {
      await operationsApi.toggleRouter(id, enabled);
      await refresh();
      setMessage("Inventory updated. No physical networking changes were made.");
    } catch (e) {
      setMessage(errorText(e));
    }
  }
  async function checkRouter(id: number) {
    if (busy) return;
    setBusy(true);
    try {
      const data = await operationsApi.routerLive(id);
      setLive({ id, data, checkedAt: new Date().toLocaleString() });
      setMessage("RouterOS status refreshed.");
    } catch (e) {
      setLive(null);
      setMessage(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  async function disconnect(id: number, sessionId: string) {
    if (!window.confirm("Disconnect this active hotspot session? The user will lose connectivity."))
      return;
    try {
      await operationsApi.disconnect(id, sessionId);
      await checkRouter(id);
    } catch (e) {
      setMessage(errorText(e));
    }
  }
  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
        <strong>RouterOS integration:</strong> Register your devices below. Use Check live after
        configuring the server-side HTTPS credentials. Network entitlement enforcement and speed
        shaping still require hotspot/RADIUS setup. Inventory actions do not modify physical
        devices.
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Registered routers", routers.length],
          ["Enabled inventory", routers.filter((r) => r.enabled).length],
          ["Live sessions", live ? live.data.sessions.length : "Not checked"],
        ].map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-white p-6 shadow-sm">
            <Router className="text-blue-600" />
            <div className="text-sm mt-3 text-gray-500">{k}</div>
            <div className="text-xl font-bold">{v}</div>
          </div>
        ))}
      </div>
      {message && (
        <p role="status" className="rounded-lg bg-blue-50 p-3">
          {message}
        </p>
      )}
      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Managed routers</h2>
          <div className="flex items-center gap-2">
            <Search size={18} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-lg border p-2"
              placeholder="Search inventory"
            />
            <button
              className="flex gap-2 rounded-lg bg-blue-600 p-3 text-white"
              onClick={() => setShow(!show)}
            >
              <Plus size={18} />
              Register
            </button>
          </div>
        </div>
        {show && (
          <form onSubmit={save} className="mb-6 grid gap-3 sm:grid-cols-2">
            {Object.entries(form).map(([k, v]) => (
              <label key={k} className="text-sm font-medium">
                {k === "ipAddress" ? "IP address" : k[0].toUpperCase() + k.slice(1)}
                <input
                  required
                  value={v}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                  className="mt-1 w-full rounded-lg border p-3"
                />
              </label>
            ))}
            <button disabled={busy} className="rounded-lg bg-blue-600 p-3 text-white">
              Save router
            </button>
          </form>
        )}
        <div className="overflow-auto">
          <table className="w-full min-w-[680px] text-sm text-left">
            <thead className="bg-gray-50">
              <tr>
                {[
                  "Name",
                  "Model",
                  "IP address",
                  "Location",
                  "Inventory",
                  "Connection",
                  "Action",
                ].map((h) => (
                  <th key={h} className="p-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} className="border-b">
                  <td className="p-3 font-semibold">{r.name}</td>
                  <td className="p-3">{r.model}</td>
                  <td className="p-3">{r.ipAddress}</td>
                  <td className="p-3">{r.location}</td>
                  <td className="p-3">{r.enabled ? "Enabled" : "Disabled"}</td>
                  <td className="p-3">
                    {live?.id === r.id ? "Reachable (last check)" : "Unverified"}
                  </td>
                  <td className="p-3">
                    <button
                      onClick={() => void toggle(r.id, !r.enabled)}
                      className="rounded-lg bg-blue-50 p-2 text-blue-700"
                    >
                      {r.enabled ? "Disable" : "Enable"}
                    </button>{" "}
                    <button
                      disabled={busy || !r.enabled}
                      onClick={() => void checkRouter(r.id)}
                      className="rounded-lg border p-2"
                    >
                      Check live
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="py-8 text-center text-gray-500">No routers registered.</p>
          )}
        </div>
      </section>
      {live && (
        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">Live hotspot sessions</h2>
          <p className="text-sm text-gray-600">
            Router #{live.id} · firmware {live.data.firmware} · uptime {live.data.uptime} · checked{" "}
            {live.checkedAt}
          </p>
          <div className="mt-5 overflow-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr>
                  {["User", "Address", "Uptime", "Data MB", "Action"].map((h) => (
                    <th className="p-3" key={h}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {live.data.sessions.map((s) => (
                  <tr key={s.id} className="border-t">
                    <td className="p-3">{s.user}</td>
                    <td className="p-3">{s.address}</td>
                    <td className="p-3">{s.uptime}</td>
                    <td className="p-3">{s.dataMB.toFixed(2)}</td>
                    <td className="p-3">
                      {live.data.canDisconnect && (
                        <button
                          onClick={() => void disconnect(live.id, s.id)}
                          className="rounded bg-red-50 p-2 text-red-700"
                        >
                          Disconnect
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {live.data.sessions.length === 0 && <p className="p-4">No active sessions.</p>}
          </div>
        </section>
      )}
    </div>
  );
}
