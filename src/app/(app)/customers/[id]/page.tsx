'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Header } from '@/components/layout/header';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { formatCurrency, timeAgo, cn } from '@/lib/utils';
import { sendCustomWhatsApp } from '@/lib/whatsapp';
import {
  MEASUREMENT_FIELDS, COLLAR_TYPES, POCKET_STYLES,
  CLOSURE_TYPES, CUFF_STYLES, SLIT_STYLES,
  EMBROIDERY_STYLES, LINING_TYPES,
} from '@/lib/types';
import type { Customer, Measurement, Order } from '@/lib/types';
import {
  MessageCircle, Phone, Plus, Ruler, Save,
  Scissors, Trash2, Edit3, X, ChevronDown, ChevronUp,
} from 'lucide-react';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const [showMeasurementForm, setShowMeasurementForm] = useState(false);
  const [editingMeasurement, setEditingMeasurement] = useState<Measurement | null>(null);
  const [measurementForm, setMeasurementForm] = useState<Partial<Measurement>>({ label: 'مقاس أساسي', pocket_count: 2, closure_visible: true });
  const [savingMeasurement, setSavingMeasurement] = useState(false);
  const [showDesignDetails, setShowDesignDetails] = useState(false);
  const [expandedMeasurement, setExpandedMeasurement] = useState<string | null>(null);

  useEffect(() => { loadCustomer(); }, [id]);

  async function loadCustomer() {
    try {
      const { data: c } = await supabase.from('customers').select('*').eq('id', id).single();
      if (c) {
        setCustomer(c);
        const { data: m } = await supabase.from('measurements').select('*').eq('customer_id', c.id).order('created_at', { ascending: false });
        if (m) setMeasurements(m);
        const { data: o } = await supabase.from('orders').select('*').eq('customer_id', c.id).order('created_at', { ascending: false }).limit(10);
        if (o) setOrders(o);
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }

  function startAdd() {
    setEditingMeasurement(null);
    setMeasurementForm({ label: 'مقاس أساسي', pocket_count: 2, closure_visible: true });
    setShowDesignDetails(false);
    setShowMeasurementForm(true);
  }

  function startEdit(m: Measurement) {
    setEditingMeasurement(m);
    setMeasurementForm({ ...m });
    setShowDesignDetails(true);
    setShowMeasurementForm(true);
  }

  function updateForm(key: string, value: unknown) {
    setMeasurementForm(prev => ({ ...prev, [key]: value }));
  }

  async function saveMeasurement() {
    if (!customer || !measurementForm.label) return;
    setSavingMeasurement(true);

    const data = {
      customer_id: customer.id,
      label: measurementForm.label,
      chest: measurementForm.chest || null,
      shoulder: measurementForm.shoulder || null,
      sleeve_length: measurementForm.sleeve_length || null,
      sleeve_width: measurementForm.sleeve_width || null,
      body_length: measurementForm.body_length || null,
      neck: measurementForm.neck || null,
      waist: measurementForm.waist || null,
      hip: measurementForm.hip || null,
      cuff_width: measurementForm.cuff_width || null,
      bottom_width: measurementForm.bottom_width || null,
      arm_hole: measurementForm.arm_hole || null,
      front_length: measurementForm.front_length || null,
      back_length: measurementForm.back_length || null,
      collar_type: measurementForm.collar_type || null,
      pocket_style: measurementForm.pocket_style || null,
      pocket_count: measurementForm.pocket_count ?? 2,
      closure_type: measurementForm.closure_type || null,
      closure_visible: measurementForm.closure_visible ?? true,
      cuff_style: measurementForm.cuff_style || null,
      slit_style: measurementForm.slit_style || null,
      embroidery_style: measurementForm.embroidery_style || null,
      embroidery_color: measurementForm.embroidery_color || null,
      lining_type: measurementForm.lining_type || null,
      notes: measurementForm.notes || null,
    };

    if (editingMeasurement) {
      await supabase.from('measurements').update(data).eq('id', editingMeasurement.id);
    } else {
      await supabase.from('measurements').insert(data);
    }

    setShowMeasurementForm(false);
    setSavingMeasurement(false);
    loadCustomer();
  }

  async function deleteMeasurement(mid: string) {
    await supabase.from('measurements').delete().eq('id', mid);
    setMeasurements(prev => prev.filter(m => m.id !== mid));
  }

  // Design detail fields config
  const designFields = [
    { key: 'collar_type', label: 'نوع الياقة', options: COLLAR_TYPES },
    { key: 'pocket_style', label: 'شكل الجيب', options: POCKET_STYLES },
    { key: 'closure_type', label: 'نوع الإغلاق', options: CLOSURE_TYPES },
    { key: 'cuff_style', label: 'شكل الكبك', options: CUFF_STYLES },
    { key: 'slit_style', label: 'فتحة الثوب', options: SLIT_STYLES },
    { key: 'embroidery_style', label: 'نوع التطريز', options: EMBROIDERY_STYLES },
    { key: 'lining_type', label: 'البطانة', options: LINING_TYPES },
  ];

  if (loading) {
    return (<div><Header title="العميل" showBack /><div className="p-4 space-y-4">{[1, 2, 3].map(i => <div key={i} className="skeleton h-32 w-full" />)}</div></div>);
  }

  if (!customer) {
    return (<div><Header title="عميل غير موجود" showBack /><div className="p-4 text-center text-surface-500 mt-20">لم يتم العثور على العميل</div></div>);
  }

  return (
    <div>
      <Header title={customer.name} showBack />
      <div className="p-4 space-y-4 pb-24">
        {/* Customer Info */}
        <Card>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white font-bold text-xl">
              {customer.name.charAt(0)}
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-bold text-surface-900">{customer.name}</h2>
              <p className="text-sm text-surface-500" dir="ltr">{customer.phone}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="whatsapp" size="sm" icon={<MessageCircle className="w-4 h-4" />}
              onClick={() => sendCustomWhatsApp(customer.phone, `مرحباً ${customer.name}`)} className="flex-1">واتساب</Button>
            <Button variant="secondary" size="sm" icon={<Phone className="w-4 h-4" />}
              onClick={() => window.open(`tel:${customer.phone}`)} className="flex-1">اتصال</Button>
          </div>
        </Card>

        {/* ===== MEASUREMENTS ===== */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-surface-800">المقاسات والتفاصيل</h3>
            <Button variant="ghost" size="sm" icon={<Plus className="w-4 h-4" />} onClick={startAdd}>إضافة</Button>
          </div>

          {/* Measurement Form */}
          {showMeasurementForm && (
            <Card className="mb-3 animate-scale-in !border-brand-200">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-bold text-surface-700">{editingMeasurement ? 'تعديل المقاس' : 'مقاس جديد'}</h4>
                <button onClick={() => setShowMeasurementForm(false)} className="w-7 h-7 rounded-lg hover:bg-surface-100 flex items-center justify-center">
                  <X className="w-4 h-4 text-surface-500" />
                </button>
              </div>

              <div className="space-y-4">
                <Input label="تسمية المقاس" placeholder="مثال: ثوب رسمي، ثوب كاجوال"
                  value={measurementForm.label || ''} onChange={(e) => updateForm('label', e.target.value)} />

                {/* === القياسات بالسنتيمتر === */}
                <div>
                  <p className="text-xs font-bold text-brand-600 mb-2 flex items-center gap-1">
                    <Ruler className="w-3.5 h-3.5" /> القياسات (سم)
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {MEASUREMENT_FIELDS.map((field) => (
                      <Input key={field.key} label={field.label} type="number" step="0.5" placeholder="—"
                        value={(measurementForm as unknown as Record<string, unknown>)[field.key] as string || ''}
                        onChange={(e) => updateForm(field.key, parseFloat(e.target.value) || null)}
                        suffix={field.unit} />
                    ))}
                  </div>
                </div>

                {/* === تفاصيل التصميم === */}
                <div>
                  <button onClick={() => setShowDesignDetails(!showDesignDetails)}
                    className="w-full flex items-center justify-between py-2 text-sm font-bold text-brand-600">
                    <span className="flex items-center gap-1">
                      <Scissors className="w-3.5 h-3.5" /> تفاصيل التصميم
                    </span>
                    {showDesignDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>

                  {showDesignDetails && (
                    <div className="space-y-3 animate-slide-down">
                      {designFields.map((field) => (
                        <Select key={field.key} label={field.label} placeholder={`اختر ${field.label}`}
                          value={(measurementForm as unknown as Record<string, unknown>)[field.key] as string || ''}
                          onChange={(e) => updateForm(field.key, e.target.value)}
                          options={field.options.map(o => ({ value: o, label: o }))} />
                      ))}

                      <Input label="عدد الجيوب" type="number" min="0" max="6"
                        value={measurementForm.pocket_count ?? 2}
                        onChange={(e) => updateForm('pocket_count', parseInt(e.target.value) || 0)} />

                      {/* Closure Visibility Toggle */}
                      <div className="space-y-1.5">
                        <label className="block text-sm font-medium text-surface-700">الإغلاق (أزرار/سحّاب)</label>
                        <div className="flex gap-2">
                          <button onClick={() => updateForm('closure_visible', true)}
                            className={cn('flex-1 py-2 rounded-xl text-sm font-medium border transition-all',
                              measurementForm.closure_visible === true
                                ? 'bg-brand-50 border-brand-300 text-brand-700' : 'bg-white border-surface-200 text-surface-500')}>
                            ظاهرة
                          </button>
                          <button onClick={() => updateForm('closure_visible', false)}
                            className={cn('flex-1 py-2 rounded-xl text-sm font-medium border transition-all',
                              measurementForm.closure_visible === false
                                ? 'bg-brand-50 border-brand-300 text-brand-700' : 'bg-white border-surface-200 text-surface-500')}>
                            مخفية
                          </button>
                        </div>
                      </div>

                      <Input label="لون التطريز" placeholder="مثال: أبيض، ذهبي، فضي"
                        value={measurementForm.embroidery_color || ''}
                        onChange={(e) => updateForm('embroidery_color', e.target.value)} />
                    </div>
                  )}
                </div>

                {/* Notes */}
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-surface-700">ملاحظات</label>
                  <textarea className="w-full h-16 px-3 py-2 bg-white border border-surface-200 rounded-xl text-surface-900 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-colors resize-none"
                    placeholder="ملاحظات إضافية عن تفضيلات العميل..."
                    value={measurementForm.notes || ''} onChange={(e) => updateForm('notes', e.target.value)} />
                </div>

                <Button size="sm" loading={savingMeasurement} onClick={saveMeasurement}
                  icon={<Save className="w-4 h-4" />} className="w-full">حفظ المقاس</Button>
              </div>
            </Card>
          )}

          {/* Saved Measurements */}
          {measurements.length === 0 && !showMeasurementForm ? (
            <Card className="text-center py-8">
              <Ruler className="w-8 h-8 text-surface-300 mx-auto mb-2" />
              <p className="text-sm text-surface-500">لا توجد مقاسات محفوظة</p>
              <Button variant="ghost" size="sm" icon={<Plus className="w-4 h-4" />} onClick={startAdd} className="mt-2">إضافة مقاس</Button>
            </Card>
          ) : (
            <div className="space-y-2">
              {measurements.map((m) => {
                const isExpanded = expandedMeasurement === m.id;
                const hasDesignDetails = m.collar_type || m.pocket_style || m.closure_type || m.cuff_style || m.slit_style || m.embroidery_style || m.lining_type;

                return (
                  <Card key={m.id} className="!p-3">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2 cursor-pointer" onClick={() => setExpandedMeasurement(isExpanded ? null : m.id)}>
                        <Ruler className="w-4 h-4 text-brand-500" />
                        <span className="text-sm font-bold text-surface-800">{m.label}</span>
                        {hasDesignDetails && (
                          isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-surface-400" /> : <ChevronDown className="w-3.5 h-3.5 text-surface-400" />
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={() => startEdit(m)} className="w-7 h-7 rounded-lg hover:bg-surface-100 flex items-center justify-center">
                          <Edit3 className="w-3.5 h-3.5 text-surface-500" />
                        </button>
                        <button onClick={() => deleteMeasurement(m.id)} className="w-7 h-7 rounded-lg hover:bg-red-50 flex items-center justify-center">
                          <Trash2 className="w-3.5 h-3.5 text-red-400" />
                        </button>
                      </div>
                    </div>

                    {/* Measurement Grid */}
                    <div className="grid grid-cols-3 gap-2">
                      {MEASUREMENT_FIELDS.map((field) => {
                        const val = (m as unknown as Record<string, unknown>)[field.key];
                        if (!val) return null;
                        return (
                          <div key={field.key} className="bg-surface-50 rounded-lg px-2 py-1.5 text-center">
                            <p className="text-[10px] text-surface-500">{field.label}</p>
                            <p className="text-sm font-semibold text-surface-800">{String(val)} <span className="text-xs text-surface-400">{field.unit}</span></p>
                          </div>
                        );
                      })}
                    </div>

                    {/* Design Details (expandable) */}
                    {isExpanded && hasDesignDetails && (
                      <div className="mt-3 pt-3 border-t border-surface-100 animate-slide-down">
                        <p className="text-xs font-bold text-brand-600 mb-2">تفاصيل التصميم</p>
                        <div className="grid grid-cols-2 gap-2">
                          {m.collar_type && (
                            <div className="bg-brand-50/50 rounded-lg px-2 py-1.5"><p className="text-[10px] text-surface-500">الياقة</p><p className="text-xs font-semibold text-surface-800">{m.collar_type}</p></div>
                          )}
                          {m.pocket_style && (
                            <div className="bg-brand-50/50 rounded-lg px-2 py-1.5"><p className="text-[10px] text-surface-500">الجيب</p><p className="text-xs font-semibold text-surface-800">{m.pocket_style} ({m.pocket_count})</p></div>
                          )}
                          {m.closure_type && (
                            <div className="bg-brand-50/50 rounded-lg px-2 py-1.5"><p className="text-[10px] text-surface-500">الإغلاق</p><p className="text-xs font-semibold text-surface-800">{m.closure_type} ({m.closure_visible ? 'ظاهرة' : 'مخفية'})</p></div>
                          )}
                          {m.cuff_style && (
                            <div className="bg-brand-50/50 rounded-lg px-2 py-1.5"><p className="text-[10px] text-surface-500">الكبك</p><p className="text-xs font-semibold text-surface-800">{m.cuff_style}</p></div>
                          )}
                          {m.slit_style && (
                            <div className="bg-brand-50/50 rounded-lg px-2 py-1.5"><p className="text-[10px] text-surface-500">الفتحة</p><p className="text-xs font-semibold text-surface-800">{m.slit_style}</p></div>
                          )}
                          {m.embroidery_style && (
                            <div className="bg-brand-50/50 rounded-lg px-2 py-1.5"><p className="text-[10px] text-surface-500">التطريز</p><p className="text-xs font-semibold text-surface-800">{m.embroidery_style}{m.embroidery_color ? ` (${m.embroidery_color})` : ''}</p></div>
                          )}
                          {m.lining_type && (
                            <div className="bg-brand-50/50 rounded-lg px-2 py-1.5"><p className="text-[10px] text-surface-500">البطانة</p><p className="text-xs font-semibold text-surface-800">{m.lining_type}</p></div>
                          )}
                        </div>
                      </div>
                    )}

                    {!isExpanded && hasDesignDetails && (
                      <button onClick={() => setExpandedMeasurement(m.id)}
                        className="mt-2 text-xs text-brand-500 font-medium">عرض تفاصيل التصميم ←</button>
                    )}

                    {m.notes && (
                      <p className="text-xs text-surface-500 mt-2 border-t border-surface-100 pt-2">{m.notes}</p>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Customer Orders */}
        <div>
          <h3 className="text-base font-bold text-surface-800 mb-3">طلبات العميل</h3>
          {orders.length === 0 ? (
            <Card className="text-center py-8"><Scissors className="w-8 h-8 text-surface-300 mx-auto mb-2" /><p className="text-sm text-surface-500">لا توجد طلبات</p></Card>
          ) : (
            <div className="space-y-2">
              {orders.map((order) => (
                <Card key={order.id} hoverable onClick={() => router.push(`/orders/${order.id}`)} className="!p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-semibold text-surface-800">#{order.order_number}</span>
                    <StatusBadge status={order.status} size="sm" />
                  </div>
                  <div className="flex items-center justify-between text-xs text-surface-500">
                    <span>{timeAgo(order.created_at)}</span>
                    <span className="font-semibold text-surface-700">{formatCurrency(order.total_price)}</span>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
