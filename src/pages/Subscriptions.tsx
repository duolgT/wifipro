
import { useEffect, useState, type FormEvent } from "react";
import { Plus, Search } from "lucide-react";

import { useWiFiProStore } from "../store/useWiFiProStore";

import type {
  Subscription,
  SubscriptionStatus,
} from "../types/subscription";

type StatusFilter = "All" | SubscriptionStatus;

function getStatus(
  subscription: Subscription,
  now: number
): SubscriptionStatus {
  if (subscription.paymentStatus === "Failed") {
    return "Failed";
  }

  if (subscription.paymentStatus === "Pending") {
    return "Pending";
  }

  if (!subscription.startsAt || !subscription.expiresAt) {
    return "Pending";
  }

  const starts = new Date(subscription.startsAt).getTime();
  const expires = new Date(subscription.expiresAt).getTime();

  return now >= starts && now < expires
    ? "Active"
    : "Expired";
}

function formatDate(value: string | null) {
  if (!value) return "Not activated";

  return new Date(value).toLocaleString("en-KE", {
    timeZone: "Africa/Nairobi",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getRemainingTime(
  expiresAt: string | null,
  now: number
) {
  if (!expiresAt) return "—";

  const remaining = new Date(expiresAt).getTime() - now;

  if (remaining <= 0) return "Expired";

  const hours = Math.floor(remaining / 3600000);
  const minutes = Math.floor(
    (remaining % 3600000) / 60000
  );

  return `${hours}h ${minutes}m`;
}

const statusColors: Record<SubscriptionStatus, string> = {
  Active: "bg-green-100 text-green-700",
  Expired: "bg-red-100 text-red-700",
  Pending: "bg-yellow-100 text-yellow-700",
  Failed: "bg-gray-100 text-gray-700",
};

export default function Subscriptions() {
  const subscriptions = useWiFiProStore(
    (state) => state.subscriptions
  );

  const customers = useWiFiProStore(
    (state) => state.customers
  );

  const packages = useWiFiProStore(
    (state) => state.packages
  );

  const createDemoCheckout = useWiFiProStore(
    (state) => state.createDemoCheckout
  );

  const [search, setSearch] = useState("");
  const [filter, setFilter] =
    useState<StatusFilter>("All");

  const [customerId, setCustomerId] = useState(0);
  const [packageId, setPackageId] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState("");

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(
      () => setNow(Date.now()),
      60000
    );

    return () => window.clearInterval(timer);
  }, []);

  const eligibleCustomers = customers.filter(
    (customer) => customer.status !== "Suspended"
  );

  const activePackages = packages.filter(
    (pkg) => pkg.active
  );

  const selectedCustomerId = eligibleCustomers.some(
    (customer) => customer.id === customerId
  )
    ? customerId
    : eligibleCustomers[0]?.id ?? 0;

  const selectedPackageId = activePackages.some(
    (pkg) => pkg.id === packageId
  )
    ? packageId
    : activePackages[0]?.id ?? 0;

  const filteredSubscriptions = subscriptions.filter(
    (subscription) => {
      const customer = customers.find(
        (c) => c.id === subscription.customerId
      );

      const name = customer?.name ?? "";
      const status = getStatus(subscription, now);

      return (
        name.toLowerCase().includes(search.toLowerCase()) &&
        (filter === "All" || status === filter)
      );
    }
  );

  function createSubscription(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const result = createDemoCheckout(
      selectedCustomerId,
      selectedPackageId
    );

    if (!result.success) {
      setMessage(result.message);
      return;
    }

    setShowForm(false);

    setMessage(
      `Demo subscription created with payment #${result.paymentId}. ` +
      "Open Payments to simulate confirmation."
    );
  }

  const count = (status: SubscriptionStatus) =>
    subscriptions.filter(
      (subscription) =>
        getStatus(subscription, now) === status
    ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">
            Subscription Management
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Manage customer internet subscriptions.
          </p>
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
          New Subscription
        </button>
      </div>

      {message && (
        <p
          role="status"
          className="rounded-lg bg-blue-50 p-4 text-sm text-blue-700"
        >
          {message}
        </p>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {(
          ["Active", "Expired", "Pending", "Failed"] as const
        ).map((status) => (
          <div
            key={status}
            className="rounded-2xl bg-white p-6 shadow-sm"
          >
            <p className="text-sm text-gray-500">
              {status} Subscriptions
            </p>

            <h3 className="mt-3 text-3xl font-bold">
              {count(status)}
            </h3>
          </div>
        ))}
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap gap-4">
          <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
            <Search
              size={18}
              className="text-gray-400"
            />

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer..."
              aria-label="Search subscriptions"
              className="outline-none"
            />
          </div>

          <select
            value={filter}
            onChange={(e) =>
              setFilter(e.target.value as StatusFilter)
            }
            aria-label="Filter subscriptions"
            className="rounded-lg border px-3 py-2"
          >
            <option value="All">All</option>
            <option value="Active">Active</option>
            <option value="Expired">Expired</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="p-4">Customer</th>
                <th className="p-4">Package</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Payment</th>
                <th className="p-4">Start</th>
                <th className="p-4">Expiry</th>
                <th className="p-4">Remaining</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredSubscriptions.map((subscription) => {
                const customer = customers.find(
                  (c) => c.id === subscription.customerId
                );

                const pkg = packages.find(
                  (p) => p.id === subscription.packageId
                );

                const status = getStatus(subscription, now);

                return (
                  <tr
                    key={subscription.id}
                    className="border-b border-gray-100"
                  >
                    <td className="p-4 font-medium">
                      {customer?.name ?? "Unknown"}
                    </td>

                    <td className="p-4">
                      {pkg?.name ?? "Unknown"}
                    </td>

                    <td className="p-4">
                      KES{" "}
                      {subscription.amount.toLocaleString("en-KE")}
                    </td>

                    <td className="p-4">
                      {subscription.paymentStatus}
                    </td>

                    <td className="p-4">
                      {formatDate(subscription.startsAt)}
                    </td>

                    <td className="p-4">
                      {formatDate(subscription.expiresAt)}
                    </td>

                    <td className="p-4">
                      {status === "Active"
                        ? getRemainingTime(
                            subscription.expiresAt,
                            now
                          )
                        : "—"}
                    </td>

                    <td className="p-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          statusColors[status]
                        }`}
                      >
                        {status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filteredSubscriptions.length === 0 && (
            <p className="py-8 text-center text-gray-500">
              No subscriptions found.
            </p>
          )}
        </div>
      </section>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="subscription-form-title"
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
          >
            <h3
              id="subscription-form-title"
              className="mb-5 text-xl font-bold"
            >
              Create Subscription
            </h3>

            <form
              onSubmit={createSubscription}
              className="space-y-4"
            >
              <label className="block text-sm">
                Customer

                <select
                  value={selectedCustomerId}
                  onChange={(e) =>
                    setCustomerId(Number(e.target.value))
                  }
                  className="mt-2 w-full rounded-lg border p-3"
                >
                  {eligibleCustomers.map((customer) => (
                    <option
                      key={customer.id}
                      value={customer.id}
                    >
                      {customer.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm">
                Wi-Fi Package

                <select
                  value={selectedPackageId}
                  onChange={(e) =>
                    setPackageId(Number(e.target.value))
                  }
                  className="mt-2 w-full rounded-lg border p-3"
                >
                  {activePackages.map((pkg) => (
                    <option
                      key={pkg.id}
                      value={pkg.id}
                    >
                      {pkg.name} — KES {pkg.price}
                    </option>
                  ))}
                </select>
              </label>

              <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
                The subscription begins as Pending.
                Demo payment confirmation happens on
                the Payments page.
              </p>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border px-4 py-2"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    selectedCustomerId === 0 ||
                    selectedPackageId === 0
                  }
                  className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
