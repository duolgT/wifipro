import { NavLink } from "react-router";

import {
  LayoutDashboard,
  Users,
  CreditCard,
  Package,
  Ticket,
  Router,
  BarChart3,
  Settings,
  Wifi,
  CalendarClock,
} from "lucide-react";

const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard, path: "/" },
  { name: "Customers", icon: Users, path: "/customers" },
  { name: "Subscriptions", icon: CalendarClock, path: "/subscriptions" },
  { name: "Payments", icon: CreditCard, path: "/payments" },
  { name: "Packages", icon: Package, path: "/packages" },
  { name: "Vouchers", icon: Ticket, path: "/vouchers" },
  { name: "Routers", icon: Router, path: "/routers" },
  { name: "Reports", icon: BarChart3, path: "/reports" },
  { name: "Settings", icon: Settings, path: "/settings" },
];

export default function Sidebar() {
  return (
    <aside className="md:min-h-screen w-full md:w-64 shrink-0 bg-sidebar p-6 text-white">
      {/* Logo */}
      <div className="mb-10 flex items-center gap-3">
        <Wifi className="text-blue-400" size={30} />

        <div>
          <h1 className="text-2xl font-bold">WiFiPro</h1>
          <p className="text-xs text-gray-400">Admin Panel</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="grid grid-cols-2 gap-2 md:block md:space-y-2" aria-label="Main navigation">
        {menuItems.map(({ name, icon: Icon, path }) =>
          path ? (
            <NavLink
              key={name}
              to={path}
              end={path === "/"}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg p-3 transition ${
                  isActive ? "bg-blue-600 text-white" : "text-gray-300 hover:bg-white/10"
                }`
              }
            >
              <Icon size={20} />
              <span>{name}</span>
            </NavLink>
          ) : (
            <div
              key={name}
              title="Coming soon"
              className="flex items-center gap-3 rounded-lg p-3 text-gray-400"
            >
              <Icon size={20} />
              <span>{name}</span>
            </div>
          ),
        )}
      </nav>

      {/* Network Status */}
      <div className="mt-12 border-t border-white/20 pt-6">
        <p className="text-sm text-amber-300">
          Network inventory • live enforcement not configured
        </p>

        <p className="mt-1 text-xs text-gray-400">WiFiPro</p>
      </div>
    </aside>
  );
}
