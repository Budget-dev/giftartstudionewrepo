'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signOut, updatePassword } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Truck,
  Package,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Search,
  LogOut,
  BookOpen,
  Lock,
  ShieldCheck,
  MapPin,
  Phone,
  ExternalLink,
  Loader2,
  Send,
  Calendar,
} from 'lucide-react';
import { useAuth, useCollection, useFirestore, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  SHIPPING_TERMS_ITEMS,
  SHIPPING_TERMS_VERSION,
  ShippingStaffProfile,
  ShippingStatus,
  getAllowedNextStatuses,
  isValidTrackingUrl,
  logShippingActivity,
  mapShippingStatusToOrderUpdates,
} from '@/lib/shipping';
import { cn } from '@/lib/utils';

const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;

export default function ShippingDashboardPage() {
  const auth = useAuth();
  const db = useFirestore();
  const { user, loading: authLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();

  const [staffProfile, setStaffProfile] = useState<ShippingStaffProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  // First-login password change
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  // Terms acceptance
  const [termsChecked, setTermsChecked] = useState(false);
  const [acceptingTerms, setAcceptingTerms] = useState(false);

  // Orders search & filter
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Update Order Modal
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [nextStatus, setNextStatus] = useState<ShippingStatus>('Assigned');
  const [courierPartner, setCourierPartner] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [dispatchDate, setDispatchDate] = useState('');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [shippingNotes, setShippingNotes] = useState('');
  const [deliveryProofNote, setDeliveryProofNote] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);

  // Real-time staff profile & immediate revocation check
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setProfileLoading(false);
      router.replace('/shipping/login');
      return;
    }
    if (!db) return;

    const unsub = onSnapshot(
      doc(db, 'shippingStaff', user.uid),
      async (snap) => {
        if (!snap.exists()) {
          if (auth) await signOut(auth);
          router.replace('/shipping/login');
          return;
        }
        const d = snap.data();
        if (d.role !== 'shipping_staff' || d.accountStatus !== 'active') {
          toast({
            variant: 'destructive',
            title: 'Access Revoked',
            description: 'Your shipping account is inactive or disabled.',
          });
          if (auth) await signOut(auth);
          router.replace('/shipping/login');
          return;
        }
        setStaffProfile({
          id: snap.id,
          staffId: d.staffId || snap.id,
          authUid: d.authUid || snap.id,
          name: d.name || 'Shipping Staff',
          email: d.email || user.email || '',
          phone: d.phone || '',
          role: 'shipping_staff',
          accountStatus: d.accountStatus,
          mustChangePassword: Boolean(d.mustChangePassword),
          termsAccepted: Boolean(d.termsAccepted),
          termsVersion: d.termsVersion || '',
          termsAcceptedAt: d.termsAcceptedAt,
          createdAt: d.createdAt,
          lastLoginAt: d.lastLoginAt,
        });
        setProfileLoading(false);
      },
      async () => {
        if (auth) await signOut(auth);
        router.replace('/shipping/login');
      }
    );

    return () => unsub();
  }, [user, authLoading, db, auth, router, toast]);

  // Inactivity session timeout (30 mins)
  useEffect(() => {
    if (!user || !auth || !db || !staffProfile) return;
    let timer: ReturnType<typeof setTimeout>;
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        await logShippingActivity(db, {
          staffId: staffProfile.staffId,
          staffName: staffProfile.name,
          staffUid: user.uid,
          action: 'session_timeout_logout',
          notes: 'Auto-signed out after inactivity',
          result: 'Success',
        });
        await signOut(auth);
        router.replace('/shipping/login');
      }, INACTIVITY_TIMEOUT_MS);
    };
    const events = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    resetTimer();
    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [user, auth, db, staffProfile, router]);

  // Query ONLY orders assigned to this staff member (enforced in firestore.rules)
  const assignedOrdersQuery = useMemo(() => {
    if (
      !db ||
      !user ||
      !staffProfile ||
      staffProfile.mustChangePassword ||
      !staffProfile.termsAccepted ||
      staffProfile.termsVersion !== SHIPPING_TERMS_VERSION
    ) {
      return null;
    }
    return query(collection(db, 'orders'), where('assignedStaffUid', '==', user.uid));
  }, [db, user, staffProfile]);

  const { data: assignedOrders, loading: loadingOrders } = useCollection<any>(assignedOrdersQuery);

  const stats = useMemo(() => {
    const list = assignedOrders || [];
    let pending = 0;
    let ready = 0;
    let shipped = 0;
    let delivered = 0;
    let attention = 0;

    for (const o of list) {
      const st = o.shippingStatus || 'Assigned';
      if (st === 'Assigned') pending += 1;
      else if (st === 'Ready for Dispatch') ready += 1;
      else if (st === 'Picked Up' || st === 'In Transit' || st === 'Out for Delivery') shipped += 1;
      else if (st === 'Delivered') delivered += 1;
      else if (st === 'Delivery Attempt Failed' || st === 'Returned to Sender') attention += 1;
    }

    return {
      total: list.length,
      pending,
      ready,
      shipped,
      delivered,
      attention,
    };
  }, [assignedOrders]);

  const filteredOrders = useMemo(() => {
    return (assignedOrders || []).filter((o: any) => {
      const st = o.shippingStatus || 'Assigned';
      if (statusFilter !== 'All' && st !== statusFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const name = (o.customerName || o.shippingAddress?.fullName || '').toLowerCase();
        const city = (o.shippingAddress?.city || '').toLowerCase();
        const tracking = (o.trackingNumber || '').toLowerCase();
        return o.id.toLowerCase().includes(q) || name.includes(q) || city.includes(q) || tracking.includes(q);
      }
      return true;
    });
  }, [assignedOrders, statusFilter, searchTerm]);

  const handleSignOut = async () => {
    if (db && user && staffProfile) {
      await logShippingActivity(db, {
        staffId: staffProfile.staffId,
        staffName: staffProfile.name,
        staffUid: user.uid,
        action: 'logout',
        result: 'Success',
      });
    }
    if (auth) await signOut(auth);
    router.replace('/shipping/login');
  };

  const handlePasswordChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth?.currentUser || !db || !staffProfile) return;
    if (newPassword.length < 8) {
      toast({ variant: 'destructive', title: 'Password Too Short', description: 'Use at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ variant: 'destructive', title: 'Mismatch', description: 'Passwords do not match.' });
      return;
    }

    setUpdatingPassword(true);
    try {
      await updatePassword(auth.currentUser, newPassword);
      await updateDoc(doc(db, 'shippingStaff', staffProfile.authUid), {
        mustChangePassword: false,
        updatedAt: serverTimestamp(),
      });
      await logShippingActivity(db, {
        staffId: staffProfile.staffId,
        staffName: staffProfile.name,
        staffUid: staffProfile.authUid,
        action: 'temporary_password_changed',
        newValue: 'Password updated by staff on first login',
        result: 'Success',
      });
      toast({ title: 'Password Updated', description: 'Please review and accept the Shipping Staff Terms.' });
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Password Update Failed',
        description:
          err?.code === 'auth/requires-recent-login'
            ? 'Please sign out and log back in, then set your new password immediately.'
            : err?.message || 'Could not update password.',
      });
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleAcceptTerms = async () => {
    if (!db || !staffProfile || !termsChecked) return;
    setAcceptingTerms(true);
    try {
      await updateDoc(doc(db, 'shippingStaff', staffProfile.authUid), {
        termsAccepted: true,
        termsVersion: SHIPPING_TERMS_VERSION,
        termsAcceptedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logShippingActivity(db, {
        staffId: staffProfile.staffId,
        staffName: staffProfile.name,
        staffUid: staffProfile.authUid,
        action: 'terms_accepted',
        newValue: `Terms v${SHIPPING_TERMS_VERSION}`,
        result: 'Success',
      });
      toast({ title: 'Terms Accepted', description: 'Welcome to your Shipping Dashboard.' });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Failed', description: err.message });
    } finally {
      setAcceptingTerms(false);
    }
  };

  const openOrderModal = async (order: any) => {
    setSelectedOrder(order);
    const current = (order.shippingStatus || 'Assigned') as ShippingStatus;
    setNextStatus(current);
    setCourierPartner(order.courierPartner || order.carrier || 'Delhivery');
    setTrackingNumber(order.trackingNumber || '');
    setTrackingUrl(order.trackingUrl || '');
    setDispatchDate(order.dispatchDate || '');
    setExpectedDeliveryDate(order.expectedDeliveryDate || '');
    setShippingNotes(order.shippingNotes || '');
    setDeliveryProofNote(order.deliveryProofNote || '');

    if (db && staffProfile && user) {
      await logShippingActivity(db, {
        staffId: staffProfile.staffId,
        staffName: staffProfile.name,
        staffUid: user.uid,
        action: 'order_viewed',
        orderId: order.id,
        result: 'Success',
      });
    }
  };

  const handleSaveOrderUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !user || !staffProfile || !selectedOrder) return;

    if (!isValidTrackingUrl(trackingUrl)) {
      toast({
        variant: 'destructive',
        title: 'Invalid Tracking URL',
        description: 'Tracking URL must start with https:// or http://',
      });
      return;
    }

    if (nextStatus === 'Delivered' && !deliveryProofNote.trim()) {
      toast({
        variant: 'destructive',
        title: 'Delivery Confirmation Required',
        description: 'Enter recipient / OTP / delivery proof note before marking Delivered.',
      });
      return;
    }

    setSavingOrder(true);
    const prevStatus = selectedOrder.shippingStatus || 'Assigned';
    const orderUpdates = mapShippingStatusToOrderUpdates(nextStatus);

    try {
      const payload: Record<string, any> = {
        shippingStatus: nextStatus,
        trackingStatus: orderUpdates.trackingStatus,
        courierPartner: courierPartner.trim(),
        carrier: courierPartner.trim(),
        trackingNumber: trackingNumber.trim(),
        trackingUrl: trackingUrl.trim(),
        dispatchDate: dispatchDate.trim(),
        expectedDeliveryDate: expectedDeliveryDate.trim(),
        shippingNotes: shippingNotes.trim(),
        lastShippingUpdatedBy: `${staffProfile.name} (${staffProfile.staffId})`,
        lastShippingUpdatedAt: serverTimestamp(),
      };

      if (orderUpdates.status) {
        payload.status = orderUpdates.status;
      }
      if (nextStatus === 'Picked Up' && !selectedOrder.shippedAt) {
        payload.shippedAt = new Date().toISOString();
      }
      if (nextStatus === 'Delivered') {
        payload.deliveredAt = new Date().toISOString();
        payload.deliveryProofNote = deliveryProofNote.trim();
      }

      await updateDoc(doc(db, 'orders', selectedOrder.id), payload);

      await addDoc(collection(db, 'shippingTrackingEvents'), {
        orderId: selectedOrder.id,
        staffId: staffProfile.staffId,
        staffUid: user.uid,
        staffName: staffProfile.name,
        status: nextStatus,
        note:
          nextStatus === 'Delivered'
            ? `${deliveryProofNote.trim()}${shippingNotes.trim() ? ` — ${shippingNotes.trim()}` : ''}`
            : shippingNotes.trim() || `Status updated to ${nextStatus}`,
        timestamp: serverTimestamp(),
        trackingNumber: trackingNumber.trim(),
        courierPartner: courierPartner.trim(),
        trackingUrl: trackingUrl.trim(),
      });

      if (prevStatus !== nextStatus) {
        await logShippingActivity(db, {
          staffId: staffProfile.staffId,
          staffName: staffProfile.name,
          staffUid: user.uid,
          action:
            nextStatus === 'Delivered'
              ? 'delivery_marked_successful'
              : nextStatus === 'Delivery Attempt Failed'
              ? 'delivery_attempt_failed'
              : 'shipping_status_changed',
          orderId: selectedOrder.id,
          previousValue: prevStatus,
          newValue: nextStatus,
          notes: shippingNotes.trim() || deliveryProofNote.trim(),
          result: 'Success',
        });
      }

      if ((selectedOrder.trackingNumber || '') !== trackingNumber.trim() && trackingNumber.trim()) {
        await logShippingActivity(db, {
          staffId: staffProfile.staffId,
          staffName: staffProfile.name,
          staffUid: user.uid,
          action: 'tracking_number_updated',
          orderId: selectedOrder.id,
          previousValue: selectedOrder.trackingNumber || 'None',
          newValue: `${courierPartner.trim()}: ${trackingNumber.trim()}`,
          result: 'Success',
        });
      }

      if ((selectedOrder.trackingUrl || '') !== trackingUrl.trim() && trackingUrl.trim()) {
        await logShippingActivity(db, {
          staffId: staffProfile.staffId,
          staffName: staffProfile.name,
          staffUid: user.uid,
          action: 'tracking_url_updated',
          orderId: selectedOrder.id,
          previousValue: selectedOrder.trackingUrl || 'None',
          newValue: trackingUrl.trim(),
          result: 'Success',
        });
      }

      toast({
        title: 'Shipment Updated',
        description: `Order #${selectedOrder.id.slice(0, 8).toUpperCase()} updated to ${nextStatus}.`,
      });
      setSelectedOrder(null);
    } catch (err: any) {
      await logShippingActivity(db, {
        staffId: staffProfile.staffId,
        staffName: staffProfile.name,
        staffUid: user.uid,
        action: 'unauthorized_or_invalid_order_update',
        orderId: selectedOrder.id,
        previousValue: prevStatus,
        newValue: nextStatus,
        notes: err?.message || 'Rejected by security rules',
        result: 'Failed',
      });
      toast({
        variant: 'destructive',
        title: 'Update Rejected',
        description: err?.message || 'Invalid status transition or insufficient permissions.',
      });
    } finally {
      setSavingOrder(false);
    }
  };

  if (authLoading || profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8f9fe]">
        <div className="text-center space-y-3">
          <Loader2 className="w-9 h-9 animate-spin text-purple-600 mx-auto" />
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            Verifying Shipping Credentials...
          </p>
        </div>
      </div>
    );
  }

  if (!staffProfile) return null;

  // Gate 1: Mandatory password change on first login
  if (staffProfile.mustChangePassword) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#f3e8ff] via-[#e0f2fe] to-[#fce7f3] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-[2.2rem] p-7 sm:p-9 shadow-2xl border border-white space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mx-auto">
              <Lock className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-black text-slate-900">Change Temporary Password</h1>
            <p className="text-xs text-slate-500">
              For your security, you must set a private personal password before accessing assigned orders.
            </p>
          </div>

          <form onSubmit={handlePasswordChangeSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700">New Password (min 8 chars) *</Label>
              <Input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="h-11 rounded-xl text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700">Confirm New Password *</Label>
              <Input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-11 rounded-xl text-xs"
              />
            </div>

            <Button
              type="submit"
              disabled={updatingPassword}
              className="w-full h-11 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs"
            >
              {updatingPassword ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
              Save New Password &amp; Continue
            </Button>
          </form>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full text-center text-xs font-bold text-slate-400 hover:text-rose-600"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  // Gate 2: Mandatory Terms & Conditions Acceptance
  if (!staffProfile.termsAccepted || staffProfile.termsVersion !== SHIPPING_TERMS_VERSION) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#f3e8ff] via-[#e0f2fe] to-[#fce7f3] flex items-center justify-center p-4 py-8">
        <div className="max-w-2xl w-full bg-white rounded-[2.2rem] p-6 sm:p-9 shadow-2xl border border-white space-y-5">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900">Shipping Staff Terms &amp; Conditions</h1>
              <p className="text-xs text-slate-500">
                Version {SHIPPING_TERMS_VERSION} &bull; Mandatory acceptance required for {staffProfile.name} ({staffProfile.staffId})
              </p>
            </div>
          </div>

          <ol className="space-y-2 max-h-[340px] overflow-y-auto pr-2 text-xs text-slate-700 bg-slate-50 rounded-2xl p-4 border border-slate-100 list-decimal list-inside">
            {SHIPPING_TERMS_ITEMS.map((item, idx) => (
              <li key={idx} className="leading-relaxed font-medium">
                {item}
              </li>
            ))}
          </ol>

          <label className="flex items-start gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={termsChecked}
              onChange={(e) => setTermsChecked(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
            />
            <span>I have read and agree to the Shipping Staff Terms &amp; Conditions.</span>
          </label>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Button
              type="button"
              disabled={!termsChecked || acceptingTerms}
              onClick={handleAcceptTerms}
              className="flex-1 h-12 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-black text-xs uppercase tracking-wider"
            >
              {acceptingTerms ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
              Accept &amp; Enter Shipping Dashboard
            </Button>
            <Button type="button" variant="outline" onClick={handleSignOut} className="h-12 rounded-xl text-xs font-bold">
              Decline &amp; Sign Out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9fe]">
      {/* Simplified Shipping Header (No Admin Nav) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img src="/giftartstudio-wordmark.png" alt="GiftArtStudio" className="h-7 sm:h-8 w-auto object-contain" />
          <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 font-black text-[10px] border border-purple-100">
            <Truck className="w-3 h-3" /> {staffProfile.staffId}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/shipping/manual"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold text-xs transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Shipping Manual</span>
          </Link>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSignOut}
            className="rounded-xl border-slate-200 text-slate-600 hover:text-rose-600 text-xs font-bold h-9"
          >
            <LogOut className="w-3.5 h-3.5 sm:mr-1" />
            <span className="hidden sm:inline">Sign Out</span>
          </Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Welcome Banner */}
        <div className="bg-white rounded-3xl border border-purple-100 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-black uppercase tracking-widest text-purple-600">
              Assigned Shipments Portal &bull; {staffProfile.staffId}
            </p>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
              Hello, {staffProfile.name}
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              View your assigned orders, enter tracking AWB numbers, and keep customers updated on delivery progress.
            </p>
          </div>
        </div>

        {/* 6 Statistics Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm">
            <p className="text-[10px] font-black uppercase text-slate-400">Assigned</p>
            <p className="text-2xl font-black text-slate-800 mt-1">{stats.total}</p>
          </div>
          <div className="bg-white rounded-2xl border border-amber-100 p-4 shadow-sm">
            <p className="text-[10px] font-black uppercase text-amber-600">Pending Shipment</p>
            <p className="text-2xl font-black text-amber-700 mt-1">{stats.pending}</p>
          </div>
          <div className="bg-white rounded-2xl border border-sky-100 p-4 shadow-sm">
            <p className="text-[10px] font-black uppercase text-sky-600">Ready Dispatch</p>
            <p className="text-2xl font-black text-sky-700 mt-1">{stats.ready}</p>
          </div>
          <div className="bg-white rounded-2xl border border-purple-100 p-4 shadow-sm">
            <p className="text-[10px] font-black uppercase text-purple-600">Shipped</p>
            <p className="text-2xl font-black text-purple-700 mt-1">{stats.shipped}</p>
          </div>
          <div className="bg-white rounded-2xl border border-emerald-100 p-4 shadow-sm">
            <p className="text-[10px] font-black uppercase text-emerald-600">Delivered</p>
            <p className="text-2xl font-black text-emerald-700 mt-1">{stats.delivered}</p>
          </div>
          <div className="bg-white rounded-2xl border border-rose-100 p-4 shadow-sm">
            <p className="text-[10px] font-black uppercase text-rose-600">Needs Attention</p>
            <p className="text-2xl font-black text-rose-700 mt-1">{stats.attention}</p>
          </div>
        </div>

        {/* Search & Status Filters */}
        <div className="bg-white rounded-3xl border border-slate-100 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search assigned Order ID, customer, city, or AWB..."
              className="h-11 pl-10 rounded-xl bg-slate-50 border-slate-200 text-xs"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700"
          >
            <option value="All">All Assigned Statuses</option>
            <option value="Assigned">Assigned</option>
            <option value="Ready for Dispatch">Ready for Dispatch</option>
            <option value="Picked Up">Picked Up</option>
            <option value="In Transit">In Transit</option>
            <option value="Out for Delivery">Out for Delivery</option>
            <option value="Delivered">Delivered</option>
            <option value="Delivery Attempt Failed">Delivery Attempt Failed</option>
            <option value="Returned to Sender">Returned to Sender</option>
          </select>
        </div>

        {/* Assigned Orders Cards */}
        {loadingOrders ? (
          <div className="py-16 text-center text-slate-400 text-xs font-bold">
            <Loader2 className="w-6 h-6 animate-spin text-purple-600 mx-auto mb-2" />
            Loading your assigned orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-200 p-12 text-center space-y-2">
            <Package className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-black text-slate-700">No assigned orders found</p>
            <p className="text-xs text-slate-400">
              Only orders explicitly assigned to your account by Admin appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredOrders.map((order: any) => {
              const st = order.shippingStatus || 'Assigned';
              const customerName = order.customerName || order.shippingAddress?.fullName || 'Customer';
              const customerPhone = order.shippingAddress?.phone || order.phone || '—';
              const addr = order.shippingAddress;
              const addressStr = addr
                ? [addr.addressLine1 || addr.line1 || addr.address, addr.city, addr.state, addr.postalCode || addr.pincode]
                    .filter(Boolean)
                    .join(', ')
                : 'Address on file';
              const orderDate = order.createdAt?.toDate
                ? order.createdAt.toDate().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                : 'Recent';

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-black text-base text-slate-900">
                          #{order.id.slice(0, 8).toUpperCase()}
                        </span>
                        <p className="text-[11px] text-slate-400 font-semibold">Ordered {orderDate}</p>
                      </div>

                      <span
                        className={cn(
                          'px-3 py-1 rounded-full text-[10px] font-black uppercase',
                          st === 'Delivered'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : st === 'Delivery Attempt Failed' || st === 'Returned to Sender'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-purple-50 text-purple-700 border border-purple-200'
                        )}
                      >
                        {st}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs">
                      <p className="font-bold text-slate-800">{customerName}</p>
                      <p className="text-[11px] text-slate-600 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-purple-500 shrink-0" /> {customerPhone}
                      </p>
                      <p className="text-[11px] text-slate-600 flex items-start gap-1.5 leading-relaxed">
                        <MapPin className="w-3.5 h-3.5 text-purple-500 shrink-0 mt-0.5" /> {addressStr}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-bold text-slate-700">
                        Payment: {order.paymentMethod === 'cod' ? 'COD Balance Due' : order.paymentStatus || 'Paid'}
                      </span>
                      {order.expectedDeliveryDate && (
                        <span className="inline-flex items-center gap-1 font-bold text-sky-700">
                          <Calendar className="w-3 h-3" /> ETA: {order.expectedDeliveryDate}
                        </span>
                      )}
                    </div>

                    {order.trackingNumber && (
                      <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-between text-[11px]">
                        <span className="font-bold text-sky-900">
                          {order.courierPartner || order.carrier}: <code>{order.trackingNumber}</code>
                        </span>
                        {order.trackingUrl && (
                          <a
                            href={order.trackingUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="font-bold text-sky-700 hover:underline inline-flex items-center gap-1"
                          >
                            Link <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  <Button
                    type="button"
                    onClick={() => openOrderModal(order)}
                    className="w-full h-11 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs"
                  >
                    <Send className="w-3.5 h-3.5 mr-1.5" /> Update Shipping &amp; Tracking
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Update Shipping Status & Tracking Dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-7">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900">
              Update Shipment #{selectedOrder?.id?.slice(0, 8).toUpperCase()}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Only permitted shipping status transitions and tracking fields can be updated. All actions are logged.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveOrderUpdate} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700">Shipping Status *</Label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as ShippingStatus)}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
              >
                {getAllowedNextStatuses(selectedOrder?.shippingStatus).map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {nextStatus === 'Delivered' && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1.5">
                <Label className="text-xs font-black text-emerald-900">
                  Delivery Proof / Recipient Confirmation Note *
                </Label>
                <Input
                  required
                  value={deliveryProofNote}
                  onChange={(e) => setDeliveryProofNote(e.target.value)}
                  placeholder="e.g. Handed to recipient / OTP verified / Signed"
                  className="h-10 rounded-xl bg-white border-emerald-200 text-xs"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700">Courier Partner</Label>
                <Input
                  value={courierPartner}
                  onChange={(e) => setCourierPartner(e.target.value)}
                  placeholder="e.g. Delhivery, BlueDart"
                  className="h-10 rounded-xl text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700">Tracking / AWB Number</Label>
                <Input
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="e.g. DL123456789IN"
                  className="h-10 rounded-xl font-mono text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700">Tracking URL (https://...)</Label>
              <Input
                type="url"
                value={trackingUrl}
                onChange={(e) => setTrackingUrl(e.target.value)}
                placeholder="https://www.delhivery.com/track/package/..."
                className="h-10 rounded-xl text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700">Dispatch Date</Label>
                <Input
                  type="date"
                  value={dispatchDate}
                  onChange={(e) => setDispatchDate(e.target.value)}
                  className="h-10 rounded-xl text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700">Expected Delivery Date</Label>
                <Input
                  type="date"
                  value={expectedDeliveryDate}
                  onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                  className="h-10 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700">Shipping Notes</Label>
              <textarea
                rows={2}
                value={shippingNotes}
                onChange={(e) => setShippingNotes(e.target.value)}
                placeholder="Optional note for customer tracking timeline & admin log..."
                className="w-full rounded-xl border border-slate-200 p-3 text-xs resize-none"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setSelectedOrder(null)} className="rounded-xl text-xs font-bold h-11">
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingOrder}
                className="rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs h-11 px-6"
              >
                {savingOrder ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
                Save &amp; Sync Tracking
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
