import mysql from "mysql2/promise";
import "dotenv/config";

const requiredVariables = ["DB_HOST", "DB_USER", "DB_PASSWORD", "DB_NAME"] as const;

for (const variable of requiredVariables) {
  if (!process.env[variable]) {
    throw new Error(`Missing required environment variable: ${variable}`);
  }
}

const dbPort = Number(process.env.DB_PORT ?? 3306);

if (!Number.isInteger(dbPort) || dbPort < 1 || dbPort > 65535) {
  throw new Error("Invalid DB_PORT");
}

export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: dbPort,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  timezone: "Z",
  decimalNumbers: true,

  waitForConnections: true,
  connectionLimit: 10,
  maxIdle: 10,
  idleTimeout: 60000,
  queueLimit: 0,
});

// UTC_TIMESTAMP and serialized JS Dates must refer to the same clock.
pool.on("connection", (connection) => {
  connection.query("SET time_zone = '+00:00'");
});

export async function testDatabaseConnection() {
  const connection = await pool.getConnection();

  try {
    await connection.query("SELECT 1");
    console.log("MySQL connection successful");
  } finally {
    connection.release();
  }
}
