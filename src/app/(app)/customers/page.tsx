'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Header } from '@/components/layout/header';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/ui/empty-state';
import { timeAgo } from '@/lib/utils';
import type { Customer } from '@/lib/types';
import { Plus, Search, Users, UserPlus, MessageCircle, Phone } from 'lucide-react';
import { sendCustomWhatsApp } from '@/lib/whatsapp';

export default function CustomersPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadCustomers();
  }, []);

  async function loadCustomers() {
    const { data } = await supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setCustomers(data);
    setLoading(false);
  }

  async function addCustomer() {
    if (!newName || !newPhone) return;
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from('customers')
      .insert({ user_id: user.id, name: newName, phone: newPhone })
      .select()
      .single();

    if (data) {
      setCustomers(prev => [data, ...prev]);
      setShowAdd(false);
      setNewName('');
      setNewPhone('');
    }
    setSaving(false);
  }

  const filtered = customers.filter(c =>
    c.name.includes(search) || c.phone.includes(search)
  );

  return (
    <div>
      <Header
        title="العملاء"
        action={
          <Button
            size="sm"
            icon={<UserPlus className="w-4 h-4" />}
            onClick={() => setShowAdd(true)}
          >
            عميل جديد
          </Button>
        }
      />

      <div className="p-4 space-y-4">
        <Input
          placeholder="ابحث عن عميل..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          icon={<Search className="w-4 h-4" />}
        />

        {/* Add Customer Form */}
        {showAdd && (
          <Card className="animate-scale-in !border-brand-200 !bg-brand-50/30">
            <h3 className="text-sm font-bold text-surface-700 mb-3">عميل جديد</h3>
            <div className="space-y-3">
              <Input
                label="الاسم"
                placeholder="محمد أحمد"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
              <Input
                label="رقم الجوال"
                placeholder="05xxxxxxxx"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                dir="ltr"
              />
              <div className="flex gap-2">
                <Button size="sm" loading={saving} onClick={addCustomer} className="flex-1">
                  حفظ
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setShowAdd(false)}>
                  إلغاء
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* Customer List */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <div key={i} className="skeleton h-20 w-full" />)}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="w-8 h-8" />}
            title={search ? 'لا توجد نتائج' : 'لا يوجد عملاء بعد'}
            description={search ? 'جرّب بحث مختلف' : 'أضف أول عميل لتبدأ'}
            action={
              !search && (
                <Button
                  icon={<UserPlus className="w-4 h-4" />}
                  onClick={() => setShowAdd(true)}
                >
                  إضافة عميل
                </Button>
              )
            }
          />
        ) : (
          <div className="space-y-2">
            {filtered.map((customer, i) => (
              <Card
                key={customer.id}
                hoverable
                onClick={() => router.push(`/customers/${customer.id}`)}
                className="!p-3 animate-slide-up"
                // @ts-ignore
                style={{ animationDelay: `${i * 40}ms` }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-brand-50 flex items-center justify-center text-brand-600 font-bold text-sm">
                      {customer.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-surface-800">{customer.name}</p>
                      <p className="text-xs text-surface-500" dir="ltr">{customer.phone}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        sendCustomWhatsApp(customer.phone, `مرحباً ${customer.name}`);
                      }}
                      className="w-8 h-8 rounded-lg bg-[#25D366]/10 flex items-center justify-center press-effect"
                    >
                      <MessageCircle className="w-4 h-4 text-[#25D366]" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open(`tel:${customer.phone}`);
                      }}
                      className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center press-effect"
                    >
                      <Phone className="w-4 h-4 text-blue-600" />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        <p className="text-center text-xs text-surface-400 mt-4">
          {customers.length} عميل
        </p>
      </div>
    </div>
  );
}
