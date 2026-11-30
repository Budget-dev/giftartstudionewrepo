"use client";

import React from 'react';
import { Medal, Sparkles, Heart, Truck } from 'lucide-react';

interface MobileFooterPromoProps {
  cms?: any;
}

const TRUST_ITEMS = [
  { icon: Medal, label: 'Premium Quality' },
  { icon: Sparkles, label: 'Unique & Personalised' },
  { icon: Heart, label: 'Loved by Thousands' },
  { icon: Truck, label: 'Fast & Free Delivery' },
];

export function MobileFooterPromo({ cms }: MobileFooterPromoProps) {
  const isVisible = cms?.isVisible !== false;
  if (!isVisible) return null;

  return (
    <section className="md:hidden px-4 pb-6 pt-5 bg-white space-y-5">
      {/* Brand Logo Header */}
      <div className="flex flex-col items-center">
        <img
          src="/giftartstudio-wordmark.png"
          alt="GiftArtStudio - Make It Personal!"
          className="h-10 w-auto object-contain"
        />
      </div>

      {/* Trust Features Row */}
      <div className="grid grid-cols-4 gap-2">
        {TRUST_ITEMS.map((item, i) => (
          <div key={i} className="flex flex-col items-center text-center space-y-3">
            <div className="w-12 h-12 rounded-full border border-slate-100 flex items-center justify-center text-[#1E1B4B] shadow-sm">
              <item.icon className="h-6 w-6 stroke-[1.5]" />
            </div>
            <p className="text-[10px] font-bold text-[#1E1B4B] leading-tight px-1">
              {item.label}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
