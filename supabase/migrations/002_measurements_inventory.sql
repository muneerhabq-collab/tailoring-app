-- =============================================
-- Migration 002: Enhanced Measurements + Fabric Inventory
-- =============================================

-- =============================================
-- تحديث جدول المقاسات — إضافة تفاصيل الثوب
-- =============================================

-- تفاصيل إضافية للثوب
ALTER TABLE measurements ADD COLUMN IF NOT EXISTS bottom_width NUMERIC;          -- عرض الذيل
ALTER TABLE measurements ADD COLUMN IF NOT EXISTS arm_hole NUMERIC;              -- حفرة الكم
ALTER TABLE measurements ADD COLUMN IF NOT EXISTS front_length NUMERIC;          -- الطول الأمامي
ALTER TABLE measurements ADD COLUMN IF NOT EXISTS back_length NUMERIC;           -- الطول الخلفي

-- تفاصيل التصميم
ALTER TABLE measurements ADD COLUMN IF NOT EXISTS pocket_style TEXT;             -- شكل الجيب
ALTER TABLE measurements ADD COLUMN IF NOT EXISTS pocket_count INTEGER DEFAULT 2; -- عدد الجيوب
ALTER TABLE measurements ADD COLUMN IF NOT EXISTS closure_type TEXT;             -- نوع الإغلاق (أزرار/سحّاب)
ALTER TABLE measurements ADD COLUMN IF NOT EXISTS closure_visible BOOLEAN DEFAULT true; -- ظاهرة أو مخفية
ALTER TABLE measurements ADD COLUMN IF NOT EXISTS cuff_style TEXT;               -- شكل الكبك
ALTER TABLE measurements ADD COLUMN IF NOT EXISTS slit_style TEXT;               -- فتحة الثوب
ALTER TABLE measurements ADD COLUMN IF NOT EXISTS embroidery_style TEXT;         -- نوع التطريز
ALTER TABLE measurements ADD COLUMN IF NOT EXISTS embroidery_color TEXT;         -- لون التطريز
ALTER TABLE measurements ADD COLUMN IF NOT EXISTS lining_type TEXT;              -- نوع البطانة

-- =============================================
-- جدول شركات/موردي الأقمشة
-- =============================================
CREATE TABLE IF NOT EXISTS fabric_brands (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,                    -- اسم الشركة/المورد
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_fabric_brands_user ON fabric_brands(user_id);

-- =============================================
-- جدول مخزون الأقمشة
-- =============================================
CREATE TABLE IF NOT EXISTS fabrics (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  brand_id UUID REFERENCES fabric_brands(id) ON DELETE SET NULL,
  name TEXT NOT NULL,                     -- اسم القماش (مثلاً: مخلوط ياباني)
  fabric_type TEXT NOT NULL,              -- نوع القماش (قطن، بوليستر، مخلوط، إلخ)
  color TEXT,                             -- اللون
  sku TEXT,                               -- رقم/كود القماش
  price_per_meter NUMERIC DEFAULT 0,      -- سعر المتر
  meters_in_stock NUMERIC DEFAULT 0,      -- الكمية المتوفرة بالمتر
  meters_reserved NUMERIC DEFAULT 0,      -- الكمية المحجوزة (في طلبات نشطة)
  min_stock_alert NUMERIC DEFAULT 10,     -- تنبيه إذا نقص عن هذا الرقم
  is_active BOOLEAN DEFAULT true,         -- متوفر أو متوقف
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_fabrics_user ON fabrics(user_id);
CREATE INDEX IF NOT EXISTS idx_fabrics_brand ON fabrics(brand_id);
CREATE INDEX IF NOT EXISTS idx_fabrics_type ON fabrics(fabric_type);

-- =============================================
-- سجل حركات المخزون
-- =============================================
CREATE TABLE IF NOT EXISTS fabric_transactions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  fabric_id UUID REFERENCES fabrics(id) ON DELETE CASCADE NOT NULL,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  transaction_type TEXT NOT NULL,          -- 'add' إضافة | 'deduct' خصم | 'adjust' تعديل | 'return' إرجاع
  meters NUMERIC NOT NULL,                -- الكمية بالمتر
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_fabric_trans_fabric ON fabric_transactions(fabric_id);
CREATE INDEX IF NOT EXISTS idx_fabric_trans_order ON fabric_transactions(order_id);

-- =============================================
-- إعدادات الاستهلاك الافتراضي
-- =============================================
CREATE TABLE IF NOT EXISTS fabric_usage_defaults (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  garment_type TEXT NOT NULL,              -- نوع الصنف (ثوب، سروال، إلخ)
  default_meters NUMERIC NOT NULL,         -- الاستهلاك الافتراضي بالمتر
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_usage_defaults_user ON fabric_usage_defaults(user_id);

-- إدخال القيم الافتراضية (يمكن للمستخدم تعديلها)
-- سنضيفها من التطبيق عند أول تسجيل

-- =============================================
-- RLS للجداول الجديدة
-- =============================================

ALTER TABLE fabric_brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE fabrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE fabric_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE fabric_usage_defaults ENABLE ROW LEVEL SECURITY;

-- Fabric Brands
CREATE POLICY "Users can view own fabric brands"
  ON fabric_brands FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own fabric brands"
  ON fabric_brands FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own fabric brands"
  ON fabric_brands FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own fabric brands"
  ON fabric_brands FOR DELETE USING (auth.uid() = user_id);

-- Fabrics
CREATE POLICY "Users can view own fabrics"
  ON fabrics FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own fabrics"
  ON fabrics FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own fabrics"
  ON fabrics FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own fabrics"
  ON fabrics FOR DELETE USING (auth.uid() = user_id);

-- Fabric Transactions
CREATE POLICY "Users can view own fabric transactions"
  ON fabric_transactions FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM fabrics WHERE fabrics.id = fabric_transactions.fabric_id AND fabrics.user_id = auth.uid()
  ));
CREATE POLICY "Users can insert own fabric transactions"
  ON fabric_transactions FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM fabrics WHERE fabrics.id = fabric_transactions.fabric_id AND fabrics.user_id = auth.uid()
  ));

-- Fabric Usage Defaults
CREATE POLICY "Users can view own usage defaults"
  ON fabric_usage_defaults FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own usage defaults"
  ON fabric_usage_defaults FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own usage defaults"
  ON fabric_usage_defaults FOR UPDATE USING (auth.uid() = user_id);

-- =============================================
-- Triggers
-- =============================================
CREATE TRIGGER fabrics_updated_at
  BEFORE UPDATE ON fabrics
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
