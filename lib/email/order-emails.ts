if (typeof window !== 'undefined') {
  throw new Error('This module can only be used on the server side.');
}
import { Order, OrderItem, OrderStatus } from '@/lib/types';
import { createAdminClient } from '@/lib/supabase/admin';
import { getResendClient, getFromEmail, getAdminOrderEmail } from './resend';
import {
  generateCustomerOrderConfirmationHtml,
  generateCustomerOrderConfirmationText,
  getCustomerConfirmationSubject,
} from './templates/CustomerOrderConfirmationEmail';
import { generateAdminNewOrderHtml, generateAdminNewOrderText } from './templates/AdminNewOrderEmail';
import {
  generateCustomerOrderStatusHtml,
  generateCustomerOrderStatusText,
  getStatusEmailSubject,
} from './templates/CustomerOrderStatusEmail';
import { supportEmail } from './templates/layout';
import { inlineRemoteImages } from './inline-images';

export type EmailNotificationType =
  | 'CUSTOMER_ORDER_CONFIRMATION'
  | 'ADMIN_NEW_ORDER'
  | 'CUSTOMER_ORDER_STATUS_CONFIRMED'
  | 'CUSTOMER_ORDER_STATUS_OUT_FOR_DELIVERY'
  | 'CUSTOMER_ORDER_STATUS_DELIVERED'
  | 'CUSTOMER_ORDER_STATUS_CANCELLED'
  | 'CUSTOMER_ORDER_STATUS_UPDATE';

export interface EmailSendResult {
  recipient: string;
  type: EmailNotificationType;
  success: boolean;
  messageId?: string;
  skipped?: boolean;
  error?: string;
}

/**
 * Validates email format strictly
 */
