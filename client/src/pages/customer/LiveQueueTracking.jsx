import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import tokenService from '../../services/token.service';
import storage, { STORAGE_KEYS } from '../../services/storage';
import {
  joinBranchQueue,
  leaveBranchQueue,
  joinTokenRoom,
  leaveTokenRoom,
} from '../../services/socket';
import StatusBadge from '../../components/common/StatusBadge';
import { formatTime } from '../../utils/formatters';

export default function LiveQueueTracking() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const tokenIdParam = searchParams.get('tokenId');

  const [currentToken, setCurrentToken] = useState(null);
  const [nowServingToken, setNowServingToken] = useState(null);
  const [waitingTokens, setWaitingTokens] = useState([]);
  const [allCustomerTokens, setAllCustomerTokens] = useState([]);

  const loadData = () => {
    if (!user) return;
    const userTokens = tokenService.getByCustomer(user.id);
    setAllCustomerTokens(userTokens);

    let activeToken = null;
    if (tokenIdParam) {
      activeToken = userTokens.find((t) => t.id === tokenIdParam);
    }
    if (!activeToken) {
      activeToken =
        userTokens.find(
          (t) => t.status === 'waiting' || t.status === 'serving' || t.status === 'called'
        ) || userTokens[0];
    }
    setCurrentToken(activeToken || null);

    if (activeToken) {
      const branchTokens = tokenService.getByBranch(activeToken.branchId);
      const serving = branchTokens.find(
        (t) =>
          String(t.serviceId?._id || t.serviceId) ===
            String(activeToken.serviceId?._id || activeToken.serviceId) &&
          (t.status === 'serving' || t.status === 'called')
      );
      setNowServingToken(serving || null);

      const waiting = branchTokens
        .filter(
          (t) =>
            String(t.serviceId?._id || t.serviceId) ===
              String(activeToken.serviceId?._id || activeToken.serviceId) &&
            t.status === 'waiting'
        )
        .sort((a, b) => new Date(a.bookedAt) - new Date(b.bookedAt));
      setWaitingTokens(waiting);
    }
  };

  useEffect(() => {
    loadData();
    const unsub = storage.subscribe(({ key }) => {
      if (key === STORAGE_KEYS.TOKENS || key === STORAGE_KEYS.COUNTERS) {
        loadData();
      }
    });
    return () => unsub();
  }, [user, tokenIdParam]);

  useEffect(() => {
    const branchId = currentToken?.branchId?._id || currentToken?.branchId;
    const tokenId = currentToken?.id || currentToken?._id;
    if (branchId) joinBranchQueue(branchId);
    if (tokenId) joinTokenRoom(tokenId);
    return () => {
      if (branchId) leaveBranchQueue(branchId);
      if (tokenId) leaveTokenRoom(tokenId);
    };
  }, [currentToken?.branchId, currentToken?.id, currentToken?._id]);

  const handleCancel = async () => {
    if (currentToken && window.confirm('Cancel this token booking?')) {
      await tokenService.cancelToken(currentToken.id, user);
      loadData();
    }
  };

  if (!currentToken) {
    return (
      <div className="max-w-[720px] mx-auto p-8 sm:p-12 bg-surface-white border border-outline rounded-2xl text-center flex flex-col items-center gap-4 shadow-xs">
        <div className="w-14 h-14 rounded-full bg-surface-lavender text-primary flex items-center justify-center mb-1">
          <span className="material-symbols-outlined text-2xl">sync_disabled</span>
        </div>
        <h3 className="font-title text-xl sm:text-2xl font-bold text-on-surface tracking-tight">
          No Active Token to Track
        </h3>
        <p className="font-body text-xs sm:text-body-sm text-on-surface-muted max-w-md leading-relaxed">
          You don't have an active token right now. Book a digital token to start tracking your turn in real time.
        </p>
        <div className="flex flex-col sm:flex-row items-center gap-3 mt-2">
          <Link
            to="/customer/book"
            className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-primary text-on-primary font-label text-sm font-semibold hover:bg-primary-hover shadow-sm hover:shadow transition-all cursor-pointer active:scale-[0.99]"
          >
            <span className="material-symbols-outlined text-[18px]">confirmation_number</span>
            <span>Book a Token</span>
          </Link>
          <Link
            to="/customer/explore"
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl border border-outline bg-surface-white text-on-surface font-label text-sm font-medium hover:bg-surface-ivory transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">explore</span>
            <span>Explore Services</span>
          </Link>
        </div>
      </div>
    );
  }

  // Calculate position ahead
  const peopleAhead = Math.max(0, (currentToken.queuePosition || 1) - 1);
  const isServing = currentToken.status === 'serving' || currentToken.status === 'called';
  const isCompleted = currentToken.status === 'completed';

  return (
    <div className="max-w-[840px] mx-auto flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <Link
              to="/customer/my-tokens"
              className="text-on-surface-muted hover:text-primary transition-colors text-xs font-label flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              My Tokens
            </Link>
            <span className="text-on-surface-muted text-xs">/</span>
            <span className="text-xs font-semibold text-on-surface font-label">Live Queue</span>
          </div>
          <h1 className="font-headline text-2xl font-bold text-on-surface">
            Live Queue Tracking
          </h1>
        </div>

        {/* Token switcher dropdown if user has multiple tokens */}
        {allCustomerTokens.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-on-surface-muted font-body">Switch Token:</span>
            <select
              value={currentToken.id}
              onChange={(e) => navigate(`/customer/tracking?tokenId=${e.target.value}`)}
              className="h-10 px-3 rounded-lg border border-outline bg-surface-white font-label text-xs font-semibold max-w-full"
            >
              {allCustomerTokens.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.tokenNumber} ({t.status}) — {t.serviceName}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Hero Live Status Card */}
      <div
        className={`bg-surface-white border rounded-2xl p-6 sm:p-8 flex flex-col gap-6 shadow-sm ${
          isServing
            ? 'border-success ring-2 ring-success/20'
            : 'border-primary/40'
        }`}
      >
        {/* Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline pb-4">
          <div className="flex items-center gap-2">
            <span
              className={`w-3 h-3 rounded-full ${
                isServing
                  ? 'bg-success animate-ping'
                  : currentToken.status === 'waiting'
                  ? 'bg-primary animate-pulse'
                  : 'bg-on-surface-muted'
              }`}
            ></span>
            <span className="font-title text-base font-bold text-on-surface">
              {isServing
                ? 'YOUR TURN NOW!'
                : currentToken.status === 'waiting'
                ? 'In Queue — Position Updating'
                : `Token ${currentToken.status}`}
            </span>
          </div>
          <StatusBadge status={currentToken.status} />
        </div>

        {/* Main Display: Split Tokens */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center py-2">
          {/* Your Token */}
          <div className="p-5 rounded-xl bg-surface-ivory border border-outline flex flex-col items-center justify-center">
            <span className="text-xs font-label uppercase text-on-surface-muted font-semibold mb-1">
              Your Token Number
            </span>
            <span className="font-headline text-4xl sm:text-5xl font-bold text-primary">
              {currentToken.tokenNumber}
            </span>
            <span className="text-xs text-on-surface-muted mt-2 font-body">
              {currentToken.serviceName}
            </span>
          </div>

          {/* Now Serving */}
          <div className="p-5 rounded-xl bg-surface-lavender border border-outline flex flex-col items-center justify-center">
            <span className="text-xs font-label uppercase text-on-surface-muted font-semibold mb-1">
              Now Serving
            </span>
            <span className="font-headline text-4xl sm:text-5xl font-bold text-on-surface">
              {nowServingToken ? nowServingToken.tokenNumber : isServing ? currentToken.tokenNumber : '—'}
            </span>
            <span className="text-xs text-on-surface-muted mt-2 font-body">
              {nowServingToken?.counterName || (isServing ? currentToken.counterName : 'Awaiting Call')}
            </span>
          </div>

          {/* Turn / Wait Info */}
          <div className="p-5 rounded-xl bg-surface-ivory border border-outline flex flex-col items-center justify-center">
            <span className="text-xs font-label uppercase text-on-surface-muted font-semibold mb-1">
              {isServing ? 'Proceed To' : 'People Ahead'}
            </span>
            <span className="font-headline text-3xl sm:text-4xl font-bold text-on-surface">
              {isServing ? (currentToken.counterName || 'Counter 1') : peopleAhead}
            </span>
            <span className="text-xs text-primary font-semibold mt-2 font-body">
              {isServing
                ? 'Staff is waiting for you'
                : `~${currentToken.estimatedWaitMinutes || 0} min estimated wait`}
            </span>
          </div>
        </div>

        {/* Live Call Instructions for Serving Status */}
        {isServing && (
          <div className="p-4 bg-success-tint border border-success/30 rounded-xl flex items-center gap-3 text-success">
            <span className="material-symbols-outlined text-2xl">campaign</span>
            <div className="text-sm font-body">
              <span className="font-semibold block">Your token has been called!</span>
              Please proceed immediately to{' '}
              <span className="font-bold underline">{currentToken.counterName || 'the assigned counter'}</span>.
            </div>
          </div>
        )}

        {/* Progress Bar */}
        <div>
          <div className="flex flex-wrap justify-between gap-1 text-xs text-on-surface-muted mb-2 font-body">
            <span>
              {isServing
                ? 'Serving in progress'
                : isCompleted
                ? 'Completed'
                : `${peopleAhead} people ahead of you`}
            </span>
            <span>
              Facility: {currentToken.organizationName} ({currentToken.branchName})
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-surface-grey overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isServing ? 'w-full bg-success' : 'w-2/3 bg-primary'
              }`}
            ></div>
          </div>
        </div>

        {/* Meta details */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-outline text-xs text-on-surface-muted">
          <div>
            <span className="block font-body">Booked Time</span>
            <span className="font-semibold text-on-surface">
              {formatTime(currentToken.bookedAt)}
            </span>
          </div>
          <div>
            <span className="block font-body">Service Duration</span>
            <span className="font-semibold text-on-surface">
              ~{currentToken.estimatedDurationMinutes || 15} mins
            </span>
          </div>
          <div>
            <span className="block font-body">Assigned Staff</span>
            <span className="font-semibold text-on-surface">
              {currentToken.staffName || 'Next Available'}
            </span>
          </div>
          <div>
            <span className="block font-body">Special Notes</span>
            <span className="font-semibold text-on-surface truncate">
              {currentToken.notes || 'None'}
            </span>
          </div>
        </div>

        {/* Cancel button if waiting */}
        {currentToken.status === 'waiting' && (
          <div className="pt-2 border-t border-outline flex justify-end">
            <button
              onClick={handleCancel}
              className="h-10 px-4 rounded-lg border border-danger/30 text-danger hover:bg-danger-tint font-label text-xs font-semibold transition-colors cursor-pointer"
            >
              Cancel My Token
            </button>
          </div>
        )}
      </div>

      {/* Queue Sequence Snapshot */}
      <div className="bg-surface-white border border-outline rounded-xl p-6 flex flex-col gap-4 shadow-xs">
        <h3 className="font-title text-base font-bold text-on-surface">
          Current Service Queue
        </h3>
        <div className="flex flex-col gap-2">
          {waitingTokens.length === 0 && !nowServingToken ? (
            <p className="text-xs text-on-surface-muted py-3">No other tokens in queue.</p>
          ) : (
            waitingTokens.slice(0, 6).map((t, idx) => (
              <div
                key={t.id}
                className={`p-3 rounded-lg border flex items-center justify-between text-xs ${
                  t.id === currentToken.id
                    ? 'bg-surface-lavender border-primary font-bold text-primary'
                    : 'bg-surface-ivory/50 border-outline text-on-surface'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-5 text-on-surface-muted font-label">#{idx + 1}</span>
                  <span className="font-title text-sm">{t.tokenNumber}</span>
                  {t.id === currentToken.id && (
                    <span className="px-2 py-0.5 rounded-full bg-primary text-on-primary text-[10px] font-label">
                      You
                    </span>
                  )}
                </div>
                <span className="text-on-surface-muted">
                  ~{idx * (t.estimatedDurationMinutes || 15)} min wait
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
