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
  serverTimestamp,
  updateDoc,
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
  Menu,
  X,
  LayoutDashboard,
  Printer,
  Copy,
  ShoppingBag,
  XCircle,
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

type SidebarSection = 'overview' | 'need_to_ship' | 'shipped' | 'delivered' | 'attention' | 'cancelled' | 'all';

export default function ShippingDashboardPage() {
  const auth = useAuth();
  const db = useFirestore();
  const { user, loading: authLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();

  const [staffProfile, setStaffProfile] = useState<ShippingStaffProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<SidebarSection>('need_to_ship');

  // First-login password change
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  // Terms acceptance
  const [termsChecked, setTermsChecked] = useState(false);
  const [acceptingTerms, setAcceptingTerms] = useState(false);

  // Orders search
  const [searchTerm, setSearchTerm] = useState('');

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

  // Fetch orders once gates pass; filter to unassigned queue + orders assigned to this staff member
  const ordersQuery = useMemo(() => {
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
    return collection(db, 'orders');
  }, [db, user, staffProfile]);

  const { data: rawOrders, loading: loadingOrders } = useCollection<any>(ordersQuery);

  const visibleOrders = useMemo(() => {
    if (!rawOrders || !user) return [];
    const list = rawOrders.filter((o: any) => {
      // Only show unassigned orders OR orders assigned to this staff member
      return !o.assignedStaffUid || o.assignedStaffUid === user.uid;
    });
    list.sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    return list;
  }, [rawOrders, user]);

  const stats = useMemo(() => {
    let needToShip = 0;
    let ready = 0;
    let shipped = 0;
    let delivered = 0;
    let attention = 0;
    let cancelled = 0;

    for (const o of visibleOrders) {
      const st =
        o.shippingStatus ||
        (o.status === 'Cancelled'
          ? 'Cancelled'
          : o.status === 'Delivered'
          ? 'Delivered'
          : o.status === 'Shipped'
          ? 'In Transit'
          : 'Assigned');
      if (st === 'Assigned') {
        needToShip += 1;
      } else if (st === 'Ready for Dispatch') {
        needToShip += 1;
        ready += 1;
      } else if (st === 'Picked Up' || st === 'In Transit' || st === 'Out for Delivery') {
        shipped += 1;
      } else if (st === 'Delivered') {
        delivered += 1;
      } else if (st === 'Delivery Attempt Failed' || st === 'Returned to Sender') {
        attention += 1;
      } else if (st === 'Cancelled') {
        cancelled += 1;
      }
    }

    return {
      total: visibleOrders.length,
      needToShip,
      ready,
      shipped,
      delivered,
      attention,
      cancelled,
    };
  }, [visibleOrders]);

  const filteredOrders = useMemo(() => {
    return visibleOrders.filter((o: any) => {
      const st =
        o.shippingStatus ||
        (o.status === 'Cancelled'
          ? 'Cancelled'
          : o.status === 'Delivered'
          ? 'Delivered'
          : o.status === 'Shipped'
          ? 'In Transit'
          : 'Assigned');

      if (activeNav === 'need_to_ship') {
        if (st !== 'Assigned' && st !== 'Ready for Dispatch') return false;
      } else if (activeNav === 'shipped') {
        if (st !== 'Picked Up' && st !== 'In Transit' && st !== 'Out for Delivery') return false;
      } else if (activeNav === 'delivered') {
        if (st !== 'Delivered') return false;
      } else if (activeNav === 'attention') {
        if (st !== 'Delivery Attempt Failed' && st !== 'Returned to Sender') return false;
      } else if (activeNav === 'cancelled') {
        if (st !== 'Cancelled') return false;
      }

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const name = (o.customerName || o.shippingAddress?.fullName || '').toLowerCase();
        const phone = (o.shippingAddress?.phone || o.phone || '').toLowerCase();
        const city = (o.shippingAddress?.city || '').toLowerCase();
        const tracking = (o.trackingNumber || '').toLowerCase();
        const itemsText = (o.items || []).map((it: any) => it.name || '').join(' ').toLowerCase();
        return (
          o.id.toLowerCase().includes(q) ||
          name.includes(q) ||
          phone.includes(q) ||
          city.includes(q) ||
          tracking.includes(q) ||
          itemsText.includes(q)
        );
      }
      return true;
    });
  }, [visibleOrders, activeNav, searchTerm]);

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

  const handlePrintCourierSlip = (order: any) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const addr = order.shippingAddress || {};
    const itemsHtml = (order.items || [])
      .map((item: any) => {
        const qty = Number(item.qty ?? item.quantity ?? 1);
        return `
        <tr>
          <td style="padding:8px;border-bottom:1px solid #e2e8f0;">
            <strong>${item.name}</strong>
            ${item.selectedDesign ? `<div style="font-size:11px;color:#4338ca;">Design: ${item.selectedDesign}</div>` : ''}
            ${item.selectedColor || item.color ? `<div style="font-size:11px;color:#6d28d9;">Colour: ${item.selectedColor || item.color}</div>` : ''}
            ${item.selectedCapacity || item.capacity ? `<div style="font-size:11px;color:#0284c7;">Size/Capacity: ${item.selectedCapacity || item.capacity}</div>` : ''}
            ${item.customization ? `<div style="font-size:11px;color:#0f766e;">Custom Name: "${item.customization}"</div>` : ''}
          </td>
          <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center;font-weight:bold;">${qty}</td>
        </tr>`;
      })
      .join('');

    printWindow.document.write(`
      <html>
        <head><title>Courier Slip #${order.id?.slice(0, 8).toUpperCase()}</title></head>
        <body style="font-family:sans-serif;padding:24px;max-width:600px;margin:auto;color:#1e293b;">
          <h2 style="margin:0;color:#5b21b6;">GiftArtStudio Courier &amp; Packing Slip</h2>
          <p style="font-size:12px;color:#64748b;">Order #${order.id} | Staff: ${staffProfile?.name} (${staffProfile?.staffId})</p>
          <div style="background:#f8fafc;padding:12px;border:1px solid #e2e8f0;border-radius:10px;margin:14px 0;">
            <div style="font-size:10px;font-weight:bold;color:#64748b;text-transform:uppercase;">Deliver To:</div>
            <div style="font-size:15px;font-weight:bold;margin-top:4px;">${addr.fullName || order.customerName || 'Customer'}</div>
            <div style="font-size:13px;margin-top:2px;">${addr.addressLine1 || addr.line1 || addr.address || ''}</div>
            ${addr.addressLine2 || addr.line2 ? `<div style="font-size:12px;">${addr.addressLine2 || addr.line2}</div>` : ''}
            <div style="font-size:13px;font-weight:bold;margin-top:2px;">${addr.city || ''}, ${addr.state || ''} - ${addr.postalCode || addr.pincode || ''}</div>
            <div style="font-size:12px;margin-top:4px;"><strong>Phone:</strong> ${addr.phone || order.phone || '—'}</div>
          </div>
          <table style="width:100%;border-collapse:collapse;font-size:13px;">
            <thead><tr style="background:#f1f5f9;"><th style="text-align:left;padding:8px;">Ordered Item &amp; Customization</th><th style="padding:8px;">Qty</th></tr></thead>
            <tbody>${itemsHtml}</tbody>
          </table>
          <script>window.onload=function(){window.print();}</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const openOrderModal = async (order: any) => {
    setSelectedOrder(order);
    const current = (order.shippingStatus ||
      (order.status === 'Cancelled'
        ? 'Cancelled'
        : order.status === 'Delivered'
        ? 'Delivered'
        : order.status === 'Shipped'
        ? 'In Transit'
        : 'Assigned')) as ShippingStatus;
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

    if (nextStatus === 'Cancelled' && !shippingNotes.trim()) {
      toast({
        variant: 'destructive',
        title: 'Cancellation Reason Required',
        description: 'Enter a clear cancellation reason in Shipping Notes before marking Cancelled.',
      });
      return;
    }

    setSavingOrder(true);
    const prevStatus = selectedOrder.shippingStatus || 'Assigned';
    const orderUpdates = mapShippingStatusToOrderUpdates(nextStatus);
    const isUnassigned = !selectedOrder.assignedStaffUid;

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

      if (isUnassigned) {
        payload.assignedStaffUid = user.uid;
        payload.assignedStaffId = staffProfile.staffId;
        payload.assignedStaffName = staffProfile.name;
        payload.assignedAt = serverTimestamp();
      }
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

      if (isUnassigned) {
        await logShippingActivity(db, {
          staffId: staffProfile.staffId,
          staffName: staffProfile.name,
          staffUid: user.uid,
          action: 'order_claimed_for_shipping',
          orderId: selectedOrder.id,
          previousValue: 'Unassigned',
          newValue: `${staffProfile.name} (${staffProfile.staffId})`,
          result: 'Success',
        });
      }

      if (prevStatus !== nextStatus || isUnassigned) {
        await logShippingActivity(db, {
          staffId: staffProfile.staffId,
          staffName: staffProfile.name,
          staffUid: user.uid,
          action:
            nextStatus === 'Delivered'
              ? 'delivery_marked_successful'
              : nextStatus === 'Delivery Attempt Failed'
              ? 'delivery_attempt_failed'
              : nextStatus === 'Cancelled'
              ? 'order_cancelled'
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
              For your security, you must set a private personal password before accessing orders.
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

  const navItems: { id: SidebarSection; label: string; icon: any; count: number; badgeColor?: string }[] = [
    { id: 'need_to_ship', label: 'Orders Need to Ship', icon: Clock, count: stats.needToShip, badgeColor: 'bg-amber-100 text-amber-800' },
    { id: 'shipped', label: 'Shipped / In Transit', icon: Truck, count: stats.shipped, badgeColor: 'bg-purple-100 text-purple-800' },
    { id: 'delivered', label: 'Delivered Orders', icon: CheckCircle2, count: stats.delivered, badgeColor: 'bg-emerald-100 text-emerald-800' },
    { id: 'attention', label: 'Needs Attention', icon: AlertTriangle, count: stats.attention, badgeColor: 'bg-rose-100 text-rose-800' },
    { id: 'cancelled', label: 'Cancelled Orders', icon: XCircle, count: stats.cancelled, badgeColor: 'bg-slate-200 text-slate-700' },
    { id: 'all', label: 'All Orders Queue', icon: Package, count: stats.total, badgeColor: 'bg-slate-100 text-slate-700' },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-6 pb-4 border-b border-slate-100 space-y-2">
        <img src="/giftartstudio-wordmark.png" alt="GiftArtStudio" className="h-8 w-auto object-contain" />
        <div className="flex items-center gap-2 pt-1">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 font-black text-[10px] border border-purple-100">
            <Truck className="w-3 h-3" /> {staffProfile.staffId}
          </span>
          <span className="text-[11px] font-bold text-slate-600 truncate">{staffProfile.name}</span>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
        <p className="px-3 pb-1 text-[9px] font-black uppercase tracking-widest text-slate-400">
          Orders &amp; Dispatch
        </p>
        {navItems.map((item) => {
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveNav(item.id);
                setMobileMenuOpen(false);
              }}
              className={cn(
                'w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all',
                isActive
                  ? 'bg-[#f3e8ff] text-[#6d28d9] shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              )}
            >
              <span className="flex items-center gap-2.5">
                <item.icon className={cn('w-4 h-4', isActive ? 'text-[#7c3aed]' : 'text-slate-400')} />
                <span>{item.label}</span>
              </span>
              <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-black', item.badgeColor)}>
                {item.count}
              </span>
            </button>
          );
        })}

        <div className="pt-4 mt-4 border-t border-slate-100 space-y-1.5">
          <p className="px-3 pb-1 text-[9px] font-black uppercase tracking-widest text-slate-400">
            Support &amp; Guide
          </p>
          <Link
            href="/shipping/manual"
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-sky-700 bg-sky-50/70 hover:bg-sky-100 transition-colors"
          >
            <BookOpen className="w-4 h-4" />
            <span>Shipping Manual</span>
          </Link>
        </div>
      </nav>

      <div className="p-4 border-t border-slate-100">
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f8f9fe]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-72 bg-white border-r border-slate-100 flex-col h-screen sticky top-0 shadow-sm z-40 shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl z-10 flex flex-col">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 text-slate-600"
              aria-label="Close shipping menu"
            >
              <X className="w-4 h-4" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Mobile/Desktop Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-xl text-slate-700 hover:bg-slate-100"
              aria-label="Open shipping menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <LayoutDashboard className="w-4 h-4 text-purple-600 hidden sm:block" />
              <h1 className="text-sm sm:text-base font-black text-slate-900">
                {navItems.find((n) => n.id === activeNav)?.label || 'Shipping Orders'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-block text-xs font-bold text-slate-500">
              {staffProfile.name}
            </span>
            <Link
              href="/shipping/manual"
              className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-50 text-sky-700 font-bold text-[11px]"
            >
              <BookOpen className="w-3.5 h-3.5" /> Manual
            </Link>
          </div>
        </header>

        <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
          {/* 6 Statistics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <button
              type="button"
              onClick={() => setActiveNav('all')}
              className="text-left bg-white rounded-2xl border border-slate-100 p-4 shadow-sm hover:border-purple-200 transition-colors"
            >
              <p className="text-[10px] font-black uppercase text-slate-400">Total Queue</p>
              <p className="text-2xl font-black text-slate-800 mt-1">{stats.total}</p>
            </button>
            <button
              type="button"
              onClick={() => setActiveNav('need_to_ship')}
              className="text-left bg-white rounded-2xl border border-amber-100 p-4 shadow-sm hover:border-amber-300 transition-colors"
            >
              <p className="text-[10px] font-black uppercase text-amber-600">Need to Ship</p>
              <p className="text-2xl font-black text-amber-700 mt-1">{stats.needToShip}</p>
            </button>
            <button
              type="button"
              onClick={() => setActiveNav('need_to_ship')}
              className="text-left bg-white rounded-2xl border border-sky-100 p-4 shadow-sm hover:border-sky-300 transition-colors"
            >
              <p className="text-[10px] font-black uppercase text-sky-600">Ready Dispatch</p>
              <p className="text-2xl font-black text-sky-700 mt-1">{stats.ready}</p>
            </button>
            <button
              type="button"
              onClick={() => setActiveNav('shipped')}
              className="text-left bg-white rounded-2xl border border-purple-100 p-4 shadow-sm hover:border-purple-300 transition-colors"
            >
              <p className="text-[10px] font-black uppercase text-purple-600">Shipped</p>
              <p className="text-2xl font-black text-purple-700 mt-1">{stats.shipped}</p>
            </button>
            <button
              type="button"
              onClick={() => setActiveNav('delivered')}
              className="text-left bg-white rounded-2xl border border-emerald-100 p-4 shadow-sm hover:border-emerald-300 transition-colors"
            >
              <p className="text-[10px] font-black uppercase text-emerald-600">Delivered</p>
              <p className="text-2xl font-black text-emerald-700 mt-1">{stats.delivered}</p>
            </button>
            <button
              type="button"
              onClick={() => setActiveNav('attention')}
              className="text-left bg-white rounded-2xl border border-rose-100 p-4 shadow-sm hover:border-rose-300 transition-colors"
            >
              <p className="text-[10px] font-black uppercase text-rose-600">Attention</p>
              <p className="text-2xl font-black text-rose-700 mt-1">{stats.attention}</p>
            </button>
          </div>

          {/* Search Bar */}
          <div className="bg-white rounded-3xl border border-slate-100 p-4 shadow-sm relative">
            <Search className="absolute left-7 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search Order ID, customer name, phone, city, product name, or AWB..."
              className="h-11 pl-10 rounded-xl bg-slate-50 border-slate-200 text-xs"
            />
          </div>

          {/* Orders List */}
          {loadingOrders ? (
            <div className="py-16 text-center text-slate-400 text-xs font-bold">
              <Loader2 className="w-6 h-6 animate-spin text-purple-600 mx-auto mb-2" />
              Loading store orders...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-slate-200 p-12 text-center space-y-2">
              <Package className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-black text-slate-700">No orders in this view</p>
              <p className="text-xs text-slate-400">
                Switch sections in the sidebar or clear your search filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {filteredOrders.map((order: any) => {
                const st =
                  order.shippingStatus ||
                  (order.status === 'Cancelled'
                    ? 'Cancelled'
                    : order.status === 'Delivered'
                    ? 'Delivered'
                    : order.status === 'Shipped'
                    ? 'In Transit'
                    : 'Assigned');
                const addr = order.shippingAddress || {};
                const customerName = order.customerName || addr.fullName || 'Customer';
                const customerPhone = addr.phone || order.phone || '—';
                const addressStr = [
                  addr.addressLine1 || addr.line1 || addr.address,
                  addr.addressLine2 || addr.line2,
                  addr.city,
                  addr.state,
                  addr.postalCode || addr.pincode,
                ]
                  .filter(Boolean)
                  .join(', ');
                const orderDate = order.createdAt?.toDate
                  ? order.createdAt.toDate().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                  : 'Recent';

                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3.5">
                      {/* Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-black text-base text-slate-900">
                              #{order.id.slice(0, 8).toUpperCase()}
                            </span>
                            {!order.assignedStaffUid && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                                Ready to Claim &amp; Ship
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 font-semibold">Ordered {orderDate}</p>
                        </div>

                        <span
                          className={cn(
                            'px-3 py-1 rounded-full text-[10px] font-black uppercase shrink-0',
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

                      {/* Customer Delivery Details */}
                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-black text-slate-800">{customerName}</p>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(`${customerName}\n${customerPhone}\n${addressStr}`);
                              toast({ title: 'Delivery Address Copied' });
                            }}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-600 hover:underline"
                          >
                            <Copy className="w-3 h-3" /> Copy Address
                          </button>
                        </div>
                        <p className="text-[11px] text-slate-600 flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                          <a href={`tel:${customerPhone}`} className="font-bold hover:underline">
                            {customerPhone}
                          </a>
                        </p>
                        <p className="text-[11px] text-slate-600 flex items-start gap-1.5 leading-relaxed">
                          <MapPin className="w-3.5 h-3.5 text-purple-500 shrink-0 mt-0.5" />
                          <span>{addressStr || 'Address on file'}</span>
                        </p>
                      </div>

                      {/* Ordered Items ("What They Actually Ordered") */}
                      <div className="space-y-2">
                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                          <ShoppingBag className="w-3 h-3 text-purple-500" /> Items to Pack ({order.items?.length || 0})
                        </p>
                        <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                          {(order.items || []).map((item: any, idx: number) => {
                            const qty = Number(item.qty ?? item.quantity ?? 1);
                            const img = item.variantImage || item.image;
                            return (
                              <div
                                key={idx}
                                className="flex items-center gap-2.5 p-2 rounded-xl bg-purple-50/40 border border-purple-100/70 text-xs"
                              >
                                <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                                  {img ? (
                                    <img src={img} alt={item.name} className="w-full h-full object-cover" />
                                  ) : (
                                    <Package className="w-4 h-4 text-slate-300" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="font-bold text-slate-800 text-[11px] truncate">{item.name}</p>
                                  <div className="flex flex-wrap gap-1.5 text-[10px] text-slate-600">
                                    <span className="font-black text-purple-700">Qty: {qty}</span>
                                    {item.selectedDesign && <span>• {item.selectedDesign}</span>}
                                    {(item.selectedColor || item.color) && (
                                      <span>• {item.selectedColor || item.color}</span>
                                    )}
                                    {(item.selectedCapacity || item.capacity) && (
                                      <span>• {item.selectedCapacity || item.capacity}</span>
                                    )}
                                    {item.customization && (
                                      <span className="font-bold text-emerald-700">• Name: &quot;{item.customization}&quot;</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Payment & Tracking Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-bold text-slate-700">
                          Payment: {order.paymentMethod === 'cod' ? `COD (Balance ₹${Number(order.codBalance || 0).toLocaleString()})` : order.paymentStatus || 'Paid'}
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

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        onClick={() => openOrderModal(order)}
                        className="flex-1 h-11 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs"
                      >
                        <Send className="w-3.5 h-3.5 mr-1.5" /> Update Courier &amp; Status
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handlePrintCourierSlip(order)}
                        className="h-11 px-3.5 rounded-2xl border-slate-200 text-slate-700 font-bold text-xs"
                        title="Print Courier & Packing Slip"
                      >
                        <Printer className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>

      {/* Update Shipping Status & Tracking Dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-7">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900">
              Courier &amp; Dispatch #{selectedOrder?.id?.slice(0, 8).toUpperCase()}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Update shipping stage and courier tracking. Customer tracking syncs automatically.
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
              <Label className="text-xs font-bold text-slate-700">
                {nextStatus === 'Cancelled' ? 'Cancellation Reason *' : 'Shipping Notes'}
              </Label>
              <textarea
                rows={2}
                required={nextStatus === 'Cancelled'}
                value={shippingNotes}
                onChange={(e) => setShippingNotes(e.target.value)}
                placeholder={
                  nextStatus === 'Cancelled'
                    ? 'Enter reason for cancellation (e.g. Customer requested cancellation before dispatch)...'
                    : 'Optional note for customer tracking timeline & admin log...'
                }
                className={cn(
                  'w-full rounded-xl border p-3 text-xs resize-none',
                  nextStatus === 'Cancelled' ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200'
                )}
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
