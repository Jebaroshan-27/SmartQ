import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import organizationService from '../../services/organization.service';
import branchService from '../../services/branch.service';
import counterService from '../../services/counter.service';
import storage, { STORAGE_KEYS } from '../../services/storage';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';

export default function BranchManagement() {
  const { user } = useAuth();
  const [org, setOrg] = useState(null);
  const [branches, setBranches] = useState([]);
  const [counters, setCounters] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    address: '',
    city: '',
    phone: '',
    operatingHours: '9:00 AM - 5:00 PM',
  });
  const [toast, setToast] = useState('');

  const loadData = () => {
    if (!user) return;
    const currentOrg = organizationService.getByAdminId(user.id);
    setOrg(currentOrg || null);
    if (currentOrg) {
      setBranches(branchService.getByOrganization(currentOrg.id));
      setCounters(counterService.getByOrganization(currentOrg.id));
    }
  };

  useEffect(() => {
    loadData();
    const unsub = storage.subscribe(({ key }) => {
      if (
        key === STORAGE_KEYS.BRANCHES ||
        key === STORAGE_KEYS.COUNTERS ||
        key === STORAGE_KEYS.ORGANIZATIONS
      ) {
        loadData();
      }
    });
    return () => unsub();
  }, [user]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const handleCreateBranch = (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !org) return;

    branchService.create({
      organizationId: org.id,
      name: formData.name.trim(),
      code: formData.code.trim() || formData.name.slice(0, 3).toUpperCase(),
      address: formData.address.trim(),
      city: formData.city.trim(),
      phone: formData.phone.trim(),
      operatingHours: formData.operatingHours || '9:00 AM - 5:00 PM',
    });

    setFormData({
      name: '',
      code: '',
      address: '',
      city: '',
      phone: '',
      operatingHours: '9:00 AM - 5:00 PM',
    });
    setShowAddModal(false);
    showToast('Branch created successfully in LocalStorage.');
    loadData();
  };

  const handleDeleteBranch = (branchId) => {
    if (window.confirm('Delete this branch?')) {
      branchService.delete(branchId);
      showToast('Branch deleted.');
      loadData();
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-[1160px] mx-auto">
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
          <h1 className="font-headline text-2xl font-bold text-on-surface">Branch Management</h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Manage physical and regional branches under {org?.name || 'your organization'}.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 h-10 px-4 rounded bg-primary text-on-primary font-label text-sm font-semibold hover:bg-primary-hover transition-colors shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          <span>Add Branch</span>
        </button>
      </div>

      {/* Branches List */}
      {branches.length === 0 ? (
        <EmptyState
          icon="apartment"
          title="No branches created yet"
          description="Create your first branch location to configure counters and assign staff members."
          actionLabel="Create Branch"
          onAction={() => setShowAddModal(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {branches.map((b) => {
            const branchCounters = counters.filter((c) => String(c.branchId) === String(b.id));

            return (
              <div
                key={b.id}
                className="bg-surface-white border border-outline rounded-xl p-5 flex flex-col justify-between gap-4 shadow-xs hover:border-primary/40 transition-colors"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-primary uppercase">
                      CODE: {b.code || 'MAIN'}
                    </span>
                    <StatusBadge status={b.status || 'active'} />
                  </div>

                  <h3 className="font-title text-lg font-bold text-on-surface">
                    {b.name}
                  </h3>

                  <div className="flex flex-col gap-1 text-xs text-on-surface-muted pt-2 border-t border-outline/60">
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px]">location_on</span>
                      <span>{b.address || 'Address on file'}, {b.city || ''}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px]">call</span>
                      <span>{b.phone || 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px]">table_restaurant</span>
                      <span>{branchCounters.length} Counters Configured</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-outline text-xs">
                  <button
                    onClick={() => handleDeleteBranch(b.id)}
                    className="text-danger hover:underline font-label font-semibold cursor-pointer"
                  >
                    Delete Branch
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Branch Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Add New Branch">
        <form onSubmit={handleCreateBranch} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-label font-medium mb-1">Branch Name *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Downtown Main Branch"
              className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-label font-medium mb-1">Branch Code</label>
              <input
                type="text"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                placeholder="DT-01"
                className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-label font-medium mb-1">City</label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                placeholder="Metropolis"
                className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-label font-medium mb-1">Street Address</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="123 Civic Way"
              className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-label font-medium mb-1">Phone</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+1 234 567 8900"
                className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-label font-medium mb-1">Hours</label>
              <input
                type="text"
                value={formData.operatingHours}
                onChange={(e) => setFormData({ ...formData, operatingHours: e.target.value })}
                placeholder="9:00 AM - 5:00 PM"
                className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-outline">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="h-10 px-4 rounded-lg border border-outline text-xs font-semibold text-on-surface hover:bg-surface-ivory cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover cursor-pointer"
            >
              Save Branch
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
