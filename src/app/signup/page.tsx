'use client';

import { useState, useRef, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Mail,
  Lock,
  ArrowRight,
  Loader2,
  Eye,
  EyeOff,
  User,
  ShieldCheck,
  Phone,
  KeyRound,
} from 'lucide-react';
import { useAuth, useFirestore } from '@/firebase';
import {
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  browserPopupRedirectResolver,
  updateProfile,
  ConfirmationResult,
  RecaptchaVerifier,
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { sendPhoneOtp, formatPhoneAuthError } from '@/lib/phone-auth';
import {
  AuthBrandHeader,
  StarSticker,
  HeartSticker,
  HandDrawnHeart,
  RibbonSwirl,
  HeadingRays,
  GoogleColorIcon,
} from '@/components/auth/auth-ornaments';

const ADMIN_EMAIL = 'rohanswakkargiftartstudio@gmail.com';

function SignupContent() {
  const router = useRouter();
  const auth = useAuth();
  const db = useFirestore();
  const { toast } = useToast();
  const [redirectTo, setRedirectTo] = useState('/');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const raw = new URLSearchParams(window.location.search).get('redirect');
    if (raw && raw.startsWith('/') && !raw.startsWith('//')) {
      setRedirectTo(raw);
    }
  }, []);

  // Auth Mode Toggle: Email & Password OR Mobile OTP
  const [authMode, setAuthMode] = useState<'email' | 'otp'>('email');

  // Direct Email & Password Signup Fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Mobile OTP Signup Fields
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [sentPhoneLabel, setSentPhoneLabel] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    return () => {
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // Google Sign-Up
  const handleGoogleSignup = async () => {
    if (!auth) {
      toast({ variant: 'destructive', title: 'Initialization', description: 'Firebase Auth is loading.' });
      return;
    }
    setLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider, browserPopupRedirectResolver);
      const user = result.user;

      const isAdmin = user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
      if (db && user) {
        await setDoc(
          doc(db, 'users', user.uid),
          {
            uid: user.uid,
            displayName: user.displayName || 'Customer',
            email: user.email || '',
            photoURL: user.photoURL || '',
            role: isAdmin ? 'admin' : 'user',
            createdAt: serverTimestamp(),
            lastLogin: serverTimestamp(),
          },
          { merge: true }
        );
      }

      toast({ title: 'Welcome to GiftArtStudio! 🎉', description: 'Account created with Google.' });
      router.push(isAdmin ? '/admin/dashboard' : redirectTo);
    } catch (error: any) {
      console.error('Google signup error:', error);
      if (error.code !== 'auth/popup-closed-by-user') {
        toast({ variant: 'destructive', title: 'Google Sign-up Failed', description: error.message });
      }
    } finally {
      setLoading(false);
    }
  };

  // Direct Email Signup
  const handleEmailSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();

    if (!cleanName) {
      toast({
        variant: 'destructive',
        title: 'Full Name Required',
        description: 'Please enter your name to create an account.',
      });
      return;
    }

    if (!cleanEmail || !cleanEmail.includes('@')) {
      toast({
        variant: 'destructive',
        title: 'Valid Email Required',
        description: 'Please enter a valid email address.',
      });
      return;
    }

    if (!password || password.length < 6) {
      toast({
        variant: 'destructive',
        title: 'Password Too Short',
        description: 'Password must be at least 6 characters.',
      });
      return;
    }

    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      const user = cred.user;

      await updateProfile(user, { displayName: cleanName });

      const isAdmin = cleanEmail.toLowerCase() === ADMIN_EMAIL.toLowerCase();
      if (db && user) {
        await setDoc(
          doc(db, 'users', user.uid),
          {
            uid: user.uid,
            displayName: cleanName,
            email: cleanEmail,
            role: isAdmin ? 'admin' : 'user',
            createdAt: serverTimestamp(),
            lastLogin: serverTimestamp(),
          },
          { merge: true }
        );
      }

      toast({
        title: 'Welcome to GiftArtStudio! 🎉',
        description: `Account created successfully for ${cleanName}.`,
      });

      router.push(isAdmin ? '/admin/dashboard' : redirectTo);
    } catch (err: any) {
      console.error('Email signup error:', err);
      let msg = err.message || 'Failed to create account.';
      if (err.code === 'auth/email-already-in-use') {
        msg = 'An account with this email already exists. Please sign in instead.';
      }
      toast({
        variant: 'destructive',
        title: 'Signup Failed',
        description: msg,
      });
    } finally {
      setLoading(false);
    }
  };

  // Send Phone OTP for Signup
  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!auth) return;
    if (!fullName.trim()) {
      toast({
        variant: 'destructive',
        title: 'Full Name Required',
        description: 'Please enter your name before requesting an OTP.',
      });
      return;
    }
    setLoading(true);
    try {
      const res = await sendPhoneOtp(auth, phone, 'recaptcha-signup-container', recaptchaRef.current);
      recaptchaRef.current = res.verifier;
      setConfirmationResult(res.confirmationResult);
      setSentPhoneLabel(res.normalizedPhone);
      setResendCooldown(30);
      toast({
        title: 'OTP Sent 📱',
        description: `Enter the 6-digit verification code sent to ${res.normalizedPhone}.`,
      });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'OTP Send Failed',
        description: formatPhoneAuthError(err),
      });
    } finally {
      setLoading(false);
    }
  };

  // Verify Phone OTP & Create User Profile
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationResult || otpCode.trim().length < 6) {
      toast({
        variant: 'destructive',
        title: 'Valid OTP Required',
        description: 'Please enter the 6-digit OTP sent to your mobile number.',
      });
      return;
    }
    setLoading(true);
    try {
      const cred = await confirmationResult.confirm(otpCode.trim());
      const user = cred.user;
      const cleanName = fullName.trim() || user.displayName || 'Customer';

      if (cleanName && user.displayName !== cleanName) {
        await updateProfile(user, { displayName: cleanName }).catch(() => {});
      }

      if (db && user) {
        await setDoc(
          doc(db, 'users', user.uid),
          {
            uid: user.uid,
            displayName: cleanName,
            phoneNumber: user.phoneNumber || sentPhoneLabel,
            role: 'user',
            loginMethod: 'phone_otp',
            createdAt: serverTimestamp(),
            lastLogin: serverTimestamp(),
          },
          { merge: true }
        );
      }

      toast({
        title: 'Welcome to GiftArtStudio! 🎉',
        description: `Account verified for ${cleanName}.`,
      });
      router.push(redirectTo);
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'OTP Verification Failed',
        description: formatPhoneAuthError(err),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="relative min-h-[100dvh] -mb-20 lg:mb-0 w-full overflow-x-hidden overflow-y-auto flex flex-col items-center justify-center bg-[#cfe8fb] px-4 py-4 sm:py-7"
      style={{ fontFamily: "'Nunito', sans-serif" }}
    >
      {/* Full-bleed Gemini 3D Pastel Castle & Clouds Background */}
      <div className="fixed inset-0 pointer-events-none select-none overflow-hidden">
        <img
          src="/auth/signup-sky-bg.jpg"
          alt=""
          className="w-full h-full object-cover object-bottom"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 24%, rgba(255,255,255,0.4) 0%, rgba(207,232,251,0) 60%)',
          }}
        />
      </div>

      {/* Main Centered Showcase Column */}
      <div className="relative z-10 w-full max-w-[385px] sm:max-w-[405px] mx-auto flex flex-col items-center">
        {/* Top Brand Lockup */}
        <AuthBrandHeader />

        {/* Animated Sky Stage + Kids Holding Gifts Tucked Cleanly Behind Card Top */}
        <div className="relative w-full flex justify-center mt-0.5">
          {/* Floating Glossy 3D Pink & Purple Balloons (Top-Left Sky) */}
          <motion.div
            animate={{
              y: [0, -11, 0],
              x: [0, 4, 0],
              rotate: [-2.5, 2.5, -2.5],
            }}
            transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -left-5 sm:-left-9 -top-[28px] w-[78px] sm:w-[90px] pointer-events-none select-none z-[4]"
          >
            <img
              src="/auth/signup-balloons.png"
              alt=""
              className="w-full h-auto drop-shadow-[0_10px_14px_rgba(124,58,237,0.18)]"
            />
          </motion.div>

          {/* Floating Hand-Drawn Heart & Golden Stars (Top-Right Sky) */}
          <motion.div
            animate={{ y: [0, -5, 0], rotate: [-8, 8, -8] }}
            transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute right-[66px] top-[2px] pointer-events-none select-none z-[4]"
          >
            <HandDrawnHeart size={24} />
          </motion.div>
          <StarSticker size={22} className="absolute right-4 top-[22px] z-[4]" delay={0.35} />
          <StarSticker size={14} className="absolute right-9 -top-[10px] z-[4]" delay={1.0} />
          <HeartSticker size={18} className="absolute left-6 top-[78px] z-[4]" delay={0.7} />

          {/* Main Animated 3D Children With Gift Boxes — cleanly tucked behind card rim */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 18, delay: 0.1 }}
            className="relative z-[8] -mb-9 sm:-mb-10 pointer-events-none select-none"
          >
            <motion.img
              src="/auth/signup-kids-gifts.png"
              alt="Happy kids holding GiftArtStudio presents"
              animate={
                loading
                  ? { y: [0, -7, 0], scale: [1, 1.025, 1] }
                  : { y: [0, -4, 0], rotate: [-0.5, 0.5, -0.5] }
              }
              transition={{
                duration: loading ? 0.7 : 3.8,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="w-[310px] sm:w-[335px] h-auto object-contain drop-shadow-[0_12px_20px_rgba(88,28,135,0.2)]"
            />
          </motion.div>
        </div>

        {/* Main Pastel White-Lavender Signup Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.16, ease: 'easeOut' }}
          className="relative z-20 w-full rounded-[32px] border-2 border-[#cbb4fa]/90 bg-gradient-to-b from-[#ffffff]/96 via-[#faf6ff]/96 to-[#f3eaff]/97 px-5 pt-5 pb-5 sm:px-6 sm:pt-6 sm:pb-6 shadow-[0_22px_50px_-14px_rgba(91,33,182,0.3),inset_0_2px_8px_rgba(255,255,255,0.95)] backdrop-blur-md"
        >
          {/* Floating Side Sparkles & Confetti */}
          <StarSticker size={19} className="absolute -left-7 top-[46%] pointer-events-none" delay={0.9} />
          <StarSticker size={20} className="absolute -right-6 top-[22%] pointer-events-none" delay={0.5} />
          <RibbonSwirl color="pink" className="absolute -left-6 bottom-16 scale-75 pointer-events-none" delay={0.2} />
          <RibbonSwirl color="purple" className="absolute -right-6 bottom-20 scale-75 pointer-events-none" delay={0.8} />

          {/* Card Title Inside Top of Card */}
          <div className="text-center mb-3.5">
            <div className="inline-flex items-center justify-center gap-1.5">
              <HeadingRays side="left" />
              <h1
                className="text-[28px] sm:text-[31px] font-extrabold leading-none tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-[#6e3ad9] to-[#4c1d95]"
                style={{ fontFamily: "'Baloo 2', cursive, sans-serif" }}
              >
                Create Account
              </h1>
              <HeadingRays side="right" delay={0.35} />
            </div>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-[13px] sm:text-[13.5px] font-bold text-[#532aa3]">
              <span>Join the GiftArtStudio family</span>
              <HandDrawnHeart size={16} />
            </p>
          </div>

          {/* Auth Mode Switcher: Email & Password OR Mobile OTP */}
          <div className="grid grid-cols-2 gap-1.5 p-1 mb-3.5 rounded-full bg-[#ede4ff] border border-[#d7c6fb]">
            <button
              type="button"
              onClick={() => setAuthMode('email')}
              className={`h-9 rounded-full text-[12.5px] font-extrabold transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                authMode === 'email'
                  ? 'bg-white text-[#5b21b6] shadow-sm'
                  : 'text-[#6c52a3] hover:text-[#4c1d95]'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email &amp; Password</span>
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('otp')}
              className={`h-9 rounded-full text-[12.5px] font-extrabold transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                authMode === 'otp'
                  ? 'bg-white text-[#5b21b6] shadow-sm'
                  : 'text-[#6c52a3] hover:text-[#4c1d95]'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Mobile OTP</span>
            </button>
          </div>

          <div id="recaptcha-signup-container" className="hidden" aria-hidden="true" />

          {authMode === 'email' ? (
          <form onSubmit={handleEmailSignup} className="space-y-2.5">
            {/* Pill 1: Full Name */}
            <div className="flex items-center h-[48px] sm:h-[50px] rounded-full bg-white/95 border-[1.5px] border-[#dfd3fb] pl-1.5 pr-4 shadow-[inset_0_2px_5px_rgba(124,58,237,0.06),0_3px_8px_rgba(139,92,246,0.07)] focus-within:border-[#8b5cf6] focus-within:ring-2 focus-within:ring-[#8b5cf6]/25 transition-all">
              <div className="w-9 h-9 rounded-full bg-gradient-to-b from-[#a77cff] to-[#7c3aed] shadow-[0_3px_8px_rgba(124,58,237,0.34),inset_0_1.5px_2px_rgba(255,255,255,0.45)] flex items-center justify-center text-white shrink-0">
                <User className="w-[17px] h-[17px]" strokeWidth={2.2} />
              </div>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="w-full bg-transparent px-3 text-[14.5px] font-semibold text-[#2d1a5a] placeholder:text-[#8671ab] outline-none"
                required
              />
            </div>

            {/* Pill 2: Email Address */}
            <div className="flex items-center h-[48px] sm:h-[50px] rounded-full bg-white/95 border-[1.5px] border-[#dfd3fb] pl-1.5 pr-4 shadow-[inset_0_2px_5px_rgba(124,58,237,0.06),0_3px_8px_rgba(139,92,246,0.07)] focus-within:border-[#8b5cf6] focus-within:ring-2 focus-within:ring-[#8b5cf6]/25 transition-all">
              <div className="w-9 h-9 rounded-full bg-gradient-to-b from-[#a77cff] to-[#7c3aed] shadow-[0_3px_8px_rgba(124,58,237,0.34),inset_0_1.5px_2px_rgba(255,255,255,0.45)] flex items-center justify-center text-white shrink-0">
                <Mail className="w-[17px] h-[17px]" strokeWidth={2.2} />
              </div>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="w-full bg-transparent px-3 text-[14.5px] font-semibold text-[#2d1a5a] placeholder:text-[#8671ab] outline-none"
                required
              />
            </div>

            {/* Pill 3: Password */}
            <div className="flex items-center h-[48px] sm:h-[50px] rounded-full bg-white/95 border-[1.5px] border-[#dfd3fb] pl-1.5 pr-3 shadow-[inset_0_2px_5px_rgba(124,58,237,0.06),0_3px_8px_rgba(139,92,246,0.07)] focus-within:border-[#8b5cf6] focus-within:ring-2 focus-within:ring-[#8b5cf6]/25 transition-all">
              <div className="w-9 h-9 rounded-full bg-gradient-to-b from-[#a77cff] to-[#7c3aed] shadow-[0_3px_8px_rgba(124,58,237,0.34),inset_0_1.5px_2px_rgba(255,255,255,0.45)] flex items-center justify-center text-white shrink-0">
                <Lock className="w-[17px] h-[17px]" strokeWidth={2.2} />
              </div>
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                minLength={6}
                className="w-full bg-transparent px-3 text-[14.5px] font-semibold text-[#2d1a5a] placeholder:text-[#8671ab] outline-none"
                required
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword(!showPassword)}
                className="p-1.5 text-[#7d62b2] hover:text-[#5b21b6] transition-colors shrink-0"
              >
                {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
              </button>
            </div>

            {/* Gradient Pill CTA Button: Sign Up -> */}
            <motion.button
              type="submit"
              disabled={loading}
              whileTap={{ scale: 0.98 }}
              className="mt-1 relative w-full h-[50px] rounded-full bg-gradient-to-r from-[#8f5cf6] via-[#7c3aed] to-[#6c28d9] text-white font-bold shadow-[0_10px_22px_-6px_rgba(108,40,217,0.55),inset_0_1.5px_2px_rgba(255,255,255,0.45)] hover:brightness-105 disabled:opacity-70 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span
                className="text-[19px] font-extrabold tracking-wide"
                style={{ fontFamily: "'Baloo 2', cursive, sans-serif" }}
              >
                {loading ? 'Creating Account...' : 'Sign Up'}
              </span>
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <ArrowRight className="w-5 h-5" strokeWidth={2.5} />
              )}
            </motion.button>
          </form>
          ) : !confirmationResult ? (
          <form onSubmit={handleSendOtp} className="space-y-2.5">
            {/* Pill 1: Full Name */}
            <div className="flex items-center h-[48px] sm:h-[50px] rounded-full bg-white/95 border-[1.5px] border-[#dfd3fb] pl-1.5 pr-4 shadow-[inset_0_2px_5px_rgba(124,58,237,0.06),0_3px_8px_rgba(139,92,246,0.07)] focus-within:border-[#8b5cf6] focus-within:ring-2 focus-within:ring-[#8b5cf6]/25 transition-all">
              <div className="w-9 h-9 rounded-full bg-gradient-to-b from-[#a77cff] to-[#7c3aed] shadow-[0_3px_8px_rgba(124,58,237,0.34),inset_0_1.5px_2px_rgba(255,255,255,0.45)] flex items-center justify-center text-white shrink-0">
                <User className="w-[17px] h-[17px]" strokeWidth={2.2} />
              </div>
              <input
                id="signup-otp-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="w-full bg-transparent px-3 text-[14.5px] font-semibold text-[#2d1a5a] placeholder:text-[#8671ab] outline-none"
                required
              />
            </div>

            {/* Pill 2: Mobile Number */}
            <div className="flex items-center h-[48px] sm:h-[50px] rounded-full bg-white/95 border-[1.5px] border-[#dfd3fb] pl-1.5 pr-4 shadow-[inset_0_2px_5px_rgba(124,58,237,0.06),0_3px_8px_rgba(139,92,246,0.07)] focus-within:border-[#8b5cf6] focus-within:ring-2 focus-within:ring-[#8b5cf6]/25 transition-all">
              <div className="w-9 h-9 rounded-full bg-gradient-to-b from-[#a77cff] to-[#7c3aed] shadow-[0_3px_8px_rgba(124,58,237,0.34),inset_0_1.5px_2px_rgba(255,255,255,0.45)] flex items-center justify-center text-white shrink-0">
                <Phone className="w-[17px] h-[17px]" strokeWidth={2.2} />
              </div>
              <span className="pl-2.5 text-[13px] font-extrabold text-[#6c52a3] shrink-0">+91</span>
              <input
                id="signup-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit Mobile Number"
                className="w-full bg-transparent px-2.5 text-[14.5px] font-semibold text-[#2d1a5a] placeholder:text-[#8671ab] outline-none"
                required
              />
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              whileTap={{ scale: 0.98 }}
              className="mt-1 relative w-full h-[50px] rounded-full bg-gradient-to-r from-[#8f5cf6] via-[#7c3aed] to-[#6c28d9] text-white font-bold shadow-[0_10px_22px_-6px_rgba(108,40,217,0.55),inset_0_1.5px_2px_rgba(255,255,255,0.45)] hover:brightness-105 disabled:opacity-70 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span
                className="text-[19px] font-extrabold tracking-wide"
                style={{ fontFamily: "'Baloo 2', cursive, sans-serif" }}
              >
                {loading ? 'Sending OTP...' : 'Send OTP'}
              </span>
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowRight className="w-5 h-5" strokeWidth={2.5} />}
            </motion.button>
          </form>
          ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-2.5">
            <div className="text-center text-[12px] font-bold text-[#5b21b6] bg-white/80 rounded-2xl py-2 px-3 border border-[#ded2fb]">
              OTP sent to <span className="font-extrabold">{sentPhoneLabel}</span>
            </div>

            <div className="flex items-center h-[48px] sm:h-[50px] rounded-full bg-white/95 border-[1.5px] border-[#dfd3fb] pl-1.5 pr-4 shadow-[inset_0_2px_5px_rgba(124,58,237,0.06),0_3px_8px_rgba(139,92,246,0.07)] focus-within:border-[#8b5cf6] focus-within:ring-2 focus-within:ring-[#8b5cf6]/25 transition-all">
              <div className="w-9 h-9 rounded-full bg-gradient-to-b from-[#a77cff] to-[#7c3aed] shadow-[0_3px_8px_rgba(124,58,237,0.34),inset_0_1.5px_2px_rgba(255,255,255,0.45)] flex items-center justify-center text-white shrink-0">
                <KeyRound className="w-[17px] h-[17px]" strokeWidth={2.2} />
              </div>
              <input
                id="signup-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter 6-digit OTP"
                className="w-full bg-transparent px-3 text-[15px] font-bold tracking-[0.25em] text-[#2d1a5a] placeholder:text-[#8671ab] placeholder:tracking-normal placeholder:font-semibold outline-none"
                required
              />
            </div>

            <div className="flex items-center justify-between px-1 text-[12px] font-bold">
              <button
                type="button"
                onClick={() => {
                  setConfirmationResult(null);
                  setOtpCode('');
                }}
                className="text-[#6c52a3] hover:text-[#4c1d95] hover:underline"
              >
                Change Number
              </button>
              <button
                type="button"
                disabled={resendCooldown > 0 || loading}
                onClick={() => handleSendOtp()}
                className="text-[#7145d6] hover:text-[#5220bc] disabled:opacity-50 hover:underline"
              >
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
              </button>
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              whileTap={{ scale: 0.98 }}
              className="mt-1 relative w-full h-[50px] rounded-full bg-gradient-to-r from-[#8f5cf6] via-[#7c3aed] to-[#6c28d9] text-white font-bold shadow-[0_10px_22px_-6px_rgba(108,40,217,0.55),inset_0_1.5px_2px_rgba(255,255,255,0.45)] hover:brightness-105 disabled:opacity-70 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span
                className="text-[19px] font-extrabold tracking-wide"
                style={{ fontFamily: "'Baloo 2', cursive, sans-serif" }}
              >
                {loading ? 'Verifying...' : 'Verify & Sign Up'}
              </span>
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowRight className="w-5 h-5" strokeWidth={2.5} />}
            </motion.button>
          </form>
          )}

          {/* Divider */}
          <div className="relative my-3.5 flex items-center justify-center">
            <div className="flex-1 h-[1.5px] bg-[#dcd0f7]" />
            <span className="px-3 text-[12px] font-bold text-[#5a4585]">or continue with</span>
            <div className="flex-1 h-[1.5px] bg-[#dcd0f7]" />
          </div>

          {/* Direct Google Sign-Up Pill */}
          <div className="flex items-center justify-center">
            <motion.button
              type="button"
              onClick={handleGoogleSignup}
              disabled={loading}
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.96 }}
              aria-label="Sign up with Google"
              className="h-11 px-6 rounded-full bg-white border border-[#e7ddfc] shadow-[0_6px_14px_rgba(124,58,237,0.14)] inline-flex items-center gap-2.5 text-[13.5px] font-bold text-[#3f2675] cursor-pointer"
            >
              <GoogleColorIcon size={20} />
              <span>Continue with Google</span>
            </motion.button>
          </div>

          {/* Bottom Login Link */}
          <p className="mt-3.5 text-center text-[13px] font-semibold text-[#55427d]">
            Already have an account?{' '}
            <Link
              href="/login"
              className="font-extrabold text-[#713ce0] underline underline-offset-2 hover:text-[#4c1d95]"
            >
              Login
            </Link>
          </p>
        </motion.div>

        {/* Bottom Curved Purple Trust Arch Pill */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
          className="relative z-10 -mt-3 w-[82%] max-w-[300px] pt-4 pb-2.5 px-5 rounded-b-full rounded-t-[20px] bg-gradient-to-r from-[#8b5cf6] via-[#7c3aed] to-[#8b5cf6] shadow-[0_8px_20px_rgba(109,40,217,0.3)] flex items-center justify-center gap-1.5 text-white text-[11.5px] font-bold tracking-wide"
        >
          <ShieldCheck className="w-4 h-4 shrink-0 text-[#e9d5ff]" strokeWidth={2.2} />
          <span>Safe • Secure • Trusted</span>
        </motion.div>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#cfe8fb]">
          <Loader2 className="w-8 h-8 animate-spin text-[#7c3aed]" />
        </div>
      }
    >
      <SignupContent />
    </Suspense>
  );
}
