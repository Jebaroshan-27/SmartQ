import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import organizationService from '../../services/organization.service';
import branchService from '../../services/branch.service';
import counterService from '../../services/counter.service';
import userService from '../../services/user.service';
import storage, { STORAGE_KEYS } from '../../services/storage';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatDate } from '../../utils/formatters';

export default function StaffManagement() {
  const { user } = useAuth();
  const [org, setOrg] = useState(null);
  const [staffList, setStaffList] = useState([]);
  const [branches, setBranches] = useState([]);
  const [counters, setCounters] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    branchId: '',
    counterId: '',
  });
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const loadData = () => {
    if (!user) return;
    const currentOrg = organizationService.getByAdminId(user.id);
    setOrg(currentOrg || null);
    if (currentOrg) {
      setStaffList(userService.getStaffByOrganization(currentOrg.id));
      setBranches(branchService.getByOrganization(currentOrg.id));
      setCounters(counterService.getByOrganization(currentOrg.id));
    }
  };

  useEffect(() => {
    loadData();
    const unsub = storage.subscribe(({ key }) => {
      if (
        key === STORAGE_KEYS.USERS ||
        key === STORAGE_KEYS.STAFF_ASSIGNMENTS ||
        key === STORAGE_KEYS.COUNTERS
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

  const handleAddStaff = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name || !formData.email || !formData.password || !org) {
      setError('Please provide name, email, and password.');
      return;
    }

    try {
      await userService.createStaff({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        organizationId: org.id,
        branchId: formData.branchId || (branches[0]?.id || null),
        counterId: formData.counterId || (counters[0]?.id || null),
        adminUser: user,
      });

      setFormData({
        name: '',
        email: '',
        phone: '',
        password: '',
        branchId: '',
        counterId: '',
      });
      setShowAddModal(false);
      showToast('Staff member added successfully.');
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to add staff member.');
    }
  };

  const handleToggleStatus = (staffUser) => {
    const newStatus = staffUser.status === 'active' ? 'suspended' : 'active';
    userService.updateStatus(staffUser.id, newStatus, user);
    showToast(`Staff member status set to ${newStatus}.`);
    loadData();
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
          <h1 className="font-headline text-2xl font-bold text-on-surface">Staff Management</h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Add operators, assign staff to branches & counters, and manage access credentials.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 h-10 px-4 rounded bg-primary text-on-primary font-label text-sm font-semibold hover:bg-primary-hover transition-colors shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">person_add</span>
          <span>Add Staff Member</span>
        </button>
      </div>

      {/* Staff Table */}
      <div className="bg-surface-white border border-outline rounded-xl overflow-hidden shadow-xs min-w-0 max-w-full">
        {staffList.length === 0 ? (
          <EmptyState
            icon="group"
            title="No staff members registered"
            description="Add your first counter operator or clerk so they can log in and advance queues."
            actionLabel="Add Staff"
            onAction={() => setShowAddModal(true)}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body text-body-sm">
              <thead className="bg-surface-ivory/60 border-b border-outline text-on-surface-muted font-label text-xs uppercase">
                <tr>
                  <th className="py-3 px-4">Operator Name</th>
                  <th className="py-3 px-4">Email / Login ID</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Assigned Branch</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/60">
                {staffList.map((s) => {
                  const b = branches.find((branch) => String(branch.id) === String(s.branchId));

                  return (
                    <tr key={s.id} className="hover:bg-surface-ivory/40">
                      <td className="py-3.5 px-4 font-semibold text-on-surface flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-surface-lavender text-primary flex items-center justify-center font-bold text-xs uppercase">
                          {s.name?.slice(0, 2) || 'ST'}
                        </div>
                        <span>{s.name}</span>
                      </td>
                      <td className="py-3.5 px-4 font-body text-on-surface">{s.email}</td>
                      <td className="py-3.5 px-4 text-xs text-on-surface-muted">{s.phone || 'N/A'}</td>
                      <td className="py-3.5 px-4 text-xs text-on-surface font-medium">
                        {b ? b.name : 'Unassigned / All'}
                      </td>
                      <td className="py-3.5 px-4"><StatusBadge status={s.status} /></td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleToggleStatus(s)}
                          className={`text-xs font-label font-semibold cursor-pointer ${
                            s.status === 'active' ? 'text-danger hover:underline' : 'text-success hover:underline'
                          }`}
                        >
                          {s.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Staff Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Add Staff Member">
        <form onSubmit={handleAddStaff} className="flex flex-col gap-4">
          {error && (
            <div className="p-3 rounded border border-danger/20 bg-danger-tint text-danger text-xs font-body">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-label font-medium mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Alex Henderson"
              className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-label font-medium mb-1">Email / Login ID *</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="alex@org.local"
                className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
              />
            </div>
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
          </div>

          <div>
            <label className="block text-xs font-label font-medium mb-1">Initial Password *</label>
            <input
              type="password"
              required
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder="Min. 6 characters"
              className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-label font-medium mb-1">Branch</label>
              <select
                value={formData.branchId}
                onChange={(e) => setFormData({ ...formData, branchId: e.target.value })}
                className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
              >
                <option value="">Select Branch...</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-label font-medium mb-1">Counter</label>
              <select
                value={formData.counterId}
                onChange={(e) => setFormData({ ...formData, counterId: e.target.value })}
                className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
              >
                <option value="">Select Counter...</option>
                {counters.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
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
              Save Staff
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
