import { Order, OrderStatus, ORDER_STATUS_CONFIG } from './types';
import { formatCurrency, formatPhoneForWhatsApp, formatDate } from './utils';

// Build WhatsApp message based on order status
function buildStatusMessage(order: Order, status: OrderStatus, shopName?: string): string {
  const shop = shopName || 'المشغل';
  const customerName = order.customer?.name || 'العميل';
  
  const messages: Record<OrderStatus, string> = {
    pending: 
`مرحباً ${customerName} 👋
تم استلام طلبك رقم #${order.order_number}
المبلغ الإجمالي: ${formatCurrency(order.total_price)}
${order.delivery_date ? `موعد التسليم المتوقع: ${formatDate(order.delivery_date)}` : ''}
سنبدأ العمل عليه قريباً إن شاء الله ✂️
— ${shop}`,

    confirmed:
`${customerName}، تم تأكيد طلبك رقم #${order.order_number} ✅
سنبدأ العمل عليه قريباً.
— ${shop}`,

    cutting:
`${customerName}، طلبك رقم #${order.order_number} الآن في مرحلة القص ✂️
— ${shop}`,

    sewing:
`${customerName}، طلبك رقم #${order.order_number} الآن قيد الخياطة 🧵
— ${shop}`,

    finishing:
`${customerName}، طلبك رقم #${order.order_number} في مرحلة التشطيب النهائي ✨
قريباً يكون جاهز!
— ${shop}`,

    ready:
`🎉 ${customerName}، طلبك رقم #${order.order_number} جاهز للاستلام!
نتشرف بزيارتك في أي وقت.
${order.total_price - order.deposit_paid > 0 ? `المبلغ المتبقي: ${formatCurrency(order.total_price - order.deposit_paid)}` : ''}
— ${shop}`,

    delivered:
`شكراً لك ${customerName} 🙏
نتمنى أن تنال إعجابك.
يسعدنا خدمتك دائماً!
— ${shop}`,

    cancelled:
`${customerName}، نأسف لإبلاغك أن الطلب رقم #${order.order_number} تم إلغاؤه.
للاستفسار تواصل معنا.
— ${shop}`,
  };

  return messages[status] || `تحديث على طلبك #${order.order_number}: ${ORDER_STATUS_CONFIG[status].label}`;
}

// Open WhatsApp with pre-filled message (works on mobile & web)
export function sendWhatsAppMessage(
  phone: string,
  order: Order,
  status: OrderStatus,
  shopName?: string
): void {
  const formattedPhone = formatPhoneForWhatsApp(phone);
  const message = buildStatusMessage(order, status, shopName);
  const encodedMessage = encodeURIComponent(message);
  const url = `https://wa.me/${formattedPhone}?text=${encodedMessage}`;
  window.open(url, '_blank');
}

// Build a custom WhatsApp message
export function sendCustomWhatsApp(phone: string, message: string): void {
  const formattedPhone = formatPhoneForWhatsApp(phone);
  const encodedMessage = encodeURIComponent(message);
  const url = `https://wa.me/${formattedPhone}?text=${encodedMessage}`;
  window.open(url, '_blank');
}

// Generate WhatsApp link (without opening)
export function getWhatsAppLink(phone: string, message: string): string {
  const formattedPhone = formatPhoneForWhatsApp(phone);
  return `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;
}
