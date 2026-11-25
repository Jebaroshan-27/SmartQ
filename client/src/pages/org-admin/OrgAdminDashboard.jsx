import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import organizationService from '../../services/organization.service';
import reportService from '../../services/report.service';
import tokenService from '../../services/token.service';
import storage, { STORAGE_KEYS } from '../../services/storage';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { formatDate, formatTime } from '../../utils/formatters';

export default function OrgAdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [org, setOrg] = useState(null);
  const [stats, setStats] = useState({
    branchesCount: 0,
    servicesCount: 0,
    staffCount: 0,
    totalCustomersServed: 0,
    totalTokens: 0,
    todayTokens: 0,
    completedTokens: 0,
    waitingTokens: 0,
    avgServiceMinutes: 0,
    completionRate: 0,
  });
  const [recentTokens, setRecentTokens] = useState([]);

  const loadData = () => {
    if (!user) return;
    const currentOrg = organizationService.getByAdminId(user.id);
    setOrg(currentOrg || null);

    if (currentOrg) {
      setStats(reportService.getOrganizationAnalytics(currentOrg.id));
      const orgTokens = tokenService.getByOrganization(currentOrg.id);
      setRecentTokens(orgTokens.slice(0, 5));
    }
  };

  useEffect(() => {
    loadData();
    const unsub = storage.subscribe(({ key }) => {
      if (
        key === STORAGE_KEYS.ORGANIZATIONS ||
        key === STORAGE_KEYS.TOKENS ||
        key === STORAGE_KEYS.BRANCHES ||
        key === STORAGE_KEYS.STAFF_ASSIGNMENTS
      ) {
        loadData();
      }
    });
    return () => unsub();
  }, [user]);

  return (
    <div className="flex flex-col gap-6 max-w-[1160px] mx-auto">
      {/* Top Organization Header */}
      <div className="bg-surface-white border border-outline rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="font-label text-xs uppercase px-2.5 py-0.5 rounded-full bg-surface-lavender text-primary font-semibold">
              {org?.category || 'Organization'}
            </span>
            {org && <StatusBadge status={org.status} />}
          </div>
          <h1 className="font-headline text-2xl font-bold text-on-surface">
            {org ? org.name : 'My Organization'}
          </h1>
          <p className="font-body text-body-sm text-on-surface-muted">
            {org?.description || 'Configure branches, counters, staff, and supervise real queue traffic.'}
          </p>
        </div>

        {/* Action Shortcuts */}
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            to="/org-admin/branches"
            className="h-10 px-3.5 rounded-lg border border-outline text-on-surface font-label text-xs font-semibold hover:bg-surface-ivory transition-colors flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">apartment</span>
            <span>Branches</span>
          </Link>
          <Link
            to="/org-admin/staff"
            className="h-10 px-3.5 rounded-lg border border-outline text-on-surface font-label text-xs font-semibold hover:bg-surface-ivory transition-colors flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">badge</span>
            <span>Staff</span>
          </Link>
          <Link
            to="/org-admin/settings"
            className="h-10 px-3.5 rounded-lg bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-hover transition-colors flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">settings</span>
            <span>Settings</span>
          </Link>
        </div>
      </div>

      {/* Pending Status Alert Banner */}
      {org && org.status === 'pending' && (
        <div className="p-4 rounded-xl bg-warning-tint border border-warning/30 flex items-start gap-3 text-warning">
          <span className="material-symbols-outlined text-2xl shrink-0">hourglass_top</span>
          <div className="text-xs font-body text-on-surface leading-relaxed">
            <span className="font-bold block text-sm">Registration Pending Approval</span>
            Your organization registration has been saved and submitted to Super Admin for verification. Once approved, you can publish public queues and add staff.
          </div>
        </div>
      )}

      {/* Summary KPI Cards (Computed from Real LocalStorage Records) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-surface-white border border-outline rounded-xl p-4 flex flex-col gap-1 shadow-xs">
          <span className="font-label text-xs uppercase text-on-surface-muted font-semibold">
            Branches
          </span>
          <span className="font-headline text-3xl font-bold text-on-surface">
            {String(stats.branchesCount).padStart(2, '0')}
          </span>
          <span className="font-body text-xs text-on-surface-muted">Operational locations</span>
        </div>

        <div className="bg-surface-white border border-outline rounded-xl p-4 flex flex-col gap-1 shadow-xs">
          <span className="font-label text-xs uppercase text-on-surface-muted font-semibold">
            Staff Members
          </span>
          <span className="font-headline text-3xl font-bold text-on-surface">
            {String(stats.staffCount).padStart(2, '0')}
          </span>
          <span className="font-body text-xs text-on-surface-muted">Assigned operators</span>
        </div>

        <div className="bg-surface-white border border-outline rounded-xl p-4 flex flex-col gap-1 shadow-xs">
          <span className="font-label text-xs uppercase text-on-surface-muted font-semibold">
            Waiting in Queue
          </span>
          <span className="font-headline text-3xl font-bold text-primary">
            {String(stats.waitingTokens).padStart(2, '0')}
          </span>
          <span className="font-body text-xs text-on-surface-muted">Active queue volume</span>
        </div>

        <div className="bg-surface-white border border-outline rounded-xl p-4 flex flex-col gap-1 shadow-xs">
          <span className="font-label text-xs uppercase text-on-surface-muted font-semibold">
            Total Served
          </span>
          <span className="font-headline text-3xl font-bold text-success">
            {String(stats.completedTokens).padStart(2, '0')}
          </span>
          <span className="font-body text-xs text-on-surface-muted">
            {stats.completionRate}% completion rate
          </span>
        </div>
      </div>

      {/* Secondary Metrics: Avg Service Time & Unique Visitors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-surface-white border border-outline rounded-xl p-5 flex items-center justify-between shadow-xs">
          <div>
            <span className="font-label text-xs uppercase text-on-surface-muted font-semibold block">
              Average Service Duration
            </span>
            <span className="font-headline text-2xl font-bold text-on-surface mt-1 block">
              {stats.avgServiceMinutes > 0 ? `${stats.avgServiceMinutes} minutes` : 'No completed tokens yet'}
            </span>
            <span className="text-xs text-on-surface-muted">
              Calculated from completed turn durations
            </span>
          </div>
          <div className="w-12 h-12 rounded-lg bg-surface-lavender text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-2xl">timer</span>
          </div>
        </div>

        <div className="bg-surface-white border border-outline rounded-xl p-5 flex items-center justify-between shadow-xs">
          <div>
            <span className="font-label text-xs uppercase text-on-surface-muted font-semibold block">
              Unique Customers
            </span>
            <span className="font-headline text-2xl font-bold text-on-surface mt-1 block">
              {stats.uniqueCustomersCount || 0} Citizens
            </span>
            <span className="text-xs text-on-surface-muted">
              Unique customer accounts served
            </span>
          </div>
          <div className="w-12 h-12 rounded-lg bg-surface-ivory border border-outline text-on-surface flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-2xl">group</span>
          </div>
        </div>
      </div>

      {/* Recent Tokens Table */}
      <div className="bg-surface-white border border-outline rounded-xl p-5 sm:p-6 flex flex-col gap-4 shadow-xs min-w-0 max-w-full">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline pb-4">
          <h3 className="font-title text-lg font-bold text-on-surface">
            Recent Token Traffic
          </h3>
          <Link
            to="/org-admin/reports"
            className="font-label text-xs text-primary font-semibold hover:underline"
          >
            View Full Reports &rarr;
          </Link>
        </div>

        {recentTokens.length === 0 ? (
          <EmptyState
            icon="confirmation_number"
            title="No tokens issued yet"
            description="When customers book services at your branches, real queue transactions will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body text-body-sm">
              <thead className="border-b border-outline text-on-surface-muted font-label text-xs uppercase">
                <tr>
                  <th className="py-3 px-3">Token #</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Service</th>
                  <th className="py-3 px-3">Branch</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/60">
                {recentTokens.map((t) => (
                  <tr key={t.id} className="hover:bg-surface-ivory/40">
                    <td className="py-3.5 px-3 font-title font-bold text-primary">{t.tokenNumber}</td>
                    <td className="py-3.5 px-3 font-medium text-on-surface">{t.customerName}</td>
                    <td className="py-3.5 px-3 text-xs text-on-surface-muted">{t.serviceName}</td>
                    <td className="py-3.5 px-3 text-xs text-on-surface-muted">{t.branchName}</td>
                    <td className="py-3.5 px-3 text-xs text-on-surface-muted">{formatDate(t.bookedAt)}</td>
                    <td className="py-3.5 px-3"><StatusBadge status={t.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
