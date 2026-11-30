import { CATEGORIES_MAP } from '@/lib/types';
import AdminCategoryProductsClient from './client';

export function generateStaticParams() {
  return Object.keys(CATEGORIES_MAP).map((category) => ({ category }));
}

export default async function AdminCategoryProductsPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  return <AdminCategoryProductsClient categorySlug={category} />;
}
