import { useWiFiProStore } from "../../store/useWiFiProStore";
import type { PaymentStatus } from "../../types/payment";
const statusStyles: Record<PaymentStatus, string> = {
  Success: "bg-green-100 text-green-700",
  Pending: "bg-yellow-100 text-yellow-700",
  Failed: "bg-red-100 text-red-700",
};

export default function RecentTransactions() {
  const { payments, customers, packages } = useWiFiProStore();
  const recentTransactions = payments
    .slice(0, 8)
    .map((p) => ({
      id: p.reference ?? String(p.id),
      customer: customers.find((c) => c.id === p.customerId)?.name ?? "Customer " + p.customerId,
      phone: p.phone,
      package: packages.find((pkg) => pkg.id === p.packageId)?.name ?? "Package " + p.packageId,
      amount: p.amount,
      status: p.status,
    }));

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h2 className="text-lg font-bold text-gray-900">Recent Transactions</h2>

        <p className="mt-1 text-sm text-gray-500">Latest customer payment activity</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[650px] text-left text-sm">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="p-4">Customer</th>
              <th className="p-4">Package</th>
              <th className="p-4">Amount</th>
              <th className="p-4">Reference</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>

          <tbody>
            {recentTransactions.map((transaction) => (
              <tr key={transaction.id} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="p-4">
                  <p className="font-medium text-gray-900">{transaction.customer}</p>

                  <p className="text-xs text-gray-400">{transaction.phone}</p>
                </td>

                <td className="p-4">{transaction.package}</td>

                <td className="p-4 font-semibold">
                  KES {transaction.amount.toLocaleString("en-KE")}
                </td>

                <td className="p-4 text-gray-500">{transaction.id}</td>

                <td className="p-4">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[transaction.status]}`}
                  >
                    {transaction.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
          {recentTransactions.length === 0 && (
            <caption className="p-5 text-gray-500">No transactions yet.</caption>
          )}
        </table>
      </div>
    </section>
  );
}
