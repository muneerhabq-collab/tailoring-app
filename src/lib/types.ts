// ===== Auth =====
export interface User {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  shop_name?: string;
  created_at: string;
}

// ===== Customers =====
export interface Customer {
  id: string;
  user_id: string;
  name: string;
  phone: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Measurement {
  id: string;
  customer_id: string;
  label: string;
  chest: number | null;
  shoulder: number | null;
  sleeve_length: number | null;
  sleeve_width: number | null;
  body_length: number | null;
  neck: number | null;
  waist: number | null;
  hip: number | null;
  cuff_width: number | null;
  bottom_width: number | null;
  arm_hole: number | null;
  front_length: number | null;
  back_length: number | null;
  collar_type: string | null;
  pocket_style: string | null;
  pocket_count: number | null;
  closure_type: string | null;
  closure_visible: boolean | null;
  cuff_style: string | null;
  slit_style: string | null;
  embroidery_style: string | null;
  embroidery_color: string | null;
  lining_type: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// ===== Fabric Inventory =====
export interface FabricBrand {
  id: string;
  user_id: string;
  name: string;
  notes?: string;
  created_at: string;
}

export interface Fabric {
  id: string;
  user_id: string;
  brand_id: string | null;
  name: string;
  fabric_type: string;
  color: string | null;
  sku: string | null;
  price_per_meter: number;
  meters_in_stock: number;
  meters_reserved: number;
  min_stock_alert: number;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
  brand?: FabricBrand;
}

export interface FabricTransaction {
  id: string;
  fabric_id: string;
  order_id: string | null;
  transaction_type: 'add' | 'deduct' | 'adjust' | 'return';
  meters: number;
  note: string | null;
  created_at: string;
}

// ===== Orders =====
export type OrderStatus =
  | 'pending' | 'confirmed' | 'cutting' | 'sewing'
  | 'finishing' | 'ready' | 'delivered' | 'cancelled';

export interface Order {
  id: string;
  user_id: string;
  customer_id: string;
  order_number: string;
  status: OrderStatus;
  items: OrderItem[];
  total_price: number;
  deposit_paid: number;
  delivery_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  customer?: Customer;
}

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  unit_price: number;
  fabric_id?: string;
  fabric_name?: string;
  meters_per_unit?: number;
  measurement_id?: string;
  notes?: string;
}

export interface OrderStatusLog {
  id: string;
  order_id: string;
  from_status: OrderStatus | null;
  to_status: OrderStatus;
  note?: string;
  created_at: string;
}

// ===== UI Config =====
export const ORDER_STATUS_CONFIG: Record<OrderStatus, {
  label: string; color: string; bgColor: string; icon: string;
}> = {
  pending:   { label: 'جديد',            color: 'text-amber-700',   bgColor: 'bg-amber-50 border-amber-200',   icon: 'clock' },
  confirmed: { label: 'مؤكد',            color: 'text-blue-700',    bgColor: 'bg-blue-50 border-blue-200',     icon: 'check-circle' },
  cutting:   { label: 'قيد القص',        color: 'text-purple-700',  bgColor: 'bg-purple-50 border-purple-200', icon: 'scissors' },
  sewing:    { label: 'قيد الخياطة',     color: 'text-orange-700',  bgColor: 'bg-orange-50 border-orange-200', icon: 'pin' },
  finishing:  { label: 'تشطيب',          color: 'text-teal-700',    bgColor: 'bg-teal-50 border-teal-200',     icon: 'sparkles' },
  ready:     { label: 'جاهز للاستلام',   color: 'text-green-700',   bgColor: 'bg-green-50 border-green-200',   icon: 'package-check' },
  delivered: { label: 'تم التسليم',      color: 'text-surface-600', bgColor: 'bg-surface-100 border-surface-200', icon: 'check-check' },
  cancelled: { label: 'ملغي',            color: 'text-red-700',     bgColor: 'bg-red-50 border-red-200',       icon: 'x-circle' },
};

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  'pending', 'confirmed', 'cutting', 'sewing', 'finishing', 'ready', 'delivered'
];

export const MEASUREMENT_FIELDS: { key: keyof Measurement; label: string; unit: string }[] = [
  { key: 'chest',         label: 'الصدر',          unit: 'سم' },
  { key: 'shoulder',      label: 'الكتف',          unit: 'سم' },
  { key: 'sleeve_length', label: 'طول الكم',       unit: 'سم' },
  { key: 'sleeve_width',  label: 'عرض الكم',       unit: 'سم' },
  { key: 'body_length',   label: 'طول الثوب',      unit: 'سم' },
  { key: 'neck',          label: 'الرقبة',         unit: 'سم' },
  { key: 'waist',         label: 'الخصر',          unit: 'سم' },
  { key: 'hip',           label: 'الأرداف',        unit: 'سم' },
  { key: 'cuff_width',    label: 'عرض الكبك',      unit: 'سم' },
  { key: 'bottom_width',  label: 'عرض الذيل',      unit: 'سم' },
  { key: 'arm_hole',      label: 'حفرة الكم',      unit: 'سم' },
  { key: 'front_length',  label: 'الطول الأمامي',   unit: 'سم' },
  { key: 'back_length',   label: 'الطول الخلفي',    unit: 'سم' },
];

export const COLLAR_TYPES = ['ياقة عادية', 'ياقة ملكية', 'ياقة ماندارين', 'ياقة كورية', 'بدون ياقة'];
export const POCKET_STYLES = ['جيب عادي', 'جيب مخفي', 'جيب بغطاء', 'جيب جانبي', 'جيب مائل', 'بدون جيب'];
export const CLOSURE_TYPES = ['أزرار', 'سحّاب (سوستة)', 'كبسات', 'أزرار + سحّاب'];
export const CUFF_STYLES = ['كبك عادي', 'كبك فرنسي', 'كبك مطاط', 'بدون كبك'];
export const SLIT_STYLES = ['فتحة جانبية', 'فتحة خلفية', 'فتحتين جانبية', 'بدون فتحة'];
export const EMBROIDERY_STYLES = ['بدون تطريز', 'تطريز يدوي', 'تطريز آلي', 'تطريز خفيف', 'تطريز كامل'];
export const LINING_TYPES = ['بدون بطانة', 'بطانة كاملة', 'بطانة نصفية', 'بطانة أكمام فقط'];
export const GARMENT_TYPES = ['ثوب سعودي', 'ثوب إماراتي', 'ثوب كويتي', 'سروال', 'شماغ/غترة', 'بشت', 'جاكيت', 'أخرى'];
export const FABRIC_TYPES = ['قطن', 'بوليستر', 'كتان', 'صوف', 'حرير', 'مخلوط', 'أخرى'];

export const DEFAULT_FABRIC_USAGE: Record<string, number> = {
  'ثوب سعودي': 3, 'ثوب إماراتي': 3, 'ثوب كويتي': 3,
  'سروال': 1.5, 'بشت': 4, 'جاكيت': 2, 'شماغ/غترة': 0, 'أخرى': 2,
};
