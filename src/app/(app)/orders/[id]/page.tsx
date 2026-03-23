'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Header } from '@/components/layout/header';
import { Card } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatDate, formatDateTime, getNextStatus, getStatusLabel, cn } from '@/lib/utils';
import { sendWhatsAppMessage, sendCustomWhatsApp } from '@/lib/whatsapp';
import type { Order, OrderStatus, OrderStatusLog } from '@/lib/types';
import { ORDER_STATUS_FLOW, ORDER_STATUS_CONFIG } from '@/lib/types';
import {
  MessageCircle,
  Phone,
  ChevronLeft,
  Clock,
  ArrowLeft,
  User,
  Calendar,
  Banknote,
  FileText,
  CheckCircle,
} from 'lucide-react';

export default function OrderDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [statusLogs, setStatusLogs] = useState<OrderStatusLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    loadOrder();
  }, [id]);

  async function loadOrder() {
    try {
      const { data: orderData } = await supabase
        .from('orders')
        .select('*, customer:customers(*)')
        .eq('id', id)
        .single();

      if (orderData) {
        setOrder(orderData);

        const { data: logs } = await supabase
          .from('order_status_logs')
          .select('*')
          .eq('order_id', orderData.id)
          .order('created_at', { ascending: true });

        if (logs) setStatusLogs(logs);
      }
    } catch (err) {
      console.error('Load order error:', err);
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(newStatus: OrderStatus) {
    if (!order) return;
    setUpdating(true);

    const { error } = await supabase
      .from('orders')
      .update({ status: newStatus })
      .eq('id', order.id);

    if (!error) {
      // Log status change
      await supabase.from('order_status_logs').insert({
        order_id: order.id,
        from_status: order.status,
        to_status: newStatus,
      });

      // Send WhatsApp
      if (order.customer?.phone) {
        const { data: { user } } = await supabase.auth.getUser();
        sendWhatsAppMessage(
          order.customer.phone,
          { ...order, status: newStatus },
          newStatus,
          user?.user_metadata?.shop_name
        );
      }

      await loadOrder();
    }
    setUpdating(false);
  }

  if (loading) {
    return (
      <div>
        <Header title="تفاصيل الطلب" showBack />
        <div className="p-4 space-y-4">
          {[1, 2, 3].map(i => <div key={i} className="skeleton h-32 w-full" />)}
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div>
        <Header title="طلب غير موجود" showBack />
        <div className="p-4 text-center text-surface-500 mt-20">
          لم يتم العثور على الطلب
        </div>
      </div>
    );
  }

  const nextStatus = getNextStatus(order.status);
  const remaining = order.total_price - order.deposit_paid;
  const currentStep = ORDER_STATUS_FLOW.indexOf(order.status);

  return (
    <div>
      <Header
        title={`#${order.order_number}`}
        showBack
        action={<StatusBadge status={order.status} />}
      />

      <div className="p-4 space-y-4 pb-32">
        {/* Status Progress */}
        <Card>
          <div className="flex items-center gap-1 overflow-x-auto pb-2 -mx-1">
            {ORDER_STATUS_FLOW.map((status, idx) => {
              const isCompleted = idx <= currentStep;
              const isCurrent = idx === currentStep;
              return (
                <div key={status} className="flex items-center shrink-0">
                  <div className="flex flex-col items-center">
                    <div
                      className={cn(
                        'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all',
                        isCompleted
                          ? 'bg-brand-500 text-white'
                          : 'bg-surface-100 text-surface-400',
                        isCurrent && 'ring-2 ring-brand-200 ring-offset-1'
                      )}
                    >
                      {isCompleted ? <CheckCircle className="w-4 h-4" /> : idx + 1}
                    </div>
                    <span className={cn(
                      'text-[9px] mt-1 whitespace-nowrap',
                      isCompleted ? 'text-brand-600 font-semibold' : 'text-surface-400'
                    )}>
                      {ORDER_STATUS_CONFIG[status].label}
                    </span>
                  </div>
                  {idx < ORDER_STATUS_FLOW.length - 1 && (
                    <div className={cn(
                      'w-4 h-0.5 mx-0.5 mt-[-12px]',
                      idx < currentStep ? 'bg-brand-500' : 'bg-surface-200'
                    )} />
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        {/* Customer Info */}
        <Card
          hoverable
          onClick={() => order.customer && router.push(`/customers/${order.customer_id}`)}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-brand-50 flex items-center justify-center">
                <User className="w-5 h-5 text-brand-600" />
              </div>
              <div>
                <p className="text-sm font-bold text-surface-800">{order.customer?.name}</p>
                <p className="text-xs text-surface-500" dir="ltr">{order.customer?.phone}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (order.customer?.phone) {
                    sendCustomWhatsApp(order.customer.phone, '');
                  }
                }}
                className="w-9 h-9 rounded-xl bg-[#25D366]/10 flex items-center justify-center press-effect"
              >
                <MessageCircle className="w-4 h-4 text-[#25D366]" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (order.customer?.phone) {
                    window.open(`tel:${order.customer.phone}`);
                  }
                }}
                className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center press-effect"
              >
                <Phone className="w-4 h-4 text-blue-600" />
              </button>
            </div>
          </div>
        </Card>

        {/* Order Items */}
        <Card>
          <h3 className="text-sm font-bold text-surface-700 mb-3">الأصناف</h3>
          <div className="space-y-2">
            {(order.items as unknown as import('@/lib/types').OrderItem[]).map((item, idx) => (
              <div key={idx} className="flex items-center justify-between py-2 border-b border-surface-100 last:border-0">
                <div>
                  <p className="text-sm font-medium text-surface-800">{item.name}</p>
                  <p className="text-xs text-surface-500">
                    {item.fabric_name && `${item.fabric_name} · `}
                    الكمية: {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-semibold text-surface-700">
                  {formatCurrency(item.quantity * item.unit_price)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Financial Summary */}
        <Card>
          <h3 className="text-sm font-bold text-surface-700 mb-3">الملخص المالي</h3>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-surface-500">الإجمالي</span>
              <span className="font-semibold">{formatCurrency(order.total_price)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-surface-500">العربون المدفوع</span>
              <span className="text-green-600 font-semibold">{formatCurrency(order.deposit_paid)}</span>
            </div>
            <div className="border-t border-surface-100 pt-2 flex justify-between text-sm">
              <span className="font-bold text-surface-700">المتبقي</span>
              <span className={cn(
                'font-bold',
                remaining > 0 ? 'text-red-600' : 'text-green-600'
              )}>
                {formatCurrency(remaining)}
              </span>
            </div>
          </div>
        </Card>

        {/* Details */}
        <Card>
          <h3 className="text-sm font-bold text-surface-700 mb-3">التفاصيل</h3>
          <div className="space-y-3">
            {order.delivery_date && (
              <div className="flex items-center gap-3">
                <Calendar className="w-4 h-4 text-surface-400" />
                <div>
                  <p className="text-xs text-surface-500">موعد التسليم</p>
                  <p className="text-sm font-medium">{formatDate(order.delivery_date)}</p>
                </div>
              </div>
            )}
            <div className="flex items-center gap-3">
              <Clock className="w-4 h-4 text-surface-400" />
              <div>
                <p className="text-xs text-surface-500">تاريخ الإنشاء</p>
                <p className="text-sm font-medium">{formatDateTime(order.created_at)}</p>
              </div>
            </div>
            {order.notes && (
              <div className="flex items-start gap-3">
                <FileText className="w-4 h-4 text-surface-400 mt-0.5" />
                <div>
                  <p className="text-xs text-surface-500">ملاحظات</p>
                  <p className="text-sm">{order.notes}</p>
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Status Timeline */}
        <Card>
          <h3 className="text-sm font-bold text-surface-700 mb-3">سجل الحالات</h3>
          <div className="space-y-0">
            {statusLogs.map((log, idx) => (
              <div key={log.id} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-brand-500 mt-1.5" />
                  {idx < statusLogs.length - 1 && (
                    <div className="w-0.5 flex-1 bg-surface-200 my-1" />
                  )}
                </div>
                <div className="pb-4">
                  <p className="text-sm font-medium text-surface-800">
                    {getStatusLabel(log.to_status)}
                  </p>
                  <p className="text-xs text-surface-500">
                    {formatDateTime(log.created_at)}
                  </p>
                  {log.note && (
                    <p className="text-xs text-surface-600 mt-0.5">{log.note}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Bottom Action Bar */}
      {nextStatus && order.status !== 'cancelled' && (
        <div className="fixed bottom-16 left-0 right-0 bg-white/90 backdrop-blur-lg border-t border-surface-200/60 p-4 safe-bottom z-30">
          <div className="flex gap-2">
            <Button
              size="lg"
              className="flex-1"
              loading={updating}
              onClick={() => updateStatus(nextStatus)}
              icon={<ArrowLeft className="w-5 h-5" />}
            >
              نقل إلى: {getStatusLabel(nextStatus)}
            </Button>
            {order.status !== 'delivered' && (
              <Button
                variant="danger"
                size="lg"
                onClick={() => updateStatus('cancelled')}
                disabled={updating}
              >
                إلغاء
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
