import { SOCIAL_LINKS } from '@/lib/constants';
import { escapeHtml } from './sanitize';

/**
 * Shared building blocks for every transactional email.
 *
 * Email clients only render a narrow subset of HTML/CSS, so everything here is
 * table based with inline styles (no flexbox, no <style> dependent layout, no
 * web fonts). Outlook ignores border-radius and shadows; the layout still reads
 * correctly without them.
 */

export const C = {
  green900: '#084824',
  green800: '#0B532C',
  green700: '#0D6338',
  green600: '#15803D',
  mint: '#ECFDF5',
  mintBorder: '#CFEBDD',
  gold: '#FFD200',
  cream: '#FFF8E1',
  ink: '#14231B',
  body: '#425249',
  muted: '#6B7C73',
  line: '#E6ECE8',
  page: '#F3F6F1',
  card: '#FFFFFF',
  amberBg: '#FFF7E6',
  amberText: '#8A5300',
  redBg: '#FEF2F2',
  redText: '#991B1B',
} as const;

export const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
export const SERIF = "Georgia, 'Times New Roman', serif";

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || 'https://www.farmfreshdairyproducts.com').replace(/\/$/, '');
}

/** Inbox customers can reply to (orders@ is a send-only address). */
export function supportEmail(): string {
  const fromEnv = (process.env.NEXT_PUBLIC_SUPPORT_EMAIL || process.env.ADMIN_ORDER_EMAIL || '').trim().replace(/^["']+|["']+$/g, '');
  return fromEnv || SOCIAL_LINKS.email;
}

export const PHONE_DISPLAY = SOCIAL_LINKS.phoneDisplay;
const PHONE_INTL = `92${SOCIAL_LINKS.phoneRaw.replace(/^0/, '')}`;
export const TEL_LINK = `tel:+${PHONE_INTL}`;

export function whatsappLink(orderNumber?: string): string {
  const text = orderNumber
    ? `Hi Farm Fresh Dairy, I have a question about my order #${orderNumber}.`
    : 'Hi Farm Fresh Dairy, I have a question.';
  return `https://wa.me/${PHONE_INTL}?text=${encodeURIComponent(text)}`;
}

/** Bulletproof (table based) button that also renders in Outlook. */
export function renderButton(href: string, label: string, variant: 'primary' | 'secondary' = 'primary'): string {
  const primary = variant === 'primary';
  const bg = primary ? C.green800 : C.card;
  const color = primary ? '#FFFFFF' : C.green800;
  const border = primary ? C.green800 : C.mintBorder;
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="display: inline-table; margin: 4px;">
      <tr>
        <td align="center" bgcolor="${bg}" style="border-radius: 999px; border: 1px solid ${border}; background-color: ${bg};">
          <a href="${escapeHtml(href)}" target="_blank" style="display: inline-block; padding: 12px 22px; font-family: ${FONT}; font-size: 14px; font-weight: 700; color: ${color}; text-decoration: none; border-radius: 999px;">${label}</a>
        </td>
      </tr>
    </table>`;
}

const TIMELINE_STEPS = ['Received', 'Confirmed', 'Out for delivery', 'Delivered'];

/** Four-step progress tracker. `current` is the index of the step the order is at. */
export function renderTimeline(current: number): string {
  const cells = TIMELINE_STEPS.map((label, i) => {
    const done = i <= current;
    const isCurrent = i === current;
    const dotBg = done ? C.green600 : '#FFFFFF';
    const dotBorder = done ? C.green600 : '#C9D4CE';
    const dotColor = done ? '#FFFFFF' : '#9AA9A1';
    const mark = done && !isCurrent ? '&#10003;' : String(i + 1);
    return `
      <td width="25%" align="center" valign="top" style="padding: 0 2px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
          <tr>
            <td align="center" valign="middle" width="28" height="28" style="width: 28px; height: 28px; border-radius: 50%; background-color: ${dotBg}; border: 2px solid ${dotBorder}; color: ${dotColor}; font-family: ${FONT}; font-size: 12px; font-weight: 700; line-height: 28px; text-align: center;${isCurrent ? ` box-shadow: 0 0 0 4px ${C.mint};` : ''}">${mark}</td>
          </tr>
        </table>
        <div style="margin-top: 8px; font-family: ${FONT}; font-size: 12px; line-height: 1.3; font-weight: ${isCurrent ? 700 : 500}; color: ${done ? C.ink : C.muted};">${label}</div>
      </td>`;
  }).join('');

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: ${C.mint}; border: 1px solid ${C.mintBorder}; border-radius: 14px;">
      <tr>
        <td style="padding: 18px 10px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${cells}</tr></table>
        </td>
      </tr>
    </table>`;
}

/** Label / value rows inside a light card. Values must already be escaped. */
export function renderInfoCard(rows: Array<[string, string]>): string {
  const body = rows
    .map(
      ([label, value], i) => `
        <tr>
          <td style="padding: 10px 16px; font-family: ${FONT}; font-size: 13px; color: ${C.muted}; white-space: nowrap;${i ? ` border-top: 1px solid ${C.line};` : ''}">${label}</td>
          <td align="right" style="padding: 10px 16px; font-family: ${FONT}; font-size: 13px; font-weight: 600; color: ${C.ink};${i ? ` border-top: 1px solid ${C.line};` : ''}">${value}</td>
        </tr>`
    )
    .join('');
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FAFCFA; border: 1px solid ${C.line}; border-radius: 12px;">
      ${body}
    </table>`;
}

export function renderSectionTitle(text: string): string {
  return `<div style="margin: 0 0 10px; font-family: ${FONT}; font-size: 12px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: ${C.muted};">${text}</div>`;
}

export function renderHelpBlock(orderNumber?: string, heading = 'Need to change something?'): string {
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: ${C.cream}; border-radius: 14px;">
      <tr>
        <td align="center" style="padding: 22px 18px;">
          <div style="font-family: ${SERIF}; font-size: 17px; font-weight: 700; color: ${C.ink};">${heading}</div>
          <div style="margin: 6px 0 14px; font-family: ${FONT}; font-size: 13px; line-height: 1.6; color: ${C.body};">Message or call us on <strong style="color: ${C.green800};">${PHONE_DISPLAY}</strong>, or just reply to this email.</div>
          ${renderButton(whatsappLink(orderNumber), 'WhatsApp us')}
          ${renderButton(TEL_LINK, `Call ${PHONE_DISPLAY}`, 'secondary')}
        </td>
      </tr>
    </table>`;
}

/**
 * Full HTML document: hidden preheader (the preview line inboxes show next to
 * the subject), header, the given body rows and the footer.
 */
export function renderEmailDocument({
  title,
  preheader,
  eyebrow,
  body,
}: {
  title: string;
  preheader: string;
  eyebrow: string;
  body: string;
}): string {
  // Spacer characters stop inboxes from pulling body text into the preview after the preheader.
  const previewPad = '&#847;&zwnj;&nbsp;'.repeat(60);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>${title}</title>
</head>
<body style="margin: 0; padding: 0; background-color: ${C.page}; -webkit-font-smoothing: antialiased; -webkit-text-size-adjust: 100%;">
  <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; color: transparent; mso-hide: all;">${preheader}${previewPad}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: ${C.page};">
    <tr>
      <td align="center" style="padding: 28px 12px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; background-color: ${C.card}; border-radius: 18px; border: 1px solid ${C.line}; overflow: hidden;">
          <tr><td>${renderBrandHeader(eyebrow)}</td></tr>
          <tr><td style="padding: 30px 28px 8px;">${body}</td></tr>
          <tr><td>${renderBrandFooter()}</td></tr>
        </table>
        <div style="max-width: 600px; margin: 14px auto 0; font-family: ${FONT}; font-size: 11px; line-height: 1.6; color: #93A29A; text-align: center;">
          You are receiving this email because an order was placed on <a href="${siteUrl()}" style="color: #93A29A;">${siteUrl().replace(/^https?:\/\//, '')}</a>.
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderBrandHeader(eyebrow: string): string {
  const logo = `${siteUrl()}/icon.png`;
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.green900}" style="background-color: ${C.green900}; background-image: linear-gradient(135deg, ${C.green900} 0%, ${C.green700} 100%);">
      <tr>
        <td align="center" style="padding: 28px 24px 24px;">
          <a href="${siteUrl()}" target="_blank" style="text-decoration: none;">
            <img src="${logo}" width="64" height="64" alt="Farm Fresh Dairy" style="display: block; margin: 0 auto 12px; width: 64px; height: 64px; border-radius: 50%; border: 3px solid #FFFFFF; background-color: #FFFFFF;">
          </a>
          <div style="font-family: ${SERIF}; font-size: 22px; font-weight: 700; color: #FFFFFF; letter-spacing: 0.3px;">Farm Fresh Dairy</div>
          <div style="margin-top: 6px; font-family: ${FONT}; font-size: 11px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: ${C.gold};">${eyebrow}</div>
        </td>
      </tr>
    </table>`;
}

export function renderBrandFooter(): string {
  const site = siteUrl();
  const support = supportEmail();
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F7FAF7; border-top: 1px solid ${C.line}; margin-top: 22px;">
      <tr>
        <td align="center" style="padding: 24px 24px 26px; font-family: ${FONT};">
          <div style="font-family: ${SERIF}; font-size: 15px; font-weight: 700; color: ${C.green800};">Farm Fresh Dairy Products</div>
          <div style="margin-top: 8px; font-size: 12px; line-height: 1.8; color: ${C.body};">
            WhatsApp &amp; call: <a href="${TEL_LINK}" style="color: ${C.green800}; font-weight: 700; text-decoration: none;">${PHONE_DISPLAY}</a><br>
            Email: <a href="mailto:${escapeHtml(support)}" style="color: ${C.green800}; font-weight: 700; text-decoration: none;">${escapeHtml(support)}</a><br>
            Morning &amp; evening delivery across Islamabad &amp; Rawalpindi
          </div>
          <div style="margin-top: 12px; font-size: 12px;">
            <a href="${site}" target="_blank" style="color: ${C.green700}; text-decoration: underline;">Visit our shop</a>
            <span style="color: #B5C2BB;">&nbsp;&middot;&nbsp;</span>
            <a href="${escapeHtml(SOCIAL_LINKS.facebook)}" target="_blank" style="color: ${C.green700}; text-decoration: underline;">Facebook</a>
            <span style="color: #B5C2BB;">&nbsp;&middot;&nbsp;</span>
            <a href="${escapeHtml(SOCIAL_LINKS.instagram)}" target="_blank" style="color: ${C.green700}; text-decoration: underline;">Instagram</a>
          </div>
          <div style="margin-top: 12px; font-size: 11px; color: #8E9D95;">Pure cow milk &middot; No preservatives &middot; Direct from our farm</div>
        </td>
      </tr>
    </table>`;
}
