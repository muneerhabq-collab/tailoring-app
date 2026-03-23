'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Header } from '@/components/layout/header';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { generateOrderNumber, cn, formatCurrency } from '@/lib/utils';
import { sendWhatsAppMessage } from '@/lib/whatsapp';
import { GARMENT_TYPES, DEFAULT_FABRIC_USAGE } from '@/lib/types';
import type { Customer, OrderItem, Measurement, Fabric } from '@/lib/types';
import {
  Plus, Trash2, UserPlus, Search, MessageCircle, Save, X, Package,
} from 'lucide-react';

export default function NewOrderPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustomerSearch, setShowCustomerSearch] = useState(false);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');

  const [items, setItems] = useState<OrderItem[]>([
    { id: '1', name: '', quantity: 1, unit_price: 0, fabric_id: '', fabric_name: '', meters_per_unit: 3, notes: '' },
  ]);
  const [deliveryDate, setDeliveryDate] = useState('');
  const [depositPaid, setDepositPaid] = useState(0);
  const [orderNotes, setOrderNotes] = useState('');
  const [sendWhatsApp, setSendWhatsApp] = useState(true);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    const [custRes, fabRes] = await Promise.all([
      supabase.from('customers').select('*').order('name'),
      supabase.from('fabrics').select('*, brand:fabric_brands(*)').eq('is_active', true).order('name'),
    ]);
    if (custRes.data) setCustomers(custRes.data);
    if (fabRes.data) setFabrics(fabRes.data);
    setLoading(false);
  }

  async function selectCustomer(customer: Customer) {
    setSelectedCustomer(customer);
    setShowCustomerSearch(false);
    setCustomerSearch('');
    const { data } = await supabase.from('measurements').select('*').eq('customer_id', customer.id);
    if (data) setMeasurements(data);
  }

  async function createNewCustomer() {
    if (!newCustomerName || !newCustomerPhone) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from('customers').insert({ user_id: user.id, name: newCustomerName, phone: newCustomerPhone }).select().single();
    if (data) {
      selectCustomer(data);
      setShowNewCustomer(false);
      setNewCustomerName('');
      setNewCustomerPhone('');
      setCustomers(prev => [...prev, data]);
    }
  }

  function updateItem(index: number, updates: Partial<OrderItem>) {
    setItems(prev => prev.map((item, i) => {
      if (i !== index) return item;
      const updated = { ...item, ...updates };
      // Auto-set meters when garment type changes
      if (updates.name && !updates.meters_per_unit) {
        updated.meters_per_unit = DEFAULT_FABRIC_USAGE[updates.name] ?? 3;
      }
      // Auto-set fabric name
      if (updates.fabric_id) {
        const fabric = fabrics.find(f => f.id === updates.fabric_id);
        if (fabric) {
          updated.fabric_name = `${fabric.name}${fabric.brand?.name ? ` (${fabric.brand.name})` : ''}`;
        }
      }
      return updated;
    }));
  }

  function addItem() {
    setItems(prev => [...prev, { id: String(Date.now()), name: '', quantity: 1, unit_price: 0, fabric_id: '', fabric_name: '', meters_per_unit: 3, notes: '' }]);
  }

  function removeItem(index: number) {
    if (items.length === 1) return;
    setItems(prev => prev.filter((_, i) => i !== index));
  }

  const totalPrice = items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);

  async function handleSubmit() {
    if (!selectedCustomer || !items[0]?.name) return;
    setSaving(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const orderNumber = generateOrderNumber();

    const { data: order, error } = await supabase
      .from('orders')
      .insert({
        user_id: user.id,
        customer_id: selectedCustomer.id,
        order_number: orderNumber,
        status: 'pending',
        items: items.filter(i => i.name),
        total_price: totalPrice,
        deposit_paid: depositPaid,
        delivery_date: deliveryDate || null,
        notes: orderNotes || null,
      })
      .select('*, customer:customers(*)')
      .single();

    if (error) { console.error(error); setSaving(false); return; }

    if (order) {
      // Log initial status
      await supabase.from('order_status_logs').insert({
        order_id: order.id, from_status: null, to_status: 'pending', note: 'تم إنشاء الطلب',
      });

      // Deduct fabric from inventory
      for (const item of items) {
        if (item.fabric_id && item.meters_per_unit && item.meters_per_unit > 0) {
          const totalMeters = item.meters_per_unit * item.quantity;
          const fabric = fabrics.find(f => f.id === item.fabric_id);
          if (fabric) {
            await supabase.from('fabrics').update({
              meters_in_stock: Math.max(0, fabric.meters_in_stock - totalMeters),
            }).eq('id', item.fabric_id);

            await supabase.from('fabric_transactions').insert({
              fabric_id: item.fabric_id,
              order_id: order.id,
              transaction_type: 'deduct',
              meters: totalMeters,
              note: `طلب #${orderNumber} — ${item.name} × ${item.quantity}`,
            });
          }
        }
      }

      // WhatsApp
      if (sendWhatsApp && selectedCustomer.phone) {
        sendWhatsAppMessage(selectedCustomer.phone, order, 'pending', user.user_metadata?.shop_name);
      }

      router.replace(`/orders/${order.id}`);
    }
  }

  const filteredCustomers = customers.filter(c => c.name.includes(customerSearch) || c.phone.includes(customerSearch));

  return (
    <div>
      <Header title="طلب جديد" showBack />
      <div className="p-4 space-y-4 pb-32">

        {/* Customer Selection */}
        <Card>
          <h3 className="text-sm font-bold text-surface-700 mb-3">العميل</h3>
          {selectedCustomer ? (
            <div className="flex items-center justify-between bg-brand-50 border border-brand-200 rounded-xl p-3">
              <div>
                <p className="text-sm font-semibold text-brand-800">{selectedCustomer.name}</p>
                <p className="text-xs text-brand-600" dir="ltr">{selectedCustomer.phone}</p>
              </div>
              <button onClick={() => { setSelectedCustomer(null); setMeasurements([]); }}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-brand-100">
                <X className="w-4 h-4 text-brand-600" />
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative">
                <Input placeholder="ابحث عن عميل..." value={customerSearch}
                  onChange={(e) => { setCustomerSearch(e.target.value); setShowCustomerSearch(true); }}
                  onFocus={() => setShowCustomerSearch(true)} icon={<Search className="w-4 h-4" />} />
                {showCustomerSearch && customerSearch && (
                  <div className="absolute top-full mt-1 left-0 right-0 bg-white border border-surface-200 rounded-xl shadow-lg z-20 max-h-48 overflow-y-auto">
                    {filteredCustomers.length === 0 ? <p className="p-3 text-sm text-surface-500 text-center">لا توجد نتائج</p> :
                      filteredCustomers.map(c => (
                        <button key={c.id} onClick={() => selectCustomer(c)}
                          className="w-full text-right p-3 hover:bg-surface-50 border-b border-surface-100 last:border-0">
                          <p className="text-sm font-medium text-surface-800">{c.name}</p>
                          <p className="text-xs text-surface-500" dir="ltr">{c.phone}</p>
                        </button>
                      ))}
                  </div>
                )}
              </div>
              <Button variant="secondary" size="sm" icon={<UserPlus className="w-4 h-4" />}
                onClick={() => setShowNewCustomer(true)} className="w-full">إضافة عميل جديد</Button>
              {showNewCustomer && (
                <div className="space-y-3 border border-surface-200 rounded-xl p-3 animate-scale-in">
                  <Input label="اسم العميل" placeholder="محمد أحمد" value={newCustomerName} onChange={(e) => setNewCustomerName(e.target.value)} />
                  <Input label="رقم الجوال" placeholder="05xxxxxxxx" value={newCustomerPhone} onChange={(e) => setNewCustomerPhone(e.target.value)} dir="ltr" />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={createNewCustomer} className="flex-1">حفظ</Button>
                    <Button variant="ghost" size="sm" onClick={() => setShowNewCustomer(false)}>إلغاء</Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>

        {/* Items with Fabric Selection */}
        <Card>
          <h3 className="text-sm font-bold text-surface-700 mb-3">الأصناف</h3>
          <div className="space-y-4">
            {items.map((item, idx) => {
              const selectedFabric = fabrics.find(f => f.id === item.fabric_id);
              const totalMetersNeeded = (item.meters_per_unit || 0) * item.quantity;
              const insufficientStock = selectedFabric && totalMetersNeeded > selectedFabric.meters_in_stock;

              return (
                <div key={item.id} className="space-y-3 border border-surface-100 rounded-xl p-3 relative">
                  {items.length > 1 && (
                    <button onClick={() => removeItem(idx)}
                      className="absolute top-2 left-2 w-7 h-7 flex items-center justify-center rounded-lg hover:bg-red-50 text-red-400">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}

                  <Select label="نوع الصنف" placeholder="اختر الصنف" value={item.name}
                    onChange={(e) => updateItem(idx, { name: e.target.value })}
                    options={GARMENT_TYPES.map(g => ({ value: g, label: g }))} />

                  <div className="grid grid-cols-2 gap-3">
                    <Input label="الكمية" type="number" min="1" value={item.quantity}
                      onChange={(e) => updateItem(idx, { quantity: parseInt(e.target.value) || 1 })} />
                    <Input label="السعر" type="number" min="0" value={item.unit_price || ''}
                      onChange={(e) => updateItem(idx, { unit_price: parseFloat(e.target.value) || 0 })} suffix="ر.س" />
                  </div>

                  {/* Fabric from Inventory */}
                  <div>
                    <Select label="القماش من المخزون" placeholder="اختر القماش"
                      value={item.fabric_id || ''}
                      onChange={(e) => updateItem(idx, { fabric_id: e.target.value })}
                      options={fabrics.map(f => ({
                        value: f.id,
                        label: `${f.name}${f.brand?.name ? ` (${f.brand.name})` : ''} — ${f.meters_in_stock} متر — ${formatCurrency(f.price_per_meter)}/م`,
                      }))} />

                    {selectedFabric && (
                      <div className="mt-2 flex items-center gap-3">
                        <Input label="متر / قطعة" type="number" min="0" step="0.5"
                          value={item.meters_per_unit || ''}
                          onChange={(e) => updateItem(idx, { meters_per_unit: parseFloat(e.target.value) || 0 })}
                          suffix="متر" />
                        <div className="pt-5">
                          <p className="text-xs text-surface-500">المطلوب: <span className="font-bold">{totalMetersNeeded} م</span></p>
                          <p className={cn('text-xs font-bold', insufficientStock ? 'text-red-500' : 'text-green-600')}>
                            {insufficientStock ? `⚠ المتوفر ${selectedFabric.meters_in_stock} م فقط` : `✓ متوفر`}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {measurements.length > 0 && (
                    <Select label="المقاس" placeholder="اختر المقاس" value={item.measurement_id || ''}
                      onChange={(e) => updateItem(idx, { measurement_id: e.target.value })}
                      options={measurements.map(m => ({ value: m.id, label: m.label }))} />
                  )}
                </div>
              );
            })}
            <Button variant="ghost" size="sm" icon={<Plus className="w-4 h-4" />} onClick={addItem} className="w-full">
              إضافة صنف آخر
            </Button>
          </div>
        </Card>

        {/* Details */}
        <Card>
          <h3 className="text-sm font-bold text-surface-700 mb-3">تفاصيل إضافية</h3>
          <div className="space-y-3">
            <Input label="تاريخ التسليم المتوقع" type="date" value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)} dir="ltr" />
            <Input label="العربون المدفوع" type="number" min="0" value={depositPaid || ''}
              onChange={(e) => setDepositPaid(parseFloat(e.target.value) || 0)} suffix="ر.س" />
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-surface-700">ملاحظات</label>
              <textarea className="w-full h-20 px-3 py-2 bg-white border border-surface-200 rounded-xl text-surface-900 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-colors resize-none"
                placeholder="ملاحظات خاصة بالطلب..." value={orderNotes} onChange={(e) => setOrderNotes(e.target.value)} />
            </div>
          </div>
        </Card>

        {/* WhatsApp Toggle */}
        <Card className="!p-3">
          <label className="flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#25D366]/10 flex items-center justify-center">
                <MessageCircle className="w-5 h-5 text-[#25D366]" />
              </div>
              <span className="text-sm font-medium text-surface-700">إرسال إشعار واتساب</span>
            </div>
            <div className={cn('w-11 h-6 rounded-full transition-colors relative', sendWhatsApp ? 'bg-[#25D366]' : 'bg-surface-300')}
              onClick={() => setSendWhatsApp(!sendWhatsApp)}>
              <div className={cn('absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform',
                sendWhatsApp ? 'left-0.5' : 'right-0.5')} />
            </div>
          </label>
        </Card>

        {/* Fabric Deduction Summary */}
        {items.some(i => i.fabric_id && i.meters_per_unit) && (
          <Card className="!p-3 !bg-blue-50/50 !border-blue-200">
            <div className="flex items-center gap-2 mb-2">
              <Package className="w-4 h-4 text-blue-600" />
              <span className="text-xs font-bold text-blue-800">خصم تلقائي من المخزون</span>
            </div>
            {items.filter(i => i.fabric_id && i.meters_per_unit).map((item, idx) => {
              const fabric = fabrics.find(f => f.id === item.fabric_id);
              return (
                <p key={idx} className="text-xs text-blue-700">
                  {fabric?.name}: {(item.meters_per_unit || 0) * item.quantity} متر ({item.name} × {item.quantity})
                </p>
              );
            })}
          </Card>
        )}
      </div>

      {/* Bottom Bar */}
      <div className="fixed bottom-16 left-0 right-0 bg-white/90 backdrop-blur-lg border-t border-surface-200/60 p-4 safe-bottom z-30">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-surface-500">الإجمالي</span>
          <span className="text-xl font-bold text-surface-900">{totalPrice.toLocaleString('ar-SA')} ر.س</span>
        </div>
        <Button size="lg" className="w-full" icon={<Save className="w-5 h-5" />}
          loading={saving} disabled={!selectedCustomer || !items[0]?.name} onClick={handleSubmit}>
          حفظ الطلب
        </Button>
      </div>
    </div>
  );
}
