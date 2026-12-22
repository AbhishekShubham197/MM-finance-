-- MM Finance Private Limited — MySQL Database Dump
-- Generated on: 2026-12-22 18:04:51
-- Source: backend/database/database.sqlite
-- Compatible with: MySQL 5.7+, MySQL 8.0+, MariaDB 10.3+, phpMyAdmin
-- Target database (MilesWeb): westmont1_mmacc

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET AUTOCOMMIT = 0;
START TRANSACTION;
SET time_zone = "+00:00";
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- --------------------------------------------------------
-- Table structure for table `account_transfers`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `account_transfers`;
CREATE TABLE `account_transfers` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `transfer_code` varchar(191) NOT NULL,
  `from_account_id` bigint(20) UNSIGNED NOT NULL,
  `to_account_id` bigint(20) UNSIGNED NOT NULL,
  `amount` decimal(15,2) NOT NULL,
  `transfer_date` date NOT NULL,
  `reference_number` varchar(255) NULL DEFAULT NULL,
  `notes` longtext NULL DEFAULT NULL,
  `created_by` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `account_transfers_transfer_code_unique` (`transfer_code`),
  CONSTRAINT `account_transfers_fk_1` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `account_transfers_fk_2` FOREIGN KEY (`to_account_id`) REFERENCES `accounts` (`id`) ON DELETE CASCADE,
  CONSTRAINT `account_transfers_fk_3` FOREIGN KEY (`from_account_id`) REFERENCES `accounts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table structure for table `accounts`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `accounts`;
CREATE TABLE `accounts` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `account_code` varchar(191) NOT NULL,
  `account_name` varchar(255) NOT NULL,
  `account_type` varchar(191) NOT NULL DEFAULT 'bank',
  `bank_name` varchar(255) NULL DEFAULT NULL,
  `account_number` varchar(255) NULL DEFAULT NULL,
  `ifsc_code` varchar(255) NULL DEFAULT NULL,
  `branch` varchar(255) NULL DEFAULT NULL,
  `opening_balance` decimal(15,2) NOT NULL DEFAULT 0,
  `current_balance` decimal(15,2) NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `notes` longtext NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `accounts_account_code_unique` (`account_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `accounts` (4 rows)
INSERT INTO `accounts` (`id`, `account_code`, `account_name`, `account_type`, `bank_name`, `account_number`, `ifsc_code`, `branch`, `opening_balance`, `current_balance`, `is_active`, `notes`, `created_at`, `updated_at`) VALUES
(1, 'ACC-001', 'Main Cashbox', 'cash', NULL, NULL, NULL, NULL, 250000, 250000, 1, 'Cash in hand at Head Office vault', '2026-12-21 16:27:21', '2026-12-21 16:27:21'),
(2, 'ACC-002', 'HDFC Current A/C', 'bank', 'HDFC Bank', '50200012345678', 'HDFC0001234', 'Connaught Place, New Delhi', 2500000, 2500000, 1, 'Primary business operational bank account', '2026-12-21 16:27:21', '2026-12-21 16:27:21'),
(3, 'ACC-003', 'ICICI Business A/C', 'bank', 'ICICI Bank', '001105009876', 'ICIC0000011', 'Bandra Kurla Complex, Mumbai', 1500000, 1500000, 1, 'Disbursements and Investor fund holding account', '2026-12-21 16:27:21', '2026-12-21 16:27:21'),
(4, 'ACC-004', 'Reserve & Liquidity Fund', 'reserve', 'State Bank of India', '33445566778', 'SBIN0000456', 'Main Branch', 1000000, 1000000, 1, 'Emergency and regulatory contingency reserve', '2026-12-21 16:27:21', '2026-12-21 16:27:21');

