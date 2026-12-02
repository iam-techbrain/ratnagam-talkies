CREATE TABLE IF NOT EXISTS entries (
  id VARCHAR(100) PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  kind VARCHAR(16) NOT NULL,
  category VARCHAR(80) NOT NULL,
  summary VARCHAR(320) NOT NULL,
  body MEDIUMTEXT NOT NULL,
  link VARCHAR(1000) NOT NULL,
  cover VARCHAR(255) NOT NULL,
  year VARCHAR(4) NOT NULL,
  credits VARCHAR(180) NOT NULL,
  status VARCHAR(16) NOT NULL,
  updated_at VARCHAR(32) NOT NULL,
  published_at VARCHAR(32) NOT NULL,
  KEY entries_cover_idx (cover, status),
  KEY entries_status_kind_idx (status, kind)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS studio_settings (
  id VARCHAR(32) PRIMARY KEY,
  partner_name VARCHAR(100) NOT NULL,
  partner_url VARCHAR(1000) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS site_content (
  section VARCHAR(32) PRIMARY KEY,
  value LONGTEXT NOT NULL,
  revision CHAR(36) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS admin_accounts (
  username VARCHAR(32) PRIMARY KEY,
  salt CHAR(32) NOT NULL,
  digest CHAR(64) NOT NULL,
  version CHAR(32) NOT NULL,
  must_change BOOLEAN NOT NULL,
  failures INT NOT NULL,
  blocked_until BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash CHAR(64) PRIMARY KEY,
  account_version CHAR(32) NOT NULL,
  expires_at BIGINT NOT NULL,
  KEY admin_sessions_expiry_idx (expires_at),
  KEY admin_sessions_version_idx (account_version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
