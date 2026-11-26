import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import tokenService from '../../services/token.service';
import counterService from '../../services/counter.service';
import branchService from '../../services/branch.service';
import organizationService from '../../services/organization.service';
import storage, { STORAGE_KEYS } from '../../services/storage';
import { joinBranchQueue, leaveBranchQueue } from '../../services/socket';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { formatDate, formatTime } from '../../utils/formatters';

export default function StaffDashboard() {
  const { user } = useAuth();

  const [branch, setBranch] = useState(null);
  const [org, setOrg] = useState(null);
  const [counter, setCounter] = useState(null);
  const [tokens, setTokens] = useState([]);
  const [toastMessage, setToastMessage] = useState('');
  const [counterStatus, setCounterStatus] = useState('open'); // open, paused, closed

  const loadData = () => {
    if (!user) return;

    // Find staff's organization & branch
    const staffOrgId = user.organizationId;
    const staffBranchId = user.branchId;

    if (staffOrgId) setOrg(organizationService.getById(staffOrgId));
    if (staffBranchId) setBranch(branchService.getById(staffBranchId));

    // Counter
    if (user.counterId) {
      const c = counterService.getById(user.counterId);
      if (c) {
        setCounter(c);
        setCounterStatus(c.status || 'open');
      }
    } else if (staffBranchId) {
      const branchCounters = counterService.getByBranch(staffBranchId);
      if (branchCounters.length > 0) {
        setCounter(branchCounters[0]);
        setCounterStatus(branchCounters[0].status || 'open');
      }
    }

    // Branch tokens
    const effectiveBranchId = staffBranchId || 'main_branch';
    const branchTokens = tokenService.getByBranch(effectiveBranchId);
    setTokens(branchTokens);
  };

  useEffect(() => {
    loadData();
    const staffBranchId = user?.branchId;
    if (staffBranchId) {
      joinBranchQueue(staffBranchId);
    }
    const unsub = storage.subscribe(({ key }) => {
      if (
        key === STORAGE_KEYS.TOKENS ||
        key === STORAGE_KEYS.COUNTERS ||
        key === STORAGE_KEYS.BRANCHES
      ) {
        loadData();
      }
    });
    return () => {
      unsub();
      if (staffBranchId) {
        leaveBranchQueue(staffBranchId);
      }
    };
  }, [user]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const effectiveBranchId = user?.branchId || branch?.id || 'main_branch';
  const effectiveCounterId = counter?.id || 'counter_1';

  // Computed metrics from real stored data
  const today = new Date().toDateString();
  const todayTokens = tokens.filter(
    (t) => new Date(t.bookedAt).toDateString() === today
  );
  const waitingTokens = tokens
    .filter((t) => t.status === 'waiting')
    .sort((a, b) => new Date(a.bookedAt) - new Date(b.bookedAt));
  const currentServingToken = tokens.find(
    (t) => (t.status === 'serving' || t.status === 'called') && (t.staffId === user?.id || t.counterId === effectiveCounterId)
  ) || tokens.find((t) => t.status === 'serving' || t.status === 'called');
  const myCompletedTokens = tokens.filter(
    (t) => t.status === 'completed' && t.staffId === user?.id
  );

  const handleCallNext = async () => {
    try {
      if (waitingTokens.length === 0) {
        showToast('No waiting tokens in queue.');
        return;
      }
      const token = await tokenService.callNext(
        effectiveBranchId,
        effectiveCounterId,
        user
      );
      showToast(`Called Token ${token.tokenNumber} to ${counter?.name || 'Counter 1'}`);
      loadData();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleCompleteToken = async (tokenId) => {
    try {
      await tokenService.completeToken(tokenId, user);
      showToast('Token marked as completed.');
      loadData();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleSkipToken = async (tokenId) => {
    const reason = prompt('Enter reason for skipping token (e.g. Customer did not show up):', 'No show');
    if (reason !== null) {
      await tokenService.skipToken(tokenId, user, reason);
      showToast('Token skipped.');
      loadData();
    }
  };

  const handleToggleCounterStatus = (newStatus) => {
    setCounterStatus(newStatus);
    if (counter) {
      counterService.update(counter.id, { status: newStatus });
      showToast(`Counter status updated to ${newStatus}.`);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-[1160px] mx-auto">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="p-3.5 rounded-lg border border-primary/30 bg-primary-tint text-primary font-body text-body-sm flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">campaign</span>
            <span>{toastMessage}</span>
          </div>
          <button onClick={() => setToastMessage('')} className="cursor-pointer">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      {/* Facility & Counter Header Bar */}
      <div className="bg-surface-white border border-outline rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="flex flex-col gap-1">
          <span className="font-label text-xs uppercase text-primary font-semibold tracking-wider">
            STAFF WORKSTATION
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-headline text-xl font-bold text-on-surface">
              {org?.name || 'Assigned Organization'}
            </h2>
            <span className="text-on-surface-muted">•</span>
            <span className="text-sm font-medium text-on-surface-muted flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">store</span>
              {branch?.name || 'Main Branch'}
            </span>
            <span className="text-on-surface-muted">•</span>
            <span className="text-sm font-medium text-primary font-semibold">
              {counter?.name || 'Counter 01'}
            </span>
          </div>
        </div>

        {/* Counter Status Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-on-surface-muted font-body">Counter Status:</span>
          <div className="flex flex-wrap border border-outline rounded-lg p-0.5 bg-surface-ivory gap-0.5">
            {['open', 'paused', 'closed'].map((st) => (
              <button
                key={st}
                onClick={() => handleToggleCounterStatus(st)}
                className={`h-8 px-3 rounded-md text-xs font-label font-semibold capitalize transition-all cursor-pointer ${
                  counterStatus === st
                    ? st === 'open'
                      ? 'bg-success text-white shadow-xs'
                      : st === 'paused'
                      ? 'bg-warning text-white shadow-xs'
                      : 'bg-danger text-white shadow-xs'
                    : 'text-on-surface-muted hover:text-on-surface'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Queue Stat Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-surface-white border border-outline rounded-xl p-4 flex flex-col gap-1 shadow-xs">
          <span className="font-label text-xs uppercase text-on-surface-muted font-semibold">
            Total Today
          </span>
          <span className="font-headline text-3xl font-bold text-on-surface">
            {String(todayTokens.length).padStart(2, '0')}
          </span>
          <span className="font-body text-xs text-on-surface-muted">Tokens registered</span>
        </div>

        <div className="bg-surface-white border border-outline rounded-xl p-4 flex flex-col gap-1 shadow-xs">
          <span className="font-label text-xs uppercase text-on-surface-muted font-semibold">
            Waiting in Queue
          </span>
          <span className="font-headline text-3xl font-bold text-primary">
            {String(waitingTokens.length).padStart(2, '0')}
          </span>
          <span className="font-body text-xs text-on-surface-muted">Awaiting service</span>
        </div>

        <div className="bg-surface-white border border-outline rounded-xl p-4 flex flex-col gap-1 shadow-xs">
          <span className="font-label text-xs uppercase text-on-surface-muted font-semibold">
            Now Serving
          </span>
          <span className="font-headline text-3xl font-bold text-on-surface">
            {currentServingToken ? currentServingToken.tokenNumber : 'None'}
          </span>
          <span className="font-body text-xs text-on-surface-muted">
            {currentServingToken ? currentServingToken.serviceName : 'Counter available'}
          </span>
        </div>

        <div className="bg-surface-white border border-outline rounded-xl p-4 flex flex-col gap-1 shadow-xs">
          <span className="font-label text-xs uppercase text-on-surface-muted font-semibold">
            My Served Tokens
          </span>
          <span className="font-headline text-3xl font-bold text-success">
            {String(myCompletedTokens.length).padStart(2, '0')}
          </span>
          <span className="font-body text-xs text-on-surface-muted">Completed by you</span>
        </div>
      </div>

      {/* Main Staff Interactive Stage: Call Next + Active Token */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Now Serving Console */}
        <div className="lg:col-span-7 bg-surface-white border border-outline rounded-2xl p-6 sm:p-8 flex flex-col gap-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-outline pb-4">
            <h3 className="font-title text-lg font-bold text-on-surface">
              Current Serving Token
            </h3>
            {currentServingToken && <StatusBadge status={currentServingToken.status} />}
          </div>

          {currentServingToken ? (
            <div className="flex flex-col gap-5">
              <div className="p-6 rounded-xl bg-surface-lavender border border-primary/20 flex flex-col items-center justify-center text-center gap-2">
                <span className="font-label text-xs uppercase text-primary font-semibold tracking-wider">
                  TOKEN NUMBER
                </span>
                <span className="font-headline text-5xl sm:text-6xl font-bold text-primary">
                  {currentServingToken.tokenNumber}
                </span>
                <span className="font-title text-base font-semibold text-on-surface">
                  {currentServingToken.customerName}
                </span>
                <span className="text-xs text-on-surface-muted">
                  Service: {currentServingToken.serviceName}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-surface-ivory rounded border border-outline/60">
                  <span className="text-on-surface-muted block">Called At</span>
                  <span className="font-semibold text-on-surface">
                    {formatTime(currentServingToken.calledAt)}
                  </span>
                </div>
                <div className="p-3 bg-surface-ivory rounded border border-outline/60">
                  <span className="text-on-surface-muted block">Phone</span>
                  <span className="font-semibold text-on-surface">
                    {currentServingToken.customerPhone || 'N/A'}
                  </span>
                </div>
              </div>

              {currentServingToken.notes && (
                <div className="p-3 bg-surface-ivory rounded border border-outline/60 text-xs">
                  <span className="text-on-surface-muted block font-semibold mb-0.5">Notes:</span>
                  <span>{currentServingToken.notes}</span>
                </div>
              )}

              {/* Action Buttons for Current Token */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  onClick={() => handleCompleteToken(currentServingToken.id)}
                  className="h-11 rounded-lg bg-success text-white font-label text-sm font-semibold hover:bg-success/90 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <span className="material-symbols-outlined text-[20px]">check_circle</span>
                  <span>Complete Token</span>
                </button>

                <button
                  onClick={() => handleSkipToken(currentServingToken.id)}
                  className="h-11 rounded-lg border border-danger/30 text-danger hover:bg-danger-tint font-label text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">skip_next</span>
                  <span>Skip Token</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-surface-lavender text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-3xl">chair</span>
              </div>
              <div>
                <h4 className="font-title text-base font-semibold text-on-surface">
                  Counter is Currently Idle
                </h4>
                <p className="font-body text-xs text-on-surface-muted max-w-xs mt-1">
                  There is no customer actively being served at this counter. Click below to call the next waiting customer.
                </p>
              </div>
            </div>
          )}

          {/* Primary Action Button: Call Next Token */}
          <button
            onClick={handleCallNext}
            disabled={waitingTokens.length === 0 || counterStatus === 'closed'}
            className="w-full h-12 rounded-xl bg-primary text-on-primary font-label text-base font-bold hover:bg-primary-hover transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[22px]">campaign</span>
            <span>
              {waitingTokens.length > 0
                ? `Call Next Token (${waitingTokens[0].tokenNumber})`
                : 'No Waiting Tokens in Queue'}
            </span>
          </button>
        </div>

        {/* Right: Live Queue List */}
        <div className="lg:col-span-5 bg-surface-white border border-outline rounded-2xl p-6 flex flex-col gap-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-outline pb-3">
            <h3 className="font-title text-base font-bold text-on-surface">
              Waiting Queue ({waitingTokens.length})
            </h3>
            <span className="text-xs text-on-surface-muted">In arrival order</span>
          </div>

          {waitingTokens.length === 0 ? (
            <div className="py-12 text-center text-xs text-on-surface-muted">
              Queue is clear. No waiting tokens.
            </div>
          ) : (
            <div className="flex flex-col gap-2 max-h-[440px] overflow-y-auto">
              {waitingTokens.map((t, idx) => (
                <div
                  key={t.id}
                  className="p-3.5 rounded-xl border border-outline bg-surface-ivory/40 flex items-center justify-between gap-3 hover:border-primary/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-label text-xs text-on-surface-muted font-bold w-5 shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-sm font-bold text-primary">
                        {t.tokenNumber}
                      </span>
                      <span className="text-xs font-medium text-on-surface truncate">
                        {t.customerName}
                      </span>
                      <span className="text-[11px] text-on-surface-muted truncate">
                        {t.serviceName}
                      </span>
                    </div>
                  </div>

                  <div className="text-right flex flex-col items-end gap-1 shrink-0">
                    <span className="text-[11px] text-on-surface-muted">
                      {formatTime(t.bookedAt)}
                    </span>
                    <button
                      onClick={async () => {
                        try {
                          await tokenService.callNext(effectiveBranchId, effectiveCounterId, user);
                          showToast(`Called token ${t.tokenNumber}`);
                          loadData();
                        } catch (e) {
                          showToast(e.message);
                        }
                      }}
                      className="h-9 px-3 rounded-lg bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
                    >
                      Call Now
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
