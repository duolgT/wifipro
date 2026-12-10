
import { create } from "zustand";
import type { SetStateAction } from "react";

import { customerApi } from "../services/customerApi";

import type { Customer } from "../types/customer";
import type { WifiPackage } from "../types/package";
import type { Payment } from "../types/payment";
import type { Subscription } from "../types/subscription";

import { customers as initialCustomers } from "../data/customers";
import { initialPackages } from "../data/packages";
import { initialPayments } from "../data/payments";
import { initialSubscriptions } from "../data/subscriptions";

// Reusable state update type
type Update<T> = SetStateAction<T[]>;

// Checkout result
type CheckoutResult =
  | {
      success: true;
      paymentId: number;
    }
  | {
      success: false;
      message: string;
    };

// Main Zustand store interface
interface WiFiProStore {
  customers: Customer[];
  packages: WifiPackage[];
  payments: Payment[];
  subscriptions: Subscription[];

  // Customer API state
  customersLoading: boolean;
  customersError: string | null;

  // State setters
  setCustomers: (update: Update<Customer>) => void;
  setPackages: (update: Update<WifiPackage>) => void;
  setPayments: (update: Update<Payment>) => void;
  setSubscriptions: (update: Update<Subscription>) => void;

  // Backend API actions
  fetchCustomers: () => Promise<void>;

  // Demo payment actions
  createDemoCheckout: (
    customerId: number,
    packageId: number
  ) => CheckoutResult;

  confirmDemoPayment: (paymentId: number) => boolean;
}

// Resolve direct or functional state updates
function resolveUpdate<T>(
  previous: T[],
  update: Update<T>
): T[] {
  return typeof update === "function"
    ? update(previous)
    : update;
}

export const useWiFiProStore = create<WiFiProStore>()(
  (set, get) => ({
    // Initial data
    customers: [...initialCustomers],
    packages: [...initialPackages],
    payments: [...initialPayments],
    subscriptions: [...initialSubscriptions],

    // Customer API state
    customersLoading: false,
    customersError: null,

    // Update customers
    setCustomers: (update) =>
      set((state) => ({
        customers: resolveUpdate(
          state.customers,
          update
        ),
      })),

    // Update packages
    setPackages: (update) =>
      set((state) => ({
        packages: resolveUpdate(
          state.packages,
          update
        ),
      })),

    // Update payments
    setPayments: (update) =>
      set((state) => ({
        payments: resolveUpdate(
          state.payments,
          update
        ),
      })),

    // Update subscriptions
    setSubscriptions: (update) =>
      set((state) => ({
        subscriptions: resolveUpdate(
          state.subscriptions,
          update
        ),
      })),

    // Fetch customers from MySQL through Express
    fetchCustomers: async () => {
      set({
        customersLoading: true,
        customersError: null,
      });

      try {
        const apiCustomers = await customerApi.getAll();

        // Convert API fields into frontend Customer fields
        const mappedCustomers: Customer[] =
          apiCustomers.map((customer) => ({
            id: customer.id,
            name: customer.full_name,
            phone: customer.phone,
            status: customer.status,

            // These values will be derived from
            // subscriptions after backend integration.
            packageName: "Not assigned",
            expiresAt: "",
          }));

        set({
          customers: mappedCustomers,
          customersLoading: false,
          customersError: null,
        });
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Failed to load customers";

        set({
          customersLoading: false,
          customersError: message,
        });

        // Allow the caller to handle the error too
        throw error;
      }
    },

    // Create a pending demo payment and subscription
    createDemoCheckout: (customerId, packageId) => {
      const state = get();

      const customer = state.customers.find(
        (item) => item.id === customerId
      );

      const pkg = state.packages.find(
        (item) =>
          item.id === packageId &&
          item.active
      );

      if (!customer || !pkg) {
        return {
          success: false,
          message:
            "Select a valid customer and active package.",
        };
      }

      if (
        customer.status === "Suspended" ||
        !Number.isFinite(pkg.price) ||
        pkg.price <= 0 ||
        !Number.isFinite(pkg.durationHours) ||
        pkg.durationHours <= 0
      ) {
        return {
          success: false,
          message:
            "Customer or package is not eligible.",
        };
      }

      const paymentId =
        Math.max(
          0,
          ...state.payments.map((p) => p.id)
        ) + 1;

      const subscriptionId =
        Math.max(
          0,
          ...state.subscriptions.map((s) => s.id)
        ) + 1;

      const now = new Date().toISOString();

      const payment: Payment = {
        id: paymentId,
        customerId: customer.id,
        packageId: pkg.id,
        amount: pkg.price,
        phone: customer.phone,
        method: "M-Pesa",
        status: "Pending",
        reference: null,
        createdAt: now,
      };

      const subscription: Subscription = {
        id: subscriptionId,
        customerId: customer.id,
        packageId: pkg.id,
        paymentId,
        amount: pkg.price,
        durationHoursAtPurchase:
          pkg.durationHours,
        purchasedAt: now,
        startsAt: null,
        expiresAt: null,
        paymentStatus: "Pending",
      };

      // Update payments and subscriptions together
      set((current) => ({
        payments: [
          payment,
          ...current.payments,
        ],
        subscriptions: [
          subscription,
          ...current.subscriptions,
        ],
      }));

      return {
        success: true,
        paymentId,
      };
    },

    // Simulate payment confirmation
    confirmDemoPayment: (paymentId) => {
      const state = get();

      const payment = state.payments.find(
        (item) => item.id === paymentId
      );

      const subscription = state.subscriptions.find(
        (item) => item.paymentId === paymentId
      );

      if (
        !payment ||
        !subscription ||
        payment.status !== "Pending" ||
        subscription.paymentStatus !== "Pending"
      ) {
        return false;
      }

      const durationHours =
        subscription.durationHoursAtPurchase;

      if (
        !durationHours ||
        !Number.isFinite(durationHours) ||
        durationHours <= 0
      ) {
        return false;
      }

      const now = new Date();

      const startsAt = now.toISOString();

      const expiresAt = new Date(
        now.getTime() +
          durationHours * 60 * 60 * 1000
      ).toISOString();

      // Update the linked payment and subscription
      set((current) => ({
        payments: current.payments.map((item) =>
          item.id === paymentId
            ? {
                ...item,
                status: "Success",
                reference: `DEMO-${paymentId}`,
              }
            : item
        ),

        subscriptions: current.subscriptions.map(
          (item) =>
            item.id === subscription.id
              ? {
                  ...item,
                  paymentStatus: "Paid",
                  startsAt,
                  expiresAt,
                }
              : item
        ),
      }));

      return true;
    },
  })
);
