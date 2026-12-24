import "dotenv/config";

import bcrypt from "bcryptjs";
import type { ResultSetHeader } from "mysql2";
import { pool } from "../config/db.js";
import { initializeSchema } from "../config/schema.js";

async function main() {
  const name = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (
    !name ||
    name.length > 150 ||
    !email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > 255 ||
    !password ||
    password.length < 12 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw new Error(
      "Provide ADMIN_NAME, valid ADMIN_EMAIL and ADMIN_PASSWORD (12-72 UTF-8 bytes).",
    );
  }

  await initializeSchema();
  const passwordHash = await bcrypt.hash(password, 12);

  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO admin_users
      (full_name, email, password_hash, role)
     VALUES (?, ?, ?, 'Owner')`,
    [name, email, passwordHash],
  );

  console.log(`Owner account created successfully. ID: ${result.insertId}`);
}

try {
  await main();
} catch (error) {
  console.error("Admin setup failed:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
