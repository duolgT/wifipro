
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

import {
  Users,
  UserPlus,
  Search,
  Pencil,
  Ban,
  CheckCircle2,
  X,
  RefreshCw,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from "lucide-react";

import { useWiFiProStore } from "../store/useWiFiProStore";
import { customerApi } from "../services/customerApi";

import type { Customer } from "../types/customer";

// --------------------------------------------------
// Types
// --------------------------------------------------

type StatusFilter =
  | "All"
  | "Active"
  | "Expired"
  | "Suspended";

type FormMode = "add" | "edit";

interface CustomerForm {
  name: string;
  phone: string;
}

const emptyForm: CustomerForm = {
  name: "",
  phone: "",
};

// --------------------------------------------------
// Helpers
// --------------------------------------------------

function getStatusClasses(status: Customer["status"]) {
  switch (status) {
    case "Active":
      return "bg-green-100 text-green-700";

    case "Expired":
      return "bg-yellow-100 text-yellow-700";

    case "Suspended":
      return "bg-red-100 text-red-700";

    default:
      return "bg-gray-100 text-gray-700";
  }
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function formatExpiry(value: string) {
  if (!value) {
    return "Not assigned";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not assigned";
  }

  return date.toLocaleString("en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

// --------------------------------------------------
// Main Component
// --------------------------------------------------

export default function Customers() {
  // Zustand state
  const customers = useWiFiProStore(
    (state) => state.customers
  );

  const fetchCustomers = useWiFiProStore(
    (state) => state.fetchCustomers
  );

  const customersLoading = useWiFiProStore(
    (state) => state.customersLoading
  );

  const customersError = useWiFiProStore(
    (state) => state.customersError
  );

  // Page state
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("All");

  const [hasLoaded, setHasLoaded] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [formMode, setFormMode] =
    useState<FormMode>("add");

  const [selectedCustomer, setSelectedCustomer] =
    useState<Customer | null>(null);

  const [form, setForm] =
    useState<CustomerForm>(emptyForm);

  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] =
    useState<number | null>(null);

  const [formError, setFormError] =
    useState<string | null>(null);

  const [actionError, setActionError] =
    useState<string | null>(null);

  const [successMessage, setSuccessMessage] =
    useState<string | null>(null);

  // --------------------------------------------------
  // Fetch customers from the backend
  // --------------------------------------------------

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        await fetchCustomers();
        if (active) {
          setHasLoaded(true);
        }
      } catch (error) {
        console.error(
          "Unable to fetch customers:",
          error
        );

        if (active) {
          setHasLoaded(false);
        }
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [fetchCustomers]);

  // --------------------------------------------------
  // Derived statistics
  // --------------------------------------------------

  const stats = useMemo(() => {
    return {
      total: customers.length,

      active: customers.filter(
        (customer) => customer.status === "Active"
      ).length,

      expired: customers.filter(
        (customer) => customer.status === "Expired"
      ).length,

      suspended: customers.filter(
        (customer) => customer.status === "Suspended"
      ).length,
    };
  }, [customers]);

  // --------------------------------------------------
  // Search and filter
  // --------------------------------------------------

  const filteredCustomers = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return customers.filter((customer) => {
      const matchesSearch =
        customer.name.toLowerCase().includes(query) ||
        customer.phone.toLowerCase().includes(query) ||
        String(customer.id).includes(query);

      const matchesStatus =
        statusFilter === "All" ||
        customer.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [customers, searchTerm, statusFilter]);

  // --------------------------------------------------
  // Refresh
  // --------------------------------------------------

  const handleRefresh = async () => {
    setActionError(null);
    setSuccessMessage(null);

    try {
      await fetchCustomers();
      setHasLoaded(true);
    } catch (error) {
      setHasLoaded(false);
      setActionError(getErrorMessage(error));
    }
  };

  // --------------------------------------------------
  // Open add form
  // --------------------------------------------------

  const handleAdd = () => {
    setFormMode("add");
    setSelectedCustomer(null);
    setForm({ ...emptyForm });
    setFormError(null);
    setShowForm(true);
  };

  // --------------------------------------------------
  // Open edit form
  // --------------------------------------------------

  const handleEdit = (customer: Customer) => {
    setFormMode("edit");
    setSelectedCustomer(customer);

    setForm({
      name: customer.name,
      phone: customer.phone,
    });

    setFormError(null);
    setShowForm(true);
  };

  // --------------------------------------------------
  // Close form
  // --------------------------------------------------

  const handleCloseForm = () => {
    if (saving) return;

    setShowForm(false);
    setSelectedCustomer(null);
    setFormError(null);
    setForm({ ...emptyForm });
  };

  // --------------------------------------------------
  // Create / Update customer
  // --------------------------------------------------

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (saving) return;

    const name = form.name.trim();
    const phone = form.phone.trim();

    if (!name || name.length > 150) {
      setFormError(
        "Enter a customer name between 1 and 150 characters."
      );
      return;
    }

    if (!/^0[17]\d{8}$/.test(phone)) {
      setFormError(
        "Enter a valid Kenyan mobile number, such as 0712345678."
      );
      return;
    }

    setSaving(true);
    setFormError(null);
    setActionError(null);
    setSuccessMessage(null);

    try {
      if (formMode === "add") {
        await customerApi.create({
          full_name: name,
          phone,
        });

        setSuccessMessage(
          "Customer added successfully to MySQL."
        );
      } else {
        if (!selectedCustomer) {
          throw new Error(
            "No customer selected for editing."
          );
        }

        await customerApi.update(
          selectedCustomer.id,
          {
            full_name: name,
            phone,
          }
        );

        setSuccessMessage(
          "Customer updated successfully."
        );
      }

      await fetchCustomers();
      setHasLoaded(true);

      setShowForm(false);
      setSelectedCustomer(null);
      setForm({ ...emptyForm });
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // Suspend / Unsuspend customer
  // --------------------------------------------------

  const handleToggleSuspension = async (
    customer: Customer
  ) => {
    if (updatingId !== null) return;

    const isSuspended =
      customer.status === "Suspended";

    // Unsuspending returns the account to Expired.
    // A paid subscription must be verified separately.
    const nextStatus = isSuspended
      ? "Expired"
      : "Suspended";

    const confirmed = window.confirm(
      isSuspended
        ? `Unsuspend ${customer.name}? Their status will become Expired, not automatically Active.`
        : `Suspend ${customer.name}?`
    );

    if (!confirmed) return;

    setUpdatingId(customer.id);
    setActionError(null);
    setSuccessMessage(null);

    try {
      await customerApi.update(customer.id, {
        status: nextStatus,
      });

      await fetchCustomers();
      setHasLoaded(true);

      setSuccessMessage(
        isSuspended
          ? `${customer.name} has been unsuspended.`
          : `${customer.name} has been suspended.`
      );
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setUpdatingId(null);
    }
  };

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Customers
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage WiFiPro customer accounts stored
            in MySQL.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={customersLoading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={
                customersLoading ? "animate-spin" : ""
              }
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleAdd}
            disabled={!hasLoaded || customersLoading}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <UserPlus size={18} />
            Add Customer
          </button>
        </div>
      </div>

      {/* Success message */}
      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700"
        >
          <CheckCircle2
            size={19}
            className="shrink-0"
          />

          <span className="flex-1">
            {successMessage}
          </span>

          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            aria-label="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Error message */}
      {(actionError || customersError) && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle
            size={19}
            className="shrink-0"
          />

          <p>
            {actionError || customersError}
          </p>
        </div>
      )}

      {/* Loading */}
      {customersLoading && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg bg-blue-50 p-3 text-sm text-blue-700"
        >
          <Loader2
            size={18}
            className="animate-spin"
          />
          Loading customers from MySQL...
        </div>
      )}

      {/* Main content only after successful API load */}
      {hasLoaded && (
        <>
          {/* Statistics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                title: "Total Customers",
                value: stats.total,
                icon: Users,
                color: "text-blue-600",
                bg: "bg-blue-50",
              },
              {
                title: "Active Customers",
                value: stats.active,
                icon: CheckCircle2,
                color: "text-green-600",
                bg: "bg-green-50",
              },
              {
                title: "Expired Customers",
                value: stats.expired,
                icon: RefreshCw,
                color: "text-yellow-600",
                bg: "bg-yellow-50",
              },
              {
                title: "Suspended Customers",
                value: stats.suspended,
                icon: Ban,
                color: "text-red-600",
                bg: "bg-red-50",
              },
            ].map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.title}
                  className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">
                        {stat.title}
                      </p>

                      <h2 className="mt-2 text-3xl font-bold text-gray-900">
                        {stat.value}
                      </h2>
                    </div>

                    <div
                      className={`rounded-xl p-3 ${stat.bg} ${stat.color}`}
                    >
                      <Icon size={23} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Customers table */}
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            {/* Search and filter */}
            <div className="flex flex-col gap-4 border-b border-gray-200 p-4 md:flex-row md:items-center md:justify-between">
              <div className="relative w-full md:max-w-md">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type="search"
                  value={searchTerm}
                  onChange={(event) =>
                    setSearchTerm(event.target.value)
                  }
                  placeholder="Search by name, phone or ID..."
                  aria-label="Search customers"
                  className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as StatusFilter
                  )
                }
                aria-label="Filter customer status"
                className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none focus:border-blue-500"
              >
                <option value="All">
                  All Statuses
                </option>

                <option value="Active">
                  Active
                </option>

                <option value="Expired">
                  Expired
                </option>

                <option value="Suspended">
                  Suspended
                </option>
              </select>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-4">
                      Customer
                    </th>

                    <th className="px-5 py-4">
                      Phone
                    </th>

                    <th className="px-5 py-4">
                      Package
                    </th>

                    <th className="px-5 py-4">
                      Status
                    </th>

                    <th className="px-5 py-4">
                      Expires
                    </th>

                    <th className="px-5 py-4 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredCustomers.map((customer) => (
                    <tr
                      key={customer.id}
                      className="hover:bg-gray-50"
                    >
                      {/* Customer */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700">
                            {getInitials(customer.name)}
                          </div>

                          <div>
                            <p className="font-semibold text-gray-900">
                              {customer.name}
                            </p>

                            <p className="text-xs text-gray-400">
                              ID: {customer.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Phone */}
                      <td className="px-5 py-4 text-gray-700">
                        {customer.phone}
                      </td>

                      {/* Package */}
                      <td className="px-5 py-4 text-gray-700">
                        {customer.packageName}
                      </td>

                      {/* Status */}
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusClasses(
                            customer.status
                          )}`}
                        >
                          {customer.status}
                        </span>
                      </td>

                      {/* Expiry */}
                      <td className="px-5 py-4 text-gray-600">
                        {formatExpiry(customer.expiresAt)}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            title="Edit customer"
                            aria-label={`Edit ${customer.name}`}
                            onClick={() =>
                              handleEdit(customer)
                            }
                            disabled={
                              updatingId !== null ||
                              customersLoading
                            }
                            className="rounded-lg p-2 text-blue-600 hover:bg-blue-50 disabled:opacity-50"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            type="button"
                            title={
                              customer.status === "Suspended"
                                ? "Unsuspend customer"
                                : "Suspend customer"
                            }
                            aria-label={
                              customer.status === "Suspended"
                                ? `Unsuspend ${customer.name}`
                                : `Suspend ${customer.name}`
                            }
                            onClick={() =>
                              void handleToggleSuspension(
                                customer
                              )
                            }
                            disabled={
                              updatingId !== null ||
                              customersLoading
                            }
                            className={`rounded-lg p-2 disabled:opacity-50 ${
                              customer.status === "Suspended"
                                ? "text-green-600 hover:bg-green-50"
                                : "text-red-600 hover:bg-red-50"
                            }`}
                          >
                            {updatingId === customer.id ? (
                              <Loader2
                                size={17}
                                className="animate-spin"
                              />
                            ) : customer.status ===
                              "Suspended" ? (
                              <ShieldCheck size={17} />
                            ) : (
                              <Ban size={17} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredCustomers.length === 0 && (
                <div className="px-4 py-12 text-center">
                  <Users
                    size={42}
                    className="mx-auto mb-3 text-gray-300"
                  />

                  <h3 className="font-semibold text-gray-700">
                    No customers found
                  </h3>

                  <p className="mt-1 text-sm text-gray-500">
                    Try changing your search or status filter.
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-gray-200 px-5 py-4 text-sm text-gray-500">
              Showing {filteredCustomers.length} of{" "}
              {customers.length} customers
            </div>
          </div>
        </>
      )}

      {/* Add / Edit form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-form-title"
            className="w-full max-w-lg rounded-xl bg-white shadow-2xl"
          >
            {/* Dialog heading */}
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <h2
                id="customer-form-title"
                className="text-xl font-bold text-gray-900"
              >
                {formMode === "add"
                  ? "Add New Customer"
                  : "Edit Customer"}
              </h2>

              <button
                type="button"
                onClick={handleCloseForm}
                disabled={saving}
                aria-label="Close form"
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            {/* Dialog form */}
            <form
              onSubmit={(event) =>
                void handleSubmit(event)
              }
              className="space-y-5 p-6"
            >
              {/* Name */}
              <div>
                <label
                  htmlFor="customer-name"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Full Name
                </label>

                <input
                  id="customer-name"
                  type="text"
                  required
                  maxLength={150}
                  value={form.name}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      name: event.target.value,
                    }))
                  }
                  placeholder="Enter customer's full name"
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/* Phone */}
              <div>
                <label
                  htmlFor="customer-phone"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Phone Number
                </label>

                <input
                  id="customer-phone"
                  type="tel"
                  required
                  maxLength={10}
                  value={form.phone}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      phone: event.target.value,
                    }))
                  }
                  placeholder="0712345678"
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <p className="mt-1 text-xs text-gray-500">
                  Use a Kenyan mobile number starting
                  with 07 or 01.
                </p>
              </div>

              {/* Status information */}
              {formMode === "add" && (
                <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
                  New customers are created with an
                  Expired status until a valid
                  subscription is assigned.
                </div>
              )}

              {/* Form error */}
              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
                >
                  <AlertCircle
                    size={18}
                    className="shrink-0"
                  />
                  {formError}
                </div>
              )}

              {/* Form actions */}
              <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={handleCloseForm}
                  disabled={saving}
                  className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving && (
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                  )}

                  {saving
                    ? "Saving..."
                    : formMode === "add"
                    ? "Create Customer"
                    : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
