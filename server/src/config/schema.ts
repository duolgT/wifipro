import { pool } from "./db.js";

// Additive initialization. Existing customer/admin records are never dropped or reseeded.
const statements = [
  `CREATE TABLE IF NOT EXISTS admin_users (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL, email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('Owner','Manager','Cashier','Support') NOT NULL DEFAULT 'Support',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS customers (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL, phone VARCHAR(20) NOT NULL UNIQUE,
    status ENUM('Active','Expired','Suspended') NOT NULL DEFAULT 'Expired',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS wifi_packages (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE, type ENUM('Time','Data','Subscription') NOT NULL,
    price DECIMAL(12,2) NOT NULL, duration_hours INT UNSIGNED NOT NULL,
    data_limit_gb DECIMAL(12,2) NULL,
    download_mbps DECIMAL(10,2) NOT NULL, upload_mbps DECIMAL(10,2) NOT NULL,
    device_limit INT UNSIGNED NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE
  ) ENGINE=InnoDB`,
  // Customer IDs are stored as BIGINT to remain compatible with existing INT/UNSIGNED installations.
  // The write paths lock the customer row and guard deletion of records with billing history.
  `CREATE TABLE IF NOT EXISTS wifi_payments (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    customer_id BIGINT UNSIGNED NOT NULL, package_id INT UNSIGNED NOT NULL,
    amount DECIMAL(12,2) NOT NULL, phone VARCHAR(20) NOT NULL,
    method ENUM('M-Pesa','Cash','Demo') NOT NULL, provider VARCHAR(24) NOT NULL DEFAULT 'manual',
    status ENUM('Pending','Success','Failed') NOT NULL DEFAULT 'Pending',
    reference VARCHAR(150) NULL UNIQUE, checkout_request_id VARCHAR(150) NULL UNIQUE,
    callback_token CHAR(64) NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    confirmed_at DATETIME(3) NULL,
    KEY(customer_id), FOREIGN KEY(package_id) REFERENCES wifi_packages(id)
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS wifi_subscriptions (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    customer_id BIGINT UNSIGNED NOT NULL, package_id INT UNSIGNED NOT NULL,
    payment_id INT UNSIGNED NULL UNIQUE, amount DECIMAL(12,2) NOT NULL,
    duration_hours INT UNSIGNED NOT NULL, purchased_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    starts_at DATETIME(3) NULL, expires_at DATETIME(3) NULL,
    payment_status ENUM('Pending','Paid','Failed') NOT NULL DEFAULT 'Pending',
    KEY(customer_id, expires_at), FOREIGN KEY(package_id) REFERENCES wifi_packages(id),
    FOREIGN KEY(payment_id) REFERENCES wifi_payments(id)
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS wifi_vouchers (
    id CHAR(36) NOT NULL PRIMARY KEY, code VARCHAR(64) NOT NULL UNIQUE,
    batch_id VARCHAR(64) NOT NULL, package_id INT UNSIGNED NOT NULL,
    duration_hours INT UNSIGNED NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), expires_at DATETIME(3) NOT NULL,
    redeemed_at DATETIME(3) NULL, redeemed_by BIGINT UNSIGNED NULL,
    subscription_id INT UNSIGNED NULL UNIQUE,
    FOREIGN KEY(package_id) REFERENCES wifi_packages(id),
    FOREIGN KEY(subscription_id) REFERENCES wifi_subscriptions(id)
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS wifi_routers (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL, model VARCHAR(120) NOT NULL,
    ip_address VARCHAR(45) NOT NULL UNIQUE, location VARCHAR(150) NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS wifi_settings (
    id TINYINT NOT NULL PRIMARY KEY, settings_json JSON NOT NULL
  ) ENGINE=InnoDB`,
];

export const defaultSettings = {
  business: {
    businessName: "WiFiPro Hotspot",
    contactPhone: "",
    contactEmail: "",
    currency: "KES",
    timezone: "Africa/Nairobi",
  },
  network: { defaultSessionMinutes: 60, maxDevicesPerCustomer: 2, idleTimeoutMinutes: 15 },
  notifications: { paymentAlerts: true, routerOfflineAlerts: true, expiryAlerts: false },
};

export async function initializeSchema() {
  for (const sql of statements) await pool.query(sql);
  await pool.execute("INSERT IGNORE INTO wifi_settings (id, settings_json) VALUES (1, ?)", [
    JSON.stringify(defaultSettings),
  ]);
}
