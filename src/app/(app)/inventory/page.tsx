'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Header } from '@/components/layout/header';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { formatCurrency, cn } from '@/lib/utils';
import { FABRIC_TYPES } from '@/lib/types';
import type { Fabric, FabricBrand } from '@/lib/types';
import {
  Plus, Search, Package, AlertTriangle, X,
  Save, Edit3, Trash2, ArrowUp, ArrowDown,
  ChevronDown, ChevronUp, Layers,
} from 'lucide-react';

type ViewTab = 'fabrics' | 'brands';

export default function InventoryPage() {
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [brands, setBrands] = useState<FabricBrand[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<ViewTab>('fabrics');
  const [filterType, setFilterType] = useState('all');

  // Add Fabric Form
  const [showAddFabric, setShowAddFabric] = useState(false);
  const [editingFabric, setEditingFabric] = useState<Fabric | null>(null);
  const [fabricForm, setFabricForm] = useState({
    name: '', fabric_type: '', color: '', sku: '',
    price_per_meter: 0, meters_in_stock: 0, min_stock_alert: 10,
    brand_id: '', notes: '',
  });
  const [saving, setSaving] = useState(false);

  // Add Brand Form
  const [showAddBrand, setShowAddBrand] = useState(false);
  const [newBrandName, setNewBrandName] = useState('');

  // Stock Adjustment
  const [adjustingFabricId, setAdjustingFabricId] = useState<string | null>(null);
  const [adjustMeters, setAdjustMeters] = useState(0);
  const [adjustType, setAdjustType] = useState<'add' | 'deduct'>('add');
  const [adjustNote, setAdjustNote] = useState('');

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    try {
      const [fabricsRes, brandsRes] = await Promise.all([
        supabase.from('fabrics').select('*, brand:fabric_brands(*)').order('name'),
        supabase.from('fabric_brands').select('*').order('name'),
      ]);
      if (fabricsRes.data) setFabrics(fabricsRes.data);
      if (brandsRes.data) setBrands(brandsRes.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }

  // === Fabric CRUD ===
  function openAddFabric() {
    setEditingFabric(null);
    setFabricForm({ name: '', fabric_type: '', color: '', sku: '', price_per_meter: 0, meters_in_stock: 0, min_stock_alert: 10, brand_id: '', notes: '' });
    setShowAddFabric(true);
  }

  function openEditFabric(f: Fabric) {
    setEditingFabric(f);
    setFabricForm({
      name: f.name, fabric_type: f.fabric_type, color: f.color || '', sku: f.sku || '',
      price_per_meter: f.price_per_meter, meters_in_stock: f.meters_in_stock,
      min_stock_alert: f.min_stock_alert, brand_id: f.brand_id || '', notes: f.notes || '',
    });
    setShowAddFabric(true);
  }

  async function saveFabric() {
    if (!fabricForm.name || !fabricForm.fabric_type) return;
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const data = {
      user_id: user.id,
      name: fabricForm.name,
      fabric_type: fabricForm.fabric_type,
      color: fabricForm.color || null,
      sku: fabricForm.sku || null,
      price_per_meter: fabricForm.price_per_meter,
      meters_in_stock: fabricForm.meters_in_stock,
      min_stock_alert: fabricForm.min_stock_alert,
      brand_id: fabricForm.brand_id || null,
      notes: fabricForm.notes || null,
    };

    if (editingFabric) {
      await supabase.from('fabrics').update(data).eq('id', editingFabric.id);
    } else {
      // Also log initial stock
      const { data: newFabric } = await supabase.from('fabrics').insert(data).select().single();
      if (newFabric && fabricForm.meters_in_stock > 0) {
        await supabase.from('fabric_transactions').insert({
          fabric_id: newFabric.id,
          transaction_type: 'add',
          meters: fabricForm.meters_in_stock,
          note: 'مخزون أولي',
        });
      }
    }

    setShowAddFabric(false);
    setSaving(false);
    loadData();
  }

  async function deleteFabric(id: string) {
    await supabase.from('fabrics').delete().eq('id', id);
    setFabrics(prev => prev.filter(f => f.id !== id));
  }

  // === Stock Adjustment ===
  async function adjustStock() {
    if (!adjustingFabricId || adjustMeters <= 0) return;
    setSaving(true);

    const fabric = fabrics.find(f => f.id === adjustingFabricId);
    if (!fabric) return;

    const newStock = adjustType === 'add'
      ? fabric.meters_in_stock + adjustMeters
      : Math.max(0, fabric.meters_in_stock - adjustMeters);

    await supabase.from('fabrics').update({ meters_in_stock: newStock }).eq('id', adjustingFabricId);
    await supabase.from('fabric_transactions').insert({
      fabric_id: adjustingFabricId,
      transaction_type: adjustType,
      meters: adjustMeters,
      note: adjustNote || (adjustType === 'add' ? 'إضافة مخزون' : 'خصم مخزون'),
    });

    setAdjustingFabricId(null);
    setAdjustMeters(0);
    setAdjustNote('');
    setSaving(false);
    loadData();
  }

  // === Brand CRUD ===
  async function addBrand() {
    if (!newBrandName) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from('fabric_brands').insert({ user_id: user.id, name: newBrandName });
    setNewBrandName('');
    setShowAddBrand(false);
    loadData();
  }

  async function deleteBrand(id: string) {
    await supabase.from('fabric_brands').delete().eq('id', id);
    setBrands(prev => prev.filter(b => b.id !== id));
  }

  // === Filtering ===
  const filtered = fabrics.filter(f => {
    const matchSearch = !search || f.name.includes(search) || f.brand?.name?.includes(search) || f.color?.includes(search);
    const matchType = filterType === 'all' || f.fabric_type === filterType;
    return matchSearch && matchType;
  });

  const lowStockCount = fabrics.filter(f => f.meters_in_stock <= f.min_stock_alert && f.is_active).length;
  const totalValue = fabrics.reduce((sum, f) => sum + (f.meters_in_stock * f.price_per_meter), 0);

  return (
    <div>
      <Header title="المخزون"
        action={<Button size="sm" icon={<Plus className="w-4 h-4" />} onClick={openAddFabric}>إضافة قماش</Button>} />

      <div className="p-4 space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-white border border-surface-200/60 rounded-xl p-3 text-center shadow-sm">
            <p className="text-lg font-bold text-surface-900">{fabrics.length}</p>
            <p className="text-[10px] text-surface-500">نوع قماش</p>
          </div>
          <div className="bg-white border border-surface-200/60 rounded-xl p-3 text-center shadow-sm">
            <p className="text-lg font-bold text-surface-900">{formatCurrency(totalValue)}</p>
            <p className="text-[10px] text-surface-500">قيمة المخزون</p>
          </div>
          <div className={cn('border rounded-xl p-3 text-center shadow-sm', lowStockCount > 0 ? 'bg-red-50 border-red-200' : 'bg-white border-surface-200/60')}>
            <p className={cn('text-lg font-bold', lowStockCount > 0 ? 'text-red-600' : 'text-surface-900')}>{lowStockCount}</p>
            <p className="text-[10px] text-surface-500">مخزون منخفض</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2">
          <button onClick={() => setActiveTab('fabrics')}
            className={cn('flex-1 py-2 rounded-xl text-sm font-medium transition-all',
              activeTab === 'fabrics' ? 'bg-brand-500 text-white' : 'bg-surface-100 text-surface-600')}>الأقمشة</button>
          <button onClick={() => setActiveTab('brands')}
            className={cn('flex-1 py-2 rounded-xl text-sm font-medium transition-all',
              activeTab === 'brands' ? 'bg-brand-500 text-white' : 'bg-surface-100 text-surface-600')}>الشركات/الموردين</button>
        </div>

        {/* ===== FABRICS TAB ===== */}
        {activeTab === 'fabrics' && (
          <>
            <Input placeholder="ابحث عن قماش..." value={search} onChange={(e) => setSearch(e.target.value)}
              icon={<Search className="w-4 h-4" />} />

            <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
              <button onClick={() => setFilterType('all')}
                className={cn('shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all',
                  filterType === 'all' ? 'bg-brand-500 text-white' : 'bg-surface-100 text-surface-600')}>الكل</button>
              {FABRIC_TYPES.map(t => (
                <button key={t} onClick={() => setFilterType(t)}
                  className={cn('shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all',
                    filterType === t ? 'bg-brand-500 text-white' : 'bg-surface-100 text-surface-600')}>{t}</button>
              ))}
            </div>

            {/* Add/Edit Fabric Form */}
            {showAddFabric && (
              <Card className="animate-scale-in !border-brand-200">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-bold text-surface-700">{editingFabric ? 'تعديل قماش' : 'قماش جديد'}</h4>
                  <button onClick={() => setShowAddFabric(false)} className="w-7 h-7 rounded-lg hover:bg-surface-100 flex items-center justify-center">
                    <X className="w-4 h-4 text-surface-500" /></button>
                </div>
                <div className="space-y-3">
                  <Input label="اسم القماش" placeholder="مثال: مخلوط ياباني فاخر" value={fabricForm.name}
                    onChange={(e) => setFabricForm(p => ({ ...p, name: e.target.value }))} />
                  <div className="grid grid-cols-2 gap-3">
                    <Select label="نوع القماش" placeholder="اختر" value={fabricForm.fabric_type}
                      onChange={(e) => setFabricForm(p => ({ ...p, fabric_type: e.target.value }))}
                      options={FABRIC_TYPES.map(t => ({ value: t, label: t }))} />
                    <Select label="الشركة/المورد" placeholder="اختر" value={fabricForm.brand_id}
                      onChange={(e) => setFabricForm(p => ({ ...p, brand_id: e.target.value }))}
                      options={brands.map(b => ({ value: b.id, label: b.name }))} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="اللون" placeholder="أبيض، كحلي..." value={fabricForm.color}
                      onChange={(e) => setFabricForm(p => ({ ...p, color: e.target.value }))} />
                    <Input label="كود القماش" placeholder="SKU" value={fabricForm.sku} dir="ltr"
                      onChange={(e) => setFabricForm(p => ({ ...p, sku: e.target.value }))} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="سعر المتر" type="number" min="0" suffix="ر.س" value={fabricForm.price_per_meter || ''}
                      onChange={(e) => setFabricForm(p => ({ ...p, price_per_meter: parseFloat(e.target.value) || 0 }))} />
                    <Input label="الكمية (متر)" type="number" min="0" step="0.5" suffix="متر" value={fabricForm.meters_in_stock || ''}
                      onChange={(e) => setFabricForm(p => ({ ...p, meters_in_stock: parseFloat(e.target.value) || 0 }))} />
                  </div>
                  <Input label="تنبيه عند (متر)" type="number" min="0" suffix="متر" value={fabricForm.min_stock_alert}
                    onChange={(e) => setFabricForm(p => ({ ...p, min_stock_alert: parseFloat(e.target.value) || 10 }))} />
                  <Button size="sm" loading={saving} onClick={saveFabric} icon={<Save className="w-4 h-4" />} className="w-full">حفظ</Button>
                </div>
              </Card>
            )}

            {/* Stock Adjustment Modal */}
            {adjustingFabricId && (
              <Card className="animate-scale-in !border-blue-200 !bg-blue-50/30">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-bold text-surface-700">تعديل المخزون</h4>
                  <button onClick={() => setAdjustingFabricId(null)} className="w-7 h-7 rounded-lg hover:bg-surface-100 flex items-center justify-center">
                    <X className="w-4 h-4 text-surface-500" /></button>
                </div>
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <button onClick={() => setAdjustType('add')}
                      className={cn('flex-1 py-2 rounded-xl text-sm font-medium border flex items-center justify-center gap-1',
                        adjustType === 'add' ? 'bg-green-50 border-green-300 text-green-700' : 'bg-white border-surface-200 text-surface-500')}>
                      <ArrowUp className="w-3.5 h-3.5" /> إضافة
                    </button>
                    <button onClick={() => setAdjustType('deduct')}
                      className={cn('flex-1 py-2 rounded-xl text-sm font-medium border flex items-center justify-center gap-1',
                        adjustType === 'deduct' ? 'bg-red-50 border-red-300 text-red-700' : 'bg-white border-surface-200 text-surface-500')}>
                      <ArrowDown className="w-3.5 h-3.5" /> خصم
                    </button>
                  </div>
                  <Input label="الكمية (متر)" type="number" min="0.5" step="0.5" value={adjustMeters || ''}
                    onChange={(e) => setAdjustMeters(parseFloat(e.target.value) || 0)} suffix="متر" />
                  <Input label="ملاحظة (اختياري)" placeholder="سبب التعديل..." value={adjustNote}
                    onChange={(e) => setAdjustNote(e.target.value)} />
                  <Button size="sm" loading={saving} onClick={adjustStock} className="w-full">تأكيد</Button>
                </div>
              </Card>
            )}

            {/* Fabric List */}
            {loading ? (
              <div className="space-y-3">{[1, 2, 3].map(i => <div key={i} className="skeleton h-24 w-full" />)}</div>
            ) : filtered.length === 0 ? (
              <EmptyState icon={<Package className="w-8 h-8" />}
                title={search ? 'لا توجد نتائج' : 'لا يوجد أقمشة'}
                description={search ? 'جرّب بحث مختلف' : 'أضف أول قماش للمخزون'}
                action={!search && <Button icon={<Plus className="w-4 h-4" />} onClick={openAddFabric}>إضافة قماش</Button>} />
            ) : (
              <div className="space-y-2">
                {filtered.map((fabric) => {
                  const isLow = fabric.meters_in_stock <= fabric.min_stock_alert;
                  return (
                    <Card key={fabric.id} className={cn('!p-3', isLow && '!border-red-200')}>
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-sm font-bold text-surface-800 truncate">{fabric.name}</span>
                            {isLow && <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />}
                          </div>
                          <p className="text-xs text-surface-500">
                            {fabric.brand?.name && `${fabric.brand.name} · `}{fabric.fabric_type}{fabric.color && ` · ${fabric.color}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button onClick={() => { setAdjustingFabricId(fabric.id); setAdjustType('add'); setAdjustMeters(0); }}
                            className="w-7 h-7 rounded-lg hover:bg-surface-100 flex items-center justify-center" title="تعديل المخزون">
                            <Layers className="w-3.5 h-3.5 text-blue-500" />
                          </button>
                          <button onClick={() => openEditFabric(fabric)}
                            className="w-7 h-7 rounded-lg hover:bg-surface-100 flex items-center justify-center">
                            <Edit3 className="w-3.5 h-3.5 text-surface-500" />
                          </button>
                          <button onClick={() => deleteFabric(fabric.id)}
                            className="w-7 h-7 rounded-lg hover:bg-red-50 flex items-center justify-center">
                            <Trash2 className="w-3.5 h-3.5 text-red-400" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={cn('px-2 py-0.5 rounded-lg text-xs font-semibold',
                            isLow ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-700')}>
                            {fabric.meters_in_stock} متر
                          </div>
                          <span className="text-xs text-surface-500">{formatCurrency(fabric.price_per_meter)}/متر</span>
                        </div>
                        <span className="text-xs font-semibold text-surface-600">
                          {formatCurrency(fabric.meters_in_stock * fabric.price_per_meter)}
                        </span>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ===== BRANDS TAB ===== */}
        {activeTab === 'brands' && (
          <>
            <Button variant="secondary" size="sm" icon={<Plus className="w-4 h-4" />}
              onClick={() => setShowAddBrand(true)} className="w-full">إضافة شركة/مورد</Button>

            {showAddBrand && (
              <Card className="animate-scale-in !border-brand-200">
                <div className="space-y-3">
                  <Input label="اسم الشركة/المورد" placeholder="مثال: الدوسري للأقمشة" value={newBrandName}
                    onChange={(e) => setNewBrandName(e.target.value)} />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={addBrand} className="flex-1">حفظ</Button>
                    <Button variant="ghost" size="sm" onClick={() => setShowAddBrand(false)}>إلغاء</Button>
                  </div>
                </div>
              </Card>
            )}

            {brands.length === 0 ? (
              <EmptyState icon={<Package className="w-8 h-8" />} title="لا توجد شركات/موردين"
                description="أضف الشركات المصنّعة أو موردي الأقمشة" />
            ) : (
              <div className="space-y-2">
                {brands.map((brand) => {
                  const brandFabrics = fabrics.filter(f => f.brand_id === brand.id);
                  return (
                    <Card key={brand.id} className="!p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-bold text-surface-800">{brand.name}</p>
                          <p className="text-xs text-surface-500">{brandFabrics.length} نوع قماش</p>
                        </div>
                        <button onClick={() => deleteBrand(brand.id)}
                          className="w-7 h-7 rounded-lg hover:bg-red-50 flex items-center justify-center">
                          <Trash2 className="w-3.5 h-3.5 text-red-400" />
                        </button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
