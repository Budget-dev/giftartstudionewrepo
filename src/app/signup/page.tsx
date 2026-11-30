'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  Phone,
  Lock,
  Smartphone,
  ArrowRight,
  Loader2,
  Eye,
  EyeOff,
  User,
  Edit3,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { useAuth, useFirestore } from '@/firebase';
import {
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
  updateProfile,
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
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

declare global {
  interface Window {
    recaptchaVerifier?: RecaptchaVerifier;
    confirmationResult?: ConfirmationResult;
  }
}

function deriveDisplayNameFromEmail(rawEmail: string): string {
  const local = rawEmail.split('@')[0] || 'Customer';
  const cleaned = local
    .replace(/[._-]+/g, ' ')
    .replace(/\d+/g, ' ')
    .trim();
  if (!cleaned) return 'Customer';
  return cleaned.replace(/\b\w/g, (c) => c.toUpperCase());
}

function SignupContent() {
  const router = useRouter();
  const auth = useAuth();
  const db = useFirestore();
  const { toast } = useToast();

  // Mode: 'email' (matches 3-pill dreamy signup UI) | 'mobile' (SMS OTP signup)
  const [tab, setTab] = useState<'email' | 'mobile'>('email');
  const [otpView, setOtpView] = useState<'phone' | 'verify'>('phone');

  // Direct Email Signup Fields
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Mobile OTP Signup Fields
  const [mobileName, setMobileName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

  const [loading, setLoading] = useState(false);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (tab === 'mobile' && otpView === 'verify' && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [tab, otpView, timer]);

  useEffect(() => {
    return () => {
      if (window.recaptchaVerifier) {
        try {
          window.recaptchaVerifier.clear();
          window.recaptchaVerifier = undefined;
        } catch {
          // ignore cleanup
        }
      }
    };
  }, []);

  const getOrCreateRecaptcha = async () => {
    if (!auth) return null;
    const container = document.getElementById('recaptcha-container');
    if (!container) return null;

    if (window.recaptchaVerifier) {
      try {
        window.recaptchaVerifier.clear();
      } catch {
        // ignore clear error
      }
      window.recaptchaVerifier = undefined;
    }
    container.innerHTML = '';

    window.recaptchaVerifier = new RecaptchaVerifier(auth, container, {
      size: 'invisible',
      callback: () => {},
      'expired-callback': () => {
        toast({
          variant: 'destructive',
          title: 'Verification Expired',
          description: 'Security check expired. Please tap Send OTP again.',
        });
      },
    });

    try {
      await window.recaptchaVerifier.render();
    } catch (e) {
      console.warn('Recaptcha render note:', e);
    }

    return window.recaptchaVerifier;
  };

  // Google Sign-Up
  const handleGoogleSignup = async () => {
    if (!auth) {
      toast({ variant: 'destructive', title: 'Initialization', description: 'Firebase Auth is loading.' });
      return;
    }
    setLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      if (db && user) {
        const role = user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() ? 'admin' : 'user';
        await setDoc(
          doc(db, 'users', user.uid),
          {
            uid: user.uid,
            displayName: user.displayName || 'Customer',
            email: user.email || '',
            photoURL: user.photoURL || '',
            role,
            createdAt: serverTimestamp(),
            lastLogin: serverTimestamp(),
          },
          { merge: true }
        );
      }

      toast({ title: 'Welcome to GiftArtStudio! 🎉', description: 'Account created with Google.' });
      const role = user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() ? 'admin' : 'user';
      router.push(role === 'admin' ? '/admin/dashboard' : '/');
    } catch (error: any) {
      console.error('Google signup error:', error);
      if (error.code !== 'auth/popup-closed-by-user') {
        toast({ variant: 'destructive', title: 'Google Sign-up Failed', description: error.message });
      }
    } finally {
      setLoading(false);
    }
  };

  // Direct Email & Phone Signup
  const handleEmailSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;

    const cleanPhone = phone.trim().replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      toast({
        variant: 'destructive',
        title: 'Valid Phone Required',
        description: 'Please enter a valid 10-digit phone number for delivery updates.',
      });
      return;
    }

    if (!email.trim() || !password || password.length < 6) {
      toast({
        variant: 'destructive',
        title: 'Password Too Short',
        description: 'Please enter your email and a password of at least 6 characters.',
      });
      return;
    }

    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const user = cred.user;
      const derivedName = deriveDisplayNameFromEmail(email.trim());

      await updateProfile(user, { displayName: derivedName });

      const role = email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase() ? 'admin' : 'user';
      if (db && user) {
        await setDoc(
          doc(db, 'users', user.uid),
          {
            uid: user.uid,
            displayName: derivedName,
            email: email.trim(),
            phoneNumber: `+91 ${cleanPhone.slice(-10)}`,
            role,
            createdAt: serverTimestamp(),
            lastLogin: serverTimestamp(),
          },
          { merge: true }
        );
      }

      toast({
        title: 'Welcome to GiftArtStudio! 🎉',
        description: 'Your account has been created successfully.',
      });

      router.push(role === 'admin' ? '/admin/dashboard' : '/');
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

  // Mobile OTP Signup
  const handleSendMobileOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!auth) return;

    const clean = mobileNumber.trim().replace(/\D/g, '');
    if (clean.length < 10) {
      toast({
        variant: 'destructive',
        title: 'Invalid Mobile Number',
        description: 'Please enter a valid 10-digit mobile number.',
      });
      return;
    }

    const formatted = `+91${clean.slice(-10)}`;
    setLoading(true);

    try {
      const appVerifier = await getOrCreateRecaptcha();
      if (!appVerifier) throw new Error('Security check could not be initialized.');

      const confirmation = await signInWithPhoneNumber(auth, formatted, appVerifier);
      window.confirmationResult = confirmation;
      setConfirmationResult(confirmation);
      setOtpView('verify');
      setTimer(60);
      setCanResend(false);
      setOtp(['', '', '', '', '', '']);

      toast({
        title: 'OTP Sent! 📩',
        description: `6-digit verification code sent to ${formatted}.`,
      });

      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 200);
    } catch (err: any) {
      console.error('Mobile signup OTP error:', err);
      let msg = err.message || 'Could not send verification code.';
      if (err.code === 'auth/unauthorized-domain') {
        const domain = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        msg = `Domain '${domain}' is not authorized in Firebase Console.`;
      } else if (err.code === 'auth/operation-not-allowed') {
        msg = 'Phone authentication or India (+91) SMS region is not enabled in Firebase Console.';
      } else if (err.code === 'auth/captcha-check-failed') {
        msg = 'reCAPTCHA check failed. Please refresh and try again.';
      } else if (err.code === 'auth/invalid-phone-number') {
        msg = 'Please enter a valid 10-digit Indian mobile number.';
      } else if (err.code === 'auth/too-many-requests') {
        msg = 'Too many attempts. Try again later or use Google / Email signup.';
      } else if (err.code === 'auth/billing-not-enabled' || err.code === 'auth/quota-exceeded') {
        msg = 'SMS service quota reached. Please sign up with Email or Google.';
      } else if (err.code === 'auth/invalid-app-credential') {
        msg = 'App verification credential error. Ensure reCAPTCHA & authorized domains are configured.';
      }
      toast({
        variant: 'destructive',
        title: `SMS Delivery Failed (${err.code || 'Error'})`,
        description: msg,
        duration: 8000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, val: string) => {
    if (val.length > 1) {
      const digits = val.replace(/\D/g, '').slice(0, 6).split('');
      const newOtp = [...otp];
      digits.forEach((d, i) => {
        if (i < 6) newOtp[i] = d;
      });
      setOtp(newOtp);
      otpInputRefs.current[Math.min(digits.length, 5)]?.focus();
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = val.replace(/\D/g, '');
    setOtp(newOtp);

    if (val && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyMobileOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const entered = otp.join('').trim();
    if (entered.length < 6) {
      toast({
        variant: 'destructive',
        title: 'Incomplete OTP',
        description: 'Please enter all 6 digits of the OTP.',
      });
      return;
    }

    const verifier = confirmationResult || window.confirmationResult;
    if (!verifier) {
      toast({
        variant: 'destructive',
        title: 'Session Expired',
        description: 'Session expired. Please request a new OTP.',
      });
      setOtpView('phone');
      return;
    }

    setLoading(true);
    try {
      const cred = await verifier.confirm(entered);
      const user = cred.user;

      if (mobileName.trim()) {
        await updateProfile(user, { displayName: mobileName.trim() });
      }

      if (db && user) {
        await setDoc(
          doc(db, 'users', user.uid),
          {
            uid: user.uid,
            displayName: mobileName.trim() || 'Customer',
            phoneNumber: user.phoneNumber || `+91${mobileNumber.slice(-10)}`,
            role: 'user',
            createdAt: serverTimestamp(),
            lastLogin: serverTimestamp(),
          },
          { merge: true }
        );
      }

      toast({
        title: 'Welcome to GiftArtStudio! 🎉',
        description: 'Phone verified and account created.',
      });

      router.push('/');
    } catch (err: any) {
      console.error('Mobile OTP verify error:', err);
      let msg = err.message || 'Verification failed.';
      if (err.code === 'auth/invalid-verification-code') {
        msg = 'Incorrect 6-digit OTP. Please recheck the SMS code.';
      } else if (err.code === 'auth/code-expired') {
        msg = 'The OTP has expired. Please tap Resend OTP.';
      }
      toast({
        variant: 'destructive',
        title: 'Verification Failed',
        description: msg,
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
      {/* Invisible Firebase reCAPTCHA container */}
      <div id="recaptcha-container" />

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

          {/* Twinkling Castle Magic Sparkle + Floating Heart + Stars (Top-Right Sky) */}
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

        {/* Main Pastel White-Lavender Signup Card (z-20 cleanly covers bottom crop of kids) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.16, ease: 'easeOut' }}
          className="relative z-20 w-full rounded-[32px] border-2 border-[#cbb4fa]/90 bg-gradient-to-b from-[#ffffff]/96 via-[#faf6ff]/95 to-[#f3eaff]/96 px-5 pt-5 pb-5 sm:px-6 sm:pt-6 sm:pb-6 shadow-[0_22px_50px_-14px_rgba(91,33,182,0.3),inset_0_2px_8px_rgba(255,255,255,0.95)] backdrop-blur-md"
        >
          {/* Floating Side Sparkles & Confetti */}
          <StarSticker size={19} className="absolute -left-7 top-[46%] pointer-events-none" delay={0.9} />
          <StarSticker size={20} className="absolute -right-6 top-[22%] pointer-events-none" delay={0.5} />
          <RibbonSwirl color="pink" className="absolute -left-6 bottom-16 scale-75 pointer-events-none" delay={0.2} />
          <RibbonSwirl color="purple" className="absolute -right-6 bottom-20 scale-75 pointer-events-none" delay={0.8} />

          {/* Card Title Inside Top of Card (Exact to Signup Reference) */}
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
              <span>
                {tab === 'mobile' && otpView === 'verify'
                  ? 'Enter your 6-digit SMS code'
                  : 'Join the GiftArtStudio family'}
              </span>
              <HandDrawnHeart size={16} />
            </p>
          </div>

          <AnimatePresence mode="wait">
            {tab === 'email' ? (
              <motion.form
                key="signup-email-form"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleEmailSignup}
                className="space-y-2.5"
              >
                {/* Pill 1: Email Address */}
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

                {/* Pill 2: Phone Number */}
                <div className="flex items-center h-[48px] sm:h-[50px] rounded-full bg-white/95 border-[1.5px] border-[#dfd3fb] pl-1.5 pr-4 shadow-[inset_0_2px_5px_rgba(124,58,237,0.06),0_3px_8px_rgba(139,92,246,0.07)] focus-within:border-[#8b5cf6] focus-within:ring-2 focus-within:ring-[#8b5cf6]/25 transition-all">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-b from-[#a77cff] to-[#7c3aed] shadow-[0_3px_8px_rgba(124,58,237,0.34),inset_0_1.5px_2px_rgba(255,255,255,0.45)] flex items-center justify-center text-white shrink-0">
                    <Phone className="w-[17px] h-[17px]" strokeWidth={2.2} />
                  </div>
                  <input
                    id="signup-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="Phone Number"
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
              </motion.form>
            ) : otpView === 'phone' ? (
              <motion.form
                key="signup-mobile-form"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleSendMobileOtp}
                className="space-y-2.5"
              >
                {/* Your Name Pill */}
                <div className="flex items-center h-[48px] rounded-full bg-white/95 border-[1.5px] border-[#dfd3fb] pl-1.5 pr-4 shadow-[inset_0_2px_5px_rgba(124,58,237,0.06)] focus-within:border-[#8b5cf6] focus-within:ring-2 focus-within:ring-[#8b5cf6]/25 transition-all">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-b from-[#a77cff] to-[#7c3aed] flex items-center justify-center text-white shrink-0">
                    <User className="w-[17px] h-[17px]" strokeWidth={2.2} />
                  </div>
                  <input
                    id="mobile-name"
                    type="text"
                    value={mobileName}
                    onChange={(e) => setMobileName(e.target.value)}
                    placeholder="Your Full Name"
                    className="w-full bg-transparent px-3 text-[14.5px] font-semibold text-[#2d1a5a] placeholder:text-[#8671ab] outline-none"
                    required
                    autoFocus
                  />
                </div>

                {/* Mobile Number Pill */}
                <div className="flex items-center h-[48px] rounded-full bg-white/95 border-[1.5px] border-[#dfd3fb] pl-1.5 pr-4 shadow-[inset_0_2px_5px_rgba(124,58,237,0.06)] focus-within:border-[#8b5cf6] focus-within:ring-2 focus-within:ring-[#8b5cf6]/25 transition-all">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-b from-[#a77cff] to-[#7c3aed] flex items-center justify-center text-white shrink-0">
                    <Smartphone className="w-[17px] h-[17px]" strokeWidth={2.2} />
                  </div>
                  <span className="pl-3 pr-2 text-[13.5px] font-extrabold text-[#5b21b6] border-r border-[#e4dafc]">
                    +91
                  </span>
                  <input
                    id="otp-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, ''))}
                    placeholder="10-digit Mobile"
                    className="w-full bg-transparent px-3 text-[14.5px] font-semibold text-[#2d1a5a] placeholder:text-[#8671ab] outline-none"
                    required
                  />
                </div>

                <div className="flex items-center justify-between px-1 text-[12px]">
                  <span className="text-[#6c5799] font-medium">SMS 6-digit verification</span>
                  <button
                    type="button"
                    onClick={() => setTab('email')}
                    className="font-bold text-[#7145d6] hover:underline"
                  >
                    Use Email Instead
                  </button>
                </div>

                <motion.button
                  type="submit"
                  disabled={loading || mobileNumber.length < 10}
                  whileTap={{ scale: 0.98 }}
                  className="relative w-full h-[50px] rounded-full bg-gradient-to-r from-[#8f5cf6] via-[#7c3aed] to-[#6c28d9] text-white font-bold shadow-[0_10px_22px_-6px_rgba(108,40,217,0.55),inset_0_1.5px_2px_rgba(255,255,255,0.45)] hover:brightness-105 disabled:opacity-65 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span
                    className="text-[18px] font-extrabold tracking-wide"
                    style={{ fontFamily: "'Baloo 2', cursive, sans-serif" }}
                  >
                    {loading ? 'Sending OTP...' : 'Send OTP'}
                  </span>
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <ArrowRight className="w-5 h-5" strokeWidth={2.5} />
                  )}
                </motion.button>
              </motion.form>
            ) : (
              <motion.form
                key="signup-verify-form"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleVerifyMobileOtp}
                className="space-y-3"
              >
                <div className="flex items-center justify-center gap-2 text-[13px] font-bold text-[#3f2675]">
                  <span>+91 {mobileNumber.slice(-10)}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpView('phone');
                      setOtp(['', '', '', '', '', '']);
                    }}
                    className="inline-flex items-center gap-1 text-[#7145d6] hover:underline"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                </div>

                <div className="flex justify-between gap-1.5 max-w-[300px] mx-auto">
                  {otp.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpInputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      className="w-10 h-11 sm:w-11 sm:h-12 text-center text-[18px] font-extrabold rounded-2xl border-2 border-[#ded2fb] bg-white text-[#2d1a5a] focus:border-[#7c3aed] focus:ring-2 focus:ring-[#8b5cf6]/25 outline-none transition-all shadow-sm"
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between px-1 text-[12px]">
                  {canResend ? (
                    <button
                      type="button"
                      onClick={() => handleSendMobileOtp()}
                      disabled={loading}
                      className="font-bold text-[#7145d6] underline"
                    >
                      Resend Code
                    </button>
                  ) : (
                    <span className="text-[#6c5799] font-semibold">
                      Resend in <span className="font-extrabold text-[#7145d6]">{timer}s</span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setTab('email');
                      setOtpView('phone');
                    }}
                    className="font-bold text-[#7145d6] hover:underline"
                  >
                    Email Signup
                  </button>
                </div>

                <motion.button
                  type="submit"
                  disabled={loading || otp.join('').length < 6}
                  whileTap={{ scale: 0.98 }}
                  className="relative w-full h-[50px] rounded-full bg-gradient-to-r from-[#8f5cf6] via-[#7c3aed] to-[#6c28d9] text-white font-bold shadow-[0_10px_22px_-6px_rgba(108,40,217,0.55),inset_0_1.5px_2px_rgba(255,255,255,0.45)] hover:brightness-105 disabled:opacity-65 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span
                    className="text-[18px] font-extrabold tracking-wide"
                    style={{ fontFamily: "'Baloo 2', cursive, sans-serif" }}
                  >
                    {loading ? 'Verifying...' : 'Verify & Sign Up'}
                  </span>
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5" strokeWidth={2.4} />
                  )}
                </motion.button>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Divider */}
          <div className="relative my-3.5 flex items-center justify-center">
            <div className="flex-1 h-[1.5px] bg-[#dcd0f7]" />
            <span className="px-3 text-[12px] font-bold text-[#5a4585]">or continue with</span>
            <div className="flex-1 h-[1.5px] bg-[#dcd0f7]" />
          </div>

          {/* Action Circles: Google & Mobile OTP Toggle */}
          <div className="flex items-center justify-center gap-5">
            <motion.button
              type="button"
              onClick={handleGoogleSignup}
              disabled={loading}
              whileHover={{ scale: 1.07, y: -2 }}
              whileTap={{ scale: 0.94 }}
              aria-label="Sign up with Google"
              title="Continue with Google"
              className="w-11 h-11 rounded-full bg-white border border-[#e7ddfc] shadow-[0_6px_14px_rgba(124,58,237,0.14)] flex items-center justify-center cursor-pointer"
            >
              <GoogleColorIcon size={21} />
            </motion.button>

            <motion.button
              type="button"
              onClick={() => {
                if (tab === 'email') {
                  setTab('mobile');
                  setOtpView('phone');
                } else {
                  setTab('email');
                }
              }}
              disabled={loading}
              whileHover={{ scale: 1.07, y: -2 }}
              whileTap={{ scale: 0.94 }}
              aria-label={tab === 'email' ? 'Sign up with Mobile OTP' : 'Sign up with Email'}
              title={tab === 'email' ? 'Sign Up with Mobile OTP' : 'Sign Up with Email'}
              className="w-11 h-11 rounded-full bg-white border border-[#e7ddfc] shadow-[0_6px_14px_rgba(124,58,237,0.14)] flex items-center justify-center text-[#7c3aed] cursor-pointer"
            >
              {tab === 'email' ? (
                <div className="flex flex-col items-center leading-none">
                  <Smartphone className="w-[17px] h-[17px]" strokeWidth={2.3} />
                  <span className="text-[8px] font-extrabold tracking-wider mt-0.5 text-[#5b21b6]">OTP</span>
                </div>
              ) : (
                <div className="flex flex-col items-center leading-none">
                  <Mail className="w-[17px] h-[17px]" strokeWidth={2.3} />
                  <span className="text-[8px] font-extrabold tracking-wider mt-0.5 text-[#5b21b6]">EMAIL</span>
                </div>
              )}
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

        {/* Bottom Curved Purple Trust Arch Pill (matches reference bottom badge) */}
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
