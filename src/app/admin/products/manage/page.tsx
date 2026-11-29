"use client";

import { Suspense, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useDoc, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';
import { ProductEditor } from '@/components/admin/product-form-dialog';

function ManageProductContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const db = useFirestore();

  const productId = searchParams.get('id') || '';
  const defaultCategory = searchParams.get('category') || 'personalized-gifts';
  const defaultSubcategory = searchParams.get('subcategory') || '';
  const backHref = searchParams.get('returnTo') || '/admin/products';

  const productRef = useMemo(
    () => (db && productId ? doc(db, 'products', productId) : null),
    [db, productId]
  );
  const { data: productToEdit, loading } = useDoc<any>(productRef);

  if (productId && loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-400">
        <Loader2 className="w-7 h-7 animate-spin text-purple-600" />
        <p className="text-xs font-bold uppercase tracking-wider">Loading product details...</p>
      </div>
    );
  }

  return (
    <ProductEditor
      mode="page"
      productToEdit={productId ? productToEdit : null}
      defaultCategory={defaultCategory}
      defaultSubcategory={defaultSubcategory}
      backHref={backHref}
      onSuccess={() => router.push(backHref)}
      onCancel={() => router.push(backHref)}
    />
  );
}

export default function ManageProductPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center text-slate-400 text-xs font-bold">
          Loading Product Studio...
        </div>
      }
    >
      <ManageProductContent />
    </Suspense>
  );
}
