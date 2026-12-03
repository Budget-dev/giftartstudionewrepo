'use client';

import { useState } from 'react';
import { Navbar } from '@/components/navbar';
import { Lock, Mail, ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/firebase';
import { signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, browserPopupRedirectResolver, signOut } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { GoogleColorIcon } from '@/components/auth/auth-ornaments';

const ADMIN_EMAIL = 'rohanswakkargiftartstudio@gmail.com';

export default function AdminLoginPage() {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
      toast({ variant: 'destructive', title: 'Error', description: 'Firebase Auth is initializing.' });
      return;
    }

    if (email.trim().toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      toast({
        variant: 'destructive',
        title: 'Access Denied',
        description: 'This portal is restricted to verified administrators only.',
      });
      return;
    }

    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      toast({ title: 'Welcome Back, Chief!', description: 'Admin dashboard access granted.' });
      router.push('/admin/dashboard');
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Login Failed', description: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAdminLogin = async () => {
    if (!auth) {
      toast({ variant: 'destructive', title: 'Error', description: 'Firebase Auth is initializing.' });
      return;
    }
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, new GoogleAuthProvider(), browserPopupRedirectResolver);
      if (result.user.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
        await signOut(auth);
        toast({
          variant: 'destructive',
          title: 'Access Denied',
          description: 'Only the verified Super Admin Google account can sign into this portal.',
        });
        return;
      }
      toast({ title: 'Welcome Back, Chief!', description: 'Verified admin Google sign-in successful.' });
      router.push('/admin/dashboard');
    } catch (error: any) {
      if (error.code !== 'auth/popup-closed-by-user') {
        toast({ variant: 'destructive', title: 'Google Login Failed', description: error.message });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col bg-slate-900 overflow-x-hidden">
      <Navbar />

      <div className="flex-1 flex items-center justify-center p-4 py-12">
        <div className="w-full max-w-md bg-white rounded-[2.5rem] p-8 md:p-10 shadow-2xl border border-slate-800 text-center space-y-6 relative overflow-hidden">
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="space-y-1">
              <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto text-indigo-600 mb-2 shadow-inner">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h1 className="text-2xl font-headline font-black text-slate-800">
                Admin <span className="text-indigo-600 italic">Login</span>
              </h1>
              <p className="text-[11px] text-slate-500 font-medium">
                Secured studio management powered by Firebase Authentication.
              </p>
            </div>

            <form onSubmit={handleAdminLogin} className="space-y-3.5 text-left">
              <div className="space-y-1">
                <Label className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1">
                  Admin Email
                </Label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                  <Input
                    required
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@giftartstudio.com"
                    className="pl-11 h-12 rounded-xl border-2 focus-visible:ring-indigo-500 bg-slate-50/50"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1">
                  Password
                </Label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                  <Input
                    required
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-11 h-12 rounded-xl border-2 focus-visible:ring-indigo-500 bg-slate-50/50"
                  />
                </div>
              </div>

              <Button
                disabled={loading}
                className="w-full h-12 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black uppercase tracking-widest text-[10px] gap-2 shadow-lg"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    Enter Dashboard <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>

            <div className="relative flex items-center justify-center my-2">
              <div className="flex-1 h-px bg-slate-200" />
              <span className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">or</span>
              <div className="flex-1 h-px bg-slate-200" />
            </div>

            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={handleGoogleAdminLogin}
              className="w-full h-11 rounded-xl border-2 border-slate-200 font-bold text-xs text-slate-700 gap-2.5 hover:bg-slate-50"
            >
              <GoogleColorIcon size={18} />
              <span>Sign In with Verified Admin Google</span>
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
