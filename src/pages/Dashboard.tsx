import { lazy, Suspense } from "react";
import { Wallet, Users, Wifi, Package } from "lucide-react";
import StatCard from "../components/dashboard/StatCard";
import RecentTransactions from "../components/dashboard/RecentTransactions";
import { useClock } from "../hooks/useClock";
import { useWiFiProStore } from "../store/useWiFiProStore";
import { isRealPayment } from "../services/operationsApi";
const RevenueChart = lazy(() => import("../components/dashboard/RevenueChart"));
export default function Dashboard() {
  const { payments, customers, packages } = useWiFiProStore();
  const now = useClock();
  const date = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
  const revenue = payments
    .filter(
      (p) =>
        p.status === "Success" &&
        isRealPayment(p) &&
        date(new Date(p.confirmedAt ?? p.createdAt)) === date(new Date(now)),
    )
    .reduce((sum, p) => sum + p.amount, 0);
  const stats = [
    {
      title: "Today's recorded revenue",
      value: "KES " + revenue.toLocaleString("en-KE"),
      icon: Wallet,
      description: "Confirmed cash and manual receipts",
    },
    {
      title: "Total Customers",
      value: String(customers.length),
      icon: Users,
      description: "Database records",
    },
    {
      title: "Active entitlements",
      value: String(customers.filter((c) => c.status === "Active").length),
      icon: Wifi,
      description: "Not live device connections",
    },
    {
      title: "Active Packages",
      value: String(packages.filter((p) => p.active).length),
      icon: Package,
    },
  ];
  return (
    <div className="space-y-8">
      <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </section>
      <Suspense fallback={<div className="rounded-2xl bg-white p-6">Loading revenue chart…</div>}>
        <RevenueChart />
      </Suspense>
      <RecentTransactions />
    </div>
  );
}
