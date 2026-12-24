import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { useClock } from "../../hooks/useClock";
import { useWiFiProStore } from "../../store/useWiFiProStore";
import { isRealPayment } from "../../services/operationsApi";

export default function RevenueChart() {
  const payments = useWiFiProStore((s) => s.payments);
  const now = useClock();
  const dateKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
  const revenueData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now - (6 - i) * 86400000);
    return {
      day: d.toLocaleDateString("en-KE", { weekday: "short", timeZone: "Africa/Nairobi" }),
      revenue: payments
        .filter(
          (p) =>
            p.status === "Success" &&
            isRealPayment(p) &&
            dateKey(new Date(p.confirmedAt ?? p.createdAt)) === dateKey(d),
        )
        .reduce((sum, p) => sum + p.amount, 0),
    };
  });
  const totalRevenue = revenueData.reduce((sum, item) => sum + item.revenue, 0);

  const formatKES = (amount: number) => `KES ${amount.toLocaleString("en-KE")}`;

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Revenue Overview</h2>

          <p className="mt-1 text-sm text-gray-500">Daily Wi-Fi sales performance</p>

          <h3 className="mt-4 text-3xl font-bold text-blue-600">{formatKES(totalRevenue)}</h3>
        </div>

        <span className="rounded-lg bg-blue-50 px-4 py-2 text-sm text-blue-700">Last 7 days</span>
      </div>

      <div className="h-72 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={revenueData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" vertical={false} />

            <XAxis dataKey="day" />

            <YAxis
              allowDecimals={false}
              width={60}
              tickFormatter={(value: number) =>
                value >= 1000 ? `${(value / 1000).toFixed(1)}k` : String(value)
              }
            />

            <Tooltip formatter={(value) => formatKES(Number(value ?? 0))} />

            <Area
              type="monotone"
              dataKey="revenue"
              stroke="#2563eb"
              strokeWidth={3}
              fill="url(#revenueFill)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
