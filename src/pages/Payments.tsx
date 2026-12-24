import { useState, type FormEvent } from "react";

import { Wallet, CheckCircle2, Clock3, AlertCircle, Search, Plus } from "lucide-react";

import {
  operationsApi,
  errorText,
  isRealPayment,
  type CheckoutMethod,
} from "../services/operationsApi";
import { useWiFiProStore } from "../store/useWiFiProStore";
import type { PaymentStatus } from "../types/payment";

type StatusFilter = "All" | PaymentStatus;

const statusClasses: Record<PaymentStatus, string> = {
  Success: "bg-green-100 text-green-700",
  Pending: "bg-yellow-100 text-yellow-700",
  Failed: "bg-red-100 text-red-700",
};

const formatKES = (amount: number) => `KES ${amount.toLocaleString("en-KE")}`;

export default function Payments() {
  const payments = useWiFiProStore((s) => s.payments);
  const customers = useWiFiProStore((s) => s.customers);
  const packages = useWiFiProStore((s) => s.packages);
  const subscriptions = useWiFiProStore((s) => s.subscriptions);

  const createCheckout = useWiFiProStore((s) => s.createCheckout);

  const confirmPayment = useWiFiProStore((s) => s.confirmPayment);
  const fetchData = useWiFiProStore((s) => s.fetchCustomers);
  const demoEnabled = useWiFiProStore((s) => s.demoEnabled);
  const darajaEnabled = useWiFiProStore((s) => s.darajaEnabled);
  const [method, setMethod] = useState<CheckoutMethod>("Cash");
  const [busy, setBusy] = useState(false);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("All");
  const [showForm, setShowForm] = useState(false);
  const [customerId, setCustomerId] = useState(0);
  const [packageId, setPackageId] = useState(0);
  const [message, setMessage] = useState("");

  const eligibleCustomers = customers.filter((customer) => customer.status !== "Suspended");

  const activePackages = packages.filter((pkg) => pkg.active);

  const selectedCustomerId = eligibleCustomers.some((customer) => customer.id === customerId)
    ? customerId
    : (eligibleCustomers[0]?.id ?? 0);

  const selectedPackageId = activePackages.some((pkg) => pkg.id === packageId)
    ? packageId
    : (activePackages[0]?.id ?? 0);

  const successfulPayments = payments.filter((p) => p.status === "Success" && isRealPayment(p));

  const totalRevenue = successfulPayments.reduce((total, p) => total + p.amount, 0);

  const pendingCount = payments.filter((p) => p.status === "Pending").length;

  const failedCount = payments.filter((p) => p.status === "Failed").length;

  const filteredPayments = payments.filter((payment) => {
    const customer = customers.find((c) => c.id === payment.customerId);

    const searchable = [customer?.name ?? "", payment.phone, payment.reference ?? ""]
      .join(" ")
      .toLowerCase();

    return (
      searchable.includes(search.trim().toLowerCase()) &&
      (filter === "All" || payment.status === filter)
    );
  });

  async function createPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const result = await createCheckout(selectedCustomerId, selectedPackageId, method);
      setShowForm(false);
      setMessage(
        result.warning ?? `Checkout #${result.paymentId} created. Pending until confirmed.`,
      );
    } catch (e) {
      setMessage(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  async function handleConfirmation(paymentId: number) {
    const p = payments.find((item) => item.id === paymentId);
    if (!p || busy) return;
    if (p.provider === "daraja-sandbox") {
      setBusy(true);
      try {
        const result = await operationsApi.providerStatus(paymentId);
        setMessage(result.resultDescription + "; activation requires verified callback.");
        await fetchData();
      } catch (e) {
        setMessage(errorText(e));
      } finally {
        setBusy(false);
      }
      return;
    }
    const reference =
      p.method === "M-Pesa"
        ? (window.prompt("Enter M-Pesa receipt after verifying it in the merchant account") ??
          undefined)
        : undefined;
    if (p.method === "M-Pesa" && !reference) return;
    if (
      !window.confirm(
        p.method === "Demo"
          ? "Confirm simulated payment? No money is collected."
          : "Confirm only if the actual payment was received.",
      )
    )
      return;
    setBusy(true);
    try {
      await confirmPayment(paymentId, reference);
      setMessage("Payment recorded and subscription scheduled.");
    } catch (e) {
      setMessage(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  async function markFailed(paymentId: number) {
    if (busy || !window.confirm("Mark this pending manual payment failed?")) return;
    setBusy(true);
    try {
      await operationsApi.fail(paymentId);
      await fetchData();
      setMessage("Payment marked failed.");
    } catch (e) {
      setMessage(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  const summary = [
    {
      title: "Total Collected",
      value: formatKES(totalRevenue),
      icon: Wallet,
      color: "text-blue-600",
    },
    {
      title: "Successful Payments",
      value: String(successfulPayments.length),
      icon: CheckCircle2,
      color: "text-green-600",
    },
    {
      title: "Pending Payments",
      value: String(pendingCount),
      icon: Clock3,
      color: "text-yellow-600",
    },
    {
      title: "Failed Payments",
      value: String(failedCount),
      icon: AlertCircle,
      color: "text-red-600",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Payments Management</h2>
          <p className="mt-1 text-sm text-gray-500">Track payments and subscription activation.</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setMessage("");
            setShowForm(true);
          }}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-white"
        >
          <Plus size={18} />
          New Payment
        </button>
      </div>

      {message && (
        <p role="status" className="rounded-lg bg-blue-50 p-4 text-sm text-blue-700">
          {message}
        </p>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summary.map(({ title, value, icon: Icon, color }) => (
          <div key={title} className="rounded-2xl bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">{title}</p>
              <Icon size={22} className={color} />
            </div>

            <h3 className="mt-5 text-2xl font-bold">{value}</h3>
          </div>
        ))}
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h3 className="text-lg font-bold">Payment Transactions</h3>

          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2">
              <Search size={18} className="text-gray-400" />

              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search transactions..."
                aria-label="Search transactions"
                className="w-48 text-sm outline-none"
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as StatusFilter)}
              aria-label="Filter payment status"
              className="rounded-lg border border-gray-200 px-3 py-2"
            >
              <option value="All">All Payments</option>
              <option value="Success">Successful</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="p-4">Customer</th>
                <th className="p-4">Package</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Method</th>
                <th className="p-4">Reference</th>
                <th className="p-4">Status</th>
                <th className="p-4">Date</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredPayments.map((payment) => {
                const customer = customers.find((c) => c.id === payment.customerId);

                const pkg = packages.find((p) => p.id === payment.packageId);

                const linkedSubscription = subscriptions.find((s) => s.paymentId === payment.id);

                return (
                  <tr key={payment.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="p-4">
                      <p className="font-medium">{customer?.name ?? "Unknown"}</p>
                      <p className="text-xs text-gray-400">{payment.phone}</p>
                    </td>

                    <td className="p-4">{pkg?.name ?? "Unknown"}</td>

                    <td className="p-4 font-semibold">{formatKES(payment.amount)}</td>

                    <td className="p-4">
                      {payment.provider === "daraja-sandbox" ? "M-Pesa sandbox" : payment.method}
                    </td>

                    <td className="p-4">{payment.reference ?? "Awaiting confirmation"}</td>

                    <td className="p-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          statusClasses[payment.status]
                        }`}
                      >
                        {payment.status}
                      </span>
                    </td>

                    <td className="p-4 text-gray-500">
                      {new Date(payment.createdAt).toLocaleString("en-KE", {
                        timeZone: "Africa/Nairobi",
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </td>

                    <td className="p-4">
                      {payment.status === "Pending" &&
                        linkedSubscription?.paymentStatus === "Pending" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleConfirmation(payment.id)}
                            className="rounded-lg bg-blue-50 px-3 py-2 text-blue-700 hover:bg-blue-100"
                          >
                            {payment.provider === "daraja-sandbox"
                              ? "Check status"
                              : "Confirm received"}
                          </button>
                        )}
                      {payment.status === "Pending" && payment.provider !== "daraja-sandbox" && (
                        <button
                          disabled={busy}
                          type="button"
                          className="ml-2 rounded-lg bg-red-50 px-3 py-2 text-red-700"
                          onClick={() => void markFailed(payment.id)}
                        >
                          Mark failed
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filteredPayments.length === 0 && (
            <p className="py-8 text-center text-gray-500">No transactions found.</p>
          )}
        </div>
      </section>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-form-title"
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
          >
            <h3 id="payment-form-title" className="text-xl font-bold">
              New payment checkout
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Create a payment first. Cash and manual M-Pesa must be verified by an operator before
              confirmation. Sandbox is test-only.
            </p>

            <form onSubmit={createPayment} className="mt-6 space-y-4">
              <label className="block text-sm font-medium">
                Payment method
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as CheckoutMethod)}
                  className="mt-2 w-full rounded-lg border p-3"
                >
                  <option value="Cash">Cash (manual)</option>
                  <option value="M-Pesa">M-Pesa receipt (manual)</option>
                  {demoEnabled && <option value="Demo">Demo (no money)</option>}
                  {darajaEnabled && (
                    <option value="Daraja sandbox">Daraja sandbox (test only)</option>
                  )}
                </select>
              </label>
              <label className="block text-sm">
                Customer
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setCustomerId(Number(e.target.value))}
                  className="mt-2 w-full rounded-lg border p-3"
                >
                  {eligibleCustomers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm">
                Internet Package
                <select
                  value={selectedPackageId}
                  onChange={(e) => setPackageId(Number(e.target.value))}
                  className="mt-2 w-full rounded-lg border p-3"
                >
                  {activePackages.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.name} — {formatKES(pkg.price)}
                    </option>
                  ))}
                </select>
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
                  disabled={busy || selectedCustomerId === 0 || selectedPackageId === 0}
                  className="rounded-lg bg-blue-600 px-5 py-2 text-white disabled:opacity-50"
                >
                  Create Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
