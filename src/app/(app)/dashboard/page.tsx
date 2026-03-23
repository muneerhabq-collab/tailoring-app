'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Header } from '@/components/layout/header';
import { Card } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { formatCurrency, timeAgo } from '@/lib/utils';
import type { Order, OrderStatus } from '@/lib/types';
import {
  Plus,
  Scissors,
  Clock,
  CheckCircle,
  Package,
  TrendingUp,
  ArrowLeft,
} from 'lucide-react';

interface DashboardStats {
  totalOrders: number;
  activeOrders: number;
  readyOrders: number;
  monthRevenue: number;
}

export default function DashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats>({
    totalOrders: 0,
    activeOrders: 0,
    readyOrders: 0,
    monthRevenue: 0,
  });
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('');

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserName(user.user_metadata?.full_name || 'مرحباً');
      }

      // Fetch all orders
      const { data: orders } = await supabase
        .from('orders')
        .select('*, customer:customers(*)')
        .order('created_at', { ascending: false });

      if (orders) {
        const activeStatuses: OrderStatus[] = ['pending', 'confirmed', 'cutting', 'sewing', 'finishing'];
        const active = orders.filter(o => activeStatuses.includes(o.status));
        const ready = orders.filter(o => o.status === 'ready');

        // This month's revenue
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
        const delivered = orders.filter(o => o.status === 'delivered' && o.updated_at >= monthStart);
        const revenue = delivered.reduce((sum, o) => sum + (o.total_price || 0), 0);

        setStats({
          totalOrders: orders.length,
          activeOrders: active.length,
          readyOrders: ready.length,
          monthRevenue: revenue,
        });

        setRecentOrders(orders.slice(0, 5));
      }
    } catch (err) {
      console.error('Dashboard load error:', err);
    } finally {
      setLoading(false);
    }
  }

  const statCards = [
    { label: 'طلبات نشطة', value: stats.activeOrders, icon: Scissors, color: 'text-brand-600', bg: 'bg-brand-50' },
    { label: 'جاهزة للاستلام', value: stats.readyOrders, icon: Package, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'إجمالي الطلبات', value: stats.totalOrders, icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'إيرادات الشهر', value: formatCurrency(stats.monthRevenue), icon: TrendingUp, color: 'text-teal-600', bg: 'bg-teal-50' },
  ];

  return (
    <div>
      <Header
        title={`أهلاً ${userName}`}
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

      <div className="p-4 space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 stagger-children">
          {statCards.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label} className="!p-3">
                <div className={`w-9 h-9 rounded-xl ${stat.bg} flex items-center justify-center mb-2`}>
                  <Icon className={`w-5 h-5 ${stat.color}`} />
                </div>
                <p className="text-xl font-bold text-surface-900">
                  {loading ? <span className="skeleton w-12 h-6 block" /> : stat.value}
                </p>
                <p className="text-xs text-surface-500 mt-0.5">{stat.label}</p>
              </Card>
            );
          })}
        </div>

        {/* Recent Orders */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-surface-800">آخر الطلبات</h2>
            <button
              onClick={() => router.push('/orders')}
              className="text-sm text-brand-600 font-medium flex items-center gap-1 hover:underline"
            >
              عرض الكل
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton h-20 w-full" />
              ))}
            </div>
          ) : recentOrders.length === 0 ? (
            <EmptyState
              icon={<Scissors className="w-8 h-8" />}
              title="لا توجد طلبات بعد"
              description="ابدأ بإنشاء أول طلب لعملائك"
              action={
                <Button
                  icon={<Plus className="w-4 h-4" />}
                  onClick={() => router.push('/orders/new')}
                >
                  إنشاء طلب جديد
                </Button>
              }
            />
          ) : (
            <div className="space-y-2 stagger-children">
              {recentOrders.map((order) => (
                <Card
                  key={order.id}
                  hoverable
                  onClick={() => router.push(`/orders/${order.id}`)}
                  className="!p-3"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-bold text-surface-800 truncate">
                          {order.customer?.name || 'عميل'}
                        </span>
                        <StatusBadge status={order.status} size="sm" />
                      </div>
                      <p className="text-xs text-surface-500">
                        #{order.order_number} · {timeAgo(order.created_at)}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-surface-700">
                      {formatCurrency(order.total_price)}
                    </span>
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
