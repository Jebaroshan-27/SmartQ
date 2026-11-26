import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import tokenService from '../../services/token.service';
import counterService from '../../services/counter.service';
import storage, { STORAGE_KEYS } from '../../services/storage';
import { joinBranchQueue, leaveBranchQueue } from '../../services/socket';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { formatTime } from '../../utils/formatters';

export default function QueueManagement() {
  const { user } = useAuth();
  const [tokens, setTokens] = useState([]);
  const [queueState, setQueueState] = useState('running'); // 'running' | 'paused' | 'stopped'
  const [filterService, setFilterService] = useState('all');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');

  const effectiveBranchId = user?.branchId || 'main_branch';
  const effectiveCounterId = user?.counterId || 'counter_1';

  const loadTokens = () => {
    setTokens(tokenService.getByBranch(effectiveBranchId));
  };

  useEffect(() => {
    loadTokens();
    if (effectiveBranchId && effectiveBranchId !== 'main_branch') {
      joinBranchQueue(effectiveBranchId);
    }
    const unsub = storage.subscribe(({ key }) => {
      if (key === STORAGE_KEYS.TOKENS) loadTokens();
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

  const waitingTokens = tokens
    .filter((t) => t.status === 'waiting')
    .sort((a, b) => new Date(a.bookedAt) - new Date(b.bookedAt));

  const servingTokens = tokens.filter((t) => t.status === 'serving' || t.status === 'called');

  const services = ['all', ...new Set(tokens.map((t) => t.serviceName).filter(Boolean))];

  const filteredWaiting = waitingTokens.filter((t) => {
    const matchSvc = filterService === 'all' || t.serviceName === filterService;
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      t.tokenNumber?.toLowerCase().includes(q) ||
      t.customerName?.toLowerCase().includes(q);
    return matchSvc && matchSearch;
  });

  const handleCallNext = async () => {
    try {
      if (queueState !== 'running') {
        showToast('Queue is currently paused or stopped.');
        return;
      }
      const t = await tokenService.callNext(effectiveBranchId, effectiveCounterId, user);
      showToast(`Called Token ${t.tokenNumber}!`);
      loadTokens();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleComplete = async (tokenId) => {
    await tokenService.completeToken(tokenId, user);
    showToast('Token completed.');
    loadTokens();
  };

  const handleSkip = async (tokenId) => {
    const reason = prompt('Reason for skip:', 'No show');
    if (reason) {
      await tokenService.skipToken(tokenId, user, reason);
      showToast('Token skipped.');
      loadTokens();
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

      {/* Header with Queue Control Buttons */}
      <div className="bg-surface-white border border-outline rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div>
          <h1 className="font-headline text-2xl font-bold text-on-surface">Queue Management</h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Start, pause, resume and advance customer queues in real time.
          </p>
        </div>

        {/* Master Queue Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setQueueState('running');
              showToast('Queue started / resumed.');
            }}
            className={`h-10 px-3.5 rounded-lg font-label text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              queueState === 'running'
                ? 'bg-success text-white shadow-xs'
                : 'bg-surface-ivory text-on-surface border border-outline hover:bg-surface-lavender'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">play_arrow</span>
            <span>Start Queue</span>
          </button>

          <button
            onClick={() => {
              setQueueState('paused');
              showToast('Queue paused.');
            }}
            className={`h-10 px-3.5 rounded-lg font-label text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              queueState === 'paused'
                ? 'bg-warning text-white shadow-xs'
                : 'bg-surface-ivory text-on-surface border border-outline hover:bg-surface-lavender'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">pause</span>
            <span>Pause Queue</span>
          </button>

          <button
            onClick={() => {
              setQueueState('stopped');
              showToast('Queue stopped.');
            }}
            className={`h-10 px-3.5 rounded-lg font-label text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              queueState === 'stopped'
                ? 'bg-danger text-white shadow-xs'
                : 'bg-surface-ivory text-on-surface border border-outline hover:bg-surface-lavender'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">stop</span>
            <span>Stop Queue</span>
          </button>
        </div>
      </div>

      {/* Serving Strip */}
      {servingTokens.length > 0 && (
        <div className="bg-success-tint border border-success/30 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-3 h-3 rounded-full bg-success animate-ping"></span>
            <div>
              <span className="font-label text-xs uppercase text-success font-bold block">
                CURRENTLY SERVING ({servingTokens.length})
              </span>
              <span className="font-headline text-lg font-bold text-on-surface">
                {servingTokens.map((t) => `${t.tokenNumber} (${t.counterName || 'Counter'})`).join(', ')}
              </span>
            </div>
          </div>
          <button
            onClick={handleCallNext}
            disabled={waitingTokens.length === 0 || queueState !== 'running'}
            className="h-10 px-5 rounded bg-primary text-on-primary font-label text-xs font-bold hover:bg-primary-hover transition-colors shrink-0 disabled:opacity-50"
          >
            Call Next Customer
          </button>
        </div>
      )}

      {/* Filter and Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-muted text-[18px]">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search token # or customer..."
            className="w-full h-10 pl-9 pr-3 rounded border border-outline bg-surface-white font-body text-body-sm focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {services.map((svc) => (
            <button
              key={svc}
              onClick={() => setFilterService(svc)}
              className={`px-3 py-1.5 rounded-full font-label text-xs font-medium capitalize cursor-pointer transition-colors ${
                filterService === svc
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-white text-on-surface border border-outline hover:bg-surface-ivory'
              }`}
            >
              {svc}
            </button>
          ))}
        </div>
      </div>

      {/* Waiting Tokens Table */}
      <div className="bg-surface-white border border-outline rounded-xl overflow-hidden shadow-xs min-w-0 max-w-full">
        <div className="p-4 border-b border-outline flex flex-wrap items-center justify-between gap-2 bg-surface-ivory/40">
          <span className="font-title text-sm font-bold text-on-surface">
            Waiting Queue ({filteredWaiting.length})
          </span>
          <button
            onClick={handleCallNext}
            disabled={filteredWaiting.length === 0 || queueState !== 'running'}
            className="h-9 px-4 rounded-lg bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-hover transition-colors disabled:opacity-50 cursor-pointer"
          >
            Call Next
          </button>
        </div>

        {filteredWaiting.length === 0 ? (
          <EmptyState
            icon="queue"
            title="Queue is empty"
            description="No customers are currently waiting for this filter selection."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body text-body-sm">
              <thead className="border-b border-outline text-on-surface-muted font-label text-xs uppercase">
                <tr>
                  <th className="py-3 px-4">Position</th>
                  <th className="py-3 px-4">Token #</th>
                  <th className="py-3 px-4">Customer Name</th>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Booked At</th>
                  <th className="py-3 px-4">Est. Wait</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/60">
                {filteredWaiting.map((t, idx) => (
                  <tr key={t.id} className="hover:bg-surface-ivory/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-on-surface-muted">
                      #{idx + 1}
                    </td>
                    <td className="py-3.5 px-4 font-title font-bold text-primary">
                      {t.tokenNumber}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-on-surface">
                      {t.customerName}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-on-surface-muted">
                      {t.serviceName}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-on-surface-muted">
                      {formatTime(t.bookedAt)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-primary font-semibold">
                      ~{idx * (t.estimatedDurationMinutes || 15)} mins
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={async () => {
                            try {
                              await tokenService.callNext(effectiveBranchId, effectiveCounterId, user);
                              showToast(`Called Token ${t.tokenNumber}`);
                              loadTokens();
                            } catch (e) {
                              showToast(e.message);
                            }
                          }}
                          className="h-9 px-3.5 rounded-lg bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-hover cursor-pointer"
                        >
                          Call
                        </button>
                        <button
                          onClick={() => handleSkip(t.id)}
                          className="h-9 px-3 rounded-lg border border-danger/30 text-danger hover:bg-danger-tint font-label text-xs font-semibold cursor-pointer"
                        >
                          Skip
                        </button>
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
