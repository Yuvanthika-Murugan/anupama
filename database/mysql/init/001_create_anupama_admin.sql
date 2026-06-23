CREATE DATABASE IF NOT EXISTS anupama_finance
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE anupama_finance;

CREATE TABLE IF NOT EXISTS anupama_admin (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  role ENUM('admin', 'staff') NOT NULL DEFAULT 'admin',
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  last_login_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_anupama_admin_email (email),
  KEY idx_anupama_admin_role_status (role, status)
) ENGINE=InnoDB;

INSERT INTO anupama_admin (full_name, email, role, status)
VALUES ('Anupama Admin', 'admin@anupama.com', 'admin', 'active')
ON DUPLICATE KEY UPDATE
  full_name = VALUES(full_name),
  role = VALUES(role),
  status = VALUES(status);
