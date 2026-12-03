'use client';

import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { useCart } from '@/lib/store/cart-context';
import { useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import { 
  Trash2, 
  Plus, 
  Minus, 
  ShoppingBag, 
  ArrowRight,
  Truck,
  ShieldCheck,
  ChevronRight,
  Eye
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

export default function CartPage() {
  const { cart, removeFromCart, updateQuantity, subtotal, cartCount, gstTotal, total } = useCart();
  const { user } = useUser();
  const checkoutHref = user ? '/checkout' : '/login?redirect=/checkout';

  return (
    <main className="min-h-screen bg-slate-50/50 flex flex-col">
      <Navbar />
      
      <div className="flex-1 container mx-auto px-3 sm:px-4 pt-28 pb-56 lg:pt-36 lg:pb-16 max-w-6xl">
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-10">
          
          {/* Main List */}
          <div className="flex-1 space-y-4 sm:space-y-8">
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-xl sm:text-3xl font-headline font-black text-slate-800 uppercase tracking-tight">Your Bag ({cartCount})</h1>
              <div className="flex items-center gap-2">
                {cart.length > 0 && (
                  <a
                    href="#order-preview"
                    className="lg:hidden inline-flex items-center gap-1 bg-purple-50 text-purple-700 px-2.5 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider border border-purple-200/80"
                  >
                    <Eye className="h-3 w-3 shrink-0" />
                    Order Preview
                  </a>
                )}
                <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[9px] sm:text-[10px] font-black uppercase tracking-wider border border-emerald-100">
                  <Truck className="h-3.5 w-3.5 shrink-0" /> Free Delivery
                </div>
              </div>
            </div>

            {cart.length > 0 ? (
              <div className="space-y-4">
                <AnimatePresence>
                  {cart.map((item, idx) => {
                    const itemKey = item.cartItemId || `${item.id}-${idx}`;
                    const itemImage = item.variantImage || item.image || '/empty-cart-cartoon.jpg';
                    return (
                      <motion.div 
                        key={itemKey}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -24 }}
                        transition={{ duration: 0.18 }}
                        className="bg-white rounded-[2rem] p-4 md:p-6 shadow-sm border border-slate-100 flex gap-4 md:gap-8 group"
                      >
                        <Link
                          href={`/product?id=${item.id}`}
                          as={`/product/${item.id}`}
                          className="relative w-24 h-24 md:w-32 md:h-32 rounded-2xl overflow-hidden bg-slate-50 shrink-0 border hover:opacity-90 transition-opacity"
                          aria-label={`Preview ${item.name}`}
                        >
                          <Image 
                            src={itemImage} 
                            alt={item.name} 
                            fill 
                            className="object-cover" 
                            unoptimized
                          />
                        </Link>
                        
                        <div className="flex-1 flex flex-col justify-between py-1 min-w-0">
                          <div className="flex justify-between items-start gap-3">
                            <div className="space-y-1 min-w-0">
                              <Link
                                href={`/product?id=${item.id}`}
                                as={`/product/${item.id}`}
                                className="font-black text-slate-800 text-sm md:text-lg uppercase leading-tight hover:text-purple-700 transition-colors block"
                              >
                                {item.name}
                              </Link>
                              <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest italic">
                                {item.personalizationName ? `Name: ${item.personalizationName}` : 'Standard Edition'}
                              </p>
                              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                {item.selectedDesign && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-bold text-[10px] border border-indigo-200">
                                    <span>Design:</span>
                                    <span className="font-extrabold">{item.selectedDesign}</span>
                                  </span>
                                )}
                                {item.selectedColor && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-bold text-[10px] border border-purple-200">
                                    <span>Colour:</span>
                                    <span className="font-extrabold">{item.selectedColor}</span>
                                  </span>
                                )}
                                {(item.selectedCapacity || item.selectedSize) && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 font-bold text-[10px] border border-sky-200">
                                    <span>Capacity / Size:</span>
                                    <span className="font-extrabold">{item.selectedCapacity || item.selectedSize}</span>
                                  </span>
                                )}
                                {item.personalizationOption && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 font-bold text-[10px] border border-amber-200">
                                    <span>Style:</span>
                                    <span className="font-extrabold">{item.personalizationOption}</span>
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-black text-slate-800 text-sm md:text-lg">₹{(item.price * item.quantity).toLocaleString()}</p>
                              {item.quantity > 1 && (
                                <p className="text-[10px] text-slate-400 font-medium">₹{item.price.toLocaleString()} each</p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between mt-4 pt-1">
                            <div className="inline-flex items-center bg-slate-50 rounded-xl p-1 border border-slate-200">
                              <button
                                type="button"
                                aria-label={`Decrease quantity for ${item.name}`}
                                onClick={() =>
                                  item.quantity > 1
                                    ? updateQuantity(itemKey, item.quantity - 1)
                                    : removeFromCart(itemKey)
                                }
                                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:text-purple-700 active:scale-95 transition-all touch-manipulation cursor-pointer"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-8 text-center font-black text-slate-800 text-xs select-none">{item.quantity}</span>
                              <button
                                type="button"
                                aria-label={`Increase quantity for ${item.name}`}
                                onClick={() => updateQuantity(itemKey, item.quantity + 1)}
                                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:text-purple-700 active:scale-95 transition-all touch-manipulation cursor-pointer"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <button
                              type="button"
                              aria-label={`Remove ${item.name} from bag`}
                              onClick={() => removeFromCart(itemKey)}
                              className="w-10 h-10 flex items-center justify-center rounded-xl bg-rose-50 text-rose-500 hover:bg-rose-500 hover:text-white active:scale-95 transition-all touch-manipulation cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            ) : (
              <div className="text-center py-12 sm:py-16 px-6 bg-white rounded-[2.5rem] border border-purple-100/80 shadow-sm space-y-5">
                <div
                  className="w-40 h-40 sm:w-48 sm:h-48 mx-auto animate-bounce"
                  style={{ animationDuration: '3.2s' }}
                >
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
                <div className="space-y-1.5">
                  <h2 className="text-lg sm:text-xl font-black text-slate-900">Aww... Your Gift Bag is Still Empty!</h2>
                  <p className="text-slate-500 text-xs sm:text-sm font-medium max-w-xs mx-auto">
                    Look at those puppy eyes! Add a personalised bottle, mug, or gift box to make this little buddy smile.
                  </p>
                </div>
                <Button asChild className="rounded-full text-white px-8 h-12 bg-purple-600 hover:bg-purple-700 font-bold text-xs uppercase tracking-wider shadow-lg shadow-purple-600/20">
                  <Link href="/collections">Discover Gifts</Link>
                </Button>
              </div>
            )}
          </div>

          {/* Order Preview & Sticky Summary */}
          {cart.length > 0 && (
            <aside id="order-preview" className="lg:w-[400px] scroll-mt-24">
              <div className="bg-white rounded-[2.25rem] p-6 sm:p-8 shadow-xl border border-purple-100/80 lg:sticky lg:top-32 space-y-6">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-lg sm:text-xl font-headline font-black text-slate-800 uppercase tracking-wider flex items-center gap-2.5">
                    <ShoppingBag className="h-5 w-5 text-purple-600" />
                    Order Preview
                  </h3>
                  <span className="px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 text-[10px] font-black uppercase tracking-wider border border-purple-100">
                    {cartCount} {cartCount === 1 ? 'Item' : 'Items'}
                  </span>
                </div>

                {/* Live Line-Item Preview */}
                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1 divide-y divide-slate-100">
                  {cart.map((item, idx) => {
                    const previewImg = item.variantImage || item.image || '/empty-cart-cartoon.jpg';
                    const details = [
                      item.personalizationName ? `Name: ${item.personalizationName}` : null,
                      item.selectedDesign,
                      item.selectedColor,
                      item.selectedCapacity || item.selectedSize,
                    ].filter(Boolean).join(' • ');
                    return (
                      <div key={`preview-${item.cartItemId || `${item.id}-${idx}`}`} className="flex items-center gap-3 pt-2.5 first:pt-0">
                        <div className="relative w-11 h-11 rounded-xl overflow-hidden bg-slate-50 border border-slate-100 shrink-0">
                          <Image src={previewImg} alt={item.name} fill className="object-cover" unoptimized />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-extrabold text-slate-800 truncate">{item.name}</p>
                          <p className="text-[10px] font-semibold text-slate-500 truncate">
                            Qty {item.quantity}{details ? ` • ${details}` : ''}
                          </p>
                        </div>
                        <p className="text-xs font-black text-slate-900 shrink-0">
                          ₹{(item.price * item.quantity).toLocaleString()}
                        </p>
                      </div>
                    );
                  })}
                </div>
                
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-slate-400"><span>Bag Subtotal</span><span className="text-slate-800">₹{subtotal.toLocaleString()}</span></div>
                  {gstTotal > 0 && (
                    <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-slate-400">
                      <span>GST / Taxes</span>
                      <span className="text-purple-600 font-extrabold">+₹{gstTotal.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-slate-400"><span>Shipping</span><span className="text-emerald-500 font-extrabold">FREE</span></div>
                  <div className="pt-4 mt-2 border-t flex justify-between items-end">
                    <div className="space-y-0.5">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.25em]">Total Payable</p>
                      <p className="text-3xl sm:text-4xl font-black text-slate-900">₹{total.toLocaleString()}</p>
                    </div>
                  </div>
                </div>

                <div className="pt-2 space-y-4">
                  <Button asChild className="w-full h-14 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-black uppercase tracking-widest text-sm shadow-xl shadow-purple-600/20 group">
                    <Link href={checkoutHref} className="flex items-center justify-center gap-2">Secure Checkout <ChevronRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" /></Link>
                  </Button>
                </div>

                <div className="pt-4 border-t border-slate-50 space-y-3">
                   <div className="flex items-center gap-3 text-[10px] font-black uppercase text-slate-400"><ShieldCheck className="h-4 w-4 text-emerald-500" /> Secure SSL Checkout</div>
                   <div className="flex items-center gap-3 text-[10px] font-black uppercase text-slate-400"><Truck className="h-4 w-4 text-purple-500" /> Delivered in 3-5 Working Days</div>
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
      {/* Sticky Mobile Bottom Checkout Bar (positioned safely above MobileBottomNav bubble) */}
      {cart.length > 0 && (
        <div className="lg:hidden fixed bottom-[106px] inset-x-3 z-40 rounded-2xl bg-white/95 backdrop-blur-md border border-purple-100 px-4 py-2.5 shadow-[0_10px_28px_rgba(15,23,42,0.12)] flex items-center justify-between gap-3">
          <a href="#order-preview" className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-purple-600 leading-none">
              Total ({cartCount} {cartCount === 1 ? 'item' : 'items'}) • View Preview
            </p>
            <p className="text-lg font-black text-slate-900 leading-tight mt-0.5">
              ₹{total.toLocaleString()}
            </p>
          </a>
          <Button
            asChild
            className="h-10 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-purple-600/20 shrink-0"
          >
            <Link href={checkoutHref} className="inline-flex items-center gap-1.5">
              <span>Checkout</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      )}

      <div className="hidden lg:block">
        <Footer />
      </div>
    </main>
  );
}
