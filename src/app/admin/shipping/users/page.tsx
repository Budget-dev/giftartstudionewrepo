'use client';

import { useMemo, useState } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  serverTimestamp,
  query,
  orderBy,
} from 'firebase/firestore';
import {
  Users,
  UserPlus,
  Search,
  ShieldCheck,
  KeyRound,
  Copy,
  CheckCircle2,
  XCircle,
  Ban,
  Edit2,
  Package,
  RefreshCw,
  Loader2,
  Mail,
  Phone,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { firebaseConfig } from '@/firebase/config';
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
  ShippingStaffProfile,
  SHIPPING_TERMS_VERSION,
  generateShippingStaffId,
  generateTemporaryPassword,
  logShippingActivity,
} from '@/lib/shipping';
import { cn } from '@/lib/utils';

function formatDate(val: any): string {
  if (!val) return 'Never';
  try {
    const d = val?.toDate ? val.toDate() : new Date(val);
    if (isNaN(d.getTime())) return 'Never';
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Never';
  }
}

export default function AdminShippingUsersPage() {
  const db = useFirestore();
  const auth = useAuth();
  const { user: adminUser } = useUser();
  const { toast } = useToast();

  const staffQuery = useMemo(() => {
    if (!db) return null;
    return query(collection(db, 'shippingStaff'), orderBy('createdAt', 'desc'));
  }, [db]);
  const { data: rawStaff, loading: loadingStaff } = useCollection<any>(staffQuery);

  const ordersQuery = useMemo(() => {
    if (!db) return null;
    return collection(db, 'orders');
  }, [db]);
  const { data: allOrders } = useCollection<any>(ordersQuery);

  const staffList: ShippingStaffProfile[] = useMemo(() => {
    if (!rawStaff) return [];
    return rawStaff.map((s: any) => ({
      id: s.id,
      staffId: s.staffId || s.id,
      authUid: s.authUid || s.id,
      name: s.name || 'Shipping Staff',
      email: s.email || '',
      phone: s.phone || '',
      role: s.role || 'shipping_staff',
      accountStatus: s.accountStatus || 'active',
      mustChangePassword: Boolean(s.mustChangePassword),
      termsAccepted: Boolean(s.termsAccepted),
      termsVersion: s.termsVersion || SHIPPING_TERMS_VERSION,
      termsAcceptedAt: s.termsAcceptedAt,
      createdAt: s.createdAt,
      createdBy: s.createdBy,
      lastLoginAt: s.lastLoginAt,
    }));
  }, [rawStaff]);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'disabled'>('all');

  // Create Staff Dialog
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newStaffId, setNewStaffId] = useState(() => generateShippingStaffId());
  const [newTempPassword, setNewTempPassword] = useState(() => generateTemporaryPassword());
  const [isCreating, setIsCreating] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{
    name: string;
    email: string;
    staffId: string;
    tempPassword: string;
  } | null>(null);

  // Edit Staff Dialog
  const [editingStaff, setEditingStaff] = useState<ShippingStaffProfile | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Assigned Orders Dialog
  const [viewingOrdersStaff, setViewingOrdersStaff] = useState<ShippingStaffProfile | null>(null);

  const orderStatsByStaff = useMemo(() => {
    const map: Record<string, { total: number; delivered: number; pending: number; orders: any[] }> = {};
    for (const o of allOrders || []) {
      const uid = o.assignedStaffUid;
      if (!uid) continue;
      if (!map[uid]) {
        map[uid] = { total: 0, delivered: 0, pending: 0, orders: [] };
      }
      map[uid].total += 1;
      map[uid].orders.push(o);
      const st = (o.shippingStatus || o.status || '').toLowerCase();
      if (st === 'delivered') {
        map[uid].delivered += 1;
      } else {
        map[uid].pending += 1;
      }
    }
    return map;
  }, [allOrders]);

  const filteredStaff = useMemo(() => {
    return staffList.filter((s) => {
      if (statusFilter !== 'all' && s.accountStatus !== statusFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.staffId.toLowerCase().includes(q) ||
          s.phone.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [staffList, statusFilter, searchTerm]);

  const metrics = useMemo(() => ({
    total: staffList.length,
    active: staffList.filter((s) => s.accountStatus === 'active').length,
    inactive: staffList.filter((s) => s.accountStatus === 'inactive').length,
    disabled: staffList.filter((s) => s.accountStatus === 'disabled').length,
  }), [staffList]);

  const getShippingLoginUrl = () =>
    typeof window !== 'undefined' ? `${window.location.origin}/shipping/login` : '/shipping/login';

  const handleOpenCreate = () => {
    setNewName('');
    setNewEmail('');
    setNewPhone('');
    setNewStaffId(generateShippingStaffId());
    setNewTempPassword(generateTemporaryPassword());
    setCreatedCredentials(null);
    setIsCreateOpen(true);
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !adminUser) return;

    const cleanName = newName.trim();
    const cleanEmail = newEmail.toLowerCase().trim();
    const cleanPhone = newPhone.trim();
    const cleanStaffId = newStaffId.trim();
    const tempPass = newTempPassword.trim();

    if (!cleanName || !cleanEmail || !cleanPhone || tempPass.length < 8) {
      toast({
        variant: 'destructive',
        title: 'Invalid Details',
        description: 'Name, valid email, mobile number, and an 8+ character temporary password are required.',
      });
      return;
    }

    setIsCreating(true);
    try {
      // Secondary Firebase App prevents signing out the currently active Super Admin
      const secondaryApp =
        getApps().find((a) => a.name === 'shippingStaffCreator') ||
        initializeApp(firebaseConfig, 'shippingStaffCreator');
      const secondaryAuth = getAuth(secondaryApp);

      const cred = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, tempPass);
      await updateProfile(cred.user, { displayName: cleanName });
      const staffUid = cred.user.uid;
      await signOut(secondaryAuth);

      // Store staff profile separately from customer profiles; NEVER store password in Firestore
      await setDoc(doc(db, 'shippingStaff', staffUid), {
        staffId: cleanStaffId,
        authUid: staffUid,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        role: 'shipping_staff',
        accountStatus: 'active',
        mustChangePassword: true,
        termsAccepted: false,
        termsVersion: SHIPPING_TERMS_VERSION,
        termsAcceptedAt: null,
        createdAt: serverTimestamp(),
        createdBy: adminUser.email || adminUser.uid,
        lastLoginAt: null,
        updatedAt: serverTimestamp(),
      });

      await logShippingActivity(db, {
        staffId: cleanStaffId,
        staffName: cleanName,
        staffUid,
        action: 'staff_account_created',
        newValue: `Role: shipping_staff | Status: active`,
        notes: `Created by Admin (${adminUser.email})`,
        result: 'Success',
      });

      setCreatedCredentials({
        name: cleanName,
        email: cleanEmail,
        staffId: cleanStaffId,
        tempPassword: tempPass,
      });

      toast({
        title: 'Shipping Staff Account Created',
        description: `${cleanName} (${cleanStaffId}) can now sign in at /shipping/login.`,
      });
    } catch (err: any) {
      let message = err?.message || 'Failed to create shipping staff account.';
      if (err?.code === 'auth/email-already-in-use') {
        message = 'This email already has a Firebase Authentication account. Use a dedicated shipping staff email.';
      }
      toast({ variant: 'destructive', title: 'Account Creation Failed', description: message });
    } finally {
      setIsCreating(false);
    }
  };

  const handleCopyInvite = async (creds: { name: string; email: string; staffId: string; tempPassword?: string }) => {
    const lines = [
      `GiftArtStudio Shipping Portal Access`,
      `Staff Name: ${creds.name} (${creds.staffId})`,
      `Portal URL: ${getShippingLoginUrl()}`,
      `Login Email: ${creds.email}`,
      ...(creds.tempPassword ? [`Temporary Password (change on first login): ${creds.tempPassword}`] : []),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      toast({ title: 'Copied Login Details', description: 'Share securely with the staff member.' });
    } catch {
      toast({ title: 'Portal URL', description: getShippingLoginUrl() });
    }
  };

  const handleToggleStatus = async (staff: ShippingStaffProfile, nextStatus: 'active' | 'inactive' | 'disabled') => {
    if (!db) return;
    if (nextStatus === 'disabled') {
      const confirmed = window.confirm(
        `Permanently disable ${staff.name} (${staff.staffId})? They will lose all shipping portal access immediately.`
      );
      if (!confirmed) return;
    }

    try {
      await updateDoc(doc(db, 'shippingStaff', staff.authUid), {
        accountStatus: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await logShippingActivity(db, {
        staffId: staff.staffId,
        staffName: staff.name,
        staffUid: staff.authUid,
        action:
          nextStatus === 'active'
            ? 'staff_activated'
            : nextStatus === 'inactive'
            ? 'staff_deactivated'
            : 'staff_permanently_disabled',
        previousValue: staff.accountStatus,
        newValue: nextStatus,
        notes: `Updated by Admin (${adminUser?.email})`,
        result: 'Success',
      });
      toast({
        title: `Account ${nextStatus === 'active' ? 'Activated' : nextStatus === 'inactive' ? 'Deactivated' : 'Permanently Disabled'}`,
        description: `${staff.name} (${staff.staffId}) status is now ${nextStatus}.`,
      });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Status Update Failed', description: err.message });
    }
  };

  const handleSendPasswordReset = async (staff: ShippingStaffProfile) => {
    if (!auth || !db || !staff.email) return;
    try {
      await sendPasswordResetEmail(auth, staff.email);
      await updateDoc(doc(db, 'shippingStaff', staff.authUid), {
        mustChangePassword: true,
        updatedAt: serverTimestamp(),
      });
      await logShippingActivity(db, {
        staffId: staff.staffId,
        staffName: staff.name,
        staffUid: staff.authUid,
        action: 'password_reset_requested',
        newValue: 'Password reset link emailed',
        notes: `Triggered by Admin (${adminUser?.email})`,
        result: 'Success',
      });
      toast({
        title: 'Password Reset Email Sent',
        description: `A secure Firebase password reset link was sent to ${staff.email}.`,
      });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Reset Failed', description: err.message });
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !editingStaff || !editName.trim() || !editPhone.trim()) return;
    setIsSavingEdit(true);
    try {
      await updateDoc(doc(db, 'shippingStaff', editingStaff.authUid), {
        name: editName.trim(),
        phone: editPhone.trim(),
        updatedAt: serverTimestamp(),
      });
      await logShippingActivity(db, {
        staffId: editingStaff.staffId,
        staffName: editName.trim(),
        staffUid: editingStaff.authUid,
        action: 'staff_profile_edited',
        previousValue: `${editingStaff.name} | ${editingStaff.phone}`,
        newValue: `${editName.trim()} | ${editPhone.trim()}`,
        result: 'Success',
      });
      toast({ title: 'Staff Details Updated' });
      setEditingStaff(null);
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Update Failed', description: err.message });
    } finally {
      setIsSavingEdit(false);
    }
  };

  return (
    <div className="space-y-7 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
            <span>Shipping Management</span>
            <span>&gt;</span>
            <span className="text-purple-600">Shipping Users</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight mt-0.5">
            Shipping Staff Accounts
          </h1>
          <p className="text-xs font-semibold text-slate-500">
            Create strictly scoped `shipping_staff` accounts, manage access, and monitor assigned deliveries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              navigator.clipboard?.writeText(getShippingLoginUrl());
              toast({ title: 'Shipping Login URL Copied', description: getShippingLoginUrl() });
            }}
            className="rounded-2xl border-slate-200 text-xs font-bold h-11 px-4"
          >
            <Copy className="w-3.5 h-3.5 mr-1.5 text-purple-600" /> Copy /shipping/login
          </Button>

          <Button
            type="button"
            onClick={handleOpenCreate}
            className="rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs h-11 px-5 shadow-md shadow-purple-500/20"
          >
            <UserPlus className="w-4 h-4 mr-1.5" /> Create Shipping Staff
          </Button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Staff</p>
          <p className="text-2xl font-black text-slate-800 mt-1">{metrics.total}</p>
        </div>
        <div className="bg-white rounded-2xl border border-emerald-100 p-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Active Accounts</p>
          <p className="text-2xl font-black text-emerald-700 mt-1">{metrics.active}</p>
        </div>
        <div className="bg-white rounded-2xl border border-amber-100 p-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-widest text-amber-600">Deactivated</p>
          <p className="text-2xl font-black text-amber-700 mt-1">{metrics.inactive}</p>
        </div>
        <div className="bg-white rounded-2xl border border-rose-100 p-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-widest text-rose-600">Permanently Disabled</p>
          <p className="text-2xl font-black text-rose-700 mt-1">{metrics.disabled}</p>
        </div>
      </div>

      {/* Filter & Search + Table */}
      <div className="bg-white rounded-[2.2rem] border border-slate-100 p-5 md:p-7 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
            {(['all', 'active', 'inactive', 'disabled'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={cn(
                  'px-3.5 py-1.5 rounded-full text-xs font-bold capitalize transition-all shrink-0',
                  statusFilter === st
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                )}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="relative sm:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, Staff ID, email, phone..."
              className="h-10 pl-10 rounded-xl bg-slate-50 border-slate-200 text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-100">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-extrabold text-[10px] uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-4">Staff Member</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Status &amp; Security</th>
                <th className="py-3.5 px-4">Assigned / Deliveries</th>
                <th className="py-3.5 px-4">Created &amp; Last Login</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {loadingStaff ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-purple-600" />
                    Loading shipping staff accounts...
                  </td>
                </tr>
              ) : filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-bold text-slate-600">No shipping staff accounts found</p>
                    <p className="text-[11px] mt-1">Click &quot;Create Shipping Staff&quot; to onboard a courier team member.</p>
                  </td>
                </tr>
              ) : (
                filteredStaff.map((staff) => {
                  const stats = orderStatsByStaff[staff.authUid] || { total: 0, delivered: 0, pending: 0, orders: [] };
                  return (
                    <tr key={staff.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-black text-slate-800">{staff.name}</p>
                        <span className="inline-block mt-0.5 font-mono text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-100">
                          {staff.staffId}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 space-y-0.5">
                        <p className="flex items-center gap-1.5 text-slate-700">
                          <Mail className="w-3 h-3 text-slate-400" /> {staff.email}
                        </p>
                        <p className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                          <Phone className="w-3 h-3 text-slate-400" /> {staff.phone}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 space-y-1">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase',
                            staff.accountStatus === 'active'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : staff.accountStatus === 'inactive'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          )}
                        >
                          {staff.accountStatus}
                        </span>
                        <div className="text-[10px] text-slate-400">
                          {staff.mustChangePassword ? 'Temp Password Pending' : 'Password Updated'} &bull;{' '}
                          {staff.termsAccepted ? `Terms v${staff.termsVersion}` : 'Terms Pending'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => setViewingOrdersStaff(staff)}
                          className="text-left group cursor-pointer"
                        >
                          <p className="font-black text-slate-800 group-hover:text-purple-600 flex items-center gap-1">
                            <Package className="w-3.5 h-3.5 text-purple-500" /> {stats.total} Assigned
                          </p>
                          <p className="text-[10px] text-slate-500">
                            <span className="text-emerald-600 font-bold">{stats.delivered} Delivered</span> &bull;{' '}
                            <span className="text-amber-600 font-bold">{stats.pending} Pending</span>
                          </p>
                        </button>
                      </td>

                      <td className="py-3.5 px-4 text-[11px] text-slate-500 space-y-0.5">
                        <p>Created: {formatDate(staff.createdAt)}</p>
                        <p className="flex items-center gap-1 text-slate-600 font-semibold">
                          <Clock className="w-3 h-3 text-slate-400" /> Last login: {formatDate(staff.lastLoginAt)}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingStaff(staff);
                              setEditName(staff.name);
                              setEditPhone(staff.phone);
                            }}
                            className="h-8 px-2.5 rounded-lg text-[11px] font-bold border-slate-200"
                            title="Edit Basic Details"
                          >
                            <Edit2 className="w-3 h-3 mr-1" /> Edit
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleSendPasswordReset(staff)}
                            className="h-8 px-2.5 rounded-lg text-[11px] font-bold border-purple-200 text-purple-700 hover:bg-purple-50"
                            title="Send Firebase Password Reset Email"
                          >
                            <KeyRound className="w-3 h-3 mr-1" /> Reset PW
                          </Button>

                          {staff.accountStatus !== 'disabled' && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                handleToggleStatus(staff, staff.accountStatus === 'active' ? 'inactive' : 'active')
                              }
                              className={cn(
                                'h-8 px-2.5 rounded-lg text-[11px] font-bold',
                                staff.accountStatus === 'active'
                                  ? 'border-amber-200 text-amber-700 hover:bg-amber-50'
                                  : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                              )}
                            >
                              {staff.accountStatus === 'active' ? (
                                <>
                                  <XCircle className="w-3 h-3 mr-1" /> Deactivate
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="w-3 h-3 mr-1" /> Activate
                                </>
                              )}
                            </Button>
                          )}

                          {staff.accountStatus !== 'disabled' && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => handleToggleStatus(staff, 'disabled')}
                              className="h-8 px-2 rounded-lg text-[11px] font-bold text-rose-600 hover:bg-rose-50"
                              title="Permanently Disable Access"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Staff Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-md rounded-3xl p-6 sm:p-8">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-purple-600" />
              Create Shipping Staff Account
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Creates a restricted Firebase Auth account with role <code>shipping_staff</code> and forces password change on first login.
            </DialogDescription>
          </DialogHeader>

          {createdCredentials ? (
            <div className="space-y-4 pt-3">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2 text-xs">
                <p className="font-black text-emerald-800 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Account Created Successfully
                </p>
                <p className="text-emerald-700 text-[11px]">
                  Copy the temporary credentials below now. Passwords are never saved in Firestore or shown again.
                </p>
                <div className="bg-white rounded-xl p-3 border border-emerald-100 space-y-1 font-mono text-[11px] text-slate-800">
                  <p>Staff ID: <strong>{createdCredentials.staffId}</strong></p>
                  <p>Email: <strong>{createdCredentials.email}</strong></p>
                  <p>Temp Password: <strong>{createdCredentials.tempPassword}</strong></p>
                </div>
              </div>
              <DialogFooter className="flex gap-2">
                <Button
                  type="button"
                  onClick={() => handleCopyInvite(createdCredentials)}
                  className="flex-1 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs h-11"
                >
                  <Copy className="w-4 h-4 mr-1.5" /> Copy Login Details
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreateOpen(false)}
                  className="rounded-xl text-xs font-bold h-11"
                >
                  Done
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleCreateStaff} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700">Auto-Generated Staff ID</Label>
                <div className="flex gap-2">
                  <Input
                    value={newStaffId}
                    readOnly
                    className="h-10 rounded-xl bg-slate-50 font-mono text-xs font-bold text-purple-700"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setNewStaffId(generateShippingStaffId())}
                    className="h-10 rounded-xl px-3"
                    title="Regenerate ID"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700">Full Name *</Label>
                <Input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Vikram Sharma"
                  className="h-10 rounded-xl text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700">Email Address *</Label>
                <Input
                  required
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="vikram.shipping@giftartstudio.com"
                  className="h-10 rounded-xl text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700">Mobile Number *</Label>
                <Input
                  required
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="h-10 rounded-xl text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-slate-700">Temporary Password *</Label>
                  <button
                    type="button"
                    onClick={() => setNewTempPassword(generateTemporaryPassword())}
                    className="text-[11px] font-bold text-purple-600 hover:underline inline-flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" /> Generate
                  </button>
                </div>
                <Input
                  required
                  minLength={8}
                  value={newTempPassword}
                  onChange={(e) => setNewTempPassword(e.target.value)}
                  className="h-10 rounded-xl font-mono text-xs font-bold"
                />
              </div>

              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)} className="rounded-xl text-xs font-bold h-11">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isCreating}
                  className="rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs h-11 px-6"
                >
                  {isCreating ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : <UserPlus className="w-4 h-4 mr-1.5" />}
                  Create Staff Account
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Staff Dialog */}
      <Dialog open={!!editingStaff} onOpenChange={(open) => !open && setEditingStaff(null)}>
        <DialogContent className="max-w-sm rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900">Edit Staff Details</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Update basic profile info for {editingStaff?.staffId}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700">Full Name *</Label>
              <Input required value={editName} onChange={(e) => setEditName(e.target.value)} className="h-10 rounded-xl text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700">Mobile Number *</Label>
              <Input required value={editPhone} onChange={(e) => setEditPhone(e.target.value)} className="h-10 rounded-xl text-xs" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingStaff(null)} className="rounded-xl text-xs font-bold">
                Cancel
              </Button>
              <Button type="submit" disabled={isSavingEdit} className="rounded-xl bg-purple-600 text-white text-xs font-bold">
                {isSavingEdit ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null} Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assigned Orders Modal */}
      <Dialog open={!!viewingOrdersStaff} onOpenChange={(open) => !open && setViewingOrdersStaff(null)}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900">
              Assigned Orders — {viewingOrdersStaff?.name} ({viewingOrdersStaff?.staffId})
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Live overview of shipments assigned to this staff member.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2.5 pt-2">
            {(orderStatsByStaff[viewingOrdersStaff?.authUid || '']?.orders || []).length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">No orders currently assigned to this staff member.</p>
            ) : (
              (orderStatsByStaff[viewingOrdersStaff?.authUid || '']?.orders || []).map((o: any) => (
                <div key={o.id} className="p-3.5 rounded-2xl border border-slate-100 bg-slate-50 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-black text-slate-800">#{o.id.slice(0, 8).toUpperCase()}</p>
                    <p className="text-[11px] text-slate-500">
                      {o.customerName || o.shippingAddress?.fullName} &bull; {o.shippingAddress?.city || 'India'}
                    </p>
                    {o.trackingNumber && (
                      <p className="text-[10px] font-mono text-purple-700 mt-0.5">
                        {o.courierPartner || o.carrier}: {o.trackingNumber}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="px-2.5 py-1 rounded-full bg-purple-100 text-purple-800 font-bold text-[10px]">
                      {o.shippingStatus || o.status || 'Assigned'}
                    </span>
                    <a
                      href={`/track-order?id=${encodeURIComponent(o.id)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="block text-[10px] text-slate-400 hover:text-purple-600 mt-1"
                    >
                      Track <ExternalLink className="inline w-2.5 h-2.5" />
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
