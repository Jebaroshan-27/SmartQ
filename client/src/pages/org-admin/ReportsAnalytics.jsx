import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import organizationService from '../../services/organization.service';
import reportService from '../../services/report.service';
import tokenService from '../../services/token.service';
import serviceManagementService from '../../services/service.service';
import storage, { STORAGE_KEYS } from '../../services/storage';

export default function ReportsAnalytics() {
  const { user } = useAuth();
  const [org, setOrg] = useState(null);
  const [tokens, setTokens] = useState([]);
  const [services, setServices] = useState([]);
  const [dateRange, setDateRange] = useState('all');

  const loadData = () => {
    if (!user) return;
    const currentOrg = organizationService.getByAdminId(user.id);
    setOrg(currentOrg || null);
    if (currentOrg) {
      setTokens(tokenService.getByOrganization(currentOrg.id));
      setServices(serviceManagementService.getByOrganization(currentOrg.id));
    }
  };

  useEffect(() => {
    loadData();
    const unsub = storage.subscribe(({ key }) => {
      if (key === STORAGE_KEYS.TOKENS || key === STORAGE_KEYS.ORGANIZATIONS) loadData();
    });
    return () => unsub();
  }, [user]);

  const filteredTokens = tokens.filter((t) => {
    if (dateRange === 'all') return true;
    const tokenDate = new Date(t.bookedAt);
    const now = new Date();
    if (dateRange === 'today') return tokenDate.toDateString() === now.toDateString();
    if (dateRange === '7days') {
      const diffTime = Math.abs(now - tokenDate);
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) <= 7;
    }
    if (dateRange === '30days') {
      const diffTime = Math.abs(now - tokenDate);
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) <= 30;
    }
    return true;
  });

  const completed = filteredTokens.filter((t) => t.status === 'completed');
  const waiting = filteredTokens.filter((t) => t.status === 'waiting');

  const serviceStats = services.map((svc) => {
    const svTokens = filteredTokens.filter((t) => String(t.serviceId) === String(svc.id));
    const svCompleted = svTokens.filter((t) => t.status === 'completed');
    return {
      id: svc.id,
      name: svc.name,
      total: svTokens.length,
      completed: svCompleted.length,
      rate: svTokens.length > 0 ? Math.round((svCompleted.length / svTokens.length) * 100) : 0,
    };
  });

  return (
    <div className="flex flex-col gap-6 max-w-[1160px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-on-surface">Reports & Analytics</h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Real queue metrics calculated from actual transactions at {org?.name || 'your facility'}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['all', 'today', '7days', '30days'].map((d) => (
            <button
              key={d}
              onClick={() => setDateRange(d)}
              className={`h-9 px-3.5 rounded-full font-label text-xs font-semibold capitalize cursor-pointer transition-colors ${
                dateRange === d
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-white text-on-surface border border-outline hover:bg-surface-ivory'
              }`}
            >
              {d === 'all' ? 'All Time' : d === 'today' ? 'Today' : d === '7days' ? 'Last 7 Days' : 'Last 30 Days'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-surface-white border border-outline rounded-xl p-5 flex flex-col gap-1 shadow-xs">
          <span className="font-label text-xs uppercase text-on-surface-muted font-semibold">Total Filtered</span>
          <span className="font-headline text-3xl font-bold text-on-surface">{filteredTokens.length}</span>
          <span className="text-xs text-on-surface-muted">Tokens in range</span>
        </div>

        <div className="bg-surface-white border border-outline rounded-xl p-5 flex flex-col gap-1 shadow-xs">
          <span className="font-label text-xs uppercase text-on-surface-muted font-semibold">Completed Turns</span>
          <span className="font-headline text-3xl font-bold text-success">{completed.length}</span>
          <span className="text-xs text-on-surface-muted">Successfully served</span>
        </div>

        <div className="bg-surface-white border border-outline rounded-xl p-5 flex flex-col gap-1 shadow-xs">
          <span className="font-label text-xs uppercase text-on-surface-muted font-semibold">Waiting In Queue</span>
          <span className="font-headline text-3xl font-bold text-primary">{waiting.length}</span>
          <span className="text-xs text-on-surface-muted">Current backlog</span>
        </div>

        <div className="bg-surface-white border border-outline rounded-xl p-5 flex flex-col gap-1 shadow-xs">
          <span className="font-label text-xs uppercase text-on-surface-muted font-semibold">Completion Rate</span>
          <span className="font-headline text-3xl font-bold text-on-surface">
            {filteredTokens.length > 0 ? Math.round((completed.length / filteredTokens.length) * 100) : 0}%
          </span>
          <span className="text-xs text-on-surface-muted">Resolution ratio</span>
        </div>
      </div>

      <div className="bg-surface-white border border-outline rounded-xl p-5 sm:p-6 flex flex-col gap-4 shadow-xs min-w-0 max-w-full">
        <h3 className="font-title text-base font-bold text-on-surface">Performance by Service Type</h3>
        {serviceStats.length === 0 ? (
          <p className="text-xs text-on-surface-muted py-4">No services recorded for this organization.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body text-body-sm">
              <thead className="bg-surface-ivory/60 border-b border-outline text-on-surface-muted font-label text-xs uppercase">
                <tr>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Total Tokens</th>
                  <th className="py-3 px-4">Completed</th>
                  <th className="py-3 px-4">Completion Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/60">
                {serviceStats.map((s) => (
                  <tr key={s.id} className="hover:bg-surface-ivory/40">
                    <td className="py-3.5 px-4 font-semibold text-on-surface">{s.name}</td>
                    <td className="py-3.5 px-4 font-bold text-on-surface">{s.total}</td>
                    <td className="py-3.5 px-4 font-bold text-success">{s.completed}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-2 rounded-full bg-surface-grey overflow-hidden">
                          <div className="h-full bg-primary rounded-full" style={{ width: `${s.rate}%` }}></div>
                        </div>
                        <span className="text-xs font-semibold text-on-surface">{s.rate}%</span>
                      </div>
                    </td>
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
