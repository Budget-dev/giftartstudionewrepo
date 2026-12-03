'use client';

import { useMemo, useState, useEffect } from 'react';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, where, deleteDoc, doc } from 'firebase/firestore';
import { useCart } from '@/lib/store/cart-context';
import { useToast } from '@/hooks/use-toast';
import { Heart, Trash2, ShoppingCart, Loader2, Gift, ArrowRight, Sparkles } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';

export default function WishlistPage() {
  const { user, loading: authLoading } = useUser();
  const db = useFirestore();
  const { addToCart } = useCart();
  const { toast } = useToast();

  const [localItems, setLocalItems] = useState<any[]>([]);
  const [localLoading, setLocalLoading] = useState(true);

  // Load from localStorage if user is not logged in / is guest
  useEffect(() => {
    if (!authLoading && !user) {
      const savedWishlist = localStorage.getItem('giftart_wishlist');
      if (savedWishlist) {
        try {
          setLocalItems(JSON.parse(savedWishlist));
        } catch (e) {
          console.error('Failed to parse guest wishlist', e);
        }
      }
      setLocalLoading(false);
    }
  }, [user, authLoading]);

  const wishlistQuery = useMemo(() => {
    if (!db || !user) return null;
    return query(collection(db, 'wishlist'), where('userId', '==', user.uid));
  }, [db, user]);

  const { data: firebaseItems, loading: firebaseLoading } = useCollection<any>(
    wishlistQuery,
    user ? `wishlist_${user.uid}` : undefined
  );

  const wishlistItems = user ? firebaseItems : localItems;
  const loading = user ? (firebaseLoading && !firebaseItems) : (authLoading && localLoading);

  const handleRemove = async (docId: string, name: string) => {
    if (user) {
      if (!db) return;
      try {
        await deleteDoc(doc(db, 'wishlist', docId));
        toast({
          title: "Removed from Wishlist",
          description: `${name} has been removed.`
        });
      } catch (err) {
        console.error("Error removing from wishlist:", err);
        toast({
          title: "Error",
          description: "Could not remove item. Please try again.",
          variant: "destructive"
        });
      }
    } else {
      // Guest remove
      try {
        const savedWishlist = localStorage.getItem('giftart_wishlist') || '[]';
        let items = JSON.parse(savedWishlist);
        items = items.filter((item: any) => item.id !== docId);
        localStorage.setItem('giftart_wishlist', JSON.stringify(items));
        setLocalItems(items);
        toast({
          title: "Removed from Wishlist",
          description: `${name} has been removed from guest wishlist.`
        });
      } catch (err) {
        console.error("Error removing guest item:", err);
      }
    }
  };

  const handleAddToCart = (item: any) => {
    addToCart({
      id: item.productId,
      name: item.name,
      price: item.price,
      image: item.image,
      rating: 5.0,
      reviews: 0,
      category: '',
      subcategory: '',
      description: '',
      inventoryStatus: 'In Stock',
      images: [item.image],
      imageHint: ''
    }, 1);
    toast({
      title: "Added to Bag!",
      description: `${item.name} is ready for checkout.`
    });
  };

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col">
      <Navbar />
      
      <main className="flex-1 container mx-auto px-4 py-12 pt-28 lg:pt-36 max-w-6xl">
        {/* Guest Banner */}
        {!user && !loading && (
          <div className="mb-8 bg-gradient-to-r from-violet-50 via-indigo-50 to-sky-50 border border-indigo-100 rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center text-indigo-500 shadow-sm shrink-0">
                <Sparkles className="h-5 w-5 animate-pulse" />
              </div>
              <div className="text-center sm:text-left">
                <h3 className="font-bold text-slate-800 text-sm">Save your wishlist permanently!</h3>
                <p className="text-slate-500 text-xs mt-0.5">Create an account or sign in to access your saved items from any device.</p>
              </div>
            </div>
            <Button asChild className="rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-[10px] tracking-widest px-6 h-11 shrink-0 shadow-md shadow-indigo-500/10">
              <Link href="/login">Sign In / Join Studio</Link>
            </Button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 animate-pulse">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="bg-white rounded-[2rem] p-4 border border-slate-100 shadow-md space-y-4">
                <div className="aspect-square w-full rounded-[1.5rem] bg-slate-100" />
                <div className="h-4 w-3/4 bg-slate-200 rounded-full" />
                <div className="h-3 w-1/2 bg-slate-100 rounded-full" />
                <div className="h-8 w-full bg-slate-100 rounded-xl mt-2" />
              </div>
            ))}
          </div>
        ) : !wishlistItems || wishlistItems.length === 0 ? (
          <div className="bg-white rounded-[2.5rem] border border-purple-100/80 shadow-xl shadow-slate-200/40 p-8 md:p-14 text-center space-y-6 max-w-xl mx-auto">
            <div className="w-36 h-36 sm:w-44 sm:h-44 mx-auto animate-bounce" style={{ animationDuration: '3.2s' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/empty-wishlist-cartoon.jpg"
                alt="Empty wishlist mascot"
                loading="eager"
                fetchPriority="high"
                decoding="sync"
                className="w-full h-full object-contain mix-blend-multiply"
              />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl md:text-2xl font-headline font-black text-slate-900 tracking-tight">Your Wishlist is Waiting for Love!</h2>
              <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-sm mx-auto">
                Tap the heart on any personalized treasure to save it here for later.
              </p>
            </div>

            <Button asChild className="rounded-full bg-purple-600 hover:bg-purple-700 text-white px-8 h-12 font-bold uppercase text-xs tracking-wider gap-2 shadow-lg shadow-purple-600/20">
              <Link href="/collections">
                Explore Magical Gifts <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-500 border border-rose-100">
                <Heart className="h-6 w-6 fill-rose-500" />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-headline font-black text-slate-800 tracking-tight">My Wishlist</h1>
                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-0.5">
                  {wishlistItems.length} {wishlistItems.length === 1 ? 'item' : 'items'} saved
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {wishlistItems.map((item: any) => (
                <Card key={item.id} className="relative overflow-hidden bg-white border-none shadow-sm hover:shadow-2xl transition-all duration-500 rounded-[2rem] flex flex-col h-full group">
                  {/* Image section */}
                  <div className="relative aspect-square overflow-hidden bg-slate-50 shrink-0">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      className="object-cover transition-transform duration-1000 group-hover:scale-110"
                      unoptimized
                    />
                    <button 
                      onClick={() => handleRemove(item.id, item.name)}
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-md flex items-center justify-center text-slate-400 hover:text-rose-500 transition-colors shadow-sm z-10"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Content section */}
                  <CardContent className="p-4 md:p-5 flex-1 flex flex-col justify-between space-y-3 bg-white">
                    <div className="space-y-1">
                      <h4 className="font-black text-xs md:text-sm text-slate-800 leading-tight line-clamp-2 hover:text-sky-600 transition-colors">
                        {item.name}
                      </h4>
                    </div>

                    <div className="space-y-3">
                      <span className="text-sm md:text-base font-black text-slate-800 block">₹{item.price.toLocaleString()}</span>
                      <Button 
                        onClick={() => handleAddToCart(item)}
                        className="w-full h-10 rounded-xl bg-sky-50 text-sky-600 hover:bg-sky-100 hover:text-sky-700 font-bold text-xs tracking-wide gap-2 border border-sky-100"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" /> Add to Bag
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
