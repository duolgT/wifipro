
import { useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2, Wifi } from "lucide-react";

import { useWiFiProStore } from "../store/useWiFiProStore";
import type {
  WifiPackage,
  PackageType,
} from "../types/package";

type PackageForm = Omit<WifiPackage, "id">;

const emptyPackage: PackageForm = {
  name: "",
  type: "Time",
  price: 0,
  durationHours: 1,
  dataLimitGB: null,
  downloadMbps: 5,
  uploadMbps: 2,
  deviceLimit: 1,
  active: true,
};

export default function Packages() {
  const packages = useWiFiProStore(
  (state) => state.packages
);

const setPackages = useWiFiProStore(
  (state) => state.setPackages
);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] =
    useState<number | null>(null);

  const [form, setForm] = useState<PackageForm>(
    { ...emptyPackage }
  );
  const [error, setError] = useState("");

  function openAddForm() {
    setEditingId(null);
    setForm({ ...emptyPackage });
    setError("");
    setShowForm(true);
  }

  function openEditForm(pkg: WifiPackage) {
    setEditingId(pkg.id);
    setForm({
      name: pkg.name,
      type: pkg.type,
      price: pkg.price,
      durationHours: pkg.durationHours,
      dataLimitGB: pkg.dataLimitGB,
      downloadMbps: pkg.downloadMbps,
      uploadMbps: pkg.uploadMbps,
      deviceLimit: pkg.deviceLimit,
      active: pkg.active,
    });
    setError("");
    setShowForm(true);
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const name = form.name.trim();

    const valid =
      name.length > 0 &&
      Number.isFinite(form.price) &&
      form.price > 0 &&
      Number.isInteger(form.durationHours) &&
      form.durationHours > 0 &&
      Number.isFinite(form.downloadMbps) &&
      form.downloadMbps > 0 &&
      Number.isFinite(form.uploadMbps) &&
      form.uploadMbps > 0 &&
      Number.isInteger(form.deviceLimit) &&
      form.deviceLimit > 0 &&
      (form.dataLimitGB === null ||
        (Number.isFinite(form.dataLimitGB) &&
          form.dataLimitGB > 0));

    if (!valid) {
      setError("Please enter valid package details.");
      return;
    }

    const values = { ...form, name };

    if (editingId !== null) {
      setPackages((previous) =>
        previous.map((pkg) =>
          pkg.id === editingId
            ? { ...pkg, ...values }
            : pkg
        )
      );
    } else {
      const newPackage: WifiPackage = {
        ...values,
        id: Math.max(0, ...packages.map((p) => p.id)) + 1,
      };

      setPackages((previous) => [
        ...previous,
        newPackage,
      ]);
    }

    setShowForm(false);
    setEditingId(null);
    setError("");
  }

  function toggleStatus(id: number) {
    setPackages((previous) =>
      previous.map((pkg) =>
        pkg.id === id
          ? { ...pkg, active: !pkg.active }
          : pkg
      )
    );
  }

  function deletePackage(id: number) {
    if (!window.confirm("Delete this demo package?")) {
      return;
    }

    setPackages((previous) =>
      previous.filter((pkg) => pkg.id !== id)
    );
  }

  function updateNumber(
    field: keyof Pick<
      PackageForm,
      | "price"
      | "durationHours"
      | "dataLimitGB"
      | "downloadMbps"
      | "uploadMbps"
      | "deviceLimit"
    >,
    value: string
  ) {
    setForm((previous) => ({
      ...previous,
      [field]:
        field === "dataLimitGB" && value === ""
          ? null
          : Number(value),
    }));
  }

  return (
    <div className="space-y-6">
      {/* Page actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Internet Packages
          </h2>
          <p className="text-sm text-gray-500">
            Configure hotspot pricing and access limits.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-white hover:bg-blue-700"
        >
          <Plus size={18} />
          Add Package
        </button>
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Total Packages", value: packages.length },
          {
            label: "Active Packages",
            value: packages.filter((p) => p.active).length,
          },
          {
            label: "Inactive Packages",
            value: packages.filter((p) => !p.active).length,
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-gray-500">
              {item.label}
            </p>
            <p className="mt-3 text-3xl font-bold">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Package cards */}
      <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {packages.map((pkg) => (
          <article
            key={pkg.id}
            className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-blue-50 p-3">
                <Wifi className="text-blue-600" size={24} />
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  pkg.active
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {pkg.active ? "Active" : "Inactive"}
              </span>
            </div>

            <h3 className="mt-5 text-xl font-bold">
              {pkg.name}
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              {pkg.type} package
            </p>

            <p className="mt-4 text-3xl font-bold text-blue-600">
              KES {pkg.price.toLocaleString("en-KE")}
            </p>

            <div className="mt-6 space-y-3 text-sm text-gray-600">
              <p>Duration: {pkg.durationHours} hours</p>
              <p>
                Download: {pkg.downloadMbps} Mbps
              </p>
              <p>Upload: {pkg.uploadMbps} Mbps</p>
              <p>
                Data limit:{" "}
                {pkg.dataLimitGB === null
                  ? "No configured cap"
                  : `${pkg.dataLimitGB} GB`}
              </p>
              <p>Devices: {pkg.deviceLimit}</p>
            </div>

            <div className="mt-6 flex flex-wrap gap-2 border-t border-gray-100 pt-5">
              <button
                type="button"
                onClick={() => openEditForm(pkg)}
                className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-700"
              >
                <Pencil size={16} />
                Edit
              </button>

              <button
                type="button"
                onClick={() => toggleStatus(pkg.id)}
                className="rounded-lg bg-gray-100 px-3 py-2 text-sm"
              >
                {pkg.active ? "Deactivate" : "Activate"}
              </button>

              <button
                type="button"
                onClick={() => deletePackage(pkg.id)}
                className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600"
              >
                <Trash2 size={16} />
                Delete
              </button>
            </div>
          </article>
        ))}
      </section>

      {/* Add/Edit form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="package-form-title"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2
              id="package-form-title"
              className="mb-5 text-xl font-bold"
            >
              {editingId !== null
                ? "Edit Package"
                : "Create Package"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="block text-sm">
                Package Name
                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      name: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-lg border p-3"
                />
              </label>

              <label className="block text-sm">
                Package Type
                <select
                  value={form.type}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      type: e.target.value as PackageType,
                    })
                  }
                  className="mt-1 w-full rounded-lg border p-3"
                >
                  <option value="Time">Time</option>
                  <option value="Data">Data</option>
                  <option value="Subscription">
                    Subscription
                  </option>
                </select>
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                {(
                  [
                    ["price", "Price (KES)"],
                    ["durationHours", "Duration (hours)"],
                    ["dataLimitGB", "Data Limit (GB)"],
                    ["downloadMbps", "Download (Mbps)"],
                    ["uploadMbps", "Upload (Mbps)"],
                    ["deviceLimit", "Device Limit"],
                  ] as const
                ).map(([field, label]) => (
                  <label key={field} className="block text-sm">
                    {label}
                    <input
                      type="number"
                      min={field === "dataLimitGB" ? 0.01 : 1}
                      step={
                        field === "price" ||
                        field === "dataLimitGB" ||
                        field === "downloadMbps" ||
                        field === "uploadMbps"
                          ? "any"
                          : "1"
                      }
                      required={field !== "dataLimitGB"}
                      value={form[field] ?? ""}
                      onChange={(e) =>
                        updateNumber(field, e.target.value)
                      }
                      placeholder={
                        field === "dataLimitGB"
                          ? "Blank = no cap"
                          : undefined
                      }
                      className="mt-1 w-full rounded-lg border p-3"
                    />
                  </label>
                ))}
              </div>

              <label className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      active: e.target.checked,
                    })
                  }
                />
                Available for sale
              </label>

              {error && (
                <p role="alert" className="text-sm text-red-600">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border px-5 py-2"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-5 py-2 text-white"
                >
                  {editingId !== null
                    ? "Save Changes"
                    : "Create Package"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
