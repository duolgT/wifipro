
import { Router } from "express";

import {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} from "../controllers/customerController.js";

import {
  requireAuth,
  requireRole,
} from "../middleware/authMiddleware.js";

const router = Router();

// All customer endpoints require login.
router.use(requireAuth);

// Read customer records
router.get(
  "/",
  requireRole("Owner", "Manager", "Cashier", "Support"),
  getCustomers
);

router.get(
  "/:id",
  requireRole("Owner", "Manager", "Cashier", "Support"),
  getCustomerById
);

// Create customers
router.post(
  "/",
  requireRole("Owner", "Manager", "Cashier"),
  createCustomer
);

// Edit and suspend customers
router.patch(
  "/:id",
  requireRole("Owner", "Manager"),
  updateCustomer
);

// Development-only deletion, restricted to Owner
router.delete(
  "/:id",
  requireRole("Owner"),
  deleteCustomer
);

export default router;
