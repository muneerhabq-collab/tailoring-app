-- =============================================
-- نظام إدارة الخياطة - Migration
-- =============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- جدول العملاء
-- =============================================
CREATE TABLE customers (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX idx_customers_user_id ON customers(user_id);
CREATE INDEX idx_customers_phone ON customers(phone);

-- =============================================
-- جدول المقاسات
-- =============================================
CREATE TABLE measurements (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE NOT NULL,
  label TEXT NOT NULL DEFAULT 'مقاس أساسي',
  chest NUMERIC,
  shoulder NUMERIC,
  sleeve_length NUMERIC,
  sleeve_width NUMERIC,
  body_length NUMERIC,
  neck NUMERIC,
  waist NUMERIC,
  hip NUMERIC,
  cuff_width NUMERIC,
  collar_type TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX idx_measurements_customer_id ON measurements(customer_id);

-- =============================================
-- جدول الطلبات
-- =============================================
CREATE TYPE order_status AS ENUM (
  'pending',
  'confirmed',
  'cutting',
  'sewing',
  'finishing',
  'ready',
  'delivered',
  'cancelled'
);

CREATE TABLE orders (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  customer_id UUID REFERENCES customers(id) NOT NULL,
  order_number TEXT NOT NULL,
  status order_status DEFAULT 'pending' NOT NULL,
  items JSONB DEFAULT '[]'::JSONB NOT NULL,
  total_price NUMERIC DEFAULT 0 NOT NULL,
  deposit_paid NUMERIC DEFAULT 0 NOT NULL,
  delivery_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE UNIQUE INDEX idx_orders_number ON orders(order_number);
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_customer_id ON orders(customer_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created ON orders(created_at DESC);

-- =============================================
-- سجل تغييرات حالة الطلب
-- =============================================
CREATE TABLE order_status_logs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE NOT NULL,
  from_status order_status,
  to_status order_status NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX idx_status_logs_order ON order_status_logs(order_id);

-- =============================================
-- Row Level Security (RLS)
-- =============================================

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE measurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_status_logs ENABLE ROW LEVEL SECURITY;

-- Customers: users can only see/edit their own customers
CREATE POLICY "Users can view own customers"
  ON customers FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own customers"
  ON customers FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own customers"
  ON customers FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own customers"
  ON customers FOR DELETE
  USING (auth.uid() = user_id);

-- Measurements: access through customer ownership
CREATE POLICY "Users can view measurements of own customers"
  ON measurements FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.id = measurements.customer_id
      AND customers.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert measurements for own customers"
  ON measurements FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.id = measurements.customer_id
      AND customers.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update measurements of own customers"
  ON measurements FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.id = measurements.customer_id
      AND customers.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete measurements of own customers"
  ON measurements FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.id = measurements.customer_id
      AND customers.user_id = auth.uid()
    )
  );

-- Orders: users can only see/edit their own orders
CREATE POLICY "Users can view own orders"
  ON orders FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own orders"
  ON orders FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own orders"
  ON orders FOR UPDATE
  USING (auth.uid() = user_id);

-- Order Status Logs: access through order ownership
CREATE POLICY "Users can view logs of own orders"
  ON order_status_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_status_logs.order_id
      AND orders.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert logs for own orders"
  ON order_status_logs FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_status_logs.order_id
      AND orders.user_id = auth.uid()
    )
  );

-- =============================================
-- Trigger: auto-update updated_at
-- =============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER customers_updated_at
  BEFORE UPDATE ON customers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER measurements_updated_at
  BEFORE UPDATE ON measurements
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
