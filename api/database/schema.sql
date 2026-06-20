-- ====================================================
-- PRIME LAYER STORE — MySQL Schema
-- Run with: mysql -u root -p < api/database/schema.sql
-- ====================================================

CREATE DATABASE IF NOT EXISTS prime_layer_store
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE prime_layer_store;

-- ---------------------------------------------------
-- ADMIN (separate from customers, for the admin panel)
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS admin (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  email VARCHAR(150),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------
-- USERS (customers — optional accounts; guest checkout allowed)
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) UNIQUE,
  phone VARCHAR(30),
  password_hash VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------
-- PRODUCTS
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NOT NULL UNIQUE,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  discount_price DECIMAL(10,2) DEFAULT NULL,
  stock INT NOT NULL DEFAULT 0,
  category VARCHAR(80) NOT NULL, -- men | women | new-arrivals (extensible)
  sizes VARCHAR(255) DEFAULT NULL, -- comma separated e.g. "S,M,L,XL"
  images TEXT, -- JSON array of image paths/URLs
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_visible ON products(is_visible);

-- ---------------------------------------------------
-- REVIEWS
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  name VARCHAR(120) NOT NULL,
  rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  is_approved TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- ---------------------------------------------------
-- ORDERS
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_name VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  address TEXT NOT NULL,
  city VARCHAR(100),
  notes TEXT,
  items JSON NOT NULL, -- [{product_id, name, size, qty, price}]
  subtotal DECIMAL(10,2) NOT NULL,
  status ENUM('pending','confirmed','shipped','delivered','cancelled') DEFAULT 'pending',
  payment_method ENUM('cod','whatsapp') DEFAULT 'cod',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------
-- SEED ADMIN (default: admin / ChangeMe123! — CHANGE IMMEDIATELY)
-- password_hash below corresponds to "ChangeMe123!" — regenerate via
-- `npm run seed`, do not rely on this in production.
-- ---------------------------------------------------
