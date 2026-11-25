import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import counterService from '../../services/counter.service';
import tokenService from '../../services/token.service';
import storage, { STORAGE_KEYS } from '../../services/storage';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';

export default function CounterManagement() {
  const { user } = useAuth();
  const [counters, setCounters] = useState([]);
  const [tokens, setTokens] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCounterName, setNewCounterName] = useState('');
  const [newCounterNumber, setNewCounterNumber] = useState('');
  const [toast, setToast] = useState('');

  const effectiveBranchId = user?.branchId || 'main_branch';
  const effectiveOrgId = user?.organizationId || 'main_org';

  const loadData = () => {
    setCounters(counterService.getByBranch(effectiveBranchId));
    setTokens(tokenService.getByBranch(effectiveBranchId));
  };

  useEffect(() => {
    loadData();
    const unsub = storage.subscribe(({ key }) => {
      if (key === STORAGE_KEYS.COUNTERS || key === STORAGE_KEYS.TOKENS) loadData();
    });
    return () => unsub();
  }, [user]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const handleStatusChange = (counterId, newStatus) => {
    counterService.update(counterId, { status: newStatus });
    showToast(`Counter status updated to ${newStatus}.`);
    loadData();
  };

  const handleAddCounter = (e) => {
    e.preventDefault();
    if (!newCounterName.trim()) return;

    counterService.create({
      organizationId: effectiveOrgId,
      branchId: effectiveBranchId,
      name: newCounterName.trim(),
      number: Number(newCounterNumber) || counters.length + 1,
    });

    setNewCounterName('');
    setNewCounterNumber('');
    setShowAddModal(false);
    showToast('Counter created successfully.');
    loadData();
  };

  return (
    <div className="flex flex-col gap-6 max-w-[1040px] mx-auto">
      {toast && (
        <div className="p-3.5 rounded-lg border border-primary/30 bg-primary-tint text-primary font-body text-body-sm flex items-center justify-between shadow-xs">
          <span>{toast}</span>
          <button onClick={() => setToast('')} className="cursor-pointer">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-on-surface">Counter Management</h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Configure service desks, toggle counter operational status, and monitor active turns.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 h-10 px-4 rounded bg-primary text-on-primary font-label text-sm font-semibold hover:bg-primary-hover transition-colors shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          <span>Add Counter</span>
        </button>
      </div>

      {/* Counters Grid */}
      {counters.length === 0 ? (
        <div className="bg-surface-white border border-outline border-dashed rounded-xl p-10 text-center flex flex-col items-center">
          <span className="material-symbols-outlined text-4xl text-on-surface-muted mb-2">
            table_restaurant
          </span>
          <h3 className="font-title text-base font-semibold text-on-surface">No counters configured</h3>
          <p className="font-body text-xs text-on-surface-muted mt-1 max-w-sm mb-4">
            Create physical or digital counters to begin dispatching tokens.
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="h-10 px-4 rounded-lg bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-hover cursor-pointer"
          >
            Create Counter 1
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {counters.map((c) => {
            const serving = tokens.find(
              (t) => t.status === 'serving' && (t.counterId === c.id || t.counterName === c.name)
            );

            return (
              <div
                key={c.id}
                className={`bg-surface-white border rounded-xl p-5 flex flex-col justify-between gap-4 shadow-xs transition-colors ${
                  c.status === 'open'
                    ? 'border-outline hover:border-primary/40'
                    : 'border-outline opacity-80'
                }`}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-title text-lg font-bold text-on-surface">
                      {c.name}
                    </span>
                    <StatusBadge status={c.status} />
                  </div>

                  <div className="p-3 bg-surface-ivory rounded-lg border border-outline/60 flex items-center justify-between">
                    <span className="text-xs text-on-surface-muted">Current Serving:</span>
                    <span className="font-title text-base font-bold text-primary">
                      {serving ? serving.tokenNumber : 'None (Idle)'}
                    </span>
                  </div>

                  {serving && (
                    <div className="text-xs text-on-surface-muted flex flex-col gap-0.5">
                      <span>Customer: {serving.customerName}</span>
                      <span>Service: {serving.serviceName}</span>
                    </div>
                  )}
                </div>

                {/* Status Toggle Buttons */}
                <div className="pt-3 border-t border-outline flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-on-surface-muted font-label">Set State:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {['open', 'paused', 'closed'].map((st) => (
                      <button
                        key={st}
                        onClick={() => handleStatusChange(c.id, st)}
                        className={`h-8 px-2.5 rounded-md text-[11px] font-label font-semibold capitalize cursor-pointer transition-colors ${
                          c.status === st
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-ivory text-on-surface border border-outline hover:bg-surface-lavender'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Counter Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Add New Counter">
        <form onSubmit={handleAddCounter} className="flex flex-col gap-4">
          <div>
            <label className="block font-label text-xs font-medium text-on-surface mb-1">
              Counter Name *
            </label>
            <input
              type="text"
              required
              value={newCounterName}
              onChange={(e) => setNewCounterName(e.target.value)}
              placeholder="e.g. Counter 01, Token Desk A"
              className="w-full h-10 px-3 rounded border border-outline bg-surface-white font-body text-body-sm focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-label text-xs font-medium text-on-surface mb-1">
              Counter Number (Optional)
            </label>
            <input
              type="number"
              value={newCounterNumber}
              onChange={(e) => setNewCounterNumber(e.target.value)}
              placeholder="1"
              className="w-full h-10 px-3 rounded border border-outline bg-surface-white font-body text-body-sm focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-outline">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="h-10 px-4 rounded-lg border border-outline font-label text-xs font-semibold text-on-surface hover:bg-surface-ivory cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-hover cursor-pointer"
            >
              Save Counter
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
