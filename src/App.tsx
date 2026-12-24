import { Routes, Route, Outlet, Navigate } from "react-router-dom";
import { useEffect, type ReactNode } from "react";
import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import Dashboard from "./pages/Dashboard";
import Customers from "./pages/Customers";
import Packages from "./pages/Packages";
import Subscriptions from "./pages/Subscriptions";
import Payments from "./pages/Payments";
import Vouchers from "./pages/Vouchers";
import Routers from "./pages/Routers";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import Login from "./pages/Login";
import Portal from "./pages/Portal";
import { useWiFiProStore } from "./store/useWiFiProStore";
import { useAuth } from "./context/AuthContext";
function Layout() {
  const fetchData = useWiFiProStore((s) => s.fetchCustomers),
    reset = useWiFiProStore((s) => s.reset),
    ready = useWiFiProStore((s) => s.ready),
    error = useWiFiProStore((s) => s.customersError);
  const { admin } = useAuth();
  useEffect(() => {
    void fetchData().catch(() => {});
    const timer = window.setInterval(() => void fetchData().catch(() => {}), 60000);
    return () => {
      window.clearInterval(timer);
      reset();
    };
  }, [fetchData, reset, admin?.id]);
  return (
    <div className="min-h-screen bg-background md:flex">
      <Sidebar />
      <div className="min-w-0 flex-1">
        {error && (
          <div
            role="alert"
            className="m-4 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800"
          >
            {error}{" "}
            <button className="underline" onClick={() => void fetchData().catch(() => {})}>
              Retry
            </button>
          </div>
        )}
        {ready ? <Outlet /> : !error ? <div className="p-8">Loading business records…</div> : null}
      </div>
    </div>
  );
}
function Page({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <>
      <Header title={title} subtitle={subtitle} />
      <main className="p-6">{children}</main>
    </>
  );
}
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/portal" element={<Portal />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route
            index
            element={
              <Page title="Dashboard Overview" subtitle="Monitor your business performance.">
                <Dashboard />
              </Page>
            }
          />
          <Route
            path="customers"
            element={
              <Page title="Customer Management" subtitle="View and manage hotspot customers.">
                <Customers />
              </Page>
            }
          />
          <Route
            path="packages"
            element={
              <Page title="Wi-Fi Packages" subtitle="Manage hotspot plans and prices.">
                <Packages />
              </Page>
            }
          />
          <Route
            path="subscriptions"
            element={
              <Page title="Subscriptions" subtitle="Manage entitlements and expiry.">
                <Subscriptions />
              </Page>
            }
          />
          <Route
            path="payments"
            element={
              <Page title="Payments & Billing" subtitle="Record cash, M-Pesa and sandbox payments.">
                <Payments />
              </Page>
            }
          />
          <Route
            path="vouchers"
            element={
              <Page title="Voucher Management" subtitle="Generate and redeem prepaid access codes.">
                <Vouchers />
              </Page>
            }
          />
          <Route
            path="routers"
            element={
              <Page title="Network Management" subtitle="Manage router inventory.">
                <Routers />
              </Page>
            }
          />
          <Route
            path="reports"
            element={
              <Page title="Reports & Analytics" subtitle="Analyze confirmed revenue.">
                <Reports />
              </Page>
            }
          />
          <Route
            path="settings"
            element={
              <Page title="System Settings" subtitle="Configure business preferences.">
                <Settings />
              </Page>
            }
          />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