-- --------------------------------------------------------
-- Table structure for table `associates`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `associates`;
CREATE TABLE `associates` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `associate_code` varchar(191) NOT NULL,
  `full_name` varchar(255) NOT NULL,
  `phone` varchar(255) NULL DEFAULT NULL,
  `email` varchar(191) NULL DEFAULT NULL,
  `address` text NULL DEFAULT NULL,
  `joining_date` date NULL DEFAULT NULL,
  `commission_type` varchar(191) NOT NULL DEFAULT 'percentage_principal',
  `commission_rate` decimal(15,2) NOT NULL DEFAULT 0,
  `commission_payable` decimal(15,2) NOT NULL DEFAULT 0,
  `commission_paid` decimal(15,2) NOT NULL DEFAULT 0,
  `commission_outstanding` decimal(15,2) NOT NULL DEFAULT 0,
  `status` varchar(191) NOT NULL DEFAULT 'active',
  `notes` longtext NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `associates_associate_code_unique` (`associate_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `associates` (2 rows)
INSERT INTO `associates` (`id`, `associate_code`, `full_name`, `phone`, `email`, `address`, `joining_date`, `commission_type`, `commission_rate`, `commission_payable`, `commission_paid`, `commission_outstanding`, `status`, `notes`, `created_at`, `updated_at`) VALUES
(1, 'ASC-0001', 'Vikram Sharma', '+91 9876543210', 'vikram.sharma@loanfund.com', '42, Cyber Hub, Gurugram, Haryana', '2026-02-21', 'percentage_principal', 1.5, 45000, 30000, 15000, 'active', 'High-performing commercial loan associate', '2026-12-21 16:27:21', '2026-12-21 16:27:21'),
(2, 'ASC-0002', 'Meera Patel', '+91 9822012345', 'meera.patel@loanfund.com', '15, SG Highway, Ahmedabad, Gujarat', '2026-06-21', 'percentage_interest', 5, 28000, 20000, 8000, 'active', 'Specializes in small business & trade finance', '2026-12-21 16:27:21', '2026-12-21 16:27:21');

-- --------------------------------------------------------
-- Table structure for table `audit_logs`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `audit_logs`;
CREATE TABLE `audit_logs` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `user_name` varchar(255) NULL DEFAULT NULL,
  `action` varchar(255) NOT NULL,
  `module` varchar(255) NOT NULL,
  `record_id` varchar(255) NULL DEFAULT NULL,
  `description` longtext NULL DEFAULT NULL,
  `old_values` longtext NULL DEFAULT NULL,
  `new_values` longtext NULL DEFAULT NULL,
  `ip_address` varchar(255) NULL DEFAULT NULL,
  `user_agent` text NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `audit_logs_fk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `audit_logs` (3 rows)
INSERT INTO `audit_logs` (`id`, `user_id`, `user_name`, `action`, `module`, `record_id`, `description`, `old_values`, `new_values`, `ip_address`, `user_agent`, `created_at`, `updated_at`) VALUES
(1, 1, 'Alexander Vance (Super Admin)', 'system_init', 'system', NULL, 'System initialized with master chart of accounts, roles, and settings', NULL, NULL, '127.0.0.1', 'Seeder Script', '2026-12-21 16:27:22', '2026-12-21 16:27:22'),
(2, 1, 'Alexander Vance (Super Admin)', 'approve', 'loans_given', '1', 'Approved loan application LNG-0001 for customer Ramesh Gupta (₹5,00,000)', NULL, NULL, '127.0.0.1', 'Browser Chrome', '2026-12-21 16:27:22', '2026-12-21 16:27:22'),
(3, NULL, 'System', 'login', 'auth', '1', 'User admin@gmail.com logged in', NULL, NULL, '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36', '2026-12-21 16:29:20', '2026-12-21 16:29:20');

-- --------------------------------------------------------
-- Table structure for table `backup_records`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `backup_records`;
CREATE TABLE `backup_records` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `filename` varchar(255) NOT NULL,
  `file_path` varchar(255) NULL DEFAULT NULL,
  `type` varchar(255) NOT NULL DEFAULT 'backup',
  `file_size` bigint(20) NOT NULL DEFAULT 0,
  `status` varchar(255) NOT NULL DEFAULT 'completed',
  `records_count` bigint(20) NOT NULL DEFAULT 0,
  `notes` longtext NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table structure for table `cache`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `cache`;
CREATE TABLE `cache` (
  `key` varchar(191) NOT NULL,
  `value` longtext NOT NULL,
  `expiration` bigint(20) NOT NULL,
  PRIMARY KEY (`key`),
  KEY `cache_expiration_index` (`expiration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table structure for table `cache_locks`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `cache_locks`;
CREATE TABLE `cache_locks` (
  `key` varchar(191) NOT NULL,
  `owner` varchar(255) NOT NULL,
  `expiration` bigint(20) NOT NULL,
  PRIMARY KEY (`key`),
  KEY `cache_locks_expiration_index` (`expiration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table structure for table `client_deposit_transactions`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `client_deposit_transactions`;
CREATE TABLE `client_deposit_transactions` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `client_deposit_id` bigint(20) UNSIGNED NOT NULL,
  `client_id` bigint(20) UNSIGNED NOT NULL,
  `transaction_type` varchar(191) NOT NULL,
  `payment_date` date NOT NULL,
  `amount` decimal(15,2) NOT NULL,
  `principal_component` decimal(15,2) NOT NULL DEFAULT 0,
  `interest_component` decimal(15,2) NOT NULL DEFAULT 0,
  `payment_method` varchar(255) NOT NULL DEFAULT 'bank_transfer',
  `reference_number` varchar(255) NULL DEFAULT NULL,
  `notes` longtext NULL DEFAULT NULL,
  `recorded_by` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `client_deposit_transactions_fk_1` FOREIGN KEY (`recorded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `client_deposit_transactions_fk_2` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE,
  CONSTRAINT `client_deposit_transactions_fk_3` FOREIGN KEY (`client_deposit_id`) REFERENCES `client_deposits` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table structure for table `client_deposits`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `client_deposits`;
CREATE TABLE `client_deposits` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `deposit_code` varchar(191) NOT NULL,
  `client_id` bigint(20) UNSIGNED NOT NULL,
  `deposit_amount` decimal(15,2) NOT NULL,
  `interest_rate` decimal(15,2) NOT NULL,
  `interest_calculation_type` varchar(191) NOT NULL DEFAULT 'yearly',
  `deposit_start_date` date NOT NULL,
  `duration_value` int(11) NOT NULL,
  `duration_unit` varchar(191) NOT NULL DEFAULT 'months',
  `maturity_date` date NOT NULL,
  `interest_payout_type` varchar(191) NOT NULL DEFAULT 'at_maturity',
  `total_interest_amount` decimal(15,2) NOT NULL DEFAULT 0,
  `total_maturity_amount` decimal(15,2) NOT NULL DEFAULT 0,
  `interest_paid` decimal(15,2) NOT NULL DEFAULT 0,
  `principal_withdrawn` decimal(15,2) NOT NULL DEFAULT 0,
  `remaining_principal` decimal(15,2) NOT NULL DEFAULT 0,
  `status` varchar(191) NOT NULL DEFAULT 'active',
  `notes` longtext NULL DEFAULT NULL,
  `closed_at` datetime NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `client_deposits_deposit_code_unique` (`deposit_code`),
  CONSTRAINT `client_deposits_fk_1` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table structure for table `clients`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `clients`;
CREATE TABLE `clients` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `client_code` varchar(191) NOT NULL,
  `full_name` varchar(255) NOT NULL,
  `profile_photo` varchar(255) NULL DEFAULT NULL,
  `phone` varchar(191) NOT NULL,
  `alternate_phone` varchar(255) NULL DEFAULT NULL,
  `email` varchar(191) NULL DEFAULT NULL,
  `address` text NULL DEFAULT NULL,
  `city` varchar(255) NULL DEFAULT NULL,
  `state` varchar(255) NULL DEFAULT NULL,
  `pin_code` varchar(255) NULL DEFAULT NULL,
  `occupation` varchar(255) NULL DEFAULT NULL,
  `company_name` varchar(255) NULL DEFAULT NULL,
  `kyc_status` varchar(255) NOT NULL DEFAULT 'pending',
  `kyc_document_type` varchar(255) NULL DEFAULT NULL,
  `kyc_document_ref` varchar(255) NULL DEFAULT NULL,
  `assigned_associate_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `assigned_employee_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `registration_date` date NULL DEFAULT NULL,
  `status` varchar(255) NOT NULL DEFAULT 'active',
  `remarks` text NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  `id_proof` varchar(255) NULL DEFAULT NULL,
  `client_type` varchar(255) NOT NULL DEFAULT 'normal_interest',
  `son_of` varchar(255) NULL DEFAULT NULL,
  `daughter_of` varchar(255) NULL DEFAULT NULL,
  `wife_of` varchar(255) NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `clients_phone_unique` (`phone`),
  UNIQUE KEY `clients_client_code_unique` (`client_code`),
  CONSTRAINT `clients_fk_1` FOREIGN KEY (`assigned_employee_id`) REFERENCES `employees` (`id`) ON DELETE SET NULL,
  CONSTRAINT `clients_fk_2` FOREIGN KEY (`assigned_associate_id`) REFERENCES `associates` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `clients` (2 rows)
INSERT INTO `clients` (`id`, `client_code`, `full_name`, `profile_photo`, `phone`, `alternate_phone`, `email`, `address`, `city`, `state`, `pin_code`, `occupation`, `company_name`, `kyc_status`, `kyc_document_type`, `kyc_document_ref`, `assigned_associate_id`, `assigned_employee_id`, `registration_date`, `status`, `remarks`, `created_at`, `updated_at`, `id_proof`, `client_type`, `son_of`, `daughter_of`, `wife_of`) VALUES
(1, 'CLI-0001', 'Arun Singhania', NULL, '+91 9820011223', NULL, 'arun.singhania@apexcorp.in', 'Floor 14, Nariman Point', 'Mumbai', 'Maharashtra', '400021', 'Business Owner', 'Singhania Logistics Ltd', 'verified', 'PAN + GSTIN', 'ABCPS1234M / 27ABCPS1234M1Z5', 1, 1, '2026-03-21', 'active', 'Corporate client seeking working capital expansion facility', '2026-12-21 16:27:21', '2026-12-21 16:27:21', NULL, 'normal_interest', NULL, NULL, NULL),
(2, 'CLI-0002', 'Kavita Menon', NULL, '+91 9447012345', NULL, 'kavita.menon@gmail.com', 'Villa 9, Marine Drive', 'Kochi', 'Kerala', '682011', 'Architect & Contractor', 'Menon Designs', 'verified', 'Aadhaar + PAN', '9988-7766-5544 / BKM123490', 2, 3, '2026-07-21', 'active', 'Individual commercial borrowing client', '2026-12-21 16:27:21', '2026-12-21 16:27:21', NULL, 'normal_interest', NULL, NULL, NULL);

-- --------------------------------------------------------
-- Table structure for table `customers`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `customers`;
CREATE TABLE `customers` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `customer_code` varchar(191) NOT NULL,
  `full_name` varchar(255) NOT NULL,
  `phone` varchar(255) NULL DEFAULT NULL,
  `alternate_phone` varchar(255) NULL DEFAULT NULL,
  `email` varchar(191) NULL DEFAULT NULL,
  `address` text NULL DEFAULT NULL,
  `city` varchar(255) NULL DEFAULT NULL,
  `state` varchar(255) NULL DEFAULT NULL,
  `pin_code` varchar(255) NULL DEFAULT NULL,
  `kyc_status` varchar(191) NOT NULL DEFAULT 'pending',
  `kyc_document_type` varchar(255) NULL DEFAULT NULL,
  `kyc_document_ref` varchar(255) NULL DEFAULT NULL,
  `customer_category` varchar(191) NOT NULL DEFAULT 'individual',
  `assigned_associate_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `assigned_employee_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `status` varchar(191) NOT NULL DEFAULT 'active',
  `registration_date` date NULL DEFAULT NULL,
  `notes` longtext NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  `id_proof` varchar(255) NULL DEFAULT NULL,
  `profile_photo` varchar(255) NULL DEFAULT NULL,
  `son_of` varchar(255) NULL DEFAULT NULL,
  `daughter_of` varchar(255) NULL DEFAULT NULL,
  `nominee_name` varchar(255) NULL DEFAULT NULL,
  `nominee_phone` varchar(255) NULL DEFAULT NULL,
  `nominee_address` text NULL DEFAULT NULL,
  `nominee_relationship` varchar(255) NULL DEFAULT NULL,
  `wife_of` varchar(255) NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `customers_customer_code_unique` (`customer_code`),
  CONSTRAINT `customers_fk_1` FOREIGN KEY (`assigned_employee_id`) REFERENCES `employees` (`id`) ON DELETE SET NULL,
  CONSTRAINT `customers_fk_2` FOREIGN KEY (`assigned_associate_id`) REFERENCES `associates` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `customers` (3 rows)
INSERT INTO `customers` (`id`, `customer_code`, `full_name`, `phone`, `alternate_phone`, `email`, `address`, `city`, `state`, `pin_code`, `kyc_status`, `kyc_document_type`, `kyc_document_ref`, `customer_category`, `assigned_associate_id`, `assigned_employee_id`, `status`, `registration_date`, `notes`, `created_at`, `updated_at`, `id_proof`, `profile_photo`, `son_of`, `daughter_of`, `nominee_name`, `nominee_phone`, `nominee_address`, `nominee_relationship`, `wife_of`) VALUES
(1, 'CUST-0001', 'Ramesh Gupta', '+91 9819988776', NULL, 'ramesh.gupta@tradex.com', 'Shop 24, Chandni Chowk', 'Delhi', 'Delhi', '110006', 'verified', 'Aadhaar + GST', '3322-4455-6677', 'small_business', 1, 1, 'active', '2026-06-21', 'Wholesale textile merchant with excellent track record', '2026-12-21 16:27:21', '2026-12-21 16:27:21', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(2, 'CUST-0002', 'Pooja Bhattacharya', '+91 9831122334', NULL, 'pooja.b@technosys.co', 'Flat 4A, Park Street', 'Kolkata', 'West Bengal', '700016', 'verified', 'PAN Card', 'BHPK998822', 'enterprise', 2, 3, 'active', '2026-08-21', 'IT consultancy firm needing inventory & server lease financing', '2026-12-21 16:27:21', '2026-12-21 16:27:21', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(3, 'CUST-0003', 'Deepak Malhotra', '+91 9872233445', NULL, 'deepak.malhotra@yahoo.com', '23, Model Town', 'Ludhiana', 'Punjab', '141002', 'verified', 'Aadhaar', '1122-3344-5566', 'individual', 1, 1, 'active', '2026-09-21', 'Automobile component supplier', '2026-12-21 16:27:21', '2026-12-21 16:27:21', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);

-- --------------------------------------------------------
-- Table structure for table `daily_deposit_transactions`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `daily_deposit_transactions`;
CREATE TABLE `daily_deposit_transactions` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `daily_deposit_id` bigint(20) UNSIGNED NOT NULL,
  `client_id` bigint(20) UNSIGNED NOT NULL,
  `transaction_type` varchar(255) NOT NULL DEFAULT 'daily_deposit',
  `payment_date` date NOT NULL,
  `amount` decimal(15,2) NOT NULL,
  `payment_method` varchar(255) NOT NULL DEFAULT 'cash',
  `reference_number` varchar(255) NULL DEFAULT NULL,
  `notes` longtext NULL DEFAULT NULL,
  `recorded_by` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `daily_deposit_transactions_fk_1` FOREIGN KEY (`recorded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `daily_deposit_transactions_fk_2` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE,
  CONSTRAINT `daily_deposit_transactions_fk_3` FOREIGN KEY (`daily_deposit_id`) REFERENCES `daily_deposits` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table structure for table `daily_deposits`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `daily_deposits`;
CREATE TABLE `daily_deposits` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `daily_deposit_code` varchar(191) NOT NULL,
  `client_id` bigint(20) UNSIGNED NOT NULL,
  `target_amount` decimal(15,2) NOT NULL,
  `total_accumulated` decimal(15,2) NOT NULL DEFAULT 0,
  `interest_rate` decimal(15,2) NOT NULL DEFAULT 0,
  `start_date` date NOT NULL,
  `target_reached_at` date NULL DEFAULT NULL,
  `interest_applied` tinyint(1) NOT NULL DEFAULT 0,
  `interest_amount` decimal(15,2) NOT NULL DEFAULT 0,
  `final_amount` decimal(15,2) NOT NULL DEFAULT 0,
  `status` varchar(255) NOT NULL DEFAULT 'active',
  `notes` longtext NULL DEFAULT NULL,
  `closed_at` datetime NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `daily_deposits_daily_deposit_code_unique` (`daily_deposit_code`),
  CONSTRAINT `daily_deposits_fk_1` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table structure for table `employees`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `employees`;
CREATE TABLE `employees` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `employee_code` varchar(191) NOT NULL,
  `full_name` varchar(255) NOT NULL,
  `phone` varchar(255) NULL DEFAULT NULL,
  `email` varchar(191) NULL DEFAULT NULL,
  `address` text NULL DEFAULT NULL,
  `designation` varchar(255) NULL DEFAULT NULL,
  `department` varchar(255) NULL DEFAULT NULL,
  `joining_date` date NULL DEFAULT NULL,
  `salary` decimal(15,2) NOT NULL DEFAULT 0,
  `payment_frequency` varchar(191) NOT NULL DEFAULT 'monthly',
  `assigned_branch` varchar(255) NULL DEFAULT NULL,
  `status` varchar(191) NOT NULL DEFAULT 'active',
  `notes` longtext NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `employees_employee_code_unique` (`employee_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `employees` (3 rows)
INSERT INTO `employees` (`id`, `employee_code`, `full_name`, `phone`, `email`, `address`, `designation`, `department`, `joining_date`, `salary`, `payment_frequency`, `assigned_branch`, `status`, `notes`, `created_at`, `updated_at`) VALUES
(1, 'EMP-0001', 'Rajesh Verma', '+91 9811122334', 'rajesh.verma@loanfund.com', 'B-12, Sector 62, Noida, UP', 'Senior Credit & Risk Manager', 'Credit Underwriting', '2025-06-21', 85000, 'monthly', 'Noida HQ', 'active', 'Head of loan approvals and risk assessments', '2026-12-21 16:27:21', '2026-12-21 16:27:21'),
(2, 'EMP-0002', 'Sunita Rao', '+91 9845098765', 'sunita.rao@loanfund.com', '78, Indiranagar, Bengaluru, Karnataka', 'Senior Accountant & Auditor', 'Finance & Accounts', '2025-10-21', 70000, 'monthly', 'Bengaluru Branch', 'active', 'Manages cashbooks, daily ledgers, and profit reporting', '2026-12-21 16:27:21', '2026-12-21 16:27:21'),
(3, 'EMP-0003', 'Amit Kumar', '+91 9711099887', 'amit.kumar@loanfund.com', 'Plot 55, Salt Lake, Kolkata, WB', 'Loan Operations Officer', 'Operations', '2026-04-21', 45000, 'monthly', 'East Region', 'active', 'Customer KYC verification and installment recovery officer', '2026-12-21 16:27:21', '2026-12-21 16:27:21');

-- --------------------------------------------------------
-- Table structure for table `entity_photos`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `entity_photos`;
CREATE TABLE `entity_photos` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `entity_type` varchar(191) NOT NULL,
  `entity_id` bigint(20) UNSIGNED NOT NULL,
  `file_path` varchar(255) NOT NULL,
  `original_name` varchar(255) NULL DEFAULT NULL,
  `mime_type` varchar(255) NULL DEFAULT NULL,
  `file_size` bigint(20) NOT NULL DEFAULT 0,
  `is_profile` tinyint(1) NOT NULL DEFAULT 0,
  `caption` varchar(255) NULL DEFAULT NULL,
  `uploaded_by` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `entity_photos_entity_type_entity_id_index` (`entity_type`, `entity_id`),
  CONSTRAINT `entity_photos_fk_1` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table structure for table `expenses`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `expenses`;
CREATE TABLE `expenses` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `expense_code` varchar(191) NOT NULL,
  `category` varchar(191) NOT NULL DEFAULT 'miscellaneous',
  `expense_date` date NOT NULL,
  `amount` decimal(15,2) NOT NULL,
  `account_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `payment_method` varchar(191) NOT NULL DEFAULT 'cash',
  `description` longtext NULL DEFAULT NULL,
  `receipt_attachment` varchar(255) NULL DEFAULT NULL,
  `employee_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `associate_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `created_by` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `approved_by` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `status` varchar(191) NOT NULL DEFAULT 'paid',
  `reversal_reason` text NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `expenses_expense_code_unique` (`expense_code`),
  CONSTRAINT `expenses_fk_1` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `expenses_fk_2` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `expenses_fk_3` FOREIGN KEY (`associate_id`) REFERENCES `associates` (`id`) ON DELETE SET NULL,
  CONSTRAINT `expenses_fk_4` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE SET NULL,
  CONSTRAINT `expenses_fk_5` FOREIGN KEY (`account_id`) REFERENCES `accounts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `expenses` (6 rows)
INSERT INTO `expenses` (`id`, `expense_code`, `category`, `expense_date`, `amount`, `account_id`, `payment_method`, `description`, `receipt_attachment`, `employee_id`, `associate_id`, `created_by`, `approved_by`, `status`, `reversal_reason`, `created_at`, `updated_at`) VALUES
(1, 'EXP-0001', 'rent', '2026-11-01', 45000, 2, 'bank_transfer', 'Office Premises Rent - Head Office Delhi', NULL, NULL, NULL, 3, 1, 'paid', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22'),
(2, 'EXP-0002', 'utilities', '2026-12-01', 8500, 1, 'cash', 'Electricity & High Speed Fiber Internet Bill', NULL, NULL, NULL, 3, 1, 'paid', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22'),
(3, 'EXP-0003', 'salaries', '2026-11-30', 85000, 2, 'bank_transfer', 'Salary payment to Rajesh Verma (Risk Manager)', NULL, 1, NULL, 3, 1, 'paid', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22'),
(4, 'EXP-0004', 'salaries', '2026-11-30', 70000, 2, 'bank_transfer', 'Salary payment to Sunita Rao (Senior Accountant)', NULL, 2, NULL, 3, 1, 'paid', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22'),
(5, 'EXP-0005', 'commissions', '2026-12-06', 15000, 2, 'bank_transfer', 'Commission payout to Vikram Sharma for customer loan disbursements', NULL, NULL, 1, 3, 1, 'paid', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22'),
(6, 'EXP-0006', 'legal_professional', '2026-12-11', 12000, 3, 'bank_transfer', 'Legal retainership and loan agreement documentation review', NULL, NULL, NULL, 3, 1, 'paid', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22');

-- --------------------------------------------------------
-- Table structure for table `failed_jobs`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `failed_jobs`;
CREATE TABLE `failed_jobs` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid` varchar(191) NOT NULL,
  `connection` text NOT NULL,
  `queue` text NOT NULL,
  `payload` longtext NOT NULL,
  `exception` longtext NOT NULL,
  `failed_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `failed_jobs_uuid_unique` (`uuid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table structure for table `funds`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `funds`;
CREATE TABLE `funds` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `fund_code` varchar(191) NOT NULL,
  `fund_name` varchar(255) NOT NULL,
  `category` varchar(191) NOT NULL DEFAULT 'own_capital',
  `provider_name` varchar(255) NULL DEFAULT NULL,
  `principal_amount` decimal(15,2) NOT NULL DEFAULT 0,
  `interest_rate` decimal(15,2) NOT NULL DEFAULT 0,
  `interest_rate_type` varchar(191) NOT NULL DEFAULT 'yearly',
  `interest_calculation_method` varchar(191) NOT NULL DEFAULT 'flat',
  `start_date` date NULL DEFAULT NULL,
  `maturity_date` date NULL DEFAULT NULL,
  `repayment_frequency` varchar(191) NOT NULL DEFAULT 'monthly',
  `total_interest_payable` decimal(15,2) NOT NULL DEFAULT 0,
  `total_amount_payable` decimal(15,2) NOT NULL DEFAULT 0,
  `amount_repaid` decimal(15,2) NOT NULL DEFAULT 0,
  `outstanding_amount` decimal(15,2) NOT NULL DEFAULT 0,
  `account_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `status` varchar(191) NOT NULL DEFAULT 'active',
  `notes` longtext NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `funds_fund_code_unique` (`fund_code`),
  CONSTRAINT `funds_fk_1` FOREIGN KEY (`account_id`) REFERENCES `accounts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `funds` (8 rows)
INSERT INTO `funds` (`id`, `fund_code`, `fund_name`, `category`, `provider_name`, `principal_amount`, `interest_rate`, `interest_rate_type`, `interest_calculation_method`, `start_date`, `maturity_date`, `repayment_frequency`, `total_interest_payable`, `total_amount_payable`, `amount_repaid`, `outstanding_amount`, `account_id`, `status`, `notes`, `created_at`, `updated_at`) VALUES
(1, 'FND-0001', 'Promoters Own Equity Capital', 'own_capital', 'Business Founders & Partners', 5000000, 0, 'yearly', 'flat', '2024-12-21', NULL, 'monthly', 0, 5000000, 0, 5000000, 2, 'active', 'Permanent seed and equity capital introduced by owners', '2026-12-21 16:27:22', '2026-12-21 16:27:22'),
(2, 'FND-0002', 'NBFC Institutional Credit Line', 'borrowed_funds', 'Tata Capital Financial Services', 3000000, 11.5, 'yearly', 'reducing_balance', '2025-12-21', '2028-12-21', 'monthly', 580000, 3580000, 1000000, 2580000, 3, 'active', 'Institutional loan facility at 11.5% reducing balance p.a.', '2026-12-21 16:27:22', '2026-12-21 16:27:22'),
(3, 'FND-0003', 'Angel Investor Syndicate Tranche A', 'investor_borrowed', 'Horizon Angel Network', 2000000, 1.25, 'monthly', 'simple', '2026-06-21', '2027-06-21', 'monthly', 300000, 2300000, 150000, 2150000, 2, 'active', 'Private high net worth debt syndication at 1.25% monthly', '2026-12-21 16:27:22', '2026-12-21 16:27:22'),
(4, 'FND-0004', 'Active Customer Lending Book', 'lent_to_customers', 'Portfolio Book Value', 3200000, 18, 'yearly', 'reducing_balance', '2026-04-21', NULL, 'monthly', 450000, 3650000, 950000, 2700000, 2, 'active', 'Currently deployed customer loans receivables pool', '2026-12-21 16:27:22', '2026-12-21 16:27:22'),
(5, 'FND-0005', 'Immediate Lending Liquidity Pool', 'available_for_lending', 'Internal Liquid Float', 2250000, 0, 'yearly', 'flat', '2026-12-21', NULL, 'monthly', 0, 2250000, 0, 2250000, 2, 'active', 'Liquid funds earmarked for upcoming approved loans', '2026-12-21 16:27:22', '2026-12-21 16:27:22'),
(6, 'FND-0006', 'Q4 Statutory Tax & Interest Reserves', 'reserved_future', 'Escrow Ring-Fenced Account', 750000, 0, 'yearly', 'flat', '2026-10-21', NULL, 'monthly', 0, 750000, 0, 750000, 4, 'active', 'Reserved for upcoming debt coupon payments and salaries', '2026-12-21 16:27:22', '2026-12-21 16:27:22'),
(7, 'FND-0007', 'Commercial Bank Floats', 'bank_funds', 'HDFC & ICICI Banks', 4000000, 3.5, 'yearly', 'simple', '2026-11-21', NULL, 'monthly', 140000, 4140000, 0, 4000000, 2, 'active', 'Overnight sweep and operational current balances', '2026-12-21 16:27:22', '2026-12-21 16:27:22'),
(8, 'FND-0008', 'Petty Cash & Teller Drawers', 'cash_in_hand', 'Cashiers Office', 250000, 0, 'yearly', 'flat', '2026-11-21', NULL, 'monthly', 0, 250000, 0, 250000, 1, 'active', 'Physical currency on site for cash repayments & petty disbursements', '2026-12-21 16:27:22', '2026-12-21 16:27:22');

-- --------------------------------------------------------
-- Table structure for table `job_batches`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `job_batches`;
CREATE TABLE `job_batches` (
  `id` varchar(191) NOT NULL,
  `name` varchar(255) NOT NULL,
  `total_jobs` int(11) NOT NULL,
  `pending_jobs` int(11) NOT NULL,
  `failed_jobs` int(11) NOT NULL,
  `failed_job_ids` text NOT NULL,
  `options` text NULL DEFAULT NULL,
  `cancelled_at` bigint(20) NULL DEFAULT NULL,
  `created_at` bigint(20) NOT NULL,
  `finished_at` bigint(20) NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table structure for table `jobs`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `jobs`;
CREATE TABLE `jobs` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `queue` varchar(191) NOT NULL,
  `payload` longtext NOT NULL,
  `attempts` int(11) NOT NULL,
  `reserved_at` bigint(20) NULL DEFAULT NULL,
  `available_at` bigint(20) NOT NULL,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `jobs_queue_index` (`queue`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table structure for table `loan_installments`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `loan_installments`;
CREATE TABLE `loan_installments` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `loan_given_id` bigint(20) UNSIGNED NOT NULL,
  `installment_number` int(11) NOT NULL,
  `due_date` date NOT NULL,
  `principal_due` decimal(15,2) NOT NULL DEFAULT 0,
  `interest_due` decimal(15,2) NOT NULL DEFAULT 0,
  `total_due` decimal(15,2) NOT NULL DEFAULT 0,
  `principal_paid` decimal(15,2) NOT NULL DEFAULT 0,
  `interest_paid` decimal(15,2) NOT NULL DEFAULT 0,
  `total_paid` decimal(15,2) NOT NULL DEFAULT 0,
  `status` varchar(191) NOT NULL DEFAULT 'pending',
  `paid_date` date NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  `fine_amount` decimal(15,2) NOT NULL DEFAULT 0,
  `fine_paid` decimal(15,2) NOT NULL DEFAULT 0,
  `overdue_days` int(11) NOT NULL DEFAULT 0,
  `last_fine_calculated_at` date NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `loan_installments_fk_1` FOREIGN KEY (`loan_given_id`) REFERENCES `loans_given` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `loan_installments` (21 rows)
INSERT INTO `loan_installments` (`id`, `loan_given_id`, `installment_number`, `due_date`, `principal_due`, `interest_due`, `total_due`, `principal_paid`, `interest_paid`, `total_paid`, `status`, `paid_date`, `created_at`, `updated_at`, `fine_amount`, `fine_paid`, `overdue_days`, `last_fine_calculated_at`) VALUES
(1, 1, 1, '2026-09-21', 38340, 7500, 45840, 38340, 7500, 45840, 'paid', '2026-09-21', '2026-12-21 16:27:22', '2026-12-21 16:27:22', 0, 0, 0, NULL),
(2, 1, 2, '2026-10-21', 38915.1, 6924.9, 45840, 38915.1, 6924.9, 45840, 'paid', '2026-10-21', '2026-12-21 16:27:22', '2026-12-21 16:27:22', 0, 0, 0, NULL),
(3, 1, 3, '2026-11-21', 39498.83, 6341.17, 45840, 0, 0, 0, 'overdue', NULL, '2026-12-21 16:27:22', '2026-12-21 16:29:21', 0, 0, 30, '2026-12-21'),
(4, 1, 4, '2026-12-21', 40091.31, 5748.69, 45840, 0, 0, 0, 'pending', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', 0, 0, 0, NULL),
(5, 1, 5, '2027-01-21', 40692.68, 5147.32, 45840, 0, 0, 0, 'pending', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', 0, 0, 0, NULL),
(6, 1, 6, '2027-02-21', 41303.07, 4536.93, 45840, 0, 0, 0, 'pending', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', 0, 0, 0, NULL),
(7, 1, 7, '2027-03-21', 41922.61, 3917.39, 45840, 0, 0, 0, 'pending', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', 0, 0, 0, NULL),
(8, 1, 8, '2027-04-21', 42551.45, 3288.55, 45840, 0, 0, 0, 'pending', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', 0, 0, 0, NULL),
(9, 1, 9, '2027-05-21', 43189.73, 2650.27, 45840, 0, 0, 0, 'pending', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', 0, 0, 0, NULL),
(10, 1, 10, '2027-06-21', 43837.57, 2002.43, 45840, 0, 0, 0, 'pending', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', 0, 0, 0, NULL),
(11, 1, 11, '2027-07-21', 44495.14, 1344.86, 45840, 0, 0, 0, 'pending', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', 0, 0, 0, NULL),
(12, 1, 12, '2027-08-21', 45162.51, 677.44, 45839.95, 0, 0, 0, 'pending', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', 0, 0, 0, NULL),
(13, 2, 1, '2026-11-21', 50000, 6000, 56000, 50000, 6000, 56000, 'paid', '2026-11-21', '2026-12-21 16:27:22', '2026-12-21 16:27:22', 0, 0, 0, NULL),
(14, 2, 2, '2026-12-21', 50000, 6000, 56000, 0, 0, 0, 'pending', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', 0, 0, 0, NULL),
(15, 2, 3, '2027-01-21', 50000, 6000, 56000, 0, 0, 0, 'pending', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', 0, 0, 0, NULL),
(16, 2, 4, '2027-02-21', 50000, 6000, 56000, 0, 0, 0, 'pending', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', 0, 0, 0, NULL),
(17, 2, 5, '2027-03-21', 50000, 6000, 56000, 0, 0, 0, 'pending', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', 0, 0, 0, NULL),
(18, 2, 6, '2027-04-21', 50000, 6000, 56000, 0, 0, 0, 'pending', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', 0, 0, 0, NULL),
(19, 3, 1, '2026-10-21', 50000, 2625, 52625, 0, 0, 0, 'paid', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', 0, 0, 0, NULL),
(20, 3, 2, '2026-11-21', 50000, 2625, 52625, 0, 0, 0, 'overdue', NULL, '2026-12-21 16:27:22', '2026-12-21 16:29:21', 0, 0, 30, '2026-12-21'),
(21, 3, 3, '2026-12-21', 50000, 2625, 52625, 0, 0, 0, 'pending', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', 0, 0, 0, NULL);

-- --------------------------------------------------------
-- Table structure for table `loan_repayments`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `loan_repayments`;
CREATE TABLE `loan_repayments` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `repayment_code` varchar(191) NOT NULL,
  `loan_given_id` bigint(20) UNSIGNED NOT NULL,
  `customer_id` bigint(20) UNSIGNED NOT NULL,
  `loan_installment_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `payment_date` date NOT NULL,
  `principal_amount` decimal(15,2) NOT NULL DEFAULT 0,
  `interest_amount` decimal(15,2) NOT NULL DEFAULT 0,
  `penalty_amount` decimal(15,2) NOT NULL DEFAULT 0,
  `total_amount` decimal(15,2) NOT NULL DEFAULT 0,
  `payment_method` varchar(191) NOT NULL DEFAULT 'cash',
  `account_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `reference_number` varchar(255) NULL DEFAULT NULL,
  `receipt_number` varchar(191) NOT NULL,
  `notes` longtext NULL DEFAULT NULL,
  `received_by` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `status` varchar(191) NOT NULL DEFAULT 'completed',
  `reversal_reason` text NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  `installment_number` int(11) NOT NULL DEFAULT 1,
  `remaining_balance` decimal(15,2) NOT NULL DEFAULT 0,
  `remarks` text NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `loan_repayments_receipt_number_unique` (`receipt_number`),
  UNIQUE KEY `loan_repayments_repayment_code_unique` (`repayment_code`),
  CONSTRAINT `loan_repayments_fk_1` FOREIGN KEY (`received_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `loan_repayments_fk_2` FOREIGN KEY (`account_id`) REFERENCES `accounts` (`id`) ON DELETE SET NULL,
  CONSTRAINT `loan_repayments_fk_3` FOREIGN KEY (`loan_installment_id`) REFERENCES `loan_installments` (`id`) ON DELETE SET NULL,
  CONSTRAINT `loan_repayments_fk_4` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE,
  CONSTRAINT `loan_repayments_fk_5` FOREIGN KEY (`loan_given_id`) REFERENCES `loans_given` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `loan_repayments` (3 rows)
INSERT INTO `loan_repayments` (`id`, `repayment_code`, `loan_given_id`, `customer_id`, `loan_installment_id`, `payment_date`, `principal_amount`, `interest_amount`, `penalty_amount`, `total_amount`, `payment_method`, `account_id`, `reference_number`, `receipt_number`, `notes`, `received_by`, `status`, `reversal_reason`, `created_at`, `updated_at`, `installment_number`, `remaining_balance`, `remarks`) VALUES
(1, 'REP-0001', 1, 1, 1, '2026-09-21', 38340, 7500, 0, 45840, 'bank_transfer', 2, 'UTR998877665544', 'RCP-202607-0001', 'Installment #1 paid on time via NEFT', 3, 'completed', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', 1, 0, NULL),
(2, 'REP-0002', 1, 1, 2, '2026-10-21', 38915.1, 6924.9, 0, 45840, 'upi', 2, 'UPI/62991044321', 'RCP-202608-0002', 'Installment #2 paid via Google Pay UPI', 3, 'completed', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', 1, 0, NULL),
(3, 'REP-0003', 2, 2, 13, '2026-11-21', 50000, 6000, 500, 56500, 'bank_transfer', 3, 'IMPS7766554433', 'RCP-202609-0003', 'Installment #1 paid with late penalty fee', 3, 'completed', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', 1, 0, NULL);

-- --------------------------------------------------------
-- Table structure for table `loan_taken_repayments`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `loan_taken_repayments`;
CREATE TABLE `loan_taken_repayments` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `loan_taken_id` bigint(20) UNSIGNED NOT NULL,
  `payment_date` date NOT NULL,
  `principal_paid` decimal(15,2) NOT NULL DEFAULT 0,
  `interest_paid` decimal(15,2) NOT NULL DEFAULT 0,
  `total_paid` decimal(15,2) NOT NULL DEFAULT 0,
  `payment_method` varchar(255) NOT NULL DEFAULT 'bank_transfer',
  `account_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `reference_number` varchar(255) NULL DEFAULT NULL,
  `notes` longtext NULL DEFAULT NULL,
  `recorded_by` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  `client_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `installment_number` int(11) NOT NULL DEFAULT 1,
  `remaining_balance` decimal(15,2) NOT NULL DEFAULT 0,
  `remarks` text NULL DEFAULT NULL,
  `payment_type` varchar(191) NOT NULL DEFAULT 'combined',
  PRIMARY KEY (`id`),
  CONSTRAINT `loan_taken_repayments_fk_1` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE SET NULL,
  CONSTRAINT `loan_taken_repayments_fk_2` FOREIGN KEY (`loan_taken_id`) REFERENCES `loans_taken` (`id`) ON DELETE CASCADE,
  CONSTRAINT `loan_taken_repayments_fk_3` FOREIGN KEY (`account_id`) REFERENCES `accounts` (`id`) ON DELETE SET NULL,
  CONSTRAINT `loan_taken_repayments_fk_4` FOREIGN KEY (`recorded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `loan_taken_repayments` (2 rows)
INSERT INTO `loan_taken_repayments` (`id`, `loan_taken_id`, `payment_date`, `principal_paid`, `interest_paid`, `total_paid`, `payment_method`, `account_id`, `reference_number`, `notes`, `recorded_by`, `created_at`, `updated_at`, `client_id`, `installment_number`, `remaining_balance`, `remarks`, `payment_type`) VALUES
(1, 1, '2026-10-21', 0, 10000, 10000, 'bank_transfer', 2, 'RTGS00112233', 'Monthly interest payment for month 4', 3, '2026-12-21 16:27:22', '2026-12-21 16:27:22', NULL, 1, 0, NULL, 'combined'),
(2, 1, '2026-11-21', 0, 10000, 10000, 'bank_transfer', 2, 'RTGS00112244', 'Monthly interest payment for month 5', 3, '2026-12-21 16:27:22', '2026-12-21 16:27:22', NULL, 1, 0, NULL, 'combined');

-- --------------------------------------------------------
-- Table structure for table `loans_given`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `loans_given`;
CREATE TABLE `loans_given` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `loan_code` varchar(191) NOT NULL,
  `customer_id` bigint(20) UNSIGNED NOT NULL,
  `loan_agreement_number` varchar(191) NOT NULL,
  `principal_amount` decimal(15,2) NOT NULL,
  `interest_rate` decimal(15,2) NOT NULL,
  `interest_frequency` varchar(255) NOT NULL DEFAULT 'monthly',
  `interest_calculation_method` varchar(255) NOT NULL DEFAULT 'flat',
  `start_date` date NOT NULL,
  `maturity_date` date NULL DEFAULT NULL,
  `repayment_frequency` varchar(255) NOT NULL DEFAULT 'monthly',
  `number_of_installments` int(11) NOT NULL DEFAULT 1,
  `installment_amount` decimal(15,2) NOT NULL DEFAULT 0,
  `processing_fee` decimal(15,2) NOT NULL DEFAULT 0,
  `other_charges` decimal(15,2) NOT NULL DEFAULT 0,
  `total_expected_interest` decimal(15,2) NOT NULL DEFAULT 0,
  `total_expected_repayment` decimal(15,2) NOT NULL DEFAULT 0,
  `amount_disbursed` decimal(15,2) NOT NULL DEFAULT 0,
  `amount_repaid` decimal(15,2) NOT NULL DEFAULT 0,
  `principal_outstanding` decimal(15,2) NOT NULL DEFAULT 0,
  `interest_outstanding` decimal(15,2) NOT NULL DEFAULT 0,
  `next_due_date` date NULL DEFAULT NULL,
  `account_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `status` varchar(255) NOT NULL DEFAULT 'draft',
  `created_by` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `approved_by` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `approved_at` datetime NULL DEFAULT NULL,
  `remarks` text NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  `duration_value` int(11) NULL DEFAULT NULL,
  `duration_unit` varchar(255) NOT NULL DEFAULT 'months',
  `interest_type` varchar(255) NOT NULL DEFAULT 'monthly',
  `payment_type` varchar(255) NOT NULL DEFAULT 'monthly',
  `total_interest` decimal(15,2) NOT NULL DEFAULT 0,
  `total_payable` decimal(15,2) NOT NULL DEFAULT 0,
  `remaining_amount` decimal(15,2) NOT NULL DEFAULT 0,
  `total_fine` decimal(15,2) NOT NULL DEFAULT 0,
  `total_fine_paid` decimal(15,2) NOT NULL DEFAULT 0,
  `first_due_date` date NULL DEFAULT NULL,
  `completion_date` date NULL DEFAULT NULL,
  `fine_enabled` tinyint(1) NOT NULL DEFAULT 1,
  `fine_frequency` varchar(255) NOT NULL DEFAULT 'daily',
  `fine_type` varchar(255) NOT NULL DEFAULT 'fixed',
  `fine_amount` decimal(15,2) NOT NULL DEFAULT 10,
  `fine_percentage` decimal(15,2) NOT NULL DEFAULT 1,
  `fine_grace_period_days` int(11) NOT NULL DEFAULT 0,
  `max_fine_limit` decimal(15,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `loans_given_loan_code_unique` (`loan_code`),
  UNIQUE KEY `loans_given_loan_agreement_number_unique` (`loan_agreement_number`),
  CONSTRAINT `loans_given_fk_1` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `loans_given_fk_2` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `loans_given_fk_3` FOREIGN KEY (`account_id`) REFERENCES `accounts` (`id`) ON DELETE SET NULL,
  CONSTRAINT `loans_given_fk_4` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `loans_given` (3 rows)
INSERT INTO `loans_given` (`id`, `loan_code`, `customer_id`, `loan_agreement_number`, `principal_amount`, `interest_rate`, `interest_frequency`, `interest_calculation_method`, `start_date`, `maturity_date`, `repayment_frequency`, `number_of_installments`, `installment_amount`, `processing_fee`, `other_charges`, `total_expected_interest`, `total_expected_repayment`, `amount_disbursed`, `amount_repaid`, `principal_outstanding`, `interest_outstanding`, `next_due_date`, `account_id`, `status`, `created_by`, `approved_by`, `approved_at`, `remarks`, `created_at`, `updated_at`, `duration_value`, `duration_unit`, `interest_type`, `payment_type`, `total_interest`, `total_payable`, `remaining_amount`, `total_fine`, `total_fine_paid`, `first_due_date`, `completion_date`, `fine_enabled`, `fine_frequency`, `fine_type`, `fine_amount`, `fine_percentage`, `fine_grace_period_days`, `max_fine_limit`) VALUES
(1, 'LNG-0001', 1, 'AGR-2026-0001', 500000, 1.5, 'monthly', 'reducing_balance', '2026-08-21', '2027-08-21', 'monthly', 12, 45840, 10000, 2500, 50079.95, 550079.95, 500000, 91680, 422744.9, 35655.05, '2026-11-21', 2, 'overdue', 2, 1, '2026-08-21 16:27:22', 'Textile working capital loan with post-dated cheques guarantee', '2026-12-21 16:27:22', '2026-12-21 16:29:21', NULL, 'months', 'monthly', 'monthly', 0, 0, 458399.95, 0, 0, NULL, NULL, 1, 'daily', 'fixed', 10, 1, 0, 0),
(2, 'LNG-0002', 2, 'AGR-2026-0002', 300000, 2, 'monthly', 'flat', '2026-10-21', '2027-04-21', 'monthly', 6, 56000, 7500, 1500, 36000, 336000, 300000, 56500, 250000, 30000, '2026-12-21', 3, 'active', 2, 1, '2026-10-21 16:27:22', 'IT hardware equipment purchase advance', '2026-12-21 16:27:22', '2026-12-21 16:29:21', NULL, 'months', 'monthly', 'monthly', 0, 0, 279500, 0, 0, NULL, NULL, 1, 'daily', 'fixed', 10, 1, 0, 0),
(3, 'LNG-0003', 3, 'AGR-2026-0003', 150000, 1.75, 'monthly', 'flat', '2026-09-21', '2026-12-21', 'monthly', 3, 52625, 3000, 0, 7875, 157875, 150000, 0, 150000, 7875, '2026-11-21', 1, 'overdue', 2, 1, '2026-09-21 16:27:22', 'Auto spare parts supply advance - 1 installment pending payment', '2026-12-21 16:27:22', '2026-12-21 16:29:21', NULL, 'months', 'monthly', 'monthly', 0, 0, 157875, 0, 0, NULL, NULL, 1, 'daily', 'fixed', 10, 1, 0, 0);

-- --------------------------------------------------------
-- Table structure for table `loans_taken`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `loans_taken`;
CREATE TABLE `loans_taken` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `borrowing_code` varchar(191) NOT NULL,
  `lender_name` varchar(255) NOT NULL,
  `lender_type` varchar(255) NOT NULL DEFAULT 'individual',
  `associate_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `principal_amount` decimal(15,2) NOT NULL,
  `interest_rate` decimal(15,2) NOT NULL,
  `interest_frequency` varchar(255) NOT NULL DEFAULT 'monthly',
  `interest_calculation_method` varchar(255) NOT NULL DEFAULT 'flat',
  `borrowing_date` date NOT NULL,
  `maturity_date` date NULL DEFAULT NULL,
  `repayment_frequency` varchar(255) NOT NULL DEFAULT 'monthly',
  `total_interest_payable` decimal(15,2) NOT NULL DEFAULT 0,
  `total_amount_payable` decimal(15,2) NOT NULL DEFAULT 0,
  `amount_repaid` decimal(15,2) NOT NULL DEFAULT 0,
  `outstanding_principal` decimal(15,2) NOT NULL DEFAULT 0,
  `outstanding_interest` decimal(15,2) NOT NULL DEFAULT 0,
  `next_due_date` date NULL DEFAULT NULL,
  `account_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `status` varchar(255) NOT NULL DEFAULT 'active',
  `agreement_document` varchar(255) NULL DEFAULT NULL,
  `notes` longtext NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  `client_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `interest_type` varchar(255) NOT NULL DEFAULT 'monthly',
  `return_duration_value` int(11) NULL DEFAULT NULL,
  `return_duration_unit` varchar(255) NOT NULL DEFAULT 'months',
  `return_method` varchar(255) NOT NULL DEFAULT 'monthly',
  `amount_received` decimal(15,2) NOT NULL DEFAULT 0,
  `total_interest` decimal(15,2) NOT NULL DEFAULT 0,
  `total_return_amount` decimal(15,2) NOT NULL DEFAULT 0,
  `amount_returned` decimal(15,2) NOT NULL DEFAULT 0,
  `remaining_amount` decimal(15,2) NOT NULL DEFAULT 0,
  `installment_amount` decimal(15,2) NOT NULL DEFAULT 0,
  `remarks` text NULL DEFAULT NULL,
  `expected_return_date` date NULL DEFAULT NULL,
  `interest_payment_frequency` varchar(255) NOT NULL DEFAULT 'monthly',
  `principal_return_amount` decimal(15,2) NOT NULL DEFAULT 0,
  `interest_paid` decimal(15,2) NOT NULL DEFAULT 0,
  `pending_interest` decimal(15,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `loans_taken_borrowing_code_unique` (`borrowing_code`),
  CONSTRAINT `loans_taken_fk_1` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE SET NULL,
  CONSTRAINT `loans_taken_fk_2` FOREIGN KEY (`associate_id`) REFERENCES `associates` (`id`) ON DELETE SET NULL,
  CONSTRAINT `loans_taken_fk_3` FOREIGN KEY (`account_id`) REFERENCES `accounts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `loans_taken` (1 rows)
INSERT INTO `loans_taken` (`id`, `borrowing_code`, `lender_name`, `lender_type`, `associate_id`, `principal_amount`, `interest_rate`, `interest_frequency`, `interest_calculation_method`, `borrowing_date`, `maturity_date`, `repayment_frequency`, `total_interest_payable`, `total_amount_payable`, `amount_repaid`, `outstanding_principal`, `outstanding_interest`, `next_due_date`, `account_id`, `status`, `agreement_document`, `notes`, `created_at`, `updated_at`, `client_id`, `interest_type`, `return_duration_value`, `return_duration_unit`, `return_method`, `amount_received`, `total_interest`, `total_return_amount`, `amount_returned`, `remaining_amount`, `installment_amount`, `remarks`, `expected_return_date`, `interest_payment_frequency`, `principal_return_amount`, `interest_paid`, `pending_interest`) VALUES
(1, 'BRW-0001', 'Siddharth Oberoi', 'investor', 1, 1000000, 1, 'monthly', 'flat', '2026-06-21', '2027-06-21', 'monthly', 120000, 1120000, 60000, 1000000, 60000, '2027-01-05', 2, 'active', NULL, 'HNI debt investor funding lending expansion', '2026-12-21 16:27:22', '2026-12-21 16:27:22', NULL, 'monthly', NULL, 'months', 'monthly', 0, 0, 0, 0, 0, 0, NULL, NULL, 'monthly', 0, 0, 0);

-- --------------------------------------------------------
-- Table structure for table `migrations`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `migrations`;
CREATE TABLE `migrations` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `migration` varchar(255) NOT NULL,
  `batch` int(11) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `migrations` (30 rows)
INSERT INTO `migrations` (`id`, `migration`, `batch`) VALUES
(1, '0001_01_01_000000_create_users_table', 1),
(2, '0001_01_01_000001_create_cache_table', 1),
(3, '0001_01_01_000002_create_jobs_table', 1),
(4, '2026_10_28_170842_create_personal_access_tokens_table', 1),
(5, '2026_10_28_180001_create_accounts_table', 1),
(6, '2026_10_28_180002_create_associates_table', 1),
(7, '2026_10_28_180003_create_employees_table', 1),
(8, '2026_10_28_180004_create_clients_table', 1),
(9, '2026_10_28_180005_create_customers_table', 1),
(10, '2026_10_28_180006_update_users_table', 1),
(11, '2026_10_28_180007_create_funds_table', 1),
(12, '2026_10_28_180008_create_loans_given_table', 1),
(13, '2026_10_28_180009_create_loan_installments_table', 1),
(14, '2026_10_28_180010_create_loan_repayments_table', 1),
(15, '2026_10_28_180011_create_loans_taken_table', 1),
(16, '2026_10_28_180012_create_loan_taken_repayments_table', 1),
(17, '2026_10_28_180013_create_expenses_table', 1),
(18, '2026_10_28_180014_create_transactions_table', 1),
(19, '2026_10_28_180015_create_account_transfers_table', 1),
(20, '2026_10_28_180016_create_audit_logs_table', 1),
(21, '2026_10_28_180017_create_system_settings_table', 1),
(22, '2026_11_26_180001_simplify_loan_management_schema', 1),
(23, '2026_11_27_100001_add_fine_management_to_installments', 1),
(24, '2026_11_27_104359_add_yearly_to_repayment_frequency_in_loans_given', 2),
(25, '2026_11_27_113033_add_fine_settings_to_loans_given_table', 2),
(26, '2026_11_27_120432_add_daily_to_interest_frequency_in_loans_given', 2),
(27, '2026_11_30_223000_update_clients_for_two_client_types', 2),
(28, '2026_11_30_230000_create_entity_photos_table', 2),
(29, '2026_12_21_100000_add_nominee_parent_rd_and_daily_deposit_tables', 3),
(30, '2026_12_21_110000_add_wife_of_to_customers_and_clients', 4);

-- --------------------------------------------------------
-- Table structure for table `password_reset_tokens`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `password_reset_tokens`;
CREATE TABLE `password_reset_tokens` (
  `email` varchar(191) NOT NULL,
  `token` varchar(255) NOT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table structure for table `personal_access_tokens`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `personal_access_tokens`;
CREATE TABLE `personal_access_tokens` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `tokenable_type` varchar(191) NOT NULL,
  `tokenable_id` bigint(20) UNSIGNED NOT NULL,
  `name` text NOT NULL,
  `token` varchar(191) NOT NULL,
  `abilities` text NULL DEFAULT NULL,
  `last_used_at` datetime NULL DEFAULT NULL,
  `expires_at` datetime NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `personal_access_tokens_expires_at_index` (`expires_at`),
  UNIQUE KEY `personal_access_tokens_token_unique` (`token`),
  KEY `personal_access_tokens_tokenable_type_tokenable_id_index` (`tokenable_type`, `tokenable_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `personal_access_tokens` (1 rows)
INSERT INTO `personal_access_tokens` (`id`, `tokenable_type`, `tokenable_id`, `name`, `token`, `abilities`, `last_used_at`, `expires_at`, `created_at`, `updated_at`) VALUES
(1, 'App\\Models\\User', 1, 'auth-token', '56bc11064be596565a1d6709853c560fb8d12746736d797b1dbc5d794482007f', '["*"]', '2026-12-21 18:13:30', NULL, '2026-12-21 16:29:20', '2026-12-21 18:13:30');

-- --------------------------------------------------------
-- Table structure for table `recurring_deposit_transactions`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `recurring_deposit_transactions`;
CREATE TABLE `recurring_deposit_transactions` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `recurring_deposit_id` bigint(20) UNSIGNED NOT NULL,
  `client_id` bigint(20) UNSIGNED NOT NULL,
  `transaction_type` varchar(255) NOT NULL DEFAULT 'deposit',
  `payment_date` date NOT NULL,
  `amount` decimal(15,2) NOT NULL,
  `payment_method` varchar(255) NOT NULL DEFAULT 'cash',
  `reference_number` varchar(255) NULL DEFAULT NULL,
  `notes` longtext NULL DEFAULT NULL,
  `recorded_by` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `recurring_deposit_transactions_fk_1` FOREIGN KEY (`recorded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `recurring_deposit_transactions_fk_2` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE,
  CONSTRAINT `recurring_deposit_transactions_fk_3` FOREIGN KEY (`recurring_deposit_id`) REFERENCES `recurring_deposits` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table structure for table `recurring_deposits`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `recurring_deposits`;
CREATE TABLE `recurring_deposits` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `rd_code` varchar(191) NOT NULL,
  `client_id` bigint(20) UNSIGNED NOT NULL,
  `deposit_amount` decimal(15,2) NOT NULL,
  `deposit_frequency` varchar(255) NOT NULL DEFAULT 'monthly',
  `interest_rate` decimal(15,2) NOT NULL DEFAULT 0,
  `interest_calculation_type` varchar(255) NOT NULL DEFAULT 'yearly',
  `start_date` date NOT NULL,
  `duration_value` int(11) NOT NULL DEFAULT 12,
  `duration_unit` varchar(255) NOT NULL DEFAULT 'months',
  `maturity_date` date NOT NULL,
  `total_deposited_amount` decimal(15,2) NOT NULL DEFAULT 0,
  `total_interest_earned` decimal(15,2) NOT NULL DEFAULT 0,
  `status` varchar(255) NOT NULL DEFAULT 'active',
  `notes` longtext NULL DEFAULT NULL,
  `closed_at` datetime NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `recurring_deposits_rd_code_unique` (`rd_code`),
  CONSTRAINT `recurring_deposits_fk_1` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table structure for table `sessions`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `sessions`;
CREATE TABLE `sessions` (
  `id` varchar(191) NOT NULL,
  `user_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `ip_address` varchar(255) NULL DEFAULT NULL,
  `user_agent` text NULL DEFAULT NULL,
  `payload` longtext NOT NULL,
  `last_activity` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `sessions_last_activity_index` (`last_activity`),
  KEY `sessions_user_id_index` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table structure for table `system_settings`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `system_settings`;
CREATE TABLE `system_settings` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `key` varchar(191) NOT NULL,
  `value` longtext NULL DEFAULT NULL,
  `type` varchar(255) NOT NULL DEFAULT 'string',
  `group` varchar(255) NOT NULL DEFAULT 'general',
  `description` varchar(255) NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `system_settings_key_unique` (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `system_settings` (9 rows)
INSERT INTO `system_settings` (`id`, `key`, `value`, `type`, `group`, `description`, `created_at`, `updated_at`) VALUES
(1, 'company_name', 'Apex Loan & Capital Management', 'string', 'general', NULL, '2026-12-21 16:27:21', '2026-12-21 16:27:21'),
(2, 'currency_symbol', '₹', 'string', 'financial', NULL, '2026-12-21 16:27:21', '2026-12-21 16:27:21'),
(3, 'currency_code', 'INR', 'string', 'financial', NULL, '2026-12-21 16:27:21', '2026-12-21 16:27:21'),
(4, 'default_interest_method', 'reducing_balance', 'string', 'loan', NULL, '2026-12-21 16:27:21', '2026-12-21 16:27:21'),
(5, 'default_interest_rate', '1.5', 'number', 'loan', NULL, '2026-12-21 16:27:21', '2026-12-21 16:27:21'),
(6, 'default_interest_frequency', 'monthly', 'string', 'loan', NULL, '2026-12-21 16:27:21', '2026-12-21 16:27:21'),
(7, 'require_loan_approval', '1', 'boolean', 'loan', NULL, '2026-12-21 16:27:21', '2026-12-21 16:27:21'),
(8, 'allow_negative_account_balance', '0', 'boolean', 'financial', NULL, '2026-12-21 16:27:21', '2026-12-21 16:27:21'),
(9, 'commission_default_rule', 'percentage_principal', 'string', 'commission', NULL, '2026-12-21 16:27:21', '2026-12-21 16:27:21');

-- --------------------------------------------------------
-- Table structure for table `transactions`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `transactions`;
CREATE TABLE `transactions` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `transaction_number` varchar(191) NOT NULL,
  `transaction_date` date NOT NULL,
  `transaction_type` varchar(191) NOT NULL,
  `type_flow` varchar(191) NOT NULL DEFAULT 'inflow',
  `amount` decimal(15,2) NOT NULL,
  `fee_amount` decimal(15,2) NOT NULL DEFAULT 0,
  `account_id` bigint(20) UNSIGNED NOT NULL,
  `related_entity_type` varchar(255) NULL DEFAULT NULL,
  `related_entity_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `related_loan_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `payment_method` varchar(191) NOT NULL DEFAULT 'cash',
  `reference_number` varchar(255) NULL DEFAULT NULL,
  `notes` longtext NULL DEFAULT NULL,
  `created_by` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `approved_by` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `status` varchar(191) NOT NULL DEFAULT 'posted',
  `is_reversed` tinyint(1) NOT NULL DEFAULT 0,
  `reversed_transaction_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `reversal_reason` text NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `transactions_transaction_number_unique` (`transaction_number`),
  CONSTRAINT `transactions_fk_1` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `transactions_fk_2` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `transactions_fk_3` FOREIGN KEY (`account_id`) REFERENCES `accounts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `transactions` (5 rows)
INSERT INTO `transactions` (`id`, `transaction_number`, `transaction_date`, `transaction_type`, `type_flow`, `amount`, `fee_amount`, `account_id`, `related_entity_type`, `related_entity_id`, `related_loan_id`, `payment_method`, `reference_number`, `notes`, `created_by`, `approved_by`, `status`, `is_reversed`, `reversed_transaction_id`, `reversal_reason`, `created_at`, `updated_at`) VALUES
(1, 'TXN-202605-0001', '2026-07-21', 'capital_introduced', 'inflow', 2500000, 0, 2, NULL, NULL, NULL, 'bank_transfer', NULL, 'Initial capital injection by founder into HDFC account', 1, NULL, 'posted', 0, NULL, NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22'),
(2, 'TXN-202606-0002', '2026-08-21', 'loan_disbursement', 'outflow', 500000, 10000, 2, 'customer', 1, 1, 'bank_transfer', 'AGR-2026-0001', 'Disbursement of loan LNG-0001 to Ramesh Gupta', 2, 1, 'posted', 0, NULL, NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22'),
(3, 'TXN-202607-0003', '2026-09-21', 'loan_repayment', 'inflow', 45840, 0, 2, 'customer', 1, 1, 'bank_transfer', 'RCP-202607-0001', 'Repayment installment #1 from Ramesh Gupta', 3, NULL, 'posted', 0, NULL, NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22'),
(4, 'TXN-202608-0004', '2026-10-21', 'loan_disbursement', 'outflow', 300000, 7500, 3, 'customer', 2, 2, 'bank_transfer', 'AGR-2026-0002', 'Disbursement of loan LNG-0002 to Pooja Bhattacharya', 2, 1, 'posted', 0, NULL, NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22'),
(5, 'TXN-202609-0005', '2026-11-21', 'salary_payment', 'outflow', 85000, 0, 2, 'employee', 1, NULL, 'bank_transfer', NULL, 'Salary payout for Rajesh Verma', 3, NULL, 'posted', 0, NULL, NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22');

-- --------------------------------------------------------
-- Table structure for table `users`
-- --------------------------------------------------------

DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `email` varchar(191) NOT NULL,
  `email_verified_at` datetime NULL DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `remember_token` varchar(255) NULL DEFAULT NULL,
  `created_at` datetime NULL DEFAULT NULL,
  `updated_at` datetime NULL DEFAULT NULL,
  `phone` varchar(255) NULL DEFAULT NULL,
  `role` varchar(191) NOT NULL DEFAULT 'client',
  `status` varchar(191) NOT NULL DEFAULT 'active',
  `custom_permissions` longtext NULL DEFAULT NULL,
  `avatar` varchar(255) NULL DEFAULT NULL,
  `client_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `customer_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `associate_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `employee_id` bigint(20) UNSIGNED NULL DEFAULT NULL,
  `last_login_at` datetime NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_unique` (`email`),
  CONSTRAINT `users_fk_1` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE SET NULL,
  CONSTRAINT `users_fk_2` FOREIGN KEY (`associate_id`) REFERENCES `associates` (`id`) ON DELETE SET NULL,
  CONSTRAINT `users_fk_3` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE SET NULL,
  CONSTRAINT `users_fk_4` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `users` (6 rows)
INSERT INTO `users` (`id`, `name`, `email`, `email_verified_at`, `password`, `remember_token`, `created_at`, `updated_at`, `phone`, `role`, `status`, `custom_permissions`, `avatar`, `client_id`, `customer_id`, `associate_id`, `employee_id`, `last_login_at`) VALUES
(1, 'Alexander Vance (Super Admin)', 'admin@gmail.com', NULL, '$2y$12$hg4N.FplJMXbs6UC6jB1GeKZmodhcN2Qm2eOTMM2kiRNd7ER2Fo9S', NULL, '2026-12-21 16:27:21', '2026-12-21 16:29:20', '+91 9999900001', 'super_admin', 'active', NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-21 16:29:20'),
(2, 'Rajesh Verma (Manager)', 'manager@loanfund.com', NULL, '$2y$12$SA2AZQJtnbbb3S2CuyG0numuFlUK9/xY88c3UJN12IjcqH1NDAKb2', NULL, '2026-12-21 16:27:21', '2026-12-21 16:27:21', '+91 9811122334', 'manager', 'active', NULL, NULL, NULL, NULL, NULL, 1, NULL),
(3, 'Sunita Rao (Accountant)', 'accountant@loanfund.com', NULL, '$2y$12$yKdTsCtl.CRwBfF7Cjni9emy/6AEFTSSUMM4boVUpNmr0mEXKYeJa', NULL, '2026-12-21 16:27:21', '2026-12-21 16:27:21', '+91 9845098765', 'accountant', 'active', NULL, NULL, NULL, NULL, NULL, 2, NULL),
(4, 'Vikram Sharma (Associate)', 'associate@loanfund.com', NULL, '$2y$12$gAzAWjWqDGJM6uHTjZ2RX.TOWDEIzdD203rN/7AYg8wDqYdRl11m6', NULL, '2026-12-21 16:27:21', '2026-12-21 16:27:21', '+91 9876543210', 'associate', 'active', NULL, NULL, NULL, NULL, 1, NULL, NULL),
(5, 'Amit Kumar (Employee)', 'employee@loanfund.com', NULL, '$2y$12$eBaTkSiEGo0pkES.QUiVuu4MBVKG5Rtl4r0cwiOXCJ5S7TDFycBFK', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', '+91 9711099887', 'employee', 'active', NULL, NULL, NULL, NULL, NULL, 3, NULL),
(6, 'Ramesh Gupta (Customer)', 'customer@loanfund.com', NULL, '$2y$12$QKX2lX8411e5K9gbmhVhSOqlgnqLHvlU8OudC7rdIdB2kGvIDoIzy', NULL, '2026-12-21 16:27:22', '2026-12-21 16:27:22', '+91 9819988776', 'customer', 'active', NULL, NULL, NULL, 1, NULL, NULL, NULL);

SET FOREIGN_KEY_CHECKS = 1;
COMMIT;
