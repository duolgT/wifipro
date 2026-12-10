
import { useState, type FormEvent } from "react";
import {
  Building2,
  CreditCard,
  Router,
  Bell,
  Save,
  ShieldCheck,
} from "lucide-react";

import type {
  AppSettings,
  SettingsTab,
} from "../types/settings";

const initialSettings: AppSettings = {
  business: {
    businessName: "WiFiPro Hotspot",
    contactPhone: "0700000000",
    contactEmail: "support@example.com",
    currency: "KES",
    timezone: "Africa/Nairobi",
  },
  network: {
    defaultSessionMinutes: 60,
    maxDevicesPerCustomer: 2,
    idleTimeoutMinutes: 15,
  },
  notifications: {
    paymentAlerts: true,
    routerOfflineAlerts: true,
    expiryAlerts: false,
  },
};

const tabs = [
  { id: "business", label: "Business", icon: Building2 },
  { id: "payments", label: "M-Pesa", icon: CreditCard },
  { id: "network", label: "Network", icon: Router },
  { id: "notifications", label: "Alerts", icon: Bell },
] as const;

export default function Settings() {
  const [activeTab, setActiveTab] =
    useState<SettingsTab>("business");

  const [settings, setSettings] =
    useState<AppSettings>(initialSettings);

  const [message, setMessage] = useState("");

  function updateBusiness(
    field: keyof AppSettings["business"],
    value: string
  ) {
    setSettings((previous) => ({
      ...previous,
      business: {
        ...previous.business,
        [field]: value,
      },
    }));
    setMessage("");
  }

  function updateNetwork(
    field: keyof AppSettings["network"],
    value: number
  ) {
    setSettings((previous) => ({
      ...previous,
      network: {
        ...previous.network,
        [field]: value,
      },
    }));
    setMessage("");
  }

  function updateNotification(
    field: keyof AppSettings["notifications"],
    value: boolean
  ) {
    setSettings((previous) => ({
      ...previous,
      notifications: {
        ...previous.notifications,
        [field]: value,
      },
    }));
    setMessage("");
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const network = settings.network;

    if (
      !settings.business.businessName.trim() ||
      !Number.isInteger(network.defaultSessionMinutes) ||
      network.defaultSessionMinutes < 1 ||
      !Number.isInteger(network.maxDevicesPerCustomer) ||
      network.maxDevicesPerCustomer < 1 ||
      !Number.isInteger(network.idleTimeoutMinutes) ||
      network.idleTimeoutMinutes < 1
    ) {
      setMessage("Please enter valid settings.");
      return;
    }

    setMessage(
      "Demo settings validated. Backend saving is not connected yet."
    );
  }

  const fieldClass =
    "mt-2 w-full rounded-lg border border-gray-200 p-3 outline-none focus:border-blue-500";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">
          System Configuration
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Manage business, network and notification preferences.
        </p>
      </div>

      <form onSubmit={handleSave}>
        <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
          {/* Settings navigation */}
          <nav
            aria-label="Settings sections"
            className="space-y-2 rounded-2xl bg-white p-4 shadow-sm"
          >
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setMessage("");
                }}
                className={`flex w-full items-center gap-3 rounded-lg p-3 text-left text-sm ${
                  activeTab === id
                    ? "bg-blue-600 text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                <Icon size={18} />
                {label}
              </button>
            ))}
          </nav>

          {/* Main settings panel */}
          <section className="rounded-2xl bg-white p-6 shadow-sm">
            {activeTab === "business" && (
              <div className="space-y-5">
                <h3 className="text-xl font-bold">
                  Business Information
                </h3>

                <label className="block text-sm">
                  Business Name
                  <input
                    required
                    value={settings.business.businessName}
                    onChange={(e) =>
                      updateBusiness(
                        "businessName",
                        e.target.value
                      )
                    }
                    className={fieldClass}
                  />
                </label>

                <label className="block text-sm">
                  Contact Phone
                  <input
                    type="tel"
                    value={settings.business.contactPhone}
                    onChange={(e) =>
                      updateBusiness(
                        "contactPhone",
                        e.target.value
                      )
                    }
                    className={fieldClass}
                  />
                </label>

                <label className="block text-sm">
                  Contact Email
                  <input
                    type="email"
                    value={settings.business.contactEmail}
                    onChange={(e) =>
                      updateBusiness(
                        "contactEmail",
                        e.target.value
                      )
                    }
                    className={fieldClass}
                  />
                </label>

                <label className="block text-sm">
                  Currency
                  <input
                    readOnly
                    value={settings.business.currency}
                    className={`${fieldClass} bg-gray-50`}
                  />
                </label>

                <label className="block text-sm">
                  Timezone
                  <input
                    readOnly
                    value={settings.business.timezone}
                    className={`${fieldClass} bg-gray-50`}
                  />
                </label>
              </div>
            )}

            {activeTab === "payments" && (
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="text-blue-600" />
                  <h3 className="text-xl font-bold">
                    M-Pesa Configuration
                  </h3>
                </div>

                <div className="rounded-lg bg-blue-50 p-4 text-sm text-blue-800">
                  Safaricom Daraja integration is planned.
                  No payment credentials are stored in
                  this frontend.
                </div>

                <div className="space-y-3 text-sm text-gray-600">
                  <p>Provider: Safaricom Daraja</p>
                  <p>Currency: KES</p>
                  <p>Environment: Not configured</p>
                  <p>Callback endpoint: Not configured</p>
                </div>

                <p className="text-sm text-gray-500">
                  Consumer secrets, passkeys, access tokens,
                  and callback verification belong on the
                  backend, not in React or localStorage.
                </p>
              </div>
            )}

            {activeTab === "network" && (
              <div className="space-y-5">
                <h3 className="text-xl font-bold">
                  Network Settings
                </h3>

                {(
                  [
                    [
                      "defaultSessionMinutes",
                      "Default Session Duration (minutes)",
                    ],
                    [
                      "maxDevicesPerCustomer",
                      "Maximum Devices Per Customer",
                    ],
                    [
                      "idleTimeoutMinutes",
                      "Idle Timeout (minutes)",
                    ],
                  ] as const
                ).map(([field, label]) => (
                  <label key={field} className="block text-sm">
                    {label}
                    <input
                      type="number"
                      min="1"
                      step="1"
                      required
                      value={settings.network[field]}
                      onChange={(e) =>
                        updateNetwork(
                          field,
                          Number(e.target.value)
                        )
                      }
                      className={fieldClass}
                    />
                  </label>
                ))}

                <div className="rounded-lg bg-gray-50 p-4 text-sm text-gray-600">
                  These values are demonstration
                  configuration only. No connected
                  routers will be changed.
                </div>
              </div>
            )}

            {activeTab === "notifications" && (
              <div className="space-y-5">
                <h3 className="text-xl font-bold">
                  Notification Preferences
                </h3>

                {(
                  [
                    ["paymentAlerts", "Payment alerts"],
                    [
                      "routerOfflineAlerts",
                      "Router offline alerts",
                    ],
                    [
                      "expiryAlerts",
                      "Subscription expiry alerts",
                    ],
                  ] as const
                ).map(([field, label]) => (
                  <label
                    key={field}
                    className="flex items-center justify-between rounded-xl border border-gray-100 p-4"
                  >
                    <span className="text-sm font-medium">
                      {label}
                    </span>

                    <input
                      type="checkbox"
                      checked={settings.notifications[field]}
                      onChange={(e) =>
                        updateNotification(
                          field,
                          e.target.checked
                        )
                      }
                      className="h-5 w-5 accent-blue-600"
                    />
                  </label>
                ))}

                <p className="text-sm text-gray-500">
                  Email and SMS delivery will be
                  connected to backend services later.
                </p>
              </div>
            )}

            {message && (
              <p
                role="status"
                className="mt-6 rounded-lg bg-blue-50 p-3 text-sm text-blue-700"
              >
                {message}
              </p>
            )}

            <div className="mt-8 flex justify-end border-t border-gray-100 pt-5">
              <button
                type="submit"
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-white hover:bg-blue-700"
              >
                <Save size={18} />
                Validate Settings
              </button>
            </div>
          </section>
        </div>
      </form>
    </div>
  );
}
