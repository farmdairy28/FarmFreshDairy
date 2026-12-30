import { Category } from '@/lib/types';
import { BUSINESS, humanList } from './site';
import { DELIVERY_AREAS, DeliveryAreaSEO } from './deliveryAreas';

import type { FAQItem } from './faqs-dairy';

export type { FAQItem };
export { DAIRY_FAQS } from './faqs-dairy';

/**
 * Customer FAQ content. Answers use only facts already published on the site
 * (delivery zones and slots, payment method, contact details) plus live category
 * data, so they stay accurate as the catalogue changes.
 */

const slots = `morning (${BUSINESS.deliverySlots.morning}) or evening (${BUSINESS.deliverySlots.evening})`;
const freeZones = humanList([...BUSINESS.freeDeliveryZones]);

function rawalpindiAreas(): string {
  const names = DELIVERY_AREAS.filter((a) => a.city === 'Rawalpindi').map((a) => a.shortName);
  return humanList([...names, 'Bahria Town']);
}

function categorySentence(categories: Category[]): string {
  if (categories.length === 0) return 'fresh farm products';
  return humanList(categories.map((c) => c.name));
}

/** Marketplace-level questions shown on the homepage (before the dairy FAQs). */
export function marketplaceFaqs(categories: Category[]): FAQItem[] {
  return [
    {
      question: 'What farm products can I buy from Farm Fresh Dairy Products?',
      answer: `We currently offer ${categories.length > 0 ? `${categories.length} categories: ` : ''}${categorySentence(categories)}. Every product is listed with its price and unit on our products page, and new farm products appear there as soon as they are added.`,
    },
    {
      question: 'Where can I buy fresh farm products in Islamabad?',
      answer: `Order online at www.farmfreshdairyproducts.com, on WhatsApp or by calling ${BUSINESS.phoneDisplay}. Our farm hub is on ${BUSINESS.streetAddress}, Islamabad, and we deliver to homes across Islamabad, with free doorstep delivery in ${freeZones}.`,
    },
    {
      question: 'Do you deliver fresh farm products in Rawalpindi?',
      answer: `Yes. Orders in Rawalpindi, including ${rawalpindiAreas()}, are delivered by our rider. Delivery charges for these areas are as per rider.`,
    },
    {
      question: 'How do I order farm products online?',
      answer: `Add products to your cart on our website, then check out with your name, phone number, delivery address and a ${slots} delivery slot. Payment is cash on delivery. You can also place the same order on WhatsApp or by phone at ${BUSINESS.phoneDisplay}.`,
    },
  ];
}

/** City landing page questions (Islamabad / Rawalpindi). */
export function cityFaqs(city: 'Islamabad' | 'Rawalpindi', categories: Category[]): FAQItem[] {
  const categoriesText = categorySentence(categories);
  if (city === 'Islamabad') {
    return [
      {
        question: 'Where can I buy fresh farm products in Islamabad?',
        answer: `Farm Fresh Dairy Products sells ${categoriesText} online with home delivery across Islamabad. Our farm hub is on ${BUSINESS.streetAddress}, and you can order on the website, on WhatsApp or by calling ${BUSINESS.phoneDisplay}.`,
      },
      {
        question: 'Is delivery free in Islamabad?',
        answer: `Doorstep delivery is free in ${freeZones}. Other Islamabad sectors and societies, such as the F, G and E sectors, DHA and Bahria Town, are delivered by rider, with charges as per rider.`,
      },
      {
        question: 'When are farm products delivered in Islamabad?',
        answer: `You choose a delivery slot at checkout: ${slots}.`,
      },
      {
        question: 'How do I pay for my order?',
        answer: 'All orders are cash on delivery. You pay the rider when your products arrive.',
      },
    ];
  }
  return [
    {
      question: 'Do you deliver fresh farm products in Rawalpindi?',
      answer: `Yes. We deliver ${categoriesText} to Rawalpindi, including ${rawalpindiAreas()}. Rawalpindi orders are delivered by our rider.`,
    },
    {
      question: 'How much is delivery to Rawalpindi?',
      answer: `Delivery to Rawalpindi is handled by rider and charges are as per rider. Message us on WhatsApp or call ${BUSINESS.phoneDisplay} to ask about the charge for your area before you order.`,
    },
    {
      question: 'How do I order farm products in Rawalpindi?',
      answer: `Add products to your cart on our website and check out with your Rawalpindi address, or send your order on WhatsApp or by phone at ${BUSINESS.phoneDisplay}. Payment is cash on delivery.`,
    },
    {
      question: 'When are orders delivered in Rawalpindi?',
      answer: `You choose a delivery slot at checkout: ${slots}.`,
    },
  ];
}

/** Questions for one delivery-area page, built from that area's own delivery facts. */
export function areaFaqs(area: DeliveryAreaSEO, categories: Category[]): FAQItem[] {
  const free = area.deliveryType === 'Free Doorstep Delivery';
  return [
    {
      question: `Do you deliver fresh milk and farm products in ${area.shortName}, ${area.city}?`,
      answer: `Yes. We deliver ${categorySentence(categories)} to homes and offices in ${area.name}, ${area.city}, including ${humanList(area.landmarks)}.`,
    },
    {
      question: `How much is delivery to ${area.shortName}?`,
      answer: free
        ? `Doorstep delivery to ${area.shortName} is free, whatever the order size.`
        : `${area.shortName} is served by our rider from the farm in Chak Shahzad, and delivery charges are as per rider. Message us on WhatsApp or call ${BUSINESS.phoneDisplay} to confirm the charge before you order.`,
    },
    {
      question: `When do orders arrive in ${area.shortName}?`,
      answer: `Our usual rider timings in ${area.shortName} are ${area.deliveryTimeMorning} in the morning and ${area.deliveryTimeEvening} in the evening. You choose the morning or evening slot at checkout.`,
    },
    {
      question: `How do I order and pay in ${area.shortName}?`,
      answer: `Order on our website, on WhatsApp or by phone at ${BUSINESS.phoneDisplay}, with your ${area.shortName} address. Payment is cash on delivery.`,
    },
  ];
}
