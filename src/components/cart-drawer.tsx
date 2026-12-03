'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/lib/store/cart-context';
import { useUser } from '@/firebase';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  Truck,
  ShieldCheck,
} from 'lucide-react';
import { getOptimizedImageUrl } from '@/lib/image-optimizer';

export function CartDrawer() {
  const router = useRouter();
  const { user } = useUser();
  const {
    cart,
    cartCount,
    subtotal,
    gstTotal,
    total,
    updateQuantity,
    removeFromCart,
    isCartOpen,
    setIsCartOpen,
    closeCart,
  } = useCart();

  const handleProceedToCheckout = () => {
    closeCart();
    router.push(user ? '/checkout' : '/login?redirect=/checkout');
  };

  return (
    <Sheet open={isCartOpen} onOpenChange={setIsCartOpen}>
      <SheetContent
        side="right"
        className="w-[92vw] sm:max-w-[420px] p-0 flex flex-col bg-white border-l border-purple-100 z-[10050]"
      >
        {/* Header */}
        <SheetHeader className="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-[#faf5ff] to-white shrink-0">
          <div className="flex items-center justify-between pr-7">
            <SheetTitle className="flex items-center gap-2 text-base font-black text-slate-900 uppercase tracking-tight">
              <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <span>Your Bag ({cartCount})</span>
            </SheetTitle>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold uppercase tracking-wider border border-emerald-100">
              <Truck className="w-3 h-3" /> Free Shipping
            </span>
          </div>
        </SheetHeader>

        {/* Scrollable Items List */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-slate-50/40">
          {cart.length === 0 ? (
            <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center px-6 space-y-3 bg-white rounded-2xl">
              <div className="w-36 h-36 mx-auto animate-bounce" style={{ animationDuration: '3.2s' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/empty-cart-cartoon.jpg"
                  alt="Sad little kid holding empty shopping bag"
                  loading="eager"
                  fetchPriority="high"
                  decoding="sync"
                  className="w-full h-full object-contain mix-blend-multiply"
                />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-black text-slate-900">
                  Aww... Your Bag is Empty!
                </p>
                <p className="text-xs text-slate-500">
                  Add a personalised gift to put a big smile on this little face.
                </p>
              </div>
              <Button
                asChild
                onClick={closeCart}
                className="rounded-full bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-6 h-10 shadow-md shadow-purple-600/20"
              >
                <Link href="/collections">Explore Gifts</Link>
              </Button>
            </div>
          ) : (
            cart.map((item, idx) => {
              const itemKey = item.cartItemId || `${item.id}-${idx}`;
              const thumb = getOptimizedImageUrl(item.variantImage || item.image, 200, 80);
              return (
                <div
                  key={itemKey}
                  className="bg-white rounded-2xl p-3 border border-slate-100 shadow-xs flex gap-3 items-start"
                >
                  <Link
                    href={`/product?id=${item.id}`}
                    as={`/product/${item.id}`}
                    onClick={closeCart}
                    className="relative w-[72px] h-[72px] rounded-xl overflow-hidden bg-slate-50 border border-slate-100 shrink-0 block"
                    aria-label={`Preview ${item.name}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumb}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/product?id=${item.id}`}
                        as={`/product/${item.id}`}
                        onClick={closeCart}
                        className="text-xs font-extrabold text-slate-900 leading-snug line-clamp-2 hover:text-purple-700"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(itemKey)}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {item.personalizationName && (
                        <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 text-[10px] font-bold">
                          Name: {item.personalizationName}
                        </span>
                      )}
                      {item.selectedColor && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                          {item.selectedColor}
                        </span>
                      )}
                      {(item.selectedCapacity || item.selectedSize) && (
                        <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 text-[10px] font-bold">
                          {item.selectedCapacity || item.selectedSize}
                        </span>
                      )}
                      {item.selectedDesign && (
                        <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                          {item.selectedDesign}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <div className="inline-flex items-center bg-slate-50 border border-slate-200 rounded-lg p-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            item.quantity > 1
                              ? updateQuantity(itemKey, item.quantity - 1)
                              : removeFromCart(itemKey)
                          }
                          className="w-6 h-6 flex items-center justify-center text-slate-600 hover:text-purple-700"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-black text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(itemKey, item.quantity + 1)}
                          className="w-6 h-6 flex items-center justify-center text-slate-600 hover:text-purple-700"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <p className="text-sm font-black text-slate-900">
                        ₹{(item.price * item.quantity).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Sticky Shopify-Style Checkout Footer */}
        {cart.length > 0 && (
          <div className="border-t border-slate-200 bg-white px-5 py-4 space-y-3 shrink-0 shadow-[0_-8px_24px_rgba(15,23,42,0.06)]">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-500 font-semibold">
                <span>Subtotal</span>
                <span className="text-slate-900 font-bold">₹{subtotal.toLocaleString()}</span>
              </div>
              {gstTotal > 0 && (
                <div className="flex justify-between text-slate-500 font-semibold">
                  <span>GST / Taxes</span>
                  <span className="text-purple-700 font-bold">+₹{gstTotal.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-500 font-semibold">
                <span>Pan-India Shipping</span>
                <span className="text-emerald-600 font-extrabold">FREE</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                <span className="text-sm font-black text-slate-900">
                  Total
                </span>
                <span className="text-xl font-black text-slate-900">
                  ₹{total.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Button
                type="button"
                onClick={handleProceedToCheckout}
                className="w-full h-12 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-purple-600/25 flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Button>

              <div className="flex items-center justify-between text-[11px] pt-0.5">
                <span className="inline-flex items-center gap-1 text-slate-500 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> 100% Secure Razorpay
                </span>
                <Link
                  href="/cart"
                  onClick={closeCart}
                  className="font-bold text-purple-700 hover:underline"
                >
                  View Full Bag →
                </Link>
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
