import React from 'react';
import { Testimonial } from '@/lib/types';
import { CustomerReviews } from '@/components/reviews/CustomerReviews';

export function TestimonialSection({ testimonials }: { testimonials: Testimonial[] }) {
  // Real reviews only; with none the section still offers "Write a review" so the first one can come in
  const displayReviews = testimonials || [];

  return (
    <CustomerReviews
      initialReviews={displayReviews}
      title="Kind Words From Our Customers"
      subtitle="Read verified reviews from families across Islamabad and share your own experience with Farm Fresh Dairy."
      eyebrow="COMMUNITY VOICE & REVIEWS"
    />
  );
}
