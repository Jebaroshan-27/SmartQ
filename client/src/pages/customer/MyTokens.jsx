import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import tokenService from '../../services/token.service';
import storage, { STORAGE_KEYS } from '../../services/storage';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { formatDate, formatTime } from '../../utils/formatters';

export default function MyTokens() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tokens, setTokens] = useState([]);
  const [activeTab, setActiveTab] = useState('active'); // 'active' | 'past'

  const loadTokens = () => {
    if (user) {
      setTokens(tokenService.getByCustomer(user.id));
    }
  };

  useEffect(() => {
    loadTokens();
    const unsub = storage.subscribe(({ key }) => {
      if (key === STORAGE_KEYS.TOKENS) {
        loadTokens();
      }
    });
    return () => unsub();
  }, [user]);

  const activeTokens = tokens.filter(
    (t) => t.status === 'waiting' || t.status === 'serving' || t.status === 'called'
  );
  const pastTokens = tokens.filter(
    (t) =>
      t.status === 'completed' ||
      t.status === 'cancelled' ||
      t.status === 'skipped' ||
      t.status === 'no_show'
  );

  const displayedTokens = activeTab === 'active' ? activeTokens : pastTokens;

  const handleCancel = async (tokenId) => {
    if (window.confirm('Are you sure you want to cancel this token?')) {
      await tokenService.cancelToken(tokenId, user);
      loadTokens();
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-[1040px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-on-surface">My Tokens</h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Manage your generated queue tokens and follow live progress.
          </p>
        </div>
        <Link
          to="/customer/book"
          className="inline-flex items-center gap-2 h-10 px-4 rounded bg-primary text-on-primary font-label text-sm font-semibold hover:bg-primary-hover transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">add_circle</span>
          <span>Book New Token</span>
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-outline gap-6 overflow-x-auto pb-px whitespace-nowrap">
        <button
          onClick={() => setActiveTab('active')}
          className={`pb-3 font-label text-sm font-semibold transition-colors relative cursor-pointer ${
            activeTab === 'active'
              ? 'text-primary'
              : 'text-on-surface-muted hover:text-on-surface'
          }`}
        >
          Active Tokens ({activeTokens.length})
          {activeTab === 'active' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"></span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('past')}
          className={`pb-3 font-label text-sm font-semibold transition-colors relative cursor-pointer ${
            activeTab === 'past'
              ? 'text-primary'
              : 'text-on-surface-muted hover:text-on-surface'
          }`}
        >
          Completed & Past ({pastTokens.length})
          {activeTab === 'past' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"></span>
          )}
        </button>
      </div>

      {/* Cards List */}
      {displayedTokens.length === 0 ? (
        <EmptyState
          icon="confirmation_number"
          title={activeTab === 'active' ? 'No active tokens' : 'No past tokens'}
          description={
            activeTab === 'active'
              ? 'You do not have any tokens currently waiting in queue.'
              : 'Your completed or cancelled tokens will appear here.'
          }
          actionLabel={activeTab === 'active' ? 'Book a Token' : null}
          onAction={() => navigate('/customer/book')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayedTokens.map((t) => (
            <div
              key={t.id}
              className={`bg-surface-white border rounded-xl p-5 flex flex-col justify-between gap-4 shadow-xs transition-colors ${
                t.status === 'serving'
                  ? 'border-primary ring-1 ring-primary/20'
                  : 'border-outline hover:border-outline-hover'
              }`}
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="font-title text-2xl font-bold text-primary">
                    {t.tokenNumber}
                  </span>
                  <StatusBadge status={t.status} />
                </div>

                <div className="flex flex-col gap-0.5">
                  <h3 className="font-title text-base font-semibold text-on-surface">
                    {t.serviceName}
                  </h3>
                  <p className="font-body text-xs text-on-surface-muted">
                    {t.organizationName} — {t.branchName}
                  </p>
                </div>

                <div className="p-3 bg-surface-ivory rounded-lg border border-outline/60 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-on-surface-muted block">Booked</span>
                    <span className="font-semibold text-on-surface">
                      {formatDate(t.bookedAt)} at {formatTime(t.bookedAt)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-on-surface-muted block">
                      {t.status === 'serving' ? 'Counter' : 'Queue Position'}
                    </span>
                    <span className="font-bold text-primary">
                      {t.status === 'serving'
                        ? t.counterName || 'Counter 1'
                        : `#${t.queuePosition || 1} (~${t.estimatedWaitMinutes || 0}m)`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2 border-t border-outline">
                <button
                  onClick={() => navigate(`/customer/tracking?tokenId=${t.id}`)}
                  className="flex-1 h-10 rounded-lg bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-hover transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">sync_alt</span>
                  <span>Track Live Queue</span>
                </button>

                {t.status === 'waiting' && (
                  <button
                    onClick={() => handleCancel(t.id)}
                    className="h-10 px-3.5 rounded-lg border border-danger/30 text-danger hover:bg-danger-tint font-label text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
