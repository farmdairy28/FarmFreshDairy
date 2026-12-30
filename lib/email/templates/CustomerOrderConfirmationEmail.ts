import { Order, OrderItem } from '@/lib/types';
import { escapeHtml, formatCurrency } from './sanitize';
import { isFreeDeliveryArea } from '@/lib/constants';
import { isFreeDeliveryReward } from '@/lib/spin/prizes';
import {
  C,
  FONT,
  SERIF,
  PHONE_DISPLAY,
  renderEmailDocument,
  renderTimeline,
  renderInfoCard,
  renderSectionTitle,
  renderHelpBlock,
  siteUrl,
  supportEmail,
} from './layout';

/** How delivery is charged for this order, in words shared by the HTML and plain-text versions. */
export function describeDelivery(order: Order): { label: string; isRider: boolean } {
  if (isFreeDeliveryArea(order.area_name)) return { label: 'FREE', isRider: false };
  if (isFreeDeliveryReward(order.reward_label)) return { label: 'FREE (Spin & Win reward)', isRider: false };
  if (order.delivery_fee && order.delivery_fee > 0) return { label: formatCurrency(order.delivery_fee), isRider: false };
  return { label: 'Rider charges, paid to the rider', isRider: true };
}

export function formatOrderDate(order: Order): string {
  return new Date(order.created_at || Date.now()).toLocaleDateString('en-PK', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function itemImage(item: OrderItem): string | undefined {
  const src = item.product_image || item.product?.primary_image;
  return src && /^https:\/\//i.test(src) ? src : undefined;
}

export function getCustomerConfirmationSubject(order: Order): string {
  return `Thank you! We've received your order #${order.order_number}`;
}

export function generateCustomerOrderConfirmationHtml(order: Order, items?: OrderItem[]): string {
  const name = escapeHtml(order.customer_name);
  const firstName = escapeHtml((order.customer_name || '').trim().split(/\s+/)[0] || order.customer_name);
  const orderNo = escapeHtml(order.order_number);
  const slot = escapeHtml(order.delivery_slot || 'Morning');
  const payment = escapeHtml(order.payment_method || 'Cash on Delivery');
  const area = escapeHtml(order.area_name);
  const city = escapeHtml(order.city || 'Islamabad');
  const notes = escapeHtml(order.delivery_notes || '');
  const delivery = describeDelivery(order);
  const list = (items && items.length > 0 ? items : order.items) || [];
  const itemCount = list.reduce((n, it) => n + (Number(it.quantity) || 0), 0);
  const totalText = formatCurrency(order.total_amount);

  const itemRows = list
    .map((item, i) => {
      const img = itemImage(item);
      const initial = escapeHtml((item.product_name || '?').trim().charAt(0).toUpperCase());
      const lineTotal = formatCurrency(item.subtotal || item.product_price * item.quantity);
      const thumb = img
        ? `<img src="${escapeHtml(img)}" width="56" height="56" alt="" style="display: block; width: 56px; height: 56px; border-radius: 10px; object-fit: cover; border: 1px solid ${C.line};">`
        : `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="56" height="56" align="center" valign="middle" style="width: 56px; height: 56px; border-radius: 10px; background-color: ${C.mint}; color: ${C.green700}; font-family: ${SERIF}; font-size: 22px; font-weight: 700;">${initial}</td></tr></table>`;
      const border = i ? `border-top: 1px solid ${C.line};` : '';
      return `
        <tr>
          <td width="68" valign="middle" style="padding: 12px 12px 12px 0; ${border}">${thumb}</td>
          <td valign="middle" style="padding: 12px 0; ${border} font-family: ${FONT};">
            <div style="font-size: 14px; font-weight: 700; color: ${C.ink};">${escapeHtml(item.product_name)}</div>
            <div style="margin-top: 3px; font-size: 12px; color: ${C.muted};">${formatCurrency(item.product_price)} &times; ${item.quantity}</div>
          </td>
          <td align="right" valign="middle" style="padding: 12px 0 12px 12px; ${border} font-family: ${FONT}; font-size: 14px; font-weight: 700; color: ${C.ink}; white-space: nowrap;">${lineTotal}</td>
        </tr>`;
    })
    .join('');

  const totalLine = delivery.isRider
    ? `${totalText} <span style="font-size: 12px; font-weight: 600; color: ${C.muted};">+ rider charges</span>`
    : totalText;

  const body = `
    <!-- Greeting -->
    <div style="text-align: center;">
      <span style="display: inline-block; padding: 5px 12px; border-radius: 999px; background-color: ${C.mint}; color: ${C.green700}; font-family: ${FONT}; font-size: 12px; font-weight: 700;">&#10003; Order received</span>
      <h1 style="margin: 14px 0 8px; font-family: ${SERIF}; font-size: 26px; line-height: 1.25; color: ${C.ink};">Thank you, ${firstName}!</h1>
      <p style="margin: 0 auto; max-width: 440px; font-family: ${FONT}; font-size: 15px; line-height: 1.6; color: ${C.body};">
        We've received your order <strong style="color: ${C.ink};">#${orderNo}</strong>. Our team is getting it ready, and we'll email you again when it is confirmed and when it is on the way.
      </p>
    </div>

    <div style="height: 24px; line-height: 24px;">&nbsp;</div>
    ${renderTimeline(0)}

    <div style="height: 24px; line-height: 24px;">&nbsp;</div>
    ${renderInfoCard([
      ['Order number', `<span style="color: ${C.green800};">#${orderNo}</span>`],
      ['Order date', escapeHtml(formatOrderDate(order))],
      ['Delivery slot', `${slot} delivery`],
      ['Payment', payment],
    ])}

    <!-- Items -->
    <div style="height: 28px; line-height: 28px;">&nbsp;</div>
    ${renderSectionTitle(`Your order (${itemCount} item${itemCount === 1 ? '' : 's'})`)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      ${itemRows}
    </table>

    <!-- Totals -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top: 8px; border-top: 1px solid ${C.line};">
      <tr>
        <td style="padding: 12px 0 4px; font-family: ${FONT}; font-size: 14px; color: ${C.muted};">Subtotal</td>
        <td align="right" style="padding: 12px 0 4px; font-family: ${FONT}; font-size: 14px; color: ${C.ink};">${formatCurrency(order.subtotal)}</td>
      </tr>${
        order.discount_amount
          ? `
      <tr>
        <td style="padding: 4px 0; font-family: ${FONT}; font-size: 14px; color: ${C.green600};">Spin &amp; Win discount</td>
        <td align="right" style="padding: 4px 0; font-family: ${FONT}; font-size: 14px; font-weight: 700; color: ${C.green600};">&minus; ${formatCurrency(order.discount_amount)}</td>
      </tr>`
          : order.reward_label && !isFreeDeliveryReward(order.reward_label)
            ? `
      <tr>
        <td style="padding: 4px 0; font-family: ${FONT}; font-size: 14px; color: ${C.green600};">Spin &amp; Win reward</td>
        <td align="right" style="padding: 4px 0; font-family: ${FONT}; font-size: 14px; font-weight: 700; color: ${C.green600};">${escapeHtml(order.reward_label)}</td>
      </tr>`
            : ''
      }
      <tr>
        <td style="padding: 4px 0 12px; font-family: ${FONT}; font-size: 14px; color: ${C.muted};">Delivery</td>
        <td align="right" style="padding: 4px 0 12px; font-family: ${FONT}; font-size: 14px; font-weight: 700; color: ${delivery.isRider ? C.amberText : C.green600};">${escapeHtml(delivery.label)}</td>
      </tr>
      <tr>
        <td style="padding: 14px 0; border-top: 2px solid ${C.ink}; font-family: ${FONT}; font-size: 16px; font-weight: 700; color: ${C.ink};">Total to pay</td>
        <td align="right" style="padding: 14px 0; border-top: 2px solid ${C.ink}; font-family: ${FONT}; font-size: 20px; font-weight: 800; color: ${C.green800}; white-space: nowrap;">${totalLine}</td>
      </tr>
    </table>
    ${
      delivery.isRider
        ? `<div style="margin-top: 4px; padding: 10px 14px; border-radius: 10px; background-color: ${C.amberBg}; font-family: ${FONT}; font-size: 12px; line-height: 1.6; color: ${C.amberText};">Delivery to ${area} is by rider. The rider's charge is paid to them in cash at your door, on top of the total above.</div>`
        : ''
    }

    <!-- Delivery -->
    <div style="height: 28px; line-height: 28px;">&nbsp;</div>
    ${renderSectionTitle('Delivering to')}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border: 1px solid ${C.line}; border-left: 4px solid ${C.green600}; border-radius: 10px;">
      <tr>
        <td style="padding: 14px 16px; font-family: ${FONT}; font-size: 14px; line-height: 1.65; color: ${C.body};">
          <strong style="color: ${C.ink};">${name}</strong> &middot; ${escapeHtml(order.customer_phone)}<br>
          ${escapeHtml(order.delivery_address)}<br>
          ${area}, ${city}
          ${notes ? `<div style="margin-top: 8px; font-size: 13px; color: ${C.amberText};"><strong>Note:</strong> ${notes}</div>` : ''}
        </td>
      </tr>
    </table>

    <div style="height: 28px; line-height: 28px;">&nbsp;</div>
    ${renderHelpBlock(order.order_number)}
  `;

  return renderEmailDocument({
    title: `Order #${orderNo} received`,
    preheader: `Order #${orderNo} received: ${itemCount} item${itemCount === 1 ? '' : 's'}, ${totalText}${delivery.isRider ? ' + rider charges' : ''}. ${slot} delivery to ${area}.`,
    eyebrow: 'Order confirmation',
    body,
  });
}

