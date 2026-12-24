import { useState, type FormEvent } from "react";
import { useClock } from "../hooks/useClock";
import { Plus, Search, Download, Ticket } from "lucide-react";

import { useWiFiProStore } from "../store/useWiFiProStore";
import { operationsApi, errorText } from "../services/operationsApi";
import type { Voucher, VoucherStatus } from "../types/voucher";

type StatusFilter = "All" | VoucherStatus;

function getVoucherStatus(voucher: Voucher, now: number): VoucherStatus {
  if (voucher.redeemedAt) return "Redeemed";

  if (new Date(voucher.expiresAt).getTime() <= now) {
    return "Expired";
  }

  return "Available";
}

const statusStyles: Record<VoucherStatus, string> = {
  Available: "bg-green-100 text-green-700",
  Redeemed: "bg-blue-100 text-blue-700",
  Expired: "bg-red-100 text-red-700",
};

export default function Vouchers() {
  const vouchers = useWiFiProStore((s) => s.vouchers);
  const packages = useWiFiProStore((s) => s.packages);
  const customers = useWiFiProStore((s) => s.customers);
  const refresh = useWiFiProStore((s) => s.fetchCustomers);
  const [customerId, setCustomerId] = useState(0);
  const [busy, setBusy] = useState(false);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("All");
  const [showForm, setShowForm] = useState(false);

  const [packageId, setPackageId] = useState(0);
  const [quantity, setQuantity] = useState(10);
  const [validDays, setValidDays] = useState(30);
  const [message, setMessage] = useState("");

  const now = useClock();

  const filtered = vouchers.filter((voucher) => {
    const status = getVoucherStatus(voucher, now);

    return (
      (filter === "All" || status === filter) &&
      (voucher.code.toLowerCase().includes(search.toLowerCase()) ||
        voucher.batchId.toLowerCase().includes(search.toLowerCase()))
    );
  });

  const selectedPackageId = packages.some((p) => p.id === packageId && p.active)
    ? packageId
    : (packages.find((p) => p.active)?.id ?? 0);
  async function createBatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await operationsApi.batch(selectedPackageId, quantity, validDays);
      await refresh();
      setShowForm(false);
      setMessage(`${quantity} vouchers generated and saved.`);
    } catch (e) {
      setMessage(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  async function redeemVoucher(id: string) {
    const cid = customerId || customers.find((c) => c.status !== "Suspended")?.id;
    if (!cid) {
      setMessage("Select an eligible customer before redeeming.");
      return;
    }
    if (busy || !window.confirm("Redeem this one-time voucher for the selected customer?")) return;
    setBusy(true);
    try {
      await operationsApi.redeem(id, cid);
      await refresh();
      setMessage(
        "Voucher redeemed and access entitlement created. Router enforcement requires a network integration.",
      );
    } catch (e) {
      setMessage(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  function exportCSV() {
    const headers = ["Code", "Batch", "Package", "Status", "Created", "Expires"];

    const rows = vouchers.map((voucher) => {
      const pkg = packages.find((p) => p.id === voucher.packageId);

      return [
        voucher.code,
        voucher.batchId,
        pkg?.name ?? "Unknown",
        getVoucherStatus(voucher, Date.now()),
        voucher.createdAt,
        voucher.expiresAt,
      ];
    });

    const escapeCSV = (value: string) => `"${value.replace(/"/g, '""')}"`;

    const csv = [headers, ...rows].map((row) => row.map(escapeCSV).join(",")).join("\r\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "wifipro-vouchers.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  const count = (status: VoucherStatus) =>
    vouchers.filter((voucher) => getVoucherStatus(voucher, now) === status).length;

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-blue-50 p-4 text-sm text-blue-800">
        Customer voucher portal:{" "}
        <a href="/portal" className="underline">
          /portal
        </a>
        . Select a customer for staff-assisted voucher redemption.
        <select
          value={customerId || customers.find((c) => c.status !== "Suspended")?.id || 0}
          onChange={(e) => setCustomerId(Number(e.target.value))}
          className="ml-3 rounded border bg-white p-2"
        >
          {customers
            .filter((c) => c.status !== "Suspended")
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.phone})
              </option>
            ))}
          {customers.filter((c) => c.status !== "Suspended").length === 0 && (
            <option value={0}>No eligible customers</option>
          )}
        </select>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Voucher Management</h2>
          <p className="text-sm text-gray-500">Generate and manage prepaid Wi-Fi vouchers.</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={exportCSV}
            className="flex items-center gap-2 rounded-lg border px-4 py-3"
          >
            <Download size={18} />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-white"
          >
            <Plus size={18} />
            Generate Vouchers
          </button>
        </div>
      </div>

      {message && (
        <p role="status" className="rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
          {message}
        </p>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Vouchers", value: vouchers.length },
          { label: "Available", value: count("Available") },
          { label: "Redeemed", value: count("Redeemed") },
          { label: "Expired", value: count("Expired") },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">{item.label}</p>
              <Ticket size={20} className="text-blue-600" />
            </div>

            <p className="mt-4 text-3xl font-bold">{item.value}</p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap gap-4">
          <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
            <Search size={18} className="text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search voucher or batch..."
              aria-label="Search vouchers"
              className="outline-none"
            />
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as StatusFilter)}
            aria-label="Filter voucher status"
            className="rounded-lg border px-3 py-2"
          >
            <option value="All">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Redeemed">Redeemed</option>
            <option value="Expired">Expired</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="p-4">Voucher Code</th>
                <th className="p-4">Batch</th>
                <th className="p-4">Package</th>
                <th className="p-4">Expiry</th>
                <th className="p-4">Status</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((voucher) => {
                const pkg = packages.find((p) => p.id === voucher.packageId);

                const status = getVoucherStatus(voucher, now);

                return (
                  <tr key={voucher.id} className="border-b border-gray-100">
                    <td className="p-4 font-mono font-semibold">{voucher.code}</td>

                    <td className="p-4">{voucher.batchId}</td>

                    <td className="p-4">{pkg?.name ?? "Unknown"}</td>

                    <td className="p-4">
                      {new Date(voucher.expiresAt).toLocaleDateString("en-KE")}
                    </td>

                    <td className="p-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[status]}`}
                      >
                        {status}
                      </span>
                    </td>

                    <td className="p-4">
                      {status === "Available" && (
                        <button
                          type="button"
                          onClick={() => redeemVoucher(voucher.id)}
                          className="text-blue-600 hover:underline"
                        >
                          Redeem
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <p className="py-8 text-center text-gray-500">No vouchers found.</p>
          )}
        </div>
      </section>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="voucher-form-title"
            className="w-full max-w-lg rounded-2xl bg-white p-6"
          >
            <h3 id="voucher-form-title" className="mb-5 text-xl font-bold">
              Generate Voucher Batch
            </h3>

            <form onSubmit={createBatch} className="space-y-4">
              <label className="block text-sm">
                Wi-Fi Package
                <select
                  value={selectedPackageId}
                  onChange={(e) => setPackageId(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border p-3"
                >
                  {packages
                    .filter((pkg) => pkg.active)
                    .map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.name} — KES {pkg.price}
                      </option>
                    ))}
                </select>
              </label>

              <label className="block text-sm">
                Number of Vouchers
                <input
                  type="number"
                  min="1"
                  max="500"
                  step="1"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border p-3"
                />
              </label>

              <label className="block text-sm">
                Valid for (days before redemption)
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={validDays}
                  onChange={(e) => setValidDays(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border p-3"
                />
              </label>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border px-5 py-2"
                >
                  Cancel
                </button>

                <button type="submit" className="rounded-lg bg-blue-600 px-5 py-2 text-white">
                  Generate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
