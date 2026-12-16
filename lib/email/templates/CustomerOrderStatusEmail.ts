import { Order, OrderStatus } from '@/lib/types';
import { escapeHtml, formatCurrency } from './sanitize';
import {
  C,
  FONT,
  SERIF,
  PHONE_DISPLAY,
  renderEmailDocument,
  renderTimeline,
  renderInfoCard,
  renderHelpBlock,
  renderButton,
  siteUrl,
  supportEmail,
} from './layout';
import { describeDelivery } from './CustomerOrderConfirmationEmail';

export function getStatusEmailSubject(orderNumber: string, status: OrderStatus): string {
  switch (status) {
    case 'Confirmed':
      return `Your order #${orderNumber} is confirmed`;
    case 'Out for Delivery':
      return `Your order #${orderNumber} is on the way`;
    case 'Delivered':
      return `Your order #${orderNumber} has been delivered`;
    case 'Cancelled':
      return `Your order #${orderNumber} has been cancelled`;
    default:
      return `Update on your order #${orderNumber}`;
  }
}

type StatusCopy = {
  badge: string;
  badgeBg: string;
  badgeColor: string;
  heading: string;
  message: string;
  step: number | null;
};

function statusCopy(status: OrderStatus, slot: string): StatusCopy {
  switch (status) {
    case 'Confirmed':
      return {
        badge: 'Confirmed',
        badgeBg: C.mint,
        badgeColor: C.green700,
        heading: 'Your order is confirmed',
        message: `Good news: our farm team has confirmed your order and booked it for ${slot.toLowerCase()} delivery. We'll let you know when it leaves the farm.`,
        step: 1,
      };
    case 'Out for Delivery':
      return {
        badge: 'Out for delivery',
        badgeBg: '#E8F0FE',
        badgeColor: '#1D4ED8',
        heading: 'Your order is on the way',
        message: 'Our rider is on the route with your chilled order. Please keep your phone close in case the rider needs directions.',
        step: 2,
      };
    case 'Delivered':
      return {
        badge: 'Delivered',
        badgeBg: C.mint,
        badgeColor: C.green700,
        heading: 'Delivered. Enjoy!',
        message: 'Your order has been delivered. Thank you for choosing pure, farm-fresh dairy for your family.',
        step: 3,
      };
    case 'Cancelled':
      return {
        badge: 'Cancelled',
        badgeBg: C.redBg,
        badgeColor: C.redText,
        heading: 'Your order has been cancelled',
        message: `If you did not ask for this, or you'd like to order again, message or call us on ${PHONE_DISPLAY} and we'll sort it out.`,
        step: null,
      };
    default:
      return {
        badge: status,
        badgeBg: C.mint,
        badgeColor: C.green700,
        heading: 'Your order has been updated',
        message: `Your order status is now: ${status}.`,
        step: status === 'Processing' ? 1 : status === 'Pending' ? 0 : null,
      };
  }
}

export function generateCustomerOrderStatusHtml(order: Order, newStatus: OrderStatus): string {
  const orderNo = escapeHtml(order.order_number);
  const firstName = escapeHtml((order.customer_name || '').trim().split(/\s+/)[0] || order.customer_name);
  const slot = order.delivery_slot || 'Morning';
  const copy = statusCopy(newStatus, slot);
  const delivery = describeDelivery(order);
  const total = `${formatCurrency(order.total_amount)}${delivery.isRider ? ' + rider charges' : ''}`;

  const extraCta =
    newStatus === 'Delivered' || newStatus === 'Cancelled'
      ? `<div style="text-align: center; margin-top: 22px;">${renderButton(`${siteUrl()}/products`, newStatus === 'Delivered' ? 'Order again' : 'Visit the shop')}</div>`
      : '';

  const body = `
    <div style="text-align: center;">
      <span style="display: inline-block; padding: 5px 12px; border-radius: 999px; background-color: ${copy.badgeBg}; color: ${copy.badgeColor}; font-family: ${FONT}; font-size: 12px; font-weight: 700;">Status: ${escapeHtml(copy.badge)}</span>
      <h1 style="margin: 14px 0 8px; font-family: ${SERIF}; font-size: 26px; line-height: 1.25; color: ${C.ink};">${escapeHtml(copy.heading)}</h1>
      <p style="margin: 0 auto; max-width: 440px; font-family: ${FONT}; font-size: 15px; line-height: 1.6; color: ${C.body};">
        Hi ${firstName},<br>${escapeHtml(copy.message).replace(PHONE_DISPLAY, `<strong style="white-space: nowrap; color: ${C.green800};">${PHONE_DISPLAY}</strong>`)}
      </p>
    </div>

    ${copy.step !== null ? `<div style="height: 24px; line-height: 24px;">&nbsp;</div>${renderTimeline(copy.step)}` : ''}

    <div style="height: 24px; line-height: 24px;">&nbsp;</div>
    ${renderInfoCard([
      ['Order number', `<span style="color: ${C.green800};">#${orderNo}</span>`],
      ['Total', escapeHtml(total)],
      ['Delivery', `${escapeHtml(slot)} &middot; ${escapeHtml(order.area_name)}`],
      ['Payment', escapeHtml(order.payment_method || 'Cash on Delivery')],
    ])}
    ${extraCta}

    <div style="height: 28px; line-height: 28px;">&nbsp;</div>
    ${renderHelpBlock(order.order_number, newStatus === 'Cancelled' || newStatus === 'Delivered' ? 'Questions about your order?' : undefined)}
  `;

  return renderEmailDocument({
    title: escapeHtml(getStatusEmailSubject(order.order_number, newStatus)),
    preheader: `Order #${orderNo}: ${escapeHtml(copy.heading)}.`,
    eyebrow: 'Order update',
    body,
  });
}

export function generateCustomerOrderStatusText(order: Order, newStatus: OrderStatus): string {
  const slot = order.delivery_slot || 'Morning';
  const copy = statusCopy(newStatus, slot);
  const delivery = describeDelivery(order);
  return [
    `${copy.heading}`,
    '',
    `Hi ${order.customer_name},`,
    copy.message,
    '',
    `Order number: #${order.order_number}`,
    `Status: ${copy.badge}`,
    `Total: ${formatCurrency(order.total_amount)}${delivery.isRider ? ' + rider charges' : ''}`,
    `Delivery: ${slot}, ${order.area_name}`,
    '',
    `Questions? WhatsApp or call ${PHONE_DISPLAY}, or reply to this email.`,
    '',
    'Farm Fresh Dairy Products',
    `${siteUrl()} | ${supportEmail()}`,
  ].join('\n');
}
