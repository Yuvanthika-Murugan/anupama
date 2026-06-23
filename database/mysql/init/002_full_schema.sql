-- Full Anupama Finance schema for MySQL 8.4 / phpMyAdmin
-- Run after 001_create_anupama_admin.sql

USE anupama_finance;

-- ----------------------------------------------------------------
-- customers
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customers (
  id            CHAR(36)       NOT NULL DEFAULT (UUID()),
  customer_code VARCHAR(20)    NOT NULL,
  full_name     VARCHAR(200)   NOT NULL,
  father_husband_name VARCHAR(200) NULL,
  mobile        VARCHAR(15)    NOT NULL,
  alt_mobile    VARCHAR(15)    NULL,
  aadhaar       VARCHAR(12)    NULL,
  pan           VARCHAR(10)    NULL,
  gender        ENUM('Male','Female','Other') NULL,
  date_of_birth DATE           NULL,
  address       TEXT           NULL,
  city          VARCHAR(100)   NULL,
  district      VARCHAR(100)   NULL,
  state         VARCHAR(100)   NULL,
  pincode       VARCHAR(10)    NULL,
  photo_url     MEDIUMTEXT     NULL COMMENT 'base64 or storage URL of customer photo',
  created_by    CHAR(36)       NULL,
  created_at    TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_customers_code   (customer_code),
  KEY idx_customers_mobile       (mobile),
  KEY idx_customers_name         (full_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------
-- loan_applications
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS loan_applications (
  id               CHAR(36)     NOT NULL DEFAULT (UUID()),
  application_no   VARCHAR(30)  NOT NULL,
  customer_id      CHAR(36)     NOT NULL,
  loan_amount      DECIMAL(12,2) NOT NULL DEFAULT 0,
  interest_rate    DECIMAL(5,2)  NOT NULL DEFAULT 12,
  processing_fee   DECIMAL(10,2) NOT NULL DEFAULT 0,
  appraiser_fee    DECIMAL(10,2) NOT NULL DEFAULT 0,
  loan_date        DATE          NOT NULL,
  tenure_months    INT           NOT NULL DEFAULT 12,
  maturity_date    DATE          NULL,
  emi_type         VARCHAR(20)   NULL COMMENT 'monthly / quarterly / bullet',
  total_gross_weight DECIMAL(10,3) NULL DEFAULT 0,
  total_net_weight   DECIMAL(10,3) NULL DEFAULT 0,
  outstanding      DECIMAL(12,2) NULL DEFAULT 0,
  status           ENUM('draft','pending','approved','active','due','overdue','closed','rejected','auction')
                   NOT NULL DEFAULT 'pending',
  loan_no          VARCHAR(30)   NULL,
  approved_at      DATETIME      NULL,
  approved_by      CHAR(36)      NULL,
  closed_at        DATETIME      NULL,
  created_by       CHAR(36)      NULL,
  created_at       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_app_no   (application_no),
  KEY idx_app_customer   (customer_id),
  KEY idx_app_status     (status),
  CONSTRAINT fk_app_customer FOREIGN KEY (customer_id) REFERENCES customers (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------
-- gold_items  (individual ornaments pledged per application)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS gold_items (
  id              CHAR(36)      NOT NULL DEFAULT (UUID()),
  application_id  CHAR(36)      NOT NULL,
  ornament_type   VARCHAR(100)  NOT NULL COMMENT 'Ring / Chain / Bangle / Coin …',
  description     TEXT          NULL,
  quantity        INT           NOT NULL DEFAULT 1,
  gross_weight    DECIMAL(10,3) NOT NULL DEFAULT 0,
  net_weight      DECIMAL(10,3) NOT NULL DEFAULT 0,
  purity          DECIMAL(5,2)  NULL COMMENT 'karats e.g. 22, 18',
  gold_rate       DECIMAL(10,2) NULL COMMENT 'rate per gram at pledge time',
  eligible_value  DECIMAL(12,2) NULL,
  photos          JSON          NULL COMMENT 'JSON array of base64 or storage URLs',
  created_at      TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_gold_application (application_id),
  CONSTRAINT fk_gold_app FOREIGN KEY (application_id) REFERENCES loan_applications (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------
-- collections  (repayments / EMI receipts)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS collections (
  id              CHAR(36)      NOT NULL DEFAULT (UUID()),
  loan_id         CHAR(36)      NOT NULL,
  receipt_no      VARCHAR(30)   NOT NULL,
  type            ENUM('interest','principal','closure','penalty') NOT NULL DEFAULT 'interest',
  amount          DECIMAL(12,2) NOT NULL,
  collection_date DATE          NOT NULL DEFAULT (CURDATE()),
  remarks         TEXT          NULL,
  collected_by    CHAR(36)      NULL,
  created_at      TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_receipt_no (receipt_no),
  KEY idx_coll_loan (loan_id),
  CONSTRAINT fk_coll_loan FOREIGN KEY (loan_id) REFERENCES loan_applications (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------
-- daybook_entries
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS daybook_entries (
  id          CHAR(36)      NOT NULL DEFAULT (UUID()),
  type        ENUM('income','expense') NOT NULL,
  category    VARCHAR(100)  NOT NULL,
  amount      DECIMAL(12,2) NOT NULL,
  description TEXT          NULL,
  entry_date  DATE          NOT NULL DEFAULT (CURDATE()),
  created_by  CHAR(36)      NULL,
  created_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_daybook_date (entry_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------
-- profiles  (mirror of Supabase auth users)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS profiles (
  id         CHAR(36)     NOT NULL,
  full_name  VARCHAR(200) NOT NULL,
  email      VARCHAR(200) NOT NULL,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_profiles_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------
-- user_roles
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_roles (
  id         CHAR(36)               NOT NULL DEFAULT (UUID()),
  user_id    CHAR(36)               NOT NULL,
  role       ENUM('admin','staff')  NOT NULL DEFAULT 'staff',
  created_at TIMESTAMP              NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_user_roles_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------
-- audit_logs
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
  id         CHAR(36)     NOT NULL DEFAULT (UUID()),
  action     VARCHAR(100) NOT NULL,
  entity     VARCHAR(100) NULL,
  entity_id  CHAR(36)     NULL,
  details    JSON         NULL,
  user_id    CHAR(36)     NULL,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_entity    (entity, entity_id),
  KEY idx_audit_user      (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
