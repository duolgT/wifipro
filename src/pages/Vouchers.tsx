
import { useState, type FormEvent } from "react";
import { Plus, Search, Download, Ticket } from "lucide-react";

import { initialVouchers } from "../data/vouchers";
import { initialPackages } from "../data/packages";
import type {
  Voucher,
  VoucherStatus,
} from "../types/voucher";

type StatusFilter = "All" | VoucherStatus;

const CODE_CHARACTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateCode(): string {
  const values = new Uint32Array(8);
  crypto.getRandomValues(values);

  const suffix = Array.from(values, (value) =>
    CODE_CHARACTERS[value % CODE_CHARACTERS.length]
  ).join("");

  return `WIFI-${suffix}`;
}

function getVoucherStatus(
  voucher: Voucher,
  now: number
): VoucherStatus {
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
  const [vouchers, setVouchers] =
    useState<Voucher[]>(initialVouchers);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("All");
  const [showForm, setShowForm] = useState(false);

  const [packageId, setPackageId] = useState(1);
  const [quantity, setQuantity] = useState(10);
  const [validDays, setValidDays] = useState(30);
  const [message, setMessage] = useState("");

  const now = Date.now();

  const filtered = vouchers.filter((voucher) => {
    const status = getVoucherStatus(voucher, now);

    return (
      (filter === "All" || status === filter) &&
      (
        voucher.code.toLowerCase().includes(search.toLowerCase()) ||
        voucher.batchId.toLowerCase().includes(search.toLowerCase())
      )
    );
  });

  function createBatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const selectedPackage = initialPackages.find(
      (pkg) => pkg.id === packageId && pkg.active
    );

    if (
      !selectedPackage ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 500 ||
      !Number.isInteger(validDays) ||
      validDays < 1
    ) {
      setMessage("Enter valid voucher batch details.");
      return;
    }

    const createdAt = new Date();
    const expiresAt = new Date(
      createdAt.getTime() + validDays * 86400000
    );

    const batchId = `BATCH-${Date.now()}`;
    const existingCodes = new Set(
      vouchers.map((voucher) => voucher.code)
    );
    const newVouchers: Voucher[] = [];

    for (let index = 0; index < quantity; index++) {
      let code: string;

      do {
        code = generateCode();
      } while (existingCodes.has(code));

      existingCodes.add(code);

      newVouchers.push({
        id: crypto.randomUUID(),
        code,
        batchId,
        packageId,
        createdAt: createdAt.toISOString(),
        expiresAt: expiresAt.toISOString(),
        redeemedAt: null,
        status: "Available",
      });
    }

    setVouchers((previous) => [
      ...newVouchers,
      ...previous,
    ]);

    setShowForm(false);
    setMessage(`${quantity} demo vouchers generated.`);
  }

  function redeemVoucher(id: string) {
    const voucher = vouchers.find((item) => item.id === id);

    if (
      !voucher ||
      getVoucherStatus(voucher, Date.now()) !== "Available"
    ) {
      return;
    }

    setVouchers((previous) =>
      previous.map((item) =>
        item.id === id
          ? {
              ...item,
              redeemedAt: new Date().toISOString(),
              status: "Redeemed",
            }
          : item
      )
    );

    setMessage(
      "Voucher marked redeemed in demo mode. No internet access was activated."
    );
  }

  function exportCSV() {
    const headers = [
      "Code",
      "Batch",
      "Package",
      "Status",
      "Created",
      "Expires",
    ];

    const rows = vouchers.map((voucher) => {
      const pkg = initialPackages.find(
        (p) => p.id === voucher.packageId
      );

      return [
        voucher.code,
        voucher.batchId,
        pkg?.name ?? "Unknown",
        getVoucherStatus(voucher, Date.now()),
        voucher.createdAt,
        voucher.expiresAt,
      ];
    });

    const escapeCSV = (value: string) =>
      `"${value.replace(/"/g, '""')}"`;

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\r\n");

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
    vouchers.filter(
      (voucher) => getVoucherStatus(voucher, now) === status
    ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">
            Voucher Management
          </h2>
          <p className="text-sm text-gray-500">
            Generate and manage prepaid Wi-Fi vouchers.
          </p>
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
          <div
            key={item.label}
            className="rounded-2xl bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                {item.label}
              </p>
              <Ticket size={20} className="text-blue-600" />
            </div>

            <p className="mt-4 text-3xl font-bold">
              {item.value}
            </p>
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
            onChange={(e) =>
              setFilter(e.target.value as StatusFilter)
            }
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
                const pkg = initialPackages.find(
                  (p) => p.id === voucher.packageId
                );

                const status = getVoucherStatus(voucher, now);

                return (
                  <tr
                    key={voucher.id}
                    className="border-b border-gray-100"
                  >
                    <td className="p-4 font-mono font-semibold">
                      {voucher.code}
                    </td>

                    <td className="p-4">
                      {voucher.batchId}
                    </td>

                    <td className="p-4">
                      {pkg?.name ?? "Unknown"}
                    </td>

                    <td className="p-4">
                      {new Date(
                        voucher.expiresAt
                      ).toLocaleDateString("en-KE")}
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
                          Redeem (Demo)
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <p className="py-8 text-center text-gray-500">
              No vouchers found.
            </p>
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
            <h3
              id="voucher-form-title"
              className="mb-5 text-xl font-bold"
            >
              Generate Voucher Batch
            </h3>

            <form onSubmit={createBatch} className="space-y-4">
              <label className="block text-sm">
                Wi-Fi Package
                <select
                  value={packageId}
                  onChange={(e) =>
                    setPackageId(Number(e.target.value))
                  }
                  className="mt-1 w-full rounded-lg border p-3"
                >
                  {initialPackages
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
                  onChange={(e) =>
                    setQuantity(Number(e.target.value))
                  }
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
                  onChange={(e) =>
                    setValidDays(Number(e.target.value))
                  }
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

                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-5 py-2 text-white"
                >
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
