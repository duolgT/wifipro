import { useEffect, useState, type FormEvent } from "react";
import { Wifi, Ticket } from "lucide-react";
import { apiRequest } from "../services/apiClient";
import { errorText } from "../services/operationsApi";
import type { WifiPackage } from "../types/package";
export default function Portal() {
  const [packages, setPackages] = useState<WifiPackage[]>([]),
    [name, setName] = useState(""),
    [phone, setPhone] = useState(""),
    [code, setCode] = useState(""),
    [message, setMessage] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    apiRequest<{ data: WifiPackage[] }>("/api/portal/packages")
      .then((r) => setPackages(r.data))
      .catch((e) => setError(errorText(e)));
  }, []);
  async function redeem(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const r = await apiRequest<{ data: { startsAt: string; expiresAt: string } }>(
        "/api/portal/redeem",
        { method: "POST", body: JSON.stringify({ name, phone, code }) },
      );
      setMessage(
        "Voucher redeemed. Entitlement starts " +
          new Date(r.data.startsAt).toLocaleString() +
          " and ends " +
          new Date(r.data.expiresAt).toLocaleString() +
          ". Contact the hotspot operator for network access.",
      );
      setCode("");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="min-h-screen bg-slate-100 p-6">
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="rounded-3xl bg-slate-900 p-8 text-white">
          <Wifi size={42} className="text-blue-400" />
          <h1 className="mt-4 text-4xl font-bold">WiFiPro</h1>
          <p className="mt-2 text-slate-300">
            Choose your internet package or redeem a prepaid voucher.
          </p>
        </header>
        <section>
          <h2 className="mb-4 text-xl font-bold">Available packages</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {packages.map((p) => (
              <article key={p.id} className="rounded-2xl bg-white p-5 shadow-sm">
                <h3 className="font-bold">{p.name}</h3>
                <p className="mt-2 text-2xl font-bold text-blue-600">KES {p.price}</p>
                <p className="text-sm text-gray-600">
                  {p.durationHours} hours · {p.downloadMbps} Mbps ·{" "}
                  {p.dataLimitGB === null ? "Unlimited data" : p.dataLimitGB + " GB"}
                </p>
              </article>
            ))}
          </div>
          {packages.length === 0 && <p className="text-gray-600">No plans currently available.</p>}
        </section>
        <form onSubmit={redeem} className="rounded-2xl bg-white p-6 shadow-sm space-y-4">
          <h2 className="flex gap-2 items-center font-bold">
            <Ticket /> Redeem voucher
          </h2>
          {[
            ["Full name", name, setName],
            ["Kenyan mobile number", phone, setPhone],
            ["Voucher code", code, setCode],
          ].map(([label, value, set]) => (
            <label key={String(label)} className="block text-sm font-medium">
              {String(label)}
              <input
                required
                className="mt-1 w-full rounded-lg border p-3"
                value={String(value)}
                onChange={(e) => (set as (v: string) => void)(e.target.value)}
              />
            </label>
          ))}
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-blue-600 p-3 text-white disabled:opacity-50"
          >
            {busy ? "Redeeming…" : "Redeem voucher"}
          </button>
          <p className="text-xs text-gray-500">
            Voucher redemption records an entitlement. Actual hotspot connectivity requires a
            configured router integration.
          </p>
        </form>
        {message && (
          <p role="status" className="rounded-lg bg-green-50 p-4 text-green-800">
            {message}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-800">
            {error}
          </p>
        )}
        <a className="text-blue-700 underline" href="/login">
          Staff login
        </a>
      </div>
    </main>
  );
}
