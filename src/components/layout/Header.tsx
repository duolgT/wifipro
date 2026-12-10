
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Bell,
  Search,
  UserCircle,
  LogOut,
  Loader2,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

interface HeaderProps {
  title: string;
  subtitle?: string;
}

export default function Header({
  title,
  subtitle,
}: HeaderProps) {
  const navigate = useNavigate();

  const { admin, logout } = useAuth();

  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] =
    useState<string | null>(null);

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError(null);

    try {
      await logout();

      navigate("/login", {
        replace: true,
      });
    } catch (error) {
      console.error("Logout failed:", error);

      setLogoutError(
        "Unable to log out. Please try again."
      );
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="flex flex-col gap-4 border-b border-gray-200 bg-white px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {title}
        </h1>

        {subtitle && (
          <p className="mt-1 text-sm text-gray-500">
            {subtitle}
          </p>
        )}
      </div>

      {/* Header actions */}
      <div className="flex flex-wrap items-center gap-4">
        {/* Search field */}
        <div className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2">
          <Search
            size={18}
            className="text-gray-400"
          />

          <input
            type="search"
            placeholder="Search..."
            aria-label="Search dashboard"
            className="w-32 bg-transparent text-sm outline-none sm:w-48"
          />
        </div>

        {/* Notifications */}
        <button
          type="button"
          aria-label="Notifications"
          className="relative rounded-lg p-2 hover:bg-gray-100"
        >
          <Bell
            size={21}
            className="text-gray-600"
          />

          <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500" />
        </button>

        {/* Admin profile */}
        <div className="flex items-center gap-2">
          <UserCircle
            size={32}
            className="text-blue-600"
          />

          <div className="hidden lg:block">
            <p className="max-w-40 truncate text-sm font-semibold text-gray-900">
              {admin?.full_name ?? "Admin"}
            </p>

            <p className="text-xs text-gray-500">
              {admin?.role ?? "Administrator"}
            </p>
          </div>
        </div>

        {/* Logout button */}
        <button
          type="button"
          onClick={() => void handleLogout()}
          disabled={loggingOut}
          className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loggingOut ? (
            <Loader2
              size={17}
              className="animate-spin"
            />
          ) : (
            <LogOut size={17} />
          )}

          {loggingOut ? "Logging out..." : "Logout"}
        </button>
      </div>

      {/* Logout error */}
      {logoutError && (
        <p
          role="alert"
          className="w-full text-sm text-red-600"
        >
          {logoutError}
        </p>
      )}
    </header>
  );
}
