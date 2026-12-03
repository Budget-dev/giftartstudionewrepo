"use client";

import { useUser, useDoc, useFirestore, useCollection, useAuth } from '@/firebase';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { doc, setDoc, serverTimestamp, collection, query, where } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { useState, useEffect, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  User,
  Mail,
  Phone,
  Calendar,
  Loader2,
  Save,
  Sparkles,
  ShoppingBag,
  Heart,
  Truck,
  Star,
  Gift,
} from 'lucide-react';

export default function ProfilePage() {
  const { user } = useUser();
  const auth = useAuth();
  const db = useFirestore();

  const profileRef = useMemo(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);

  const ordersQuery = useMemo(() => {
    if (!db || !user) return null;
    return query(collection(db, 'orders'), where('userId', '==', user.uid));
  }, [db, user]);

  const [localOrderIds, setLocalOrderIds] = useState<string[]>([]);
  const { data: profile, loading } = useDoc<any>(profileRef);
  const { data: orders } = useCollection<any>(ordersQuery, user ? `profile_orders_${user.uid}` : undefined);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    try {
      const stored = localStorage.getItem('giftmart_recent_orders');
      if (stored) {
        const ids: string[] = JSON.parse(stored);
        if (Array.isArray(ids)) {
          setLocalOrderIds(ids);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const [formData, setFormData] = useState({
    displayName: '',
    phoneNumber: '',
  });

  useEffect(() => {
    if (profile || user) {
      setFormData({
        displayName: profile?.displayName || user?.displayName || '',
        phoneNumber: profile?.phoneNumber || user?.phoneNumber || '',
      });
    }
  }, [profile, user]);

  const handleUpdate = async (e: React.FormEvent) => {
    if (!db || !user) return;
    e.preventDefault();
    const cleanName = formData.displayName.trim();
    const cleanPhone = formData.phoneNumber.trim();
    setIsSaving(true);
    try {
      await setDoc(
        doc(db, 'users', user.uid),
        {
          uid: user.uid,
          displayName: cleanName,
          phoneNumber: cleanPhone,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      if (auth?.currentUser && cleanName) {
        await updateProfile(auth.currentUser, { displayName: cleanName }).catch(() => {});
      }
      toast({
        title: 'Profile Saved! ✨',
        description: 'Your personal GiftArtStudio details have been updated.',
      });
    } catch (err) {
      console.error('Profile save error:', err);
      toast({
        variant: 'destructive',
        title: 'Save Error',
        description: 'Could not save profile changes. Please try again.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const orderCount = useMemo(() => {
    const idSet = new Set<string>();
    if (orders) orders.forEach((o) => idSet.add(o.id));
    localOrderIds.forEach((id) => idSet.add(id));
    return idSet.size;
  }, [orders, localOrderIds]);

  const collectorLevel =
    orderCount > 5 ? 'Super Star Collector' : orderCount > 0 ? 'Happy Gift Maker' : 'Studio Explorer';

  if (loading && !profile) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-44 rounded-[2.2rem] bg-gradient-to-r from-purple-100 to-pink-100" />
        <div className="h-80 rounded-[2.2rem] bg-white border border-purple-100" />
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Cartoonistic Pastel Hero Welcome Card */}
      <div className="relative overflow-hidden rounded-[2.2rem] bg-gradient-to-br from-[#f3e8ff] via-[#fce7f3] to-[#e0f2fe] border-2 border-white shadow-[0_14px_40px_rgba(124,58,237,0.12)] p-5 sm:p-8">
        <Star className="w-5 h-5 text-amber-400 fill-amber-300 absolute top-4 right-5 animate-pulse" />
        <Sparkles className="w-5 h-5 text-purple-400 absolute bottom-4 right-8 opacity-70" />

        <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-7">
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
            className="w-28 h-28 sm:w-32 sm:h-32 rounded-[1.8rem] bg-white border-2 border-purple-200/80 shadow-md p-2 shrink-0 flex items-center justify-center"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/profile-cartoon.jpg"
              alt="GiftArtStudio Mascot"
              loading="eager"
              fetchPriority="high"
              decoding="sync"
              className="w-full h-full object-contain mix-blend-multiply"
            />
          </motion.div>

          <div className="text-center sm:text-left space-y-2 flex-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-purple-200 text-purple-700 text-[10px] font-black uppercase tracking-widest shadow-xs">
              <Gift className="w-3.5 h-3.5 text-pink-500" />
              <span>{collectorLevel}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-headline font-black text-[#2E1065] tracking-tight leading-tight">
              Hey, {formData.displayName || user?.displayName || 'Gift Maker'}! ✨
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-purple-900/70 max-w-md">
              Customize your profile details so every personalised gift reaches you seamlessly.
            </p>
          </div>
        </div>
      </div>

      {/* Main Profile Form & Cute Journey Card */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="border-2 border-purple-100/90 shadow-[0_10px_30px_rgba(124,58,237,0.08)] rounded-[2.2rem] bg-white overflow-hidden">
            <div className="px-6 py-5 sm:px-8 border-b border-purple-50 bg-gradient-to-r from-purple-50/70 via-white to-pink-50/40 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-md shadow-purple-500/25">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-headline font-black text-slate-900 tracking-tight">Personal Details</h2>
                <p className="text-[11px] font-semibold text-slate-500">Tap any field below to update your studio info</p>
              </div>
            </div>

            <CardContent className="p-6 sm:p-8">
              <form onSubmit={handleUpdate} className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <Label className="text-[11px] font-extrabold uppercase tracking-wider text-purple-900/70 ml-1">
                      Full Name
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-purple-400" />
                      <Input
                        value={formData.displayName}
                        onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                        placeholder="Enter your name"
                        className="pl-10 h-12 rounded-2xl border-2 border-purple-100 focus-visible:border-purple-500 focus-visible:ring-purple-500/20 bg-purple-50/20 font-semibold text-slate-800"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[11px] font-extrabold uppercase tracking-wider text-purple-900/70 ml-1">
                      Phone Number
                    </Label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-purple-400" />
                      <Input
                        value={formData.phoneNumber}
                        onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                        placeholder="+91 98765 43210"
                        className="pl-10 h-12 rounded-2xl border-2 border-purple-100 focus-visible:border-purple-500 focus-visible:ring-purple-500/20 bg-purple-50/20 font-semibold text-slate-800"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 ml-1">
                      Email (Primary)
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <Input
                        disabled
                        value={user?.email || 'Linked via Phone OTP'}
                        className="pl-10 h-12 rounded-2xl border-2 border-slate-100 bg-slate-50 text-slate-500 font-semibold"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 ml-1">
                      Member Since
                    </Label>
                    <div className="relative">
                      <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <Input
                        disabled
                        value={profile?.createdAt?.toDate ? profile.createdAt.toDate().toLocaleDateString('en-IN') : 'Studio Member'}
                        className="pl-10 h-12 rounded-2xl border-2 border-slate-100 bg-slate-50 text-slate-500 font-semibold"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4">
                  <Button
                    type="submit"
                    disabled={isSaving}
                    className="w-full sm:w-auto h-13 px-9 rounded-full bg-gradient-to-r from-[#7c3aed] via-[#8b5cf6] to-[#a855f7] hover:from-[#6d28d9] hover:to-[#9333ea] text-white font-black uppercase text-xs tracking-widest gap-2 shadow-[0_5px_0_#5b21b6,0_12px_24px_rgba(124,58,237,0.32)] active:translate-y-1 active:shadow-[0_2px_0_#5b21b6] transition-all cursor-pointer"
                  >
                    {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    <span>Save My Details</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Cute Pastel Collector Card + Quick Shortcuts */}
        <div className="space-y-5">
          <Card className="border-2 border-purple-200/70 shadow-[0_12px_30px_rgba(124,58,237,0.12)] rounded-[2.2rem] p-6 bg-gradient-to-br from-[#6d28d9] via-[#7c3aed] to-[#db2777] text-white relative overflow-hidden">
            <Sparkles className="absolute top-4 right-4 text-amber-200 h-7 w-7 animate-pulse" />
            <div className="relative z-10 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-[10px] font-black uppercase tracking-widest">
                <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                <span>Collector Journey</span>
              </div>
              <p className="text-sm font-bold leading-relaxed text-purple-50">
                {orderCount > 0
                  ? `You've unboxed ${orderCount} handcrafted ${orderCount === 1 ? 'treasure' : 'treasures'} so far!`
                  : 'Place your first personalised order to unlock studio collector milestones!'}
              </p>
              <div className="h-2.5 bg-white/20 rounded-full overflow-hidden p-0.5">
                <div
                  className="h-full bg-gradient-to-r from-amber-300 to-yellow-200 rounded-full transition-all duration-700"
                  style={{ width: `${Math.max(12, Math.min(orderCount * 20, 100))}%` }}
                />
              </div>
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-200">
                Level: {collectorLevel}
              </p>
            </div>
          </Card>

          <div className="grid grid-cols-3 gap-2.5">
            <Link
              href="/account/orders"
              className="flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-2xl bg-white border-2 border-purple-100 hover:border-purple-300 text-center shadow-xs transition-all"
            >
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-extrabold text-slate-800">My Orders</span>
            </Link>
            <Link
              href="/wishlist"
              className="flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-2xl bg-white border-2 border-pink-100 hover:border-pink-300 text-center shadow-xs transition-all"
            >
              <div className="w-9 h-9 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center">
                <Heart className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-extrabold text-slate-800">Wishlist</span>
            </Link>
            <Link
              href="/track-order"
              className="flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-2xl bg-white border-2 border-sky-100 hover:border-sky-300 text-center shadow-xs transition-all"
            >
              <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                <Truck className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-extrabold text-slate-800">Track</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
