'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Lock,
  Smartphone,
  ArrowRight,
  Loader2,
  Eye,
  EyeOff,
  Mail,
  Edit3,
  CheckCircle2,
  Gift,
} from 'lucide-react';
import { useAuth, useFirestore } from '@/firebase';
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

const ADMIN_EMAIL = 'rohanswakkargiftartstudio@gmail.com';

declare global {
  interface Window {
    recaptchaVerifier?: RecaptchaVerifier;
    confirmationResult?: ConfirmationResult;
  }
}

/** Playful 3D-shaded puffy yellow star ornament */
function StarSticker({
  size = 24,
  className = '',
  delay = 0,
}: {
  size?: number;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      aria-hidden
      animate={{
        y: [0, -6, 0],
        rotate: [-8, 8, -8],
        scale: [0.94, 1.08, 0.94],
      }}
      transition={{
        duration: 3.4,
        repeat: Infinity,
        ease: 'easeInOut',
        delay,
      }}
      className={`pointer-events-none select-none ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        className="drop-shadow-[0_4px_6px_rgba(245,158,11,0.28)]"
      >
        <defs>
          <radialGradient id="starGoldGrad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFF08A" />
            <stop offset="55%" stopColor="#FFD43B" />
            <stop offset="100%" stopColor="#F59F00" />
          </radialGradient>
        </defs>
        <path
          d="M18 3.2c1.1 0 2.1.6 2.6 1.6l3 6.2 6.8 1c1.1.2 2 1 2.3 2 .3 1.1 0 2.2-.8 2.9l-4.9 4.8 1.2 6.8c.2 1.1-.3 2.2-1.2 2.9-.9.6-2.1.7-3.1.2L18 28.4l-6.1 3.2c-1 .5-2.2.4-3.1-.2-.9-.7-1.4-1.8-1.2-2.9l1.2-6.8-4.9-4.8c-.8-.7-1.1-1.8-.8-2.9.3-1 1.2-1.8 2.3-2l6.8-1 3-6.2c.5-1 1.5-1.6 2.8-1.6z"
          fill="url(#starGoldGrad)"
        />
        <ellipse
          cx="14.5"
          cy="11.5"
          rx="2.6"
          ry="1.3"
          transform="rotate(-25 14.5 11.5)"
          fill="#FFFBEB"
          fillOpacity="0.65"
        />
      </svg>
    </motion.div>
  );
}

/** Playful 3D puffy pink heart ornament */
function HeartSticker({
  size = 22,
  className = '',
  delay = 0,
}: {
  size?: number;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      aria-hidden
      animate={{
        y: [0, -8, 0],
        rotate: [-6, 6, -6],
        scale: [0.96, 1.06, 0.96],
      }}
      transition={{
        duration: 3.8,
        repeat: Infinity,
        ease: 'easeInOut',
        delay,
      }}
      className={`pointer-events-none select-none ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        className="drop-shadow-[0_4px_8px_rgba(236,72,153,0.3)]"
      >
        <defs>
          <radialGradient id="heartPinkGrad" cx="35%" cy="28%" r="75%">
            <stop offset="0%" stopColor="#FF9EC9" />
            <stop offset="55%" stopColor="#FF5CA8" />
            <stop offset="100%" stopColor="#DB2777" />
          </radialGradient>
        </defs>
        <path
          d="M18 31.2c-.8 0-1.6-.3-2.2-.8C8.3 24.4 4 19.3 4 13.4 4 8.6 7.8 5 12.4 5c2.5 0 4.5 1.1 5.6 2.8C19.1 6.1 21.1 5 23.6 5 28.2 5 32 8.6 32 13.4c0 5.9-4.3 11-11.8 17-.6.5-1.4.8-2.2.8z"
          fill="url(#heartPinkGrad)"
        />
        <ellipse
          cx="11.2"
          cy="11.3"
          rx="2.6"
          ry="1.4"
          transform="rotate(-32 11.2 11.3)"
          fill="#FFF1F7"
          fillOpacity="0.6"
        />
      </svg>
    </motion.div>
  );
}

/** 3D curling celebration ribbon confetti */
function RibbonSwirl({
  color = 'cyan',
  className = '',
  delay = 0,
}: {
  color?: 'cyan' | 'pink' | 'purple';
  className?: string;
  delay?: number;
}) {
  const palette = {
    cyan: ['#67E8F9', '#06B6D4'],
    pink: ['#F9A8D4', '#EC4899'],
    purple: ['#C4B5FD', '#8B5CF6'],
  }[color];

  return (
    <motion.div
      aria-hidden
      animate={{
        y: [0, -7, 0],
        rotate: [-10, 12, -10],
      }}
      transition={{
        duration: 4.2,
        repeat: Infinity,
        ease: 'easeInOut',
        delay,
      }}
      className={`pointer-events-none select-none ${className}`}
    >
      <svg
        width="26"
        height="34"
        viewBox="0 0 28 36"
        fill="none"
        className="drop-shadow-[0_3px_5px_rgba(91,33,182,0.18)]"
      >
        <path
          d="M9 3c6.5 2.5 9.2 7.5 3.8 11.5-5 3.7-2.2 8.5 4.8 11 4.5 1.6 5.2 5.2 1.8 7.5"
          stroke={palette[1]}
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        <path
          d="M9 3c6.5 2.5 9.2 7.5 3.8 11.5-5 3.7-2.2 8.5 4.8 11 4.5 1.6 5.2 5.2 1.8 7.5"
          stroke={palette[0]}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    </motion.div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const auth = useAuth();
  const db = useFirestore();
  const { toast } = useToast();

  // Default to Email/Password matching the dreamy card UI, with seamless switch to Mobile OTP
  const [tab, setTab] = useState<'email' | 'mobile'>('email');
  const [otpView, setOtpView] = useState<'phone' | 'verify'>('phone');

  // Phone states
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

  // Email states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // General state
  const [loading, setLoading] = useState(false);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Countdown timer for OTP resend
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

  // Clean up recaptcha verifier on unmount
  useEffect(() => {
    return () => {
      if (window.recaptchaVerifier) {
        try {
          window.recaptchaVerifier.clear();
          window.recaptchaVerifier = undefined;
        } catch {
          // ignore cleanup errors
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

  // Google Sign-In
  const handleGoogleLogin = async () => {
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
            lastLogin: serverTimestamp(),
          },
          { merge: true }
        );
      }

      toast({ title: 'Welcome Back! ✨', description: 'Signed in successfully.' });
      const role = user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() ? 'admin' : 'user';
      router.push(role === 'admin' ? '/admin/dashboard' : '/');
    } catch (error: any) {
      console.error('Google login error:', error);
      if (error.code !== 'auth/popup-closed-by-user') {
        toast({ variant: 'destructive', title: 'Google Login Failed', description: error.message });
      }
    } finally {
      setLoading(false);
    }
  };

  // Send Mobile OTP via Firebase
  const handleSendOtp = async (e?: React.FormEvent, overridePhone?: string) => {
    if (e) e.preventDefault();
    if (!auth) {
      toast({ variant: 'destructive', title: 'Error', description: 'Firebase is initializing. Please wait.' });
      return;
    }

    const raw = (overridePhone ?? phoneNumber).trim().replace(/\D/g, '');
    if (raw.length < 10) {
      toast({
        variant: 'destructive',
        title: 'Invalid Mobile Number',
        description: 'Please enter a valid 10-digit mobile number.',
      });
      return;
    }

    const formatted = `+91${raw.slice(-10)}`;
    setLoading(true);

    try {
      const appVerifier = await getOrCreateRecaptcha();
      if (!appVerifier) throw new Error('Could not setup security verification container.');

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
      console.error('Phone auth error:', err);
      let msg = err.message || 'Could not send verification code.';
      if (err.code === 'auth/unauthorized-domain') {
        const domain = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        msg = `Domain '${domain}' is not authorized in Firebase Console.`;
      } else if (err.code === 'auth/operation-not-allowed') {
        msg = 'Phone authentication or India (+91) SMS region is not enabled in Firebase Authentication settings.';
      } else if (err.code === 'auth/captcha-check-failed') {
        msg = 'reCAPTCHA check failed. Please refresh and try again.';
      } else if (err.code === 'auth/invalid-phone-number') {
        msg = 'Please enter a valid 10-digit Indian mobile number.';
      } else if (err.code === 'auth/too-many-requests') {
        msg = 'Too many attempts from this device. Try again later or use Google Sign-In.';
      } else if (err.code === 'auth/billing-not-enabled' || err.code === 'auth/quota-exceeded') {
        msg = 'SMS service quota reached. Please use Google Sign-In or Email & Password.';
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

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const entered = otp.join('').trim();
    if (entered.length < 6) {
      toast({
        variant: 'destructive',
        title: 'Incomplete OTP',
        description: 'Please enter all 6 digits of the verification code.',
      });
      return;
    }

    const verifier = confirmationResult || window.confirmationResult;
    if (!verifier) {
      toast({
        variant: 'destructive',
        title: 'Session Expired',
        description: 'Verification session expired. Please request a new OTP.',
      });
      setOtpView('phone');
      return;
    }

    setLoading(true);
    try {
      const cred = await verifier.confirm(entered);
      const user = cred.user;

      if (db && user) {
        const role = user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() ? 'admin' : 'user';
        await setDoc(
          doc(db, 'users', user.uid),
          {
            uid: user.uid,
            phoneNumber: user.phoneNumber || `+91${phoneNumber.slice(-10)}`,
            role,
            lastLogin: serverTimestamp(),
          },
          { merge: true }
        );
      }

      toast({
        title: 'Welcome Back! 🎉',
        description: 'Successfully verified mobile number.',
      });

      router.push('/');
    } catch (err: any) {
      console.error('OTP verify error:', err);
      let msg = err.message || 'Verification failed.';
      if (err.code === 'auth/invalid-verification-code') {
        msg = 'Incorrect 6-digit OTP. Please recheck your SMS.';
      } else if (err.code === 'auth/code-expired') {
        msg = 'This code has expired. Please tap Resend OTP.';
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

  // Email & Password Sign In (also smartly forwards 10-digit phone input to OTP if password left empty)
  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;

    const identifier = email.trim();
    const digitsOnly = identifier.replace(/\D/g, '');
    if (!identifier.includes('@') && digitsOnly.length === 10 && !password) {
      setPhoneNumber(digitsOnly);
      setTab('mobile');
      setOtpView('phone');
      await handleSendOtp(undefined, digitsOnly);
      return;
    }

    if (!identifier || !password) {
      toast({
        variant: 'destructive',
        title: 'Missing Fields',
        description: 'Please enter both your email address and password.',
      });
      return;
    }

    setLoading(true);
    try {
      const userCred = await signInWithEmailAndPassword(auth, identifier, password);
      const user = userCred.user;
      const role = identifier.toLowerCase() === ADMIN_EMAIL.toLowerCase() ? 'admin' : 'user';

      if (db && user) {
        await setDoc(
          doc(db, 'users', user.uid),
          {
            uid: user.uid,
            email: user.email || identifier,
            role,
            lastLogin: serverTimestamp(),
          },
          { merge: true }
        );
      }

      toast({
        title: 'Login Successful! ✨',
        description: `Welcome back, ${user.displayName || user.email}!`,
      });

      router.push(role === 'admin' ? '/admin/dashboard' : '/');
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

  return (
    <div
      className="relative min-h-[100dvh] -mb-20 lg:mb-0 w-full overflow-x-hidden overflow-y-auto flex flex-col items-center justify-center bg-[#cfe8fb] px-4 py-5 sm:py-8"
      style={{ fontFamily: "'Nunito', sans-serif" }}
    >
      {/* Invisible Firebase reCAPTCHA container */}
      <div id="recaptcha-container" />

      {/* Full-bleed Gemini 3D Pastel Sky & Gift Corners Background */}
      <div className="fixed inset-0 pointer-events-none select-none overflow-hidden">
        <img
          src="/auth/login-sky-bg.jpg"
          alt=""
          className="w-full h-full object-cover object-bottom"
        />
        {/* Gentle ambient sun-glow behind header/character */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 24%, rgba(255,255,255,0.45) 0%, rgba(207,232,251,0) 58%)',
          }}
        />
      </div>

      {/* Main Centered Showcase Column (matches mobile proportion gracefully on all screens) */}
      <div className="relative z-10 w-full max-w-[385px] sm:max-w-[405px] mx-auto flex flex-col items-center">
        {/* Top Brand Lockup */}
        <motion.div
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="mb-1.5"
        >
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            <div className="relative w-11 h-11 rounded-[13px] bg-gradient-to-br from-[#27b5fb] via-[#0c94eb] to-[#0284c7] flex items-center justify-center shadow-[0_6px_16px_rgba(14,165,233,0.35),inset_0_1.5px_2px_rgba(255,255,255,0.55)] group-hover:scale-105 transition-transform">
              <Gift className="w-[23px] h-[23px] text-white" strokeWidth={2.2} />
              {/* Sparkling 4-point yellow star accent */}
              <motion.svg
                animate={{ scale: [0.85, 1.25, 0.85], rotate: [0, 18, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                width="14"
                height="14"
                viewBox="0 0 20 20"
                className="absolute -top-1.5 -right-1.5"
              >
                <path
                  d="M10 0L12.6 7.4L20 10L12.6 12.6L10 20L7.4 12.6L0 10L7.4 7.4L10 0Z"
                  fill="#FFD43B"
                />
              </motion.svg>
            </div>
            <div className="flex flex-col leading-none text-left">
              <span
                className="text-[22px] sm:text-[24px] font-extrabold tracking-tight text-[#24134d]"
                style={{ fontFamily: "'Baloo 2', cursive, sans-serif" }}
              >
                GiftArtStudio
              </span>
              <span className="text-[9.5px] font-extrabold tracking-[0.26em] text-[#45277a] uppercase mt-0.5">
                MAGICAL GIFTS
              </span>
            </div>
          </Link>
        </motion.div>

        {/* Hero Heading: "Welcome Back" with Comic Rays & Subtitle */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="text-center relative z-20"
        >
          <div className="inline-flex items-center justify-center gap-2">
            {/* Left golden burst rays */}
            <motion.svg
              animate={{ scale: [0.92, 1.08, 0.92], opacity: [0.85, 1, 0.85] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              width="22"
              height="30"
              viewBox="0 0 24 32"
              fill="none"
            >
              <path d="M18 7L8 2" stroke="#FFD43B" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M16 16L4 16" stroke="#FFD43B" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M18 25L8 30" stroke="#FFD43B" strokeWidth="3.5" strokeLinecap="round" />
            </motion.svg>

            <h1
              className="text-[35px] sm:text-[40px] font-extrabold leading-[1.02] tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-[#7a45e6] to-[#5620c4] drop-shadow-[0_2px_0_rgba(255,255,255,0.75)]"
              style={{ fontFamily: "'Baloo 2', cursive, sans-serif" }}
            >
              Welcome Back
            </h1>

            {/* Right golden burst rays */}
            <motion.svg
              animate={{ scale: [0.92, 1.08, 0.92], opacity: [0.85, 1, 0.85] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
              width="22"
              height="30"
              viewBox="0 0 24 32"
              fill="none"
            >
              <path d="M6 7L16 2" stroke="#FFD43B" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M8 16L20 16" stroke="#FFD43B" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M6 25L16 30" stroke="#FFD43B" strokeWidth="3.5" strokeLinecap="round" />
            </motion.svg>
          </div>

          <p className="mt-0.5 flex items-center justify-center gap-1.5 text-[13.5px] sm:text-[14.5px] font-bold text-[#542ca6]">
            <span>
              {tab === 'mobile' && otpView === 'verify'
                ? 'Enter the 6-digit code sent to your phone'
                : 'Login to continue your journey'}
            </span>
            <motion.svg
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              width="17"
              height="16"
              viewBox="0 0 24 22"
              fill="none"
              className="shrink-0"
            >
              <path
                d="M12 20S3 14.3 3 7.8C3 4.8 5.3 2.5 8.1 2.5c1.7 0 3.2.9 3.9 2.2.7-1.3 2.2-2.2 3.9-2.2 2.8 0 5.1 2.3 5.1 5.3C21 14.3 12 20 12 20z"
                stroke="#5b2ec4"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </motion.svg>
          </p>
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

          {/* Main Animated 3D Chibi Girl Hugging Stacked Gift Boxes */}
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 210, damping: 18, delay: 0.12 }}
            className="relative z-20 -mb-5 sm:-mb-6 pointer-events-none select-none"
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
          className="relative z-10 w-full rounded-[32px] border-2 border-[#cbb4fa]/90 bg-gradient-to-b from-[#fcfaff]/95 via-[#f7f1ff]/95 to-[#f1e7ff]/96 px-5 pt-7 pb-5 sm:px-6 sm:pt-8 sm:pb-6 shadow-[0_22px_50px_-14px_rgba(91,33,182,0.3),inset_0_2px_8px_rgba(255,255,255,0.95)] backdrop-blur-md"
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

          <AnimatePresence mode="wait">
            {tab === 'email' ? (
              <motion.form
                key="email-form"
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleEmailLogin}
                className="space-y-3"
              >
                {/* Email Pill Input */}
                <div className="flex items-center h-[50px] sm:h-[52px] rounded-full bg-white/95 border-[1.5px] border-[#ded2fb] pl-1.5 pr-4 shadow-[inset_0_2px_5px_rgba(124,58,237,0.06),0_3px_8px_rgba(139,92,246,0.08)] focus-within:border-[#8b5cf6] focus-within:ring-2 focus-within:ring-[#8b5cf6]/25 transition-all">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-b from-[#a77cff] to-[#7c3aed] shadow-[0_3px_8px_rgba(124,58,237,0.34),inset_0_1.5px_2px_rgba(255,255,255,0.45)] flex items-center justify-center text-white shrink-0">
                    <User className="w-[18px] h-[18px]" strokeWidth={2.2} />
                  </div>
                  <input
                    id="email"
                    type="text"
                    inputMode="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email or Mobile Number"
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
              </motion.form>
            ) : otpView === 'phone' ? (
              <motion.form
                key="mobile-phone-form"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2 }}
                onSubmit={(e) => handleSendOtp(e)}
                className="space-y-3"
              >
                {/* Mobile Number Pill Input */}
                <div className="flex items-center h-[52px] rounded-full bg-white/95 border-[1.5px] border-[#ded2fb] pl-1.5 pr-4 shadow-[inset_0_2px_5px_rgba(124,58,237,0.06),0_3px_8px_rgba(139,92,246,0.08)] focus-within:border-[#8b5cf6] focus-within:ring-2 focus-within:ring-[#8b5cf6]/25 transition-all">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-b from-[#a77cff] to-[#7c3aed] shadow-[0_3px_8px_rgba(124,58,237,0.34),inset_0_1.5px_2px_rgba(255,255,255,0.45)] flex items-center justify-center text-white shrink-0">
                    <Smartphone className="w-[18px] h-[18px]" strokeWidth={2.2} />
                  </div>
                  <span className="pl-3 pr-2 text-[14px] font-extrabold text-[#5b21b6] border-r border-[#e4dafc]">
                    +91
                  </span>
                  <input
                    id="phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 10-digit mobile"
                    className="w-full bg-transparent px-3 text-[14.5px] font-semibold text-[#2d1a5a] placeholder:text-[#8671ab] outline-none"
                    required
                    autoFocus
                  />
                </div>

                <div className="flex items-center justify-between px-1 text-[12px]">
                  <span className="text-[#6c5799] font-medium">We&apos;ll send a 6-digit SMS code</span>
                  <button
                    type="button"
                    onClick={() => setTab('email')}
                    className="font-bold text-[#7145d6] hover:text-[#5220bc] hover:underline"
                  >
                    Use Email Instead
                  </button>
                </div>

                <motion.button
                  type="submit"
                  disabled={loading || phoneNumber.length < 10}
                  whileTap={{ scale: 0.98 }}
                  className="relative w-full h-[52px] rounded-full bg-gradient-to-r from-[#8f5cf6] via-[#7c3aed] to-[#6c28d9] text-white font-bold shadow-[0_10px_22px_-6px_rgba(108,40,217,0.55),inset_0_1.5px_2px_rgba(255,255,255,0.45)] hover:brightness-105 disabled:opacity-65 transition-all flex items-center justify-center cursor-pointer"
                >
                  <span
                    className="text-[19px] font-extrabold tracking-wide"
                    style={{ fontFamily: "'Baloo 2', cursive, sans-serif" }}
                  >
                    {loading ? 'Sending OTP...' : 'Send OTP'}
                  </span>
                  <span className="absolute right-2.5 w-8 h-8 rounded-full bg-white text-[#7636e6] flex items-center justify-center shadow-sm">
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ArrowRight className="w-4 h-4" strokeWidth={2.6} />
                    )}
                  </span>
                </motion.button>
              </motion.form>
            ) : (
              <motion.form
                key="mobile-verify-form"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleVerifyOtp}
                className="space-y-3.5"
              >
                <div className="flex items-center justify-center gap-2 text-[13px] font-bold text-[#3f2675]">
                  <span>+91 {phoneNumber.slice(-10)}</span>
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

                {/* 6 Digit OTP Boxes */}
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
                      onClick={() => handleSendOtp()}
                      disabled={loading}
                      className="font-bold text-[#7145d6] underline"
                    >
                      Resend OTP via SMS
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
                    Email Login
                  </button>
                </div>

                <motion.button
                  type="submit"
                  disabled={loading || otp.join('').length < 6}
                  whileTap={{ scale: 0.98 }}
                  className="relative w-full h-[52px] rounded-full bg-gradient-to-r from-[#8f5cf6] via-[#7c3aed] to-[#6c28d9] text-white font-bold shadow-[0_10px_22px_-6px_rgba(108,40,217,0.55),inset_0_1.5px_2px_rgba(255,255,255,0.45)] hover:brightness-105 disabled:opacity-65 transition-all flex items-center justify-center cursor-pointer"
                >
                  <span
                    className="text-[18px] font-extrabold tracking-wide"
                    style={{ fontFamily: "'Baloo 2', cursive, sans-serif" }}
                  >
                    {loading ? 'Verifying...' : 'Verify & Login'}
                  </span>
                  <span className="absolute right-2.5 w-8 h-8 rounded-full bg-white text-[#7636e6] flex items-center justify-center shadow-sm">
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" strokeWidth={2.5} />
                    )}
                  </span>
                </motion.button>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Divider */}
          <div className="relative my-4 flex items-center justify-center">
            <div className="flex-1 h-[1.5px] bg-[#dcd0f7]" />
            <span className="px-3 text-[12.5px] font-bold text-[#5a4585]">or continue with</span>
            <div className="flex-1 h-[1.5px] bg-[#dcd0f7]" />
          </div>

          {/* Action Circles: Google Sign-In & Phone OTP / Email Switch */}
          <div className="flex items-center justify-center gap-5">
            <motion.button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              whileHover={{ scale: 1.07, y: -2 }}
              whileTap={{ scale: 0.94 }}
              aria-label="Continue with Google"
              title="Continue with Google"
              className="w-12 h-12 rounded-full bg-white border border-[#e7ddfc] shadow-[0_6px_14px_rgba(124,58,237,0.14)] flex items-center justify-center cursor-pointer"
            >
              <svg className="w-[22px] h-[22px]" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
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
              aria-label={tab === 'email' ? 'Continue with Mobile OTP' : 'Continue with Email'}
              title={tab === 'email' ? 'Login with Mobile OTP' : 'Login with Email & Password'}
              className="w-12 h-12 rounded-full bg-white border border-[#e7ddfc] shadow-[0_6px_14px_rgba(124,58,237,0.14)] flex items-center justify-center text-[#7c3aed] cursor-pointer"
            >
              {tab === 'email' ? (
                <div className="flex flex-col items-center leading-none">
                  <Smartphone className="w-[18px] h-[18px]" strokeWidth={2.3} />
                  <span className="text-[8.5px] font-extrabold tracking-wider mt-0.5 text-[#5b21b6]">OTP</span>
                </div>
              ) : (
                <div className="flex flex-col items-center leading-none">
                  <Mail className="w-[18px] h-[18px]" strokeWidth={2.3} />
                  <span className="text-[8.5px] font-extrabold tracking-wider mt-0.5 text-[#5b21b6]">EMAIL</span>
                </div>
              )}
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
