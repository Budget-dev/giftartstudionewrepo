'use client';

import { useMemo, useState } from 'react';
import { collection, orderBy, query } from 'firebase/firestore';
import {
  FileText,
  Search,
  Download,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Monitor,
} from 'lucide-react';
import { useCollection, useFirestore } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

function formatLogTimestamp(ts: any): string {
  if (!ts) return '—';
  try {
    const d = ts?.toDate ? ts.toDate() : new Date(ts);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '—';
  }
}

export default function AdminShippingLogsPage() {
  const db = useFirestore();

  const logsQuery = useMemo(() => {
    if (!db) return null;
    return query(collection(db, 'shippingLogs'), orderBy('timestamp', 'desc'));
  }, [db]);
  const { data: logs, loading } = useCollection<any>(logsQuery);

  const staffQuery = useMemo(() => {
    if (!db) return null;
    return collection(db, 'shippingStaff');
  }, [db]);
  const { data: staffList } = useCollection<any>(staffQuery);

  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [staffFilter, setStaffFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');

  const uniqueActions = useMemo(() => {
    const set = new Set<string>();
    for (const l of logs || []) {
      if (l.action) set.add(l.action);
    }
    return Array.from(set).sort();
  }, [logs]);

  const filteredLogs = useMemo(() => {
    return (logs || []).filter((log: any) => {
      if (actionFilter !== 'all' && log.action !== actionFilter) return false;
      if (staffFilter !== 'all' && log.staffId !== staffFilter) return false;
      if (dateFilter) {
        try {
          const d = log.timestamp?.toDate ? log.timestamp.toDate() : new Date(log.timestamp);
          const isoDate = d.toISOString().slice(0, 10);
          if (isoDate !== dateFilter) return false;
        } catch {
          return false;
        }
      }
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matches =
          (log.staffName || '').toLowerCase().includes(q) ||
          (log.staffId || '').toLowerCase().includes(q) ||
          (log.orderId || '').toLowerCase().includes(q) ||
          (log.action || '').toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [logs, actionFilter, staffFilter, dateFilter, searchTerm]);

  const handleExportCSV = () => {
    const headers = [
      'Staff Name',
      'Staff ID',
      'Action',
      'Order ID',
      'Previous Value',
      'New Value',
      'Timestamp',
      'IP / Device',
      'Result',
    ];
    const escape = (v: string) => `"${String(v || '').replace(/"/g, '""')}"`;
    const rows = filteredLogs.map((l: any) => [
      escape(l.staffName),
      escape(l.staffId),
      escape(l.action),
      escape(l.orderId || '—'),
      escape(l.previousValue || '—'),
      escape(l.newValue || '—'),
      escape(formatLogTimestamp(l.timestamp)),
      escape([l.metadata?.ipAddress, l.metadata?.device].filter(Boolean).join(' | ') || '—'),
      escape(l.result || 'Success'),
    ]);
    const csv = [headers.join(','), ...rows.map((r: string[]) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `giftartstudio-shipping-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-7 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
            <span>Shipping Management</span>
            <span>&gt;</span>
            <span className="text-purple-600">Shipping Logs</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight mt-0.5">
            Immutable Shipping Audit Logs
          </h1>
          <p className="text-xs font-semibold text-slate-500">
            Append-only audit trail recording every login, order view, assignment, status update, tracking change, and denied action.
          </p>
        </div>

        <Button
          type="button"
          onClick={handleExportCSV}
          variant="outline"
          className="rounded-2xl border-slate-200 font-bold text-xs h-11 px-4"
        >
          <Download className="w-4 h-4 mr-1.5 text-purple-600" /> Export Logs CSV
        </Button>
      </div>

      <div className="bg-white rounded-[2.2rem] border border-slate-100 p-5 md:p-7 shadow-sm space-y-5">
        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search staff name, ID, or Order ID..."
              className="h-10 pl-10 rounded-xl bg-slate-50 border-slate-200 text-xs"
            />
          </div>

          <select
            value={staffFilter}
            onChange={(e) => setStaffFilter(e.target.value)}
            className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700"
          >
            <option value="all">All Staff Members</option>
            {(staffList || []).map((s: any) => (
              <option key={s.id} value={s.staffId}>
                {s.name} ({s.staffId})
              </option>
            ))}
          </select>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700"
          >
            <option value="all">All Actions</option>
            {uniqueActions.map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </select>

          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold"
          />
        </div>

        {/* Table (Read-only) */}
        <div className="overflow-x-auto rounded-2xl border border-slate-100">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-extrabold text-[10px] uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-4">Staff</th>
                <th className="py-3.5 px-4">Action</th>
                <th className="py-3.5 px-4">Order ID</th>
                <th className="py-3.5 px-4">Previous &rarr; New Value</th>
                <th className="py-3.5 px-4">Timestamp</th>
                <th className="py-3.5 px-4">Device / IP</th>
                <th className="py-3.5 px-4 text-right">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-purple-600" />
                    Loading audit logs...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-bold text-slate-600">No shipping logs match current filters</p>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log: any) => (
                  <tr key={log.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => setStaffFilter(log.staffId || 'all')}
                        className="text-left hover:text-purple-600"
                        title="Filter by this staff member"
                      >
                        <p className="font-bold text-slate-800">{log.staffName}</p>
                        <p className="text-[10px] font-mono text-purple-600">{log.staffId}</p>
                      </button>
                    </td>

                    <td className="py-3 px-4">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-mono text-[10px] font-bold">
                        {log.action}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      {log.orderId ? (
                        <button
                          type="button"
                          onClick={() => setSearchTerm(log.orderId)}
                          className="font-mono text-[11px] font-bold text-purple-700 hover:underline"
                          title="Filter order activity history"
                        >
                          #{log.orderId.slice(0, 10)}
                        </button>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    <td className="py-3 px-4 max-w-[260px]">
                      {log.previousValue || log.newValue ? (
                        <div className="text-[11px] space-y-0.5">
                          {log.previousValue && <p className="text-slate-400 line-through truncate">{log.previousValue}</p>}
                          {log.newValue && <p className="text-slate-800 font-semibold truncate">{log.newValue}</p>}
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px]">{log.notes || '—'}</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-[11px] text-slate-600 whitespace-nowrap">
                      {formatLogTimestamp(log.timestamp)}
                    </td>

                    <td className="py-3 px-4 text-[10px] text-slate-500 max-w-[160px] truncate">
                      <span className="inline-flex items-center gap-1">
                        <Monitor className="w-3 h-3 shrink-0 text-slate-400" />
                        {log.metadata?.ipAddress || log.metadata?.device || 'Browser'}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black',
                          log.result === 'Failed'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        )}
                      >
                        {log.result === 'Failed' ? (
                          <AlertTriangle className="w-3 h-3" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        {log.result || 'Success'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
