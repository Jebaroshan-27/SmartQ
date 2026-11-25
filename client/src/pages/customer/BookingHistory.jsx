import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import tokenService from '../../services/token.service';
import storage, { STORAGE_KEYS } from '../../services/storage';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { formatDate, formatTime } from '../../utils/formatters';

export default function BookingHistory() {
  const { user } = useAuth();
  const [tokens, setTokens] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const load = () => {
      if (user) {
        setTokens(tokenService.getByCustomer(user.id));
      }
    };
    load();
    const unsub = storage.subscribe(({ key }) => {
      if (key === STORAGE_KEYS.TOKENS) load();
    });
    return () => unsub();
  }, [user]);

  const filtered = tokens.filter((t) => {
    const matchStatus = filterStatus === 'all' || t.status === filterStatus;
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      t.tokenNumber?.toLowerCase().includes(q) ||
      t.serviceName?.toLowerCase().includes(q) ||
      t.organizationName?.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  return (
    <div className="flex flex-col gap-6 max-w-[1040px] mx-auto">
      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-2xl font-bold text-on-surface">Booking History</h1>
        <p className="font-body text-body-md text-on-surface-muted">
          Comprehensive archive of all your past and completed queue tokens.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-muted text-[18px]">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by token # or service..."
            className="w-full h-10 pl-9 pr-3 rounded border border-outline bg-surface-white font-body text-body-sm focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['all', 'completed', 'waiting', 'cancelled', 'skipped'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`h-9 px-3.5 rounded-full font-label text-xs font-medium capitalize cursor-pointer transition-colors ${
                filterStatus === st
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-white text-on-surface border border-outline hover:bg-surface-ivory'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-surface-white border border-outline rounded-xl overflow-hidden shadow-xs min-w-0 max-w-full">
        {filtered.length === 0 ? (
          <EmptyState
            icon="history"
            title="No history records found"
            description="No tokens match the selected filter."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body text-body-sm">
              <thead className="bg-surface-ivory/60 border-b border-outline text-on-surface-muted font-label text-xs uppercase">
                <tr>
                  <th className="py-3 px-4">Token #</th>
                  <th className="py-3 px-4">Organization & Branch</th>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Counter</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/60">
                {filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-surface-ivory/40">
                    <td className="py-3.5 px-4 font-title font-bold text-primary">
                      {t.tokenNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-on-surface block">{t.organizationName}</span>
                      <span className="text-xs text-on-surface-muted block">{t.branchName}</span>
                    </td>
                    <td className="py-3.5 px-4 text-on-surface-muted">{t.serviceName}</td>
                    <td className="py-3.5 px-4 text-xs text-on-surface-muted">
                      {formatDate(t.bookedAt)} {formatTime(t.bookedAt)}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-on-surface">
                      {t.counterName || '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={t.status} />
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