/** Plain-text version (sent alongside the HTML; improves deliverability and accessibility). */
export function generateCustomerOrderConfirmationText(order: Order, items?: OrderItem[]): string {
  const list = (items && items.length > 0 ? items : order.items) || [];
  const delivery = describeDelivery(order);
  const lines = [
    `Thank you, ${order.customer_name}!`,
    '',
    `We've received your order #${order.order_number}. We'll email you again when it is confirmed and when it is on the way.`,
    '',
    `Order number: #${order.order_number}`,
    `Order date: ${formatOrderDate(order)}`,
    `Delivery slot: ${order.delivery_slot || 'Morning'} delivery`,
    `Payment: ${order.payment_method || 'Cash on Delivery'}`,
    '',
    'YOUR ORDER',
    ...list.map((it) => `- ${it.product_name}: ${formatCurrency(it.product_price)} x ${it.quantity} = ${formatCurrency(it.subtotal || it.product_price * it.quantity)}`),
    '',
    `Subtotal: ${formatCurrency(order.subtotal)}`,
    ...(order.discount_amount ? [`Spin & Win discount: -${formatCurrency(order.discount_amount)}`] : []),
    ...(order.reward_label && !order.discount_amount && !isFreeDeliveryReward(order.reward_label)
      ? [`Spin & Win reward: ${order.reward_label}`]
      : []),
    `Delivery: ${delivery.label}`,
    `Total to pay: ${formatCurrency(order.total_amount)}${delivery.isRider ? ' + rider charges (paid to the rider)' : ''}`,
    '',
    'DELIVERING TO',
    `${order.customer_name}, ${order.customer_phone}`,
    order.delivery_address,
    `${order.area_name}, ${order.city || 'Islamabad'}`,
    ...(order.delivery_notes ? [`Note: ${order.delivery_notes}`] : []),
    '',
    `Need to change something? WhatsApp or call ${PHONE_DISPLAY}, or reply to this email.`,
    '',
    'Farm Fresh Dairy Products',
    `${siteUrl()} | ${supportEmail()}`,
  ];
  return lines.join('\n');
}
