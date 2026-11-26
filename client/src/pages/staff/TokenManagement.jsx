import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import tokenService from '../../services/token.service';
import counterService from '../../services/counter.service';
import storage, { STORAGE_KEYS } from '../../services/storage';
import { joinBranchQueue, leaveBranchQueue } from '../../services/socket';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatDate, formatTime } from '../../utils/formatters';

export default function TokenManagement() {
  const { user } = useAuth();
  const [tokens, setTokens] = useState([]);
  const [counters, setCounters] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedToken, setSelectedToken] = useState(null);
  const [toast, setToast] = useState('');

  const effectiveBranchId = user?.branchId || 'main_branch';

  const loadData = () => {
    setTokens(tokenService.getByBranch(effectiveBranchId));
    setCounters(counterService.getByBranch(effectiveBranchId));
  };

  useEffect(() => {
    loadData();
    if (effectiveBranchId && effectiveBranchId !== 'main_branch') {
      joinBranchQueue(effectiveBranchId);
    }
    const unsub = storage.subscribe(({ key }) => {
      if (key === STORAGE_KEYS.TOKENS || key === STORAGE_KEYS.COUNTERS) loadData();
    });
    return () => {
      unsub();
      if (effectiveBranchId && effectiveBranchId !== 'main_branch') {
        leaveBranchQueue(effectiveBranchId);
      }
    };
  }, [user, effectiveBranchId]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const filtered = tokens.filter((t) => {
    const matchStatus = statusFilter === 'all' || t.status === statusFilter;
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      t.tokenNumber?.toLowerCase().includes(q) ||
      t.customerName?.toLowerCase().includes(q) ||
      t.serviceName?.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const handleCallToken = async (token) => {
    try {
      await tokenService.callNext(effectiveBranchId, user?.counterId || 'counter_1', user);
      showToast(`Token ${token.tokenNumber} called.`);
      loadData();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleComplete = async (tokenId) => {
    await tokenService.completeToken(tokenId, user);
    showToast('Token marked as completed.');
    loadData();
    setSelectedToken(null);
  };

  const handleSkip = async (tokenId) => {
    const reason = prompt('Reason for skip:', 'No show');
    if (reason) {
      await tokenService.skipToken(tokenId, user, reason);
      showToast('Token marked as skipped.');
      loadData();
      setSelectedToken(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-[1160px] mx-auto">
      {/* Toast */}
      {toast && (
        <div className="p-3.5 rounded-lg border border-primary/30 bg-primary-tint text-primary font-body text-body-sm flex items-center justify-between shadow-xs">
          <span>{toast}</span>
          <button onClick={() => setToast('')} className="cursor-pointer">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-on-surface">Token Management</h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Inspect all token bookings, manage customer queues, and view turn details.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-muted text-[18px]">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by token # or customer..."
            className="w-full h-10 pl-9 pr-3 rounded border border-outline bg-surface-white font-body text-body-sm focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {['all', 'waiting', 'serving', 'completed', 'skipped', 'cancelled'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-full font-label text-xs font-medium capitalize cursor-pointer transition-colors ${
                statusFilter === st
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-white text-on-surface border border-outline hover:bg-surface-ivory'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Tokens Table */}
      <div className="bg-surface-white border border-outline rounded-xl overflow-hidden shadow-xs">
        {filtered.length === 0 ? (
          <EmptyState
            icon="confirmation_number"
            title="No tokens found"
            description="No tokens match the selected filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body text-body-sm">
              <thead className="bg-surface-ivory/60 border-b border-outline text-on-surface-muted font-label text-xs uppercase">
                <tr>
                  <th className="py-3 px-4">Token #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Booked Time</th>
                  <th className="py-3 px-4">Counter</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/60">
                {filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-surface-ivory/40">
                    <td className="py-3.5 px-4 font-title font-bold text-primary">
                      {t.tokenNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-on-surface block">{t.customerName}</span>
                      <span className="text-xs text-on-surface-muted block">{t.customerPhone || 'No phone'}</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-on-surface-muted">{t.serviceName}</td>
                    <td className="py-3.5 px-4 text-xs text-on-surface-muted">
                      {formatDate(t.bookedAt)} {formatTime(t.bookedAt)}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-on-surface">
                      {t.counterName || '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setSelectedToken(t)}
                          className="h-9 px-3 rounded-lg border border-outline font-label text-xs font-semibold text-on-surface hover:bg-surface-ivory cursor-pointer"
                        >
                          Details
                        </button>
                        {t.status === 'waiting' && (
                          <button
                            onClick={() => handleCallToken(t)}
                            className="h-9 px-3 rounded-lg bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-hover cursor-pointer"
                          >
                            Call
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Token Details Modal */}
      <Modal
        isOpen={!!selectedToken}
        onClose={() => setSelectedToken(null)}
        title={`Token Details: ${selectedToken?.tokenNumber}`}
      >
        {selectedToken && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-outline">
              <span className="font-title text-2xl font-bold text-primary">
                {selectedToken.tokenNumber}
              </span>
              <StatusBadge status={selectedToken.status} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm font-body">
              <div>
                <span className="text-xs text-on-surface-muted block">Customer</span>
                <span className="font-semibold text-on-surface">{selectedToken.customerName}</span>
              </div>
              <div>
                <span className="text-xs text-on-surface-muted block">Phone</span>
                <span className="font-semibold text-on-surface">{selectedToken.customerPhone || 'N/A'}</span>
              </div>
              <div>
                <span className="text-xs text-on-surface-muted block">Service</span>
                <span className="font-semibold text-on-surface">{selectedToken.serviceName}</span>
              </div>
              <div>
                <span className="text-xs text-on-surface-muted block">Booked At</span>
                <span className="font-semibold text-on-surface">{formatDate(selectedToken.bookedAt)} {formatTime(selectedToken.bookedAt)}</span>
              </div>
              <div>
                <span className="text-xs text-on-surface-muted block">Counter Assigned</span>
                <span className="font-semibold text-on-surface">{selectedToken.counterName || 'Not assigned'}</span>
              </div>
              <div>
                <span className="text-xs text-on-surface-muted block">Staff Serving</span>
                <span className="font-semibold text-on-surface">{selectedToken.staffName || 'N/A'}</span>
              </div>
            </div>

            {selectedToken.notes && (
              <div className="p-3 bg-surface-ivory rounded border border-outline text-xs">
                <span className="font-semibold block mb-0.5">Notes:</span>
                <span>{selectedToken.notes}</span>
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex flex-wrap justify-end gap-2 pt-4 border-t border-outline">
              {(selectedToken.status === 'serving' || selectedToken.status === 'called') && (
                <>
                  <button
                    onClick={() => handleComplete(selectedToken.id)}
                    className="h-10 px-4 rounded-lg bg-success text-white font-label text-xs font-semibold hover:bg-success/90 cursor-pointer"
                  >
                    Complete Token
                  </button>
                  <button
                    onClick={() => handleSkip(selectedToken.id)}
                    className="h-10 px-4 rounded-lg border border-danger/30 text-danger hover:bg-danger-tint font-label text-xs font-semibold cursor-pointer"
                  >
                    Skip Token
                  </button>
                </>
              )}
              <button
                onClick={() => setSelectedToken(null)}
                className="h-10 px-4 rounded-lg border border-outline font-label text-xs font-semibold text-on-surface hover:bg-surface-ivory cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
