'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth, useFirestore, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { logShippingActivity } from '@/lib/shipping';

export default function ShippingLoginPage() {
  const auth = useAuth();
  const db = useFirestore();
  const { user, loading: authLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Redirect if already signed in as an active shipping_staff member
  useEffect(() => {
    if (authLoading || !user || !db) return;
    getDoc(doc(db, 'shippingStaff', user.uid))
      .then((snap) => {
        if (snap.exists() && snap.data()?.role === 'shipping_staff' && snap.data()?.accountStatus === 'active') {
          router.replace('/shipping/dashboard');
        }
      })
      .catch(() => {});
  }, [user, authLoading, db, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !db) return;

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setErrorMsg('Please enter your assigned shipping email and password.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      const uid = cred.user.uid;

      const staffRef = doc(db, 'shippingStaff', uid);
      const staffSnap = await getDoc(staffRef);

      if (!staffSnap.exists()) {
        await logShippingActivity(db, {
          staffId: 'UNAUTHORIZED',
          staffName: cleanEmail,
          staffUid: uid,
          action: 'login_failed',
          notes: 'Non-shipping account attempted shipping portal login',
          result: 'Failed',
        });
        await signOut(auth);
        setErrorMsg('Access denied. This portal is strictly for authorized GiftArtStudio shipping staff.');
        setLoading(false);
        return;
      }

      const staffData = staffSnap.data();
      if (staffData.role !== 'shipping_staff') {
        await signOut(auth);
        setErrorMsg('Invalid account role for shipping portal access.');
        setLoading(false);
        return;
      }

      if (staffData.accountStatus !== 'active') {
        await logShippingActivity(db, {
          staffId: staffData.staffId || uid,
          staffName: staffData.name || cleanEmail,
          staffUid: uid,
          action: 'login_failed',
          notes: `Blocked login for ${staffData.accountStatus} account`,
          result: 'Failed',
        });
        await signOut(auth);
        setErrorMsg(
          staffData.accountStatus === 'disabled'
            ? 'This shipping account has been permanently disabled. Contact the administrator.'
            : 'Your shipping account is currently deactivated. Contact the administrator.'
        );
        setLoading(false);
        return;
      }

      await updateDoc(staffRef, {
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await logShippingActivity(db, {
        staffId: staffData.staffId || uid,
        staffName: staffData.name || cleanEmail,
        staffUid: uid,
        action: 'login_success',
        newValue: 'Signed into shipping portal',
        result: 'Success',
      });

      toast({
        title: `Welcome, ${staffData.name}!`,
        description: 'Signed in to GiftArtStudio Shipping.',
      });
      router.push('/shipping/dashboard');
    } catch (err: any) {
      await logShippingActivity(db, {
        staffId: 'LOGIN_ATTEMPT',
        staffName: cleanEmail,
        action: 'login_failed',
        notes: err?.code || 'Invalid credentials',
        result: 'Failed',
      });
      let msg = 'Invalid email or password. Please try again.';
      if (err?.code === 'auth/too-many-requests') {
        msg = 'Too many failed attempts. Please wait a few minutes or reset your password.';
      }
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Enter your staff email address above first to receive a password reset link.');
      return;
    }
    if (!auth) return;
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      await logShippingActivity(db, {
        staffId: 'PASSWORD_RESET',
        staffName: cleanEmail,
        action: 'password_reset_requested',
        notes: 'Requested from /shipping/login',
        result: 'Failed',
      });
      toast({
        title: 'Password Reset Email Sent',
        description: `Check ${cleanEmail} for your secure reset link.`,
      });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Reset Error', description: err?.message || 'Could not send reset link.' });
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-gradient-to-br from-[#f3e8ff] via-[#e0f2fe] to-[#fce7f3] flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Subtle Pastel Ambient Glows */}
      <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#fef08a]/50 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-[#c4b5fd]/40 blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-4xl bg-white/95 backdrop-blur-xl rounded-[2.5rem] shadow-2xl border border-white/80 overflow-hidden grid md:grid-cols-2"
      >
        {/* Left Visual Panel: Cute 3D Gift Courier Illustration */}
        <div className="bg-gradient-to-b from-[#ede9fe] via-[#e0f2fe] to-[#fce7f3] p-6 sm:p-8 flex flex-col items-center justify-center text-center relative overflow-hidden">
          <img
            src="/giftartstudio-wordmark.png"
            alt="GiftArtStudio - Make It Personal!"
            className="h-9 sm:h-10 w-auto object-contain mb-4"
          />

          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            className="w-52 h-52 sm:w-64 sm:h-64 rounded-3xl overflow-hidden shadow-xl border-4 border-white/80 bg-white/60"
          >
            <img
              src="/auth/shipping-courier-3d.webp"
              alt="GiftArtStudio Delivery Courier holding colorful gift boxes"
              className="w-full h-full object-cover"
            />
          </motion.div>

          <div className="mt-5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/80 text-[#5b21b6] text-[11px] font-black shadow-sm">
            <Truck className="w-3.5 h-3.5 text-[#0284c7]" />
            <span>Authorized Courier &amp; Dispatch Portal</span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-10 flex flex-col justify-center space-y-5">
          <div className="space-y-1.5 text-center md:text-left">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Welcome to GiftArtStudio Shipping
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              Manage your assigned orders and keep deliveries moving.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-500" />
                <Input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staff@giftartstudio.com"
                  className="h-11 pl-10 rounded-xl border-slate-200 text-xs font-medium focus-visible:ring-purple-500"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-500" />
                <Input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="h-11 pl-10 pr-10 rounded-xl border-slate-200 text-xs font-medium focus-visible:ring-purple-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-purple-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 font-semibold text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                />
                <span>Remember Me</span>
              </label>

              <button
                type="button"
                onClick={handleForgotPassword}
                className="font-bold text-purple-600 hover:underline"
              >
                Forgot Password?
              </button>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#7c3aed] to-[#0284c7] hover:brightness-110 text-white font-black text-xs uppercase tracking-widest shadow-lg shadow-purple-500/20"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  Sign In to Shipping <ArrowRight className="w-4 h-4 ml-1.5" />
                </>
              )}
            </Button>
          </form>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-center md:justify-start gap-2 text-[11px] text-slate-400 font-semibold">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Monitored &amp; protected by GiftArtStudio Security</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
