'use client';

import { Toaster } from '@/components/ui/toaster';

export default function ShippingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster />
    </>
  );
}
