'use client';

import { Auth, RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';

/**
 * Normalizes a 10-digit Indian mobile number or E.164 international phone number.
 * Returns null if invalid.
 */
export function normalizePhoneNumber(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-()]/g, '').trim();
  if (/^\+[1-9]\d{9,14}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^\d{10}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  if (/^91\d{10}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  return null;
}

/**
 * Sends a Firebase Phone OTP using an invisible RecaptchaVerifier bound to `containerId`.
 */
export async function sendPhoneOtp(
  auth: Auth,
  rawPhone: string,
  containerId: string,
  existingVerifier?: RecaptchaVerifier | null
): Promise<{ confirmationResult: ConfirmationResult; verifier: RecaptchaVerifier; normalizedPhone: string }> {
  const normalizedPhone = normalizePhoneNumber(rawPhone);
  if (!normalizedPhone) {
    throw new Error('Please enter a valid 10-digit mobile number (e.g. 9876543210) or +91 number.');
  }

  if (existingVerifier) {
    try {
      existingVerifier.clear();
    } catch {
      // ignore stale verifier cleanup
    }
  }

  const container = document.getElementById(containerId);
  if (container) {
    container.innerHTML = '';
  }

  const verifier = new RecaptchaVerifier(auth, containerId, {
    size: 'invisible',
  });

  const confirmationResult = await signInWithPhoneNumber(auth, normalizedPhone, verifier);
  return { confirmationResult, verifier, normalizedPhone };
}

export function formatPhoneAuthError(err: any): string {
  const code = err?.code || '';
  if (code === 'auth/invalid-phone-number') return 'Invalid mobile number format. Use a 10-digit number or +91XXXXXXXXXX.';
  if (code === 'auth/too-many-requests') return 'Too many OTP attempts. Please wait a few minutes and try again.';
  if (code === 'auth/invalid-verification-code') return 'Incorrect 6-digit OTP code. Please check and try again.';
  if (code === 'auth/code-expired') return 'This OTP has expired. Please request a new OTP.';
  if (code === 'auth/operation-not-allowed') return 'Phone OTP sign-in is not enabled yet in Firebase Console → Authentication → Sign-in method → Phone.';
  return err?.message || 'Unable to verify OTP. Please try again.';
}
