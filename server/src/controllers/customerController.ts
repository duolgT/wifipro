import type { Request, Response } from "express";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import { pool } from "../config/db.js";
import { tx, row, exec, fail } from "../services/operations.js";

type CustomerStatus = "Active" | "Expired" | "Suspended";

interface CustomerRow extends RowDataPacket {
  id: number;
  full_name: string;
  phone: string;
  status: CustomerStatus;
  created_at: Date;
  updated_at: Date;
}

const validStatuses: CustomerStatus[] = ["Active", "Expired", "Suspended"];

function isStatus(value: unknown): value is CustomerStatus {
  return typeof value === "string" && validStatuses.includes(value as CustomerStatus);
}

function isPhone(value: unknown): value is string {
  return typeof value === "string" && /^0[17]\d{8}$/.test(value);
}

function parseId(value: unknown): number | null {
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    return null;
  }

  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

function isDuplicatePhone(error: unknown): boolean {
  return (
    typeof error === "object" && error !== null && "code" in error && error.code === "ER_DUP_ENTRY"
  );
}

// GET /api/customers
export async function getCustomers(_req: Request, res: Response) {
  try {
    const [rows] = await pool.execute<CustomerRow[]>(`SELECT * FROM customers ORDER BY id DESC`);

    res.json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error("Get customers failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch customers",
    });
  }
}

// GET /api/customers/:id
export async function getCustomerById(req: Request, res: Response) {
  const id = parseId(req.params.id);

  if (id === null) {
    res.status(400).json({
      success: false,
      message: "Invalid customer ID",
    });
    return;
  }

  try {
    const [rows] = await pool.execute<CustomerRow[]>("SELECT * FROM customers WHERE id = ?", [id]);

    if (rows.length === 0) {
      res.status(404).json({
        success: false,
        message: "Customer not found",
      });
      return;
    }

    res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error("Get customer failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch customer",
    });
  }
}

// POST /api/customers
export async function createCustomer(req: Request, res: Response) {
  const { full_name, phone } = req.body ?? {};

  if (
    typeof full_name !== "string" ||
    !full_name.trim() ||
    full_name.trim().length > 150 ||
    !isPhone(phone)
  ) {
    res.status(400).json({
      success: false,
      message: "Enter a valid name and Kenyan mobile number",
    });
    return;
  }

  try {
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO customers
       (full_name, phone, status)
       VALUES (?, ?, 'Expired')`,
      [full_name.trim(), phone],
    );

    const [rows] = await pool.execute<CustomerRow[]>("SELECT * FROM customers WHERE id = ?", [
      result.insertId,
    ]);

    res.status(201).json({
      success: true,
      message: "Customer created",
      data: rows[0],
    });
  } catch (error) {
    if (isDuplicatePhone(error)) {
      res.status(409).json({
        success: false,
        message: "Phone number already exists",
      });
      return;
    }

    console.error("Create customer failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create customer",
    });
  }
}

// PATCH /api/customers/:id
export async function updateCustomer(req: Request, res: Response) {
  const id = parseId(req.params.id);

  if (id === null) {
    res.status(400).json({
      success: false,
      message: "Invalid customer ID",
    });
    return;
  }

  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    res.status(400).json({
      success: false,
      message: "Invalid request body",
    });
    return;
  }

  const keys = Object.keys(body);
  const allowed = ["full_name", "phone", "status"];

  if (keys.length === 0 || keys.some((key) => !allowed.includes(key))) {
    res.status(400).json({
      success: false,
      message: "Invalid update fields",
    });
    return;
  }

  const { full_name, phone, status } = body;

  if (
    (full_name !== undefined &&
      (typeof full_name !== "string" || !full_name.trim() || full_name.trim().length > 150)) ||
    (phone !== undefined && !isPhone(phone)) ||
    (status !== undefined && !isStatus(status))
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid customer information",
    });
    return;
  }

  const updates: string[] = [];
  const values: Array<string | number> = [];

  if (full_name !== undefined) {
    updates.push("full_name = ?");
    values.push(full_name.trim());
  }

  if (phone !== undefined) {
    updates.push("phone = ?");
    values.push(phone);
  }

  if (status !== undefined) {
    updates.push("status = ?");
    values.push(status);
  }

  try {
    values.push(id);

    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE customers
       SET ${updates.join(", ")}
       WHERE id = ?`,
      values,
    );

    if (result.affectedRows === 0) {
      res.status(404).json({
        success: false,
        message: "Customer not found",
      });
      return;
    }

    const [rows] = await pool.execute<CustomerRow[]>("SELECT * FROM customers WHERE id = ?", [id]);

    res.json({
      success: true,
      message: "Customer updated",
      data: rows[0],
    });
  } catch (error) {
    if (isDuplicatePhone(error)) {
      res.status(409).json({
        success: false,
        message: "Phone number already exists",
      });
      return;
    }

    console.error("Update customer failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update customer",
    });
  }
}

// DELETE /api/customers/:id
// Only available in local development.
export async function deleteCustomer(req: Request, res: Response) {
  if (process.env.NODE_ENV !== "development") {
    res.status(403).json({
      success: false,
      message: "Deletion is disabled",
    });
    return;
  }

  const id = parseId(req.params.id);

  if (id === null) {
    res.status(400).json({
      success: false,
      message: "Invalid customer ID",
    });
    return;
  }

  try {
    const result = await tx(async (c) => {
      await row(c, "SELECT id FROM customers WHERE id=? FOR UPDATE", [id]);
      if (await row(c, "SELECT id FROM wifi_subscriptions WHERE customer_id=? LIMIT 1", [id]))
        return fail(409, "Customer has billing history; suspend instead");
      return exec(c, "DELETE FROM customers WHERE id=?", [id]);
    });

    if (result.affectedRows === 0) {
      res.status(404).json({
        success: false,
        message: "Customer not found",
      });
      return;
    }

    res.json({
      success: true,
      message: "Customer deleted",
    });
  } catch (error) {
    if (error && typeof error === "object" && "status" in error && error.status === 409) {
      res
        .status(409)
        .json({ success: false, message: "Customer has billing history; suspend instead" });
      return;
    }
    console.error("Delete customer failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete customer",
    });
  }
}
