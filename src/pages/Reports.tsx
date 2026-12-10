
import { useMemo, useState } from "react";

import {
  Wallet,
  CheckCircle2,
  CreditCard,
  TrendingUp,
  Download,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { useWiFiProStore } from "../store/useWiFiProStore";

type DateFilter = "All" | "7days" | "30days";

const formatKES = (amount: number) =>
  `KES ${amount.toLocaleString("en-KE")}`;

export default function Reports() {
  // Local UI state
  const [dateFilter, setDateFilter] =
    useState<DateFilter>("All");

  // Shared Zustand state - INSIDE the component
  const payments = useWiFiProStore(
    (state) => state.payments
  );

  const packages = useWiFiProStore(
    (state) => state.packages
  );

  const filteredPayments = useMemo(() => {
    const now = Date.now();

    return payments.filter((payment) => {
      if (dateFilter === "All") return true;

      const days = dateFilter === "7days" ? 7 : 30;

      const paymentDate = new Date(
        payment.createdAt
      ).getTime();

      return (
        paymentDate <= now &&
        paymentDate >= now - days * 86400000
      );
    });
  }, [dateFilter, payments]);

  // Keep the rest of your Reports component below.


  const successfulPayments = filteredPayments.filter(
    (payment) => payment.status === "Success"
  );

  const totalRevenue = successfulPayments.reduce(
    (total, payment) => total + payment.amount,
    0
  );

  const successRate =
    filteredPayments.length > 0
      ? (
          (successfulPayments.length /
            filteredPayments.length) *
          100
        ).toFixed(1)
      : "0.0";

  const packagePerformance = packages.map((pkg) => {
    const sales = successfulPayments.filter(
      (payment) => payment.packageId === pkg.id
    );

    return {
      package: pkg.name,
      sales: sales.length,
      revenue: sales.reduce(
        (total, payment) => total + payment.amount,
        0
      ),
    };
  });

  const summary = [
    {
      title: "Total Revenue",
      value: formatKES(totalRevenue),
      icon: Wallet,
    },
    {
      title: "Successful Payments",
      value: String(successfulPayments.length),
      icon: CheckCircle2,
    },
    {
      title: "Total Transactions",
      value: String(filteredPayments.length),
      icon: CreditCard,
    },
    {
      title: "Payment Success Rate",
      value: `${successRate}%`,
      icon: TrendingUp,
    },
  ];

  function exportReport() {
    const headers = [
      "Package",
      "Successful Sales",
      "Revenue KES",
    ];

    const rows = packagePerformance.map((pkg) => [
      pkg.package,
      String(pkg.sales),
      String(pkg.revenue),
    ]);

    // Escape values for CSV, including spreadsheet formulas.
    const escapeCSV = (value: string) => {
      const safe = /^[\s]*[=+\-@\t\r]/.test(value)
        ? `'${value}`
        : value;

      return `"${safe.replace(/"/g, '""')}"`;
    };

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\r\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "wifipro-revenue-report.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Reports & Analytics
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Monitor Wi-Fi sales and business performance.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <select
            aria-label="Select report period"
            value={dateFilter}
            onChange={(event) =>
              setDateFilter(event.target.value as DateFilter)
            }
            className="rounded-lg border border-gray-200 bg-white px-4 py-3"
          >
            <option value="All">All Time</option>
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
          </select>

          <button
            type="button"
            onClick={exportReport}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-white hover:bg-blue-700"
          >
            <Download size={18} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Statistics */}
      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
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

            <h3 className="mt-5 text-2xl font-bold text-gray-900">
              {value}
            </h3>
          </div>
        ))}
      </section>

      {/* Revenue chart */}
      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h3 className="text-xl font-bold">
          Revenue by Package
        </h3>

        <p className="mt-1 text-sm text-gray-500">
          Collected revenue from successful transactions.
        </p>

        <div className="mt-8 h-80 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={packagePerformance}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis dataKey="package" />

              <YAxis
                width={55}
                tickFormatter={(value: number) =>
                  `${value / 1000}k`
                }
              />

              <Tooltip
                formatter={(value) =>
                  formatKES(Number(value ?? 0))
                }
              />

              <Bar
                dataKey="revenue"
                fill="#2563eb"
                radius={[6, 6, 0, 0]}
                maxBarSize={70}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Package performance table */}
      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h3 className="mb-5 text-xl font-bold">
          Package Performance
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[500px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="p-4">Package</th>
                <th className="p-4">Successful Sales</th>
                <th className="p-4">Revenue</th>
              </tr>
            </thead>

            <tbody>
              {packagePerformance.map((pkg) => (
                <tr
                  key={pkg.package}
                  className="border-b border-gray-100"
                >
                  <td className="p-4 font-medium">
                    {pkg.package}
                  </td>

                  <td className="p-4">
                    {pkg.sales}
                  </td>

                  <td className="p-4 font-semibold text-blue-600">
                    {formatKES(pkg.revenue)}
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
