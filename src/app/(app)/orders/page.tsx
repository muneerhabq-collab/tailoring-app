'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Header } from '@/components/layout/header';
import { Card } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { formatCurrency, timeAgo, cn } from '@/lib/utils';
import type { Order, OrderStatus } from '@/lib/types';
import { ORDER_STATUS_CONFIG } from '@/lib/types';
import { Plus, Search, Scissors, Filter } from 'lucide-react';

const FILTER_TABS: { status: OrderStatus | 'all'; label: string }[] = [
  { status: 'all', label: 'الكل' },
  { status: 'pending', label: 'جديد' },
  { status: 'confirmed', label: 'مؤكد' },
  { status: 'cutting', label: 'قص' },
  { status: 'sewing', label: 'خياطة' },
  { status: 'finishing', label: 'تشطيب' },
  { status: 'ready', label: 'جاهز' },
  { status: 'delivered', label: 'مسلّم' },
];

export default function OrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<OrderStatus | 'all'>('all');

  useEffect(() => {
    loadOrders();
  }, []);

  async function loadOrders() {
    try {
      const { data } = await supabase
        .from('orders')
        .select('*, customer:customers(*)')
        .order('created_at', { ascending: false });

      if (data) setOrders(data);
    } catch (err) {
      console.error('Load orders error:', err);
    } finally {
      setLoading(false);
    }
  }

  const filtered = orders.filter((order) => {
    const matchesStatus = activeFilter === 'all' || order.status === activeFilter;
    const matchesSearch = !search || 
      order.customer?.name?.includes(search) ||
      order.order_number?.includes(search) ||
      order.customer?.phone?.includes(search);
    return matchesStatus && matchesSearch;
  });

  return (
    <div>
      <Header
        title="الطلبات"
        action={
          <Button
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => router.push('/orders/new')}
          >
            طلب جديد
          </Button>
        }
      />

      <div className="p-4 space-y-4">
        {/* Search */}
        <Input
          placeholder="ابحث بالاسم أو رقم الطلب..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          icon={<Search className="w-4 h-4" />}
        />

        {/* Filter Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none -mx-4 px-4">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.status}
              onClick={() => setActiveFilter(tab.status)}
              className={cn(
                'shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-all press-effect',
                activeFilter === tab.status
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
              )}
            >
              {tab.label}
              {tab.status !== 'all' && (
                <span className="mr-1 text-xs opacity-70">
                  {orders.filter(o => o.status === tab.status).length || ''}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Orders List */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton h-24 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Scissors className="w-8 h-8" />}
            title={search ? 'لا توجد نتائج' : 'لا توجد طلبات'}
            description={search ? 'جرّب بكلمة بحث مختلفة' : 'ابدأ بإنشاء أول طلب'}
            action={
              !search && (
                <Button
                  icon={<Plus className="w-4 h-4" />}
                  onClick={() => router.push('/orders/new')}
                >
                  إنشاء طلب جديد
                </Button>
              )
            }
          />
        ) : (
          <div className="space-y-2">
            {filtered.map((order, i) => (
              <Card
                key={order.id}
                hoverable
                onClick={() => router.push(`/orders/${order.id}`)}
                className="!p-3 animate-slide-up"
                // @ts-ignore
                style={{ animationDelay: `${i * 40}ms` }}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-bold text-surface-800 block truncate">
                      {order.customer?.name || 'عميل'}
                    </span>
                    <span className="text-xs text-surface-500">
                      #{order.order_number}
                    </span>
                  </div>
                  <StatusBadge status={order.status} size="sm" />
                </div>
                <div className="flex items-center justify-between text-xs text-surface-500">
                  <span>{timeAgo(order.created_at)}</span>
                  <span className="font-semibold text-surface-700 text-sm">
                    {formatCurrency(order.total_price)}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
