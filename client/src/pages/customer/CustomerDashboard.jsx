import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import tokenService from '../../services/token.service';
import storage, { STORAGE_KEYS } from '../../services/storage';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { formatDate } from '../../utils/formatters';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tokens, setTokens] = useState([]);

  useEffect(() => {
    const loadTokens = () => {
      if (user) {
        setTokens(tokenService.getByCustomer(user.id));
      }
    };
    loadTokens();
    const unsub = storage.subscribe(({ key }) => {
      if (key === STORAGE_KEYS.TOKENS) {
        loadTokens();
      }
    });
    return () => unsub();
  }, [user]);

  const activeTokens = tokens.filter((t) => t.status === 'waiting' || t.status === 'serving');
  const completedTokens = tokens.filter((t) => t.status === 'completed');
  const nextToken = activeTokens[0] || null;

  return (
    <div className="flex flex-col gap-8 max-w-[1120px] mx-auto">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface-white p-6 rounded-xl border border-outline">
        <div>
          <h2 className="font-headline text-2xl font-bold text-on-surface">
            Welcome back, {user?.name || 'Customer'}!
          </h2>
          <p className="font-body text-body-md text-on-surface-muted mt-1">
            Track your queue positions, explore available services, or book your next token.
          </p>
        </div>
        <Link
          to="/customer/book"
          className="inline-flex items-center gap-2 h-11 px-5 rounded bg-primary text-on-primary font-label text-label-md font-medium hover:bg-primary-hover transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]">add_circle</span>
          <span>Book New Token</span>
        </Link>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {/* Card 1: Active Tokens */}
        <div className="bg-surface-white border border-outline rounded-xl p-5 flex items-center justify-between shadow-xs">
          <div className="flex flex-col gap-1">
            <span className="font-label text-xs uppercase text-on-surface-muted font-semibold tracking-wider">
              Active Tokens
            </span>
            <span className="font-headline text-3xl font-bold text-on-surface">
              {String(activeTokens.length).padStart(2, '0')}
            </span>
            <span className="font-body text-xs text-on-surface-muted">
              {activeTokens.length === 0 ? 'No active queues' : 'Currently in queue'}
            </span>
          </div>
          <div className="w-12 h-12 rounded-lg bg-surface-lavender text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-2xl">confirmation_number</span>
          </div>
        </div>

        {/* Card 2: Completed Tokens */}
        <div className="bg-surface-white border border-outline rounded-xl p-5 flex items-center justify-between shadow-xs">
          <div className="flex flex-col gap-1">
            <span className="font-label text-xs uppercase text-on-surface-muted font-semibold tracking-wider">
              Completed Tokens
            </span>
            <span className="font-headline text-3xl font-bold text-on-surface">
              {String(completedTokens.length).padStart(2, '0')}
            </span>
            <span className="font-body text-xs text-on-surface-muted">
              Services completed
            </span>
          </div>
          <div className="w-12 h-12 rounded-lg bg-success-tint text-success flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-2xl">check_circle</span>
          </div>
        </div>

        {/* Card 3: Upcoming Turn */}
        <div className="bg-surface-white border border-outline rounded-xl p-5 flex items-center justify-between shadow-xs">
          <div className="flex flex-col gap-1">
            <span className="font-label text-xs uppercase text-on-surface-muted font-semibold tracking-wider">
              Upcoming Turn
            </span>
            <span className="font-headline text-3xl font-bold text-primary">
              {nextToken ? nextToken.tokenNumber : '—'}
            </span>
            <span className="font-body text-xs text-on-surface-muted">
              {nextToken
                ? nextToken.status === 'serving'
                  ? 'Now being served!'
                  : `Position #${nextToken.queuePosition || 1}`
                : 'No pending turns'}
            </span>
          </div>
          <div className="w-12 h-12 rounded-lg bg-surface-ivory border border-outline text-on-surface flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-2xl">schedule</span>
          </div>
        </div>
      </div>

      {/* Active Token Hero Highlight */}
      {nextToken && (
        <div className="bg-surface-white rounded-xl border border-primary/30 p-5 sm:p-6 flex flex-col gap-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline pb-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-3 h-3 rounded-full bg-primary animate-ping shrink-0"></span>
              <h3 className="font-title text-base sm:text-lg font-bold text-on-surface truncate">
                Live Active Queue: Token {nextToken.tokenNumber}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <StatusBadge status={nextToken.status} />
              <button
                onClick={() => navigate(`/customer/tracking?tokenId=${nextToken.id}`)}
                className="h-10 px-4 rounded-lg bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
              >
                Open Full Tracking
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <span className="block text-xs text-on-surface-muted font-body">Facility</span>
              <span className="font-title text-sm font-semibold text-on-surface">
                {nextToken.organizationName}
              </span>
            </div>
            <div>
              <span className="block text-xs text-on-surface-muted font-body">Branch</span>
              <span className="font-title text-sm font-semibold text-on-surface">
                {nextToken.branchName}
              </span>
            </div>
            <div>
              <span className="block text-xs text-on-surface-muted font-body">Service</span>
              <span className="font-title text-sm font-semibold text-on-surface">
                {nextToken.serviceName}
              </span>
            </div>
            <div>
              <span className="block text-xs text-on-surface-muted font-body">
                {nextToken.status === 'serving' ? 'Counter' : 'Queue Position'}
              </span>
              <span className="font-title text-sm font-bold text-primary">
                {nextToken.status === 'serving'
                  ? nextToken.counterName || 'Counter 1'
                  : `#${nextToken.queuePosition || 1} (~${nextToken.estimatedWaitMinutes || 0} min wait)`}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Recent Tokens Table */}
      <div className="bg-surface-white border border-outline rounded-xl p-5 sm:p-6 flex flex-col gap-4 shadow-xs min-w-0 max-w-full">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline pb-4">
          <h3 className="font-title text-lg font-bold text-on-surface">
            My Recent Tokens
          </h3>
          <Link
            to="/customer/my-tokens"
            className="font-label text-xs text-primary font-semibold hover:underline"
          >
            View All Tokens &rarr;
          </Link>
        </div>

        {tokens.length === 0 ? (
          <EmptyState
            icon="confirmation_number"
            title="No tokens booked yet"
            description="You haven't generated any queue tokens. Explore available facilities and book a token without standing in line."
            actionLabel="Book a Token"
            onAction={() => navigate('/customer/book')}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body text-body-sm">
              <thead>
                <tr className="border-b border-outline text-on-surface-muted font-label text-xs uppercase">
                  <th className="py-3 px-3">Token #</th>
                  <th className="py-3 px-3">Organization</th>
                  <th className="py-3 px-3">Service</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/60">
                {tokens.slice(0, 5).map((t) => (
                  <tr key={t.id} className="hover:bg-surface-ivory/50">
                    <td className="py-3.5 px-3 font-title font-bold text-primary">
                      {t.tokenNumber}
                    </td>
                    <td className="py-3.5 px-3 font-medium text-on-surface">
                      {t.organizationName}
                    </td>
                    <td className="py-3.5 px-3 text-on-surface-muted">
                      {t.serviceName}
                    </td>
                    <td className="py-3.5 px-3 text-on-surface-muted">
                      {formatDate(t.bookedAt)}
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <button
                        onClick={() => navigate(`/customer/tracking?tokenId=${t.id}`)}
                        className="text-xs font-label font-semibold text-primary hover:underline cursor-pointer"
                      >
                        Track
                      </button>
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
