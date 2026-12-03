'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { User, Lock, ArrowRight, Loader2, Eye, EyeOff, Phone, KeyRound, Mail } from 'lucide-react';
import { useAuth, useFirestore } from '@/firebase';
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  browserPopupRedirectResolver,
  sendPasswordResetEmail,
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

export default function LoginPage() {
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

  // Direct Email & Password state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Mobile OTP state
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

  // Google Sign-In
  const handleGoogleLogin = async () => {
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
            lastLogin: serverTimestamp(),
          },
          { merge: true }
        );
      }

      toast({ title: 'Welcome Back! ✨', description: 'Signed in successfully.' });
      router.push(isAdmin ? '/admin/dashboard' : redirectTo);
    } catch (error: any) {
      console.error('Google login error:', error);
      if (error.code !== 'auth/popup-closed-by-user') {
        toast({ variant: 'destructive', title: 'Google Login Failed', description: error.message });
      }
    } finally {
      setLoading(false);
    }
  };

  // Direct Email & Password Sign In
  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;

    const identifier = email.trim();
    if (!identifier || !identifier.includes('@') || !password) {
      toast({
        variant: 'destructive',
        title: 'Valid Email & Password Required',
        description: 'Please enter a valid email address and your password.',
      });
      return;
    }

    setLoading(true);
    try {
      const userCred = await signInWithEmailAndPassword(auth, identifier, password);
      const user = userCred.user;
      const isAdmin = identifier.toLowerCase() === ADMIN_EMAIL.toLowerCase();

      if (db && user) {
        await setDoc(
          doc(db, 'users', user.uid),
          {
            uid: user.uid,
            email: user.email || identifier,
            role: isAdmin ? 'admin' : 'user',
            lastLogin: serverTimestamp(),
          },
          { merge: true }
        );
      }

      toast({
        title: 'Login Successful! ✨',
        description: `Welcome back, ${user.displayName || user.email}!`,
      });

      router.push(isAdmin ? '/admin/dashboard' : redirectTo);
    } catch (err: any) {
      console.error('Email login error:', err);
      let msg = err.message || 'Failed to sign in.';
      if (
        err.code === 'auth/user-not-found' ||
        err.code === 'auth/wrong-password' ||
        err.code === 'auth/invalid-credential'
      ) {
        msg = 'Invalid email or password. Please try again or reset your password.';
      }
      toast({
        variant: 'destructive',
        title: 'Sign In Failed',
        description: msg,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim() || !email.includes('@')) {
      toast({
        variant: 'destructive',
        title: 'Email Required',
        description: 'Please type your email address above first so we can send a reset link.',
      });
      return;
    }
    if (!auth) return;
    try {
      await sendPasswordResetEmail(auth, email.trim());
      toast({
        title: 'Reset Link Sent 📬',
        description: `Check your inbox at ${email.trim()} for password reset instructions.`,
      });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Password Reset Error',
        description: err.message || 'Could not send reset link.',
      });
    }
  };

  // Send Phone OTP
  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!auth) return;
    setLoading(true);
    try {
      const res = await sendPhoneOtp(auth, phone, 'recaptcha-login-container', recaptchaRef.current);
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

  // Verify Phone OTP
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
      if (db && user) {
        await setDoc(
          doc(db, 'users', user.uid),
          {
            uid: user.uid,
            displayName: user.displayName || 'Customer',
            phoneNumber: user.phoneNumber || sentPhoneLabel,
            role: 'user',
            loginMethod: 'phone_otp',
            lastLogin: serverTimestamp(),
          },
          { merge: true }
        );
      }
      toast({ title: 'Login Successful! ✨', description: 'Signed in via Mobile OTP.' });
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
      className="relative min-h-[100dvh] -mb-20 lg:mb-0 w-full overflow-x-hidden overflow-y-auto flex flex-col items-center justify-center bg-[#cfe8fb] px-4 py-5 sm:py-8"
      style={{ fontFamily: "'Nunito', sans-serif" }}
    >
      {/* Full-bleed Gemini 3D Pastel Sky & Gift Corners Background */}
      <div className="fixed inset-0 pointer-events-none select-none overflow-hidden">
        <img
          src="/auth/login-sky-bg.jpg"
          alt=""
          className="w-full h-full object-cover object-bottom"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 24%, rgba(255,255,255,0.45) 0%, rgba(207,232,251,0) 58%)',
          }}
        />
      </div>

      {/* Main Centered Showcase Column */}
      <div className="relative z-10 w-full max-w-[385px] sm:max-w-[405px] mx-auto flex flex-col items-center">
        {/* Top Brand Lockup */}
        <AuthBrandHeader />

        {/* Hero Heading: "Welcome Back" with Comic Rays & Subtitle */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="text-center relative z-20"
        >
          <div className="inline-flex items-center justify-center gap-2">
            <HeadingRays side="left" />

            <h1
              className="text-[35px] sm:text-[40px] font-extrabold leading-[1.02] tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-[#7a45e6] to-[#5620c4] drop-shadow-[0_2px_0_rgba(255,255,255,0.75)]"
              style={{ fontFamily: "'Baloo 2', cursive, sans-serif" }}
            >
              Welcome Back
            </h1>

            <HeadingRays side="right" delay={0.4} />
          </div>

          <p className="mt-0.5 flex items-center justify-center gap-1.5 text-[13.5px] sm:text-[14.5px] font-bold text-[#542ca6]">
            <span>{redirectTo === '/checkout' ? 'Sign in to continue to Checkout' : 'Login to continue your journey'}</span>
            <HandDrawnHeart size={17} />
          </p>
          {redirectTo === '/checkout' && (
            <div className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/85 border border-purple-200 text-[#5620c4] text-[11px] font-extrabold shadow-xs">
              🔒 Your shopping bag is saved — sign in to complete your order
            </div>
          )}
        </motion.div>

        {/* Character Stage + Animated 3D Atmospheric Sky Sprites */}
        <div className="relative w-full flex justify-center mt-1">
          {/* Dashed Rocket Trail SVG (Left) */}
          <svg
            aria-hidden
            viewBox="0 0 110 80"
            className="absolute -left-2 top-[56px] w-[96px] h-[70px] pointer-events-none opacity-85"
            fill="none"
          >
            <path
              d="M62 8C42 26 24 44 10 68"
              stroke="white"
              strokeWidth="2.2"
              strokeDasharray="5 5"
              strokeLinecap="round"
            />
          </svg>

          {/* Animated 3D Flying Rocket (Left Sky) */}
          <motion.div
            animate={{
              y: [0, -10, 0],
              x: [0, 5, 0],
              rotate: [-3, 3, -3],
            }}
            transition={{ duration: 3.3, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -left-3 sm:-left-6 top-[10px] w-[70px] sm:w-[82px] pointer-events-none select-none z-20"
          >
            <img
              src="/auth/login-rocket.png"
              alt="Magic Gift Rocket"
              className="w-full h-auto drop-shadow-[0_10px_14px_rgba(59,130,246,0.22)]"
            />
          </motion.div>

          {/* Dashed Hot-Air Balloon Trail SVG (Right) */}
          <svg
            aria-hidden
            viewBox="0 0 90 120"
            className="absolute -right-2 top-[96px] w-[76px] h-[106px] pointer-events-none opacity-85"
            fill="none"
          >
            <path
              d="M52 12C54 54 32 90 12 110"
              stroke="white"
              strokeWidth="2.2"
              strokeDasharray="5 5"
              strokeLinecap="round"
            />
          </svg>

          {/* Animated 3D Teddy Bear Hot-Air Balloon (Right Sky) */}
          <motion.div
            animate={{
              y: [0, -13, 0],
              rotate: [-2.5, 2.5, -2.5],
            }}
            transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
            className="absolute -right-3 sm:-right-7 top-[4px] w-[74px] sm:w-[86px] pointer-events-none select-none z-20"
          >
            <img
              src="/auth/login-balloon.png"
              alt="Teddy Bear Hot Air Balloon"
              className="w-full h-auto drop-shadow-[0_12px_16px_rgba(91,33,182,0.18)]"
            />
          </motion.div>

          {/* Floating Atmosphere Hearts, Stars & Confetti Swirls */}
          <HeartSticker size={24} className="absolute left-4 top-[98px] z-10" delay={0.2} />
          <StarSticker size={22} className="absolute left-7 top-[148px] z-10" delay={0.8} />
          <RibbonSwirl color="cyan" className="-left-1 top-[120px] absolute z-10" delay={0.5} />
          <RibbonSwirl color="pink" className="left-2 top-[185px] absolute z-10 scale-90" delay={1.1} />

          <StarSticker size={22} className="absolute right-[70px] top-[34px] z-10" delay={0.1} />
          <HeartSticker size={20} className="absolute right-[52px] top-[72px] z-10" delay={0.7} />
          <StarSticker size={18} className="absolute right-8 top-[104px] z-10" delay={1.2} />
          <RibbonSwirl color="pink" className="-right-1 top-[135px] absolute z-10" delay={0.9} />

          {/* Main Animated 3D Chibi Girl Hugging Stacked Gift Boxes (tucked cleanly behind the card top edge) */}
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 210, damping: 18, delay: 0.12 }}
            className="relative z-[5] -mb-11 sm:-mb-12 pointer-events-none select-none"
          >
            <motion.img
              src="/auth/login-girl-gifts.png"
              alt="Happy girl holding wrapped GiftArtStudio boxes"
              animate={
                loading
                  ? { y: [0, -8, 0], scale: [1, 1.03, 1] }
                  : { y: [0, -5, 0], rotate: [-0.8, 0.8, -0.8] }
              }
              transition={{
                duration: loading ? 0.7 : 3.6,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="w-[218px] sm:w-[242px] h-auto object-contain drop-shadow-[0_12px_18px_rgba(88,28,135,0.22)]"
            />
          </motion.div>
        </div>

        {/* Main Pastel Lavender Login Card */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, delay: 0.18, ease: 'easeOut' }}
          className="relative z-20 w-full rounded-[32px] border-2 border-[#cbb4fa]/90 bg-gradient-to-b from-[#fcfaff]/96 via-[#f7f1ff]/96 to-[#f1e7ff]/97 px-5 pt-7 pb-5 sm:px-6 sm:pt-8 sm:pb-6 shadow-[0_22px_50px_-14px_rgba(91,33,182,0.3),inset_0_2px_8px_rgba(255,255,255,0.95)] backdrop-blur-md"
        >
          {/* Animated 3D Satin Purple Bow on Top-Left Corner of Card */}
          <motion.img
            src="/auth/login-purple-bow.png"
            alt=""
            animate={{ rotate: [-3, 1.5, -3], y: [0, -2, 0] }}
            transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none select-none absolute -top-7 -left-4 sm:-top-8 sm:-left-5 w-[72px] sm:w-[82px] h-auto z-30 drop-shadow-[0_8px_12px_rgba(109,40,217,0.28)]"
          />

          {/* Side & Corner Card Sparkles */}
          <StarSticker size={17} className="absolute -left-6 bottom-24 pointer-events-none" delay={1.4} />
          <StarSticker size={20} className="absolute -right-7 top-16 pointer-events-none" delay={0.6} />
          <RibbonSwirl color="purple" className="absolute -right-6 bottom-24 scale-75 pointer-events-none" delay={0.3} />

          {/* Auth Mode Switcher: Email & Password OR Mobile OTP */}
          <div className="grid grid-cols-2 gap-1.5 p-1 mb-4 rounded-full bg-[#ede4ff] border border-[#d7c6fb]">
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

          <div id="recaptcha-login-container" className="hidden" aria-hidden="true" />

          {authMode === 'email' ? (
          <form onSubmit={handleEmailLogin} className="space-y-3">
            {/* Email Pill Input */}
            <div className="flex items-center h-[50px] sm:h-[52px] rounded-full bg-white/95 border-[1.5px] border-[#ded2fb] pl-1.5 pr-4 shadow-[inset_0_2px_5px_rgba(124,58,237,0.06),0_3px_8px_rgba(139,92,246,0.08)] focus-within:border-[#8b5cf6] focus-within:ring-2 focus-within:ring-[#8b5cf6]/25 transition-all">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-b from-[#a77cff] to-[#7c3aed] shadow-[0_3px_8px_rgba(124,58,237,0.34),inset_0_1.5px_2px_rgba(255,255,255,0.45)] flex items-center justify-center text-white shrink-0">
                <User className="w-[18px] h-[18px]" strokeWidth={2.2} />
              </div>
              <input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="w-full bg-transparent px-3 text-[14.5px] font-semibold text-[#2d1a5a] placeholder:text-[#8671ab] placeholder:font-semibold outline-none"
                required
              />
            </div>

            {/* Password Pill Input */}
            <div className="flex items-center h-[50px] sm:h-[52px] rounded-full bg-white/95 border-[1.5px] border-[#ded2fb] pl-1.5 pr-3 shadow-[inset_0_2px_5px_rgba(124,58,237,0.06),0_3px_8px_rgba(139,92,246,0.08)] focus-within:border-[#8b5cf6] focus-within:ring-2 focus-within:ring-[#8b5cf6]/25 transition-all">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-b from-[#a77cff] to-[#7c3aed] shadow-[0_3px_8px_rgba(124,58,237,0.34),inset_0_1.5px_2px_rgba(255,255,255,0.45)] flex items-center justify-center text-white shrink-0">
                <Lock className="w-[17px] h-[17px]" strokeWidth={2.2} />
              </div>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full bg-transparent px-3 text-[14.5px] font-semibold text-[#2d1a5a] placeholder:text-[#8671ab] placeholder:font-semibold outline-none"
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

            {/* Right-aligned Forgot Password */}
            <div className="flex justify-end pt-0.5 pr-1">
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-[12.5px] font-bold text-[#7145d6] hover:text-[#5220bc] hover:underline transition-colors"
              >
                Forgot Password?
              </button>
            </div>

            {/* Tactile Purple Gradient Login CTA Button */}
            <motion.button
              type="submit"
              disabled={loading}
              whileTap={{ scale: 0.98 }}
              className="relative w-full h-[50px] sm:h-[52px] rounded-full bg-gradient-to-r from-[#8f5cf6] via-[#7c3aed] to-[#6c28d9] text-white font-bold shadow-[0_10px_22px_-6px_rgba(108,40,217,0.55),inset_0_1.5px_2px_rgba(255,255,255,0.45)] hover:brightness-105 disabled:opacity-70 transition-all flex items-center justify-center cursor-pointer"
            >
              <span
                className="text-[19px] sm:text-[20px] font-extrabold tracking-wide"
                style={{ fontFamily: "'Baloo 2', cursive, sans-serif" }}
              >
                {loading ? 'Logging in...' : 'Login'}
              </span>
              <span className="absolute right-2.5 w-8 h-8 rounded-full bg-white text-[#7636e6] flex items-center justify-center shadow-sm">
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowRight className="w-4 h-4" strokeWidth={2.6} />
                )}
              </span>
            </motion.button>
          </form>
          ) : !confirmationResult ? (
          <form onSubmit={handleSendOtp} className="space-y-3">
            <div className="flex items-center h-[50px] sm:h-[52px] rounded-full bg-white/95 border-[1.5px] border-[#ded2fb] pl-1.5 pr-4 shadow-[inset_0_2px_5px_rgba(124,58,237,0.06),0_3px_8px_rgba(139,92,246,0.08)] focus-within:border-[#8b5cf6] focus-within:ring-2 focus-within:ring-[#8b5cf6]/25 transition-all">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-b from-[#a77cff] to-[#7c3aed] shadow-[0_3px_8px_rgba(124,58,237,0.34),inset_0_1.5px_2px_rgba(255,255,255,0.45)] flex items-center justify-center text-white shrink-0">
                <Phone className="w-[17px] h-[17px]" strokeWidth={2.2} />
              </div>
              <span className="pl-2.5 text-[13px] font-extrabold text-[#6c52a3] shrink-0">+91</span>
              <input
                id="login-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit Mobile Number"
                className="w-full bg-transparent px-2.5 text-[14.5px] font-semibold text-[#2d1a5a] placeholder:text-[#8671ab] placeholder:font-semibold outline-none"
                required
              />
            </div>

            <p className="text-[11.5px] font-semibold text-[#6e559f] text-center px-2">
              We&apos;ll send a 6-digit SMS OTP to verify your mobile number.
            </p>

            <motion.button
              type="submit"
              disabled={loading}
              whileTap={{ scale: 0.98 }}
              className="relative w-full h-[50px] sm:h-[52px] rounded-full bg-gradient-to-r from-[#8f5cf6] via-[#7c3aed] to-[#6c28d9] text-white font-bold shadow-[0_10px_22px_-6px_rgba(108,40,217,0.55),inset_0_1.5px_2px_rgba(255,255,255,0.45)] hover:brightness-105 disabled:opacity-70 transition-all flex items-center justify-center cursor-pointer"
            >
              <span
                className="text-[19px] sm:text-[20px] font-extrabold tracking-wide"
                style={{ fontFamily: "'Baloo 2', cursive, sans-serif" }}
              >
                {loading ? 'Sending OTP...' : 'Send OTP'}
              </span>
              <span className="absolute right-2.5 w-8 h-8 rounded-full bg-white text-[#7636e6] flex items-center justify-center shadow-sm">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" strokeWidth={2.6} />}
              </span>
            </motion.button>
          </form>
          ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-3">
            <div className="text-center text-[12px] font-bold text-[#5b21b6] bg-white/80 rounded-2xl py-2 px-3 border border-[#ded2fb]">
              OTP sent to <span className="font-extrabold">{sentPhoneLabel}</span>
            </div>

            <div className="flex items-center h-[50px] sm:h-[52px] rounded-full bg-white/95 border-[1.5px] border-[#ded2fb] pl-1.5 pr-4 shadow-[inset_0_2px_5px_rgba(124,58,237,0.06),0_3px_8px_rgba(139,92,246,0.08)] focus-within:border-[#8b5cf6] focus-within:ring-2 focus-within:ring-[#8b5cf6]/25 transition-all">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-b from-[#a77cff] to-[#7c3aed] shadow-[0_3px_8px_rgba(124,58,237,0.34),inset_0_1.5px_2px_rgba(255,255,255,0.45)] flex items-center justify-center text-white shrink-0">
                <KeyRound className="w-[17px] h-[17px]" strokeWidth={2.2} />
              </div>
              <input
                id="login-otp"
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
              className="relative w-full h-[50px] sm:h-[52px] rounded-full bg-gradient-to-r from-[#8f5cf6] via-[#7c3aed] to-[#6c28d9] text-white font-bold shadow-[0_10px_22px_-6px_rgba(108,40,217,0.55),inset_0_1.5px_2px_rgba(255,255,255,0.45)] hover:brightness-105 disabled:opacity-70 transition-all flex items-center justify-center cursor-pointer"
            >
              <span
                className="text-[19px] sm:text-[20px] font-extrabold tracking-wide"
                style={{ fontFamily: "'Baloo 2', cursive, sans-serif" }}
              >
                {loading ? 'Verifying...' : 'Verify & Login'}
              </span>
              <span className="absolute right-2.5 w-8 h-8 rounded-full bg-white text-[#7636e6] flex items-center justify-center shadow-sm">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" strokeWidth={2.6} />}
              </span>
            </motion.button>
          </form>
          )}

          {/* Divider */}
          <div className="relative my-4 flex items-center justify-center">
            <div className="flex-1 h-[1.5px] bg-[#dcd0f7]" />
            <span className="px-3 text-[12.5px] font-bold text-[#5a4585]">or continue with</span>
            <div className="flex-1 h-[1.5px] bg-[#dcd0f7]" />
          </div>

          {/* Direct Google Sign-In Pill */}
          <div className="flex items-center justify-center">
            <motion.button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.96 }}
              aria-label="Continue with Google"
              className="h-11 px-6 rounded-full bg-white border border-[#e7ddfc] shadow-[0_6px_14px_rgba(124,58,237,0.14)] inline-flex items-center gap-2.5 text-[13.5px] font-bold text-[#3f2675] cursor-pointer"
            >
              <GoogleColorIcon size={20} />
              <span>Continue with Google</span>
            </motion.button>
          </div>

          {/* Bottom Sign Up Link */}
          <p className="mt-4 text-center text-[13px] font-semibold text-[#55427d]">
            Don&apos;t have an account?{' '}
            <Link
              href="/signup"
              className="font-extrabold text-[#713ce0] underline underline-offset-2 hover:text-[#4c1d95]"
            >
              Sign Up
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
