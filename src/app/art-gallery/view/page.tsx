'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import ArtworkClient from '../[id]/artwork-client';

function DynamicArtworkView() {
  const searchParams = useSearchParams();
  const [targetId, setTargetId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('id') || '';
    }
    return '';
  });

  useEffect(() => {
    const qId = searchParams?.get('id');
    if (qId) setTargetId(qId);
  }, [searchParams]);

  if (!targetId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600" />
      </div>
    );
  }

  return <ArtworkClient id={targetId} />;
}

export default function ArtworkViewPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600" />
      </div>
    }>
      <DynamicArtworkView />
    </Suspense>
  );
}
