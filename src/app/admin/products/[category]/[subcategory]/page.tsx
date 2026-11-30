import { CATEGORIES_MAP } from '@/lib/types';
import SubcategoryProductsClient from './client';

export function generateStaticParams() {
  const params: { category: string; subcategory: string }[] = [];
  for (const [category, subs] of Object.entries(CATEGORIES_MAP)) {
    for (const subcategory of subs) {
      params.push({ category, subcategory });
    }
  }
  return params;
}

export default async function SubcategoryProductsPage({
  params,
}: {
  params: Promise<{ category: string; subcategory: string }>;
}) {
  const { category, subcategory } = await params;
  return <SubcategoryProductsClient category={category} subcategory={subcategory} />;
}
