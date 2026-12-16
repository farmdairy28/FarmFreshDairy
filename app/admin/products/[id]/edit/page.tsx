import React from 'react';
import { notFound } from 'next/navigation';
import { getProductById } from '@/lib/supabase/api';
import { ProductForm } from '@/components/admin/ProductForm';

export default async function EditProductPage({ params }: { params: { id: string } }) {
  const product = await getProductById(params.id);
  if (!product) notFound();

  return <ProductForm initialProduct={product} />;
}
