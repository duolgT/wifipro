
import {
  recentTransactions,
  type Transaction,
} from "../../data/dashboardData";

const statusStyles: Record<Transaction["status"], string> = {
  Success: "bg-green-100 text-green-700",
  Pending: "bg-yellow-100 text-yellow-700",
  Failed: "bg-red-100 text-red-700",
};

export default function RecentTransactions() {
  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h2 className="text-lg font-bold text-gray-900">
          Recent M-Pesa Transactions
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Latest customer payment activity
        </p>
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
              <tr
                key={transaction.id}
                className="border-b border-gray-100 hover:bg-gray-50"
              >
                <td className="p-4">
                  <p className="font-medium text-gray-900">
                    {transaction.customer}
                  </p>

                  <p className="text-xs text-gray-400">
                    {transaction.phone}
                  </p>
                </td>

                <td className="p-4">
                  {transaction.package}
                </td>

                <td className="p-4 font-semibold">
                  KES {transaction.amount.toLocaleString("en-KE")}
                </td>

                <td className="p-4 text-gray-500">
                  {transaction.id}
                </td>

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
        </table>
      </div>
    </section>
  );
}
