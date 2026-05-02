-- OmniSee 数据库 Schema (POLARDB PostgreSQL 16 兼容)

-- 用户表
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone         VARCHAR(20) UNIQUE NOT NULL,
  name          VARCHAR(100),
  company       VARCHAR(200),
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 报告表
CREATE TABLE reports (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES users(id),
  report_type   VARCHAR(30) NOT NULL DEFAULT 'strategy_check',
  title         VARCHAR(200),
  status        VARCHAR(20) NOT NULL DEFAULT 'draft',
  content       JSONB,
  inputs        JSONB,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 附件表
CREATE TABLE attachments (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id     UUID REFERENCES reports(id),
  user_id       UUID REFERENCES users(id),
  file_name     VARCHAR(255) NOT NULL,
  file_url      VARCHAR(500) NOT NULL,
  file_type     VARCHAR(50),
  file_size     INTEGER,
  att_type      VARCHAR(20) DEFAULT 'report',
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 订单表
CREATE TABLE orders (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES users(id),
  report_id     UUID REFERENCES reports(id),
  product_sku   VARCHAR(50) NOT NULL,
  amount        INTEGER NOT NULL,
  status        VARCHAR(20) NOT NULL DEFAULT 'pending',
  paid_at       TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 分享表
CREATE TABLE shares (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id     UUID UNIQUE REFERENCES reports(id),
  token         VARCHAR(64) UNIQUE NOT NULL,
  expires_at    TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  revoked       BOOLEAN DEFAULT false,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 索引
CREATE INDEX idx_reports_user_id ON reports(user_id);
CREATE INDEX idx_reports_status ON reports(status);
CREATE INDEX idx_attachments_report_id ON attachments(report_id);
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_shares_report_id ON shares(report_id);
CREATE INDEX idx_shares_token ON shares(token);

-- GIN 索引
CREATE INDEX idx_reports_content ON reports USING GIN (content);
CREATE INDEX idx_reports_inputs ON reports USING GIN (inputs);