export function isValidEmail(email?: string | null): boolean {
  if (!email || typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (trimmed.length < 5 || trimmed.length > 254) return false;
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  return emailRegex.test(trimmed);
}

/**
 * Checks if a specific email notification has already been successfully sent for this order.
 */
async function hasNotificationBeenSent(
  orderId: string,
  emailType: EmailNotificationType,
  recipient: string
): Promise<boolean> {
  try {
    const adminClient = createAdminClient();
    if (!adminClient) return false;

    const { data, error } = await adminClient
      .from('order_email_notifications')
      .select('id, status')
      .eq('order_id', orderId)
      .eq('email_type', emailType)
      .eq('recipient', recipient.toLowerCase().trim())
      .eq('status', 'SENT')
      .maybeSingle();

    if (error) {
      console.warn('[Deduplication Check Notice]:', error.message);
      return false;
    }

    return !!data;
  } catch (err) {
    console.warn('[Email Deduplication Check Warning]:', err);
    return false;
  }
}

/**
 * Records or updates the email notification state in Supabase.
 */
async function logNotificationAttempt(
  orderId: string,
  emailType: EmailNotificationType,
  recipient: string,
  status: 'SENT' | 'FAILED' | 'PENDING',
  providerMessageId?: string | null,
  error?: string | null
): Promise<void> {
  try {
    const adminClient = createAdminClient();
    if (!adminClient) return;

    const normalizedRecipient = recipient.toLowerCase().trim();

    // Upsert notification tracking record
    const { error: upsertError } = await adminClient
      .from('order_email_notifications')
      .upsert(
        {
          order_id: orderId,
          email_type: emailType,
          recipient: normalizedRecipient,
          status,
          provider_message_id: providerMessageId || null,
          last_error: error || null,
          sent_at: status === 'SENT' ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: 'order_id,email_type,recipient',
        }
      );

    if (upsertError) {
      console.warn('[Email Log Database Upsert Notice]:', upsertError.message);
    }
  } catch (err) {
    console.warn('[Email Log Notification Warning]:', err);
  }
}

/**
 * Sends the email with its inline images. If the provider rejects it (for example an attachment
 * problem), the same email is sent again without attachments, using normal image links, so the
 * customer always gets it no matter how many products the order has.
 */
async function sendWithInlineFallback(
  resend: NonNullable<ReturnType<typeof getResendClient>>,
  payload: Parameters<NonNullable<ReturnType<typeof getResendClient>>['emails']['send']>[0] & { html: string },
  plainHtml?: string
) {
  const hasAttachments = Array.isArray((payload as any).attachments) && (payload as any).attachments.length > 0;
  try {
    const first = await resend.emails.send(payload);
    if (!first.error || !hasAttachments) return first;
    console.warn('[Email] Send with inline images failed, retrying without them:', first.error.message);
  } catch (err: any) {
    if (!hasAttachments) throw err;
    console.warn('[Email] Send with inline images threw, retrying without them:', err?.message || err);
  }
  const { attachments: _drop, ...rest } = payload as any;
  return resend.emails.send({ ...rest, html: plainHtml || rest.html });
}

/**
 * Sends customer order confirmation and admin alert emails.
 * Guarantees idempotency and safe error isolation (never crashes order flow).
 */
export async function sendOrderEmails({
  order,
  items,
  adminWarning,
}: {
  order: Order;
  items?: OrderItem[];
  /** Shown at the top of the admin alert, e.g. when the order items could not be saved. */
  adminWarning?: string;
}): Promise<{
  customerResult: EmailSendResult;
  adminResult: EmailSendResult;
}> {
  const resend = getResendClient();
  const fromEmail = getFromEmail();
  const adminEmail = getAdminOrderEmail();
  const customerEmail = (order.customer_email || '').trim().toLowerCase();

  const customerResult: EmailSendResult = {
    recipient: customerEmail,
    type: 'CUSTOMER_ORDER_CONFIRMATION',
    success: false,
  };

  const adminResult: EmailSendResult = {
    recipient: adminEmail,
    type: 'ADMIN_NEW_ORDER',
    success: false,
  };

  // Customer and admin emails go out in parallel.
  const sendCustomer = async () => {
    // -------------------------------------------------------------
    // 1. CUSTOMER CONFIRMATION EMAIL
    // -------------------------------------------------------------
    if (!isValidEmail(customerEmail)) {
      customerResult.skipped = true;
      customerResult.error = 'No valid customer email provided.';
      console.log(`[Email Dispatch] Customer email skipped (no email provided for order #${order.order_number})`);
    } else {
      try {
        const alreadySent = await hasNotificationBeenSent(order.id, 'CUSTOMER_ORDER_CONFIRMATION', customerEmail);

        if (alreadySent) {
          customerResult.skipped = true;
          customerResult.success = true;
          console.log(`[Email Dispatch] Customer email already sent previously for order #${order.order_number}`);
        } else if (!resend) {
          customerResult.error = 'Resend API key not configured.';
          console.warn(`[Email Dispatch] Resend API key is missing. Skipping customer confirmation email to ${customerEmail}`);
        } else {
          const subject = getCustomerConfirmationSubject(order);
          const html = generateCustomerOrderConfirmationHtml(order, items);
          const text = generateCustomerOrderConfirmationText(order, items);

          console.log(`[Email Dispatch] Sending customer confirmation email from "${fromEmail}" to "${customerEmail}"...`);
          const inlined = await inlineRemoteImages(html);
          const response = await sendWithInlineFallback(resend, {
            from: fromEmail,
            to: customerEmail,
            replyTo: supportEmail(),
            subject,
            html: inlined.html,
            text,
            attachments: inlined.attachments,
          }, html);

          if (response.error) {
            console.error(`[Email Dispatch Error] Resend customer email error:`, response.error);
            customerResult.error = response.error.message;
            await logNotificationAttempt(
              order.id,
              'CUSTOMER_ORDER_CONFIRMATION',
              customerEmail,
              'FAILED',
              null,
              response.error.message
            );
          } else if (response.data?.id) {
            console.log(`[Email Dispatch Success] Customer email sent! Resend Message ID: ${response.data.id}`);
            customerResult.success = true;
            customerResult.messageId = response.data.id;
            await logNotificationAttempt(
              order.id,
              'CUSTOMER_ORDER_CONFIRMATION',
              customerEmail,
              'SENT',
              response.data.id,
              null
            );
          }
        }
      } catch (err: any) {
        console.error('[Customer Email Exception]:', err?.message || err);
        customerResult.error = err?.message || 'Email delivery exception';
        await logNotificationAttempt(
          order.id,
          'CUSTOMER_ORDER_CONFIRMATION',
          customerEmail,
          'FAILED',
          null,
          customerResult.error
        );
      }
    }
  };

  const sendAdmin = async () => {
    // -------------------------------------------------------------
    // 2. ADMIN NEW ORDER NOTIFICATION EMAIL
    // -------------------------------------------------------------
    try {
      const alreadySent = await hasNotificationBeenSent(order.id, 'ADMIN_NEW_ORDER', adminEmail);

      if (alreadySent) {
        adminResult.skipped = true;
        adminResult.success = true;
        console.log(`[Email Dispatch] Admin alert already sent previously for order #${order.order_number}`);
      } else if (!resend) {
        adminResult.error = 'Resend API key not configured.';
        console.warn(`[Email Dispatch] Resend API key is missing. Skipping admin alert email to ${adminEmail}`);
      } else {
        const subject = `${adminWarning ? '⚠️ Check order' : '🛒 New Order Received'} — #${order.order_number}`;
        const html = generateAdminNewOrderHtml(order, items, adminWarning);
        const text = generateAdminNewOrderText(order, items, adminWarning);

        console.log(`[Email Dispatch] Sending admin order alert from "${fromEmail}" to "${adminEmail}"...`);
        const inlined = await inlineRemoteImages(html);
        const response = await sendWithInlineFallback(resend, {
          from: fromEmail,
          to: adminEmail,
          // Replying to the alert goes straight to the customer when they left an email.
          ...(isValidEmail(customerEmail) ? { replyTo: customerEmail } : {}),
          subject,
          html: inlined.html,
          text,
          attachments: inlined.attachments,
        }, html);

        if (response.error) {
          console.error(`[Email Dispatch Error] Resend admin alert error:`, response.error);
          adminResult.error = response.error.message;
          await logNotificationAttempt(
            order.id,
            'ADMIN_NEW_ORDER',
            adminEmail,
            'FAILED',
            null,
            response.error.message
          );
        } else if (response.data?.id) {
          console.log(`[Email Dispatch Success] Admin alert email sent! Resend Message ID: ${response.data.id}`);
          adminResult.success = true;
          adminResult.messageId = response.data.id;
          await logNotificationAttempt(
            order.id,
            'ADMIN_NEW_ORDER',
            adminEmail,
            'SENT',
            response.data.id,
            null
          );
        }
      }
    } catch (err: any) {
      console.error('[Admin Email Exception]:', err?.message || err);
      adminResult.error = err?.message || 'Admin email delivery exception';
      await logNotificationAttempt(
        order.id,
        'ADMIN_NEW_ORDER',
        adminEmail,
        'FAILED',
        null,
        adminResult.error
      );
    }
  };

  await Promise.all([sendCustomer(), sendAdmin()]);

  return { customerResult, adminResult };
}

/**
 * Sends order status update emails to the customer upon lifecycle state transitions.
 * Guaranteed idempotent: repeated calls with identical status will NOT send duplicate emails.
 */
export async function sendStatusUpdateEmail({
  order,
  newStatus,
}: {
  order: Order;
  newStatus: OrderStatus;
}): Promise<EmailSendResult> {
  const customerEmail = (order.customer_email || '').trim().toLowerCase();
  const emailType: EmailNotificationType =
    newStatus === 'Confirmed'
      ? 'CUSTOMER_ORDER_STATUS_CONFIRMED'
      : newStatus === 'Out for Delivery'
      ? 'CUSTOMER_ORDER_STATUS_OUT_FOR_DELIVERY'
      : newStatus === 'Delivered'
      ? 'CUSTOMER_ORDER_STATUS_DELIVERED'
      : newStatus === 'Cancelled'
      ? 'CUSTOMER_ORDER_STATUS_CANCELLED'
      : 'CUSTOMER_ORDER_STATUS_UPDATE';

  const result: EmailSendResult = {
    recipient: customerEmail,
    type: emailType,
    success: false,
  };

  if (!isValidEmail(customerEmail)) {
    result.skipped = true;
    result.error = 'No customer email provided for status notification.';
    return result;
  }

  try {
    const alreadySent = await hasNotificationBeenSent(order.id, emailType, customerEmail);

    if (alreadySent) {
      result.skipped = true;
      result.success = true;
      console.log(`[Status Email] Status email "${newStatus}" already sent previously for order #${order.order_number}`);
      return result;
    }

    const resend = getResendClient();
    if (!resend) {
      result.error = 'Resend API key not configured.';
      console.warn(`[Status Email] Resend API key is missing. Skipping status email to ${customerEmail}`);
      return result;
    }

    const fromEmail = getFromEmail();
    const subject = getStatusEmailSubject(order.order_number, newStatus);
    const html = generateCustomerOrderStatusHtml(order, newStatus);
    const text = generateCustomerOrderStatusText(order, newStatus);

    console.log(`[Status Email] Sending "${newStatus}" status email to "${customerEmail}"...`);
    const inlined = await inlineRemoteImages(html);
    const response = await sendWithInlineFallback(resend, {
      from: fromEmail,
      to: customerEmail,
      replyTo: supportEmail(),
      subject,
      html: inlined.html,
      text,
      attachments: inlined.attachments,
    }, html);

    if (response.error) {
      console.error(`[Status Email Error] Resend status email error:`, response.error);
      result.error = response.error.message;
      await logNotificationAttempt(order.id, emailType, customerEmail, 'FAILED', null, response.error.message);
    } else if (response.data?.id) {
      console.log(`[Status Email Success] Status email sent! Resend Message ID: ${response.data.id}`);
      result.success = true;
      result.messageId = response.data.id;
      await logNotificationAttempt(order.id, emailType, customerEmail, 'SENT', response.data.id, null);
    }
  } catch (err: any) {
    console.error('[Status Email Exception]:', err?.message || err);
    result.error = err?.message || 'Status email delivery exception';
    await logNotificationAttempt(order.id, emailType, customerEmail, 'FAILED', null, result.error);
  }

  return result;
}
