'use client';

import { useMemo, useState } from 'react';
import { collection } from 'firebase/firestore';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RotateCcw,
  Package,
  Loader2,
} from 'lucide-react';
import { useCollection, useFirestore } from '@/firebase';
import { Input } from '@/components/ui/input';

function toDateObj(val: any): Date | null {
  if (!val) return null;
  try {
    const d = val?.toDate ? val.toDate() : new Date(val);
    return isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
}

export default function AdminShippingReportsPage() {
  const db = useFirestore();

  const ordersQuery = useMemo(() => (db ? collection(db, 'orders') : null), [db]);
  const staffQuery = useMemo(() => (db ? collection(db, 'shippingStaff') : null), [db]);

  const { data: allOrders, loading: loadingOrders } = useCollection<any>(ordersQuery);
  const { data: staffList } = useCollection<any>(staffQuery);

  const [staffFilter, setStaffFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const assignedOrders = useMemo(() => {
    return (allOrders || []).filter((o: any) => {
      if (!o.assignedStaffUid) return false;
      if (staffFilter !== 'all' && o.assignedStaffUid !== staffFilter) return false;
      const d = toDateObj(o.assignedAt) || toDateObj(o.createdAt);
      if (fromDate && d && d < new Date(`${fromDate}T00:00:00`)) return false;
      if (toDate && d && d > new Date(`${toDate}T23:59:59`)) return false;
      return true;
    });
  }, [allOrders, staffFilter, fromDate, toDate]);

  const summary = useMemo(() => {
    let delivered = 0;
    let pending = 0;
    let failed = 0;
    let returned = 0;
    let totalFulfilmentHours = 0;
    let fulfilmentCount = 0;

    for (const o of assignedOrders) {
      const st = (o.shippingStatus || o.status || '').toLowerCase();
      if (st === 'delivered') {
        delivered += 1;
        const start = toDateObj(o.assignedAt) || toDateObj(o.createdAt);
        const end = toDateObj(o.deliveredAt) || toDateObj(o.lastShippingUpdatedAt);
        if (start && end && end > start) {
          totalFulfilmentHours += (end.getTime() - start.getTime()) / (1000 * 60 * 60);
          fulfilmentCount += 1;
        }
      } else if (st === 'delivery attempt failed') {
        failed += 1;
      } else if (st === 'returned to sender') {
        returned += 1;
      } else {
        pending += 1;
      }
    }

    const avgHours = fulfilmentCount > 0 ? Math.round((totalFulfilmentHours / fulfilmentCount) * 10) / 10 : 0;

    return {
      totalAssigned: assignedOrders.length,
      delivered,
      pending,
      failed,
      returned,
      avgHours,
    };
  }, [assignedOrders]);

  const staffBreakdown = useMemo(() => {
    const map: Record<
      string,
      {
        uid: string;
        name: string;
        staffId: string;
        assigned: number;
        delivered: number;
        pending: number;
        failed: number;
        returned: number;
      }
    > = {};

    for (const s of staffList || []) {
      map[s.authUid || s.id] = {
        uid: s.authUid || s.id,
        name: s.name || 'Staff',
        staffId: s.staffId || s.id,
        assigned: 0,
        delivered: 0,
        pending: 0,
        failed: 0,
        returned: 0,
      };
    }

    for (const o of assignedOrders) {
      const uid = o.assignedStaffUid;
      if (!map[uid]) {
        map[uid] = {
          uid,
          name: o.assignedStaffName || 'Staff',
          staffId: o.assignedStaffId || uid,
          assigned: 0,
          delivered: 0,
          pending: 0,
          failed: 0,
          returned: 0,
        };
      }
      map[uid].assigned += 1;
      const st = (o.shippingStatus || o.status || '').toLowerCase();
      if (st === 'delivered') map[uid].delivered += 1;
      else if (st === 'delivery attempt failed') map[uid].failed += 1;
      else if (st === 'returned to sender') map[uid].returned += 1;
      else map[uid].pending += 1;
    }

    return Object.values(map).filter((r) => staffFilter === 'all' || r.uid === staffFilter);
  }, [staffList, assignedOrders, staffFilter]);

  return (
    <div className="space-y-7 animate-in fade-in duration-300">
      <div>
        <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
          <span>Shipping Management</span>
          <span>&gt;</span>
          <span className="text-purple-600">Shipping Reports</span>
        </div>
        <h1 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight mt-0.5">
          Shipping Performance Reports
        </h1>
        <p className="text-xs font-semibold text-slate-500">
          Admin-only delivery analytics, fulfilment speed, and staff-wise performance breakdown.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="text-[10px] font-black uppercase text-slate-400 block mb-1">Staff Member</label>
          <select
            value={staffFilter}
            onChange={(e) => setStaffFilter(e.target.value)}
            className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700"
          >
            <option value="all">All Shipping Staff</option>
            {(staffList || []).map((s: any) => (
              <option key={s.id} value={s.authUid || s.id}>
                {s.name} ({s.staffId})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[10px] font-black uppercase text-slate-400 block mb-1">From Date</label>
          <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="h-10 rounded-xl bg-slate-50 text-xs font-bold" />
        </div>

        <div>
          <label className="text-[10px] font-black uppercase text-slate-400 block mb-1">To Date</label>
          <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="h-10 rounded-xl bg-slate-50 text-xs font-bold" />
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm">
          <p className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-1">
            <Package className="w-3.5 h-3.5 text-purple-500" /> Assigned
          </p>
          <p className="text-2xl font-black text-slate-800 mt-1">{summary.totalAssigned}</p>
        </div>

        <div className="bg-white rounded-2xl border border-emerald-100 p-4 shadow-sm">
          <p className="text-[10px] font-black uppercase text-emerald-600 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Delivered
          </p>
          <p className="text-2xl font-black text-emerald-700 mt-1">{summary.delivered}</p>
        </div>

        <div className="bg-white rounded-2xl border border-sky-100 p-4 shadow-sm">
          <p className="text-[10px] font-black uppercase text-sky-600 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Pending
          </p>
          <p className="text-2xl font-black text-sky-700 mt-1">{summary.pending}</p>
        </div>

        <div className="bg-white rounded-2xl border border-amber-100 p-4 shadow-sm">
          <p className="text-[10px] font-black uppercase text-amber-600 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> Failed Attempts
          </p>
          <p className="text-2xl font-black text-amber-700 mt-1">{summary.failed}</p>
        </div>

        <div className="bg-white rounded-2xl border border-rose-100 p-4 shadow-sm">
          <p className="text-[10px] font-black uppercase text-rose-600 flex items-center gap-1">
            <RotateCcw className="w-3.5 h-3.5" /> Returned
          </p>
          <p className="text-2xl font-black text-rose-700 mt-1">{summary.returned}</p>
        </div>

        <div className="bg-white rounded-2xl border border-purple-100 p-4 shadow-sm">
          <p className="text-[10px] font-black uppercase text-purple-600 flex items-center gap-1">
            <BarChart3 className="w-3.5 h-3.5" /> Avg Fulfilment
          </p>
          <p className="text-2xl font-black text-purple-700 mt-1">{summary.avgHours}h</p>
        </div>
      </div>

      {/* Staff-Wise Performance Table */}
      <div className="bg-white rounded-[2.2rem] border border-slate-100 p-6 shadow-sm space-y-4">
        <h2 className="text-base font-black text-slate-800">Staff-Wise Delivery Performance</h2>
        <div className="overflow-x-auto rounded-2xl border border-slate-100">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-extrabold text-[10px] uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-4">Staff Member</th>
                <th className="py-3.5 px-4 text-center">Assigned</th>
                <th className="py-3.5 px-4 text-center">Delivered</th>
                <th className="py-3.5 px-4 text-center">Pending</th>
                <th className="py-3.5 px-4 text-center">Failed</th>
                <th className="py-3.5 px-4 text-center">Returned</th>
                <th className="py-3.5 px-4 text-right">Completion Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {loadingOrders ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-purple-600" />
                    Calculating shipping metrics...
                  </td>
                </tr>
              ) : staffBreakdown.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No shipping staff performance data yet.
                  </td>
                </tr>
              ) : (
                staffBreakdown.map((row) => {
                  const rate = row.assigned > 0 ? Math.round((row.delivered / row.assigned) * 100) : 0;
                  return (
                    <tr key={row.uid} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-800">{row.name}</p>
                        <p className="text-[10px] font-mono text-purple-600">{row.staffId}</p>
                      </td>
                      <td className="py-3.5 px-4 text-center font-black">{row.assigned}</td>
                      <td className="py-3.5 px-4 text-center font-bold text-emerald-600">{row.delivered}</td>
                      <td className="py-3.5 px-4 text-center font-bold text-sky-600">{row.pending}</td>
                      <td className="py-3.5 px-4 text-center font-bold text-amber-600">{row.failed}</td>
                      <td className="py-3.5 px-4 text-center font-bold text-rose-600">{row.returned}</td>
                      <td className="py-3.5 px-4 text-right font-black text-purple-700">{rate}%</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
