import React, { useState, useEffect } from 'react';
import {
  Building2,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  PauseCircle,
  PlayCircle,
  Eye,
  GitBranch,
  Mail,
  Phone,
  MapPin,
  Calendar,
} from 'lucide-react';
import organizationService from '../../services/organization.service';
import branchService from '../../services/branch.service';
import serviceService from '../../services/service.service';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatDate } from '../../utils/formatters';

const OrganizationManagement = () => {
  const { user } = useAuth();
  const [organizations, setOrganizations] = useState([]);
  const [branches, setBranches] = useState([]);
  const [services, setServices] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Modals
  const [selectedOrg, setSelectedOrg] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const loadData = () => {
    const orgs = organizationService.getAll();
    setOrganizations(orgs);
    setBranches(branchService.getAll());
    setServices(serviceService.getAll());
  };

  useEffect(() => {
    loadData();

    const handleStorageChange = () => {
      loadData();
    };

    window.addEventListener('smartq_storage_change', handleStorageChange);
    return () => {
      window.removeEventListener('smartq_storage_change', handleStorageChange);
    };
  }, []);

  const handleSuspend = (orgId) => {
    if (!window.confirm('Are you sure you want to suspend this organization? Its queues will be temporarily deactivated.')) {
      return;
    }
    try {
      organizationService.suspend(orgId, user);
      setToastMessage('Organization suspended.');
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleActivate = (orgId) => {
    try {
      organizationService.activate(orgId, user);
      setToastMessage('Organization activated successfully.');
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Filtered list
  const filteredOrgs = organizations.filter((org) => {
    const matchesSearch =
      org.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      org.registrationNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      org.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      org.category?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' || org.status?.toLowerCase() === statusFilter.toLowerCase();

    const matchesCategory =
      categoryFilter === 'all' || org.category?.toLowerCase() === categoryFilter.toLowerCase();

    return matchesSearch && matchesStatus && matchesCategory;
  });

  const categories = Array.from(new Set(organizations.map((o) => o.category).filter(Boolean)));

  const orgBranches = selectedOrg
    ? branches.filter((b) => String(b.organizationId) === String(selectedOrg.id))
    : [];

  const orgServices = selectedOrg
    ? services.filter((s) => String(s.organizationId) === String(selectedOrg.id))
    : [];

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 tracking-tight">
            Organizations Directory
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Oversee all registered healthcare institutions, banks, government bodies and corporate entities.
          </p>
        </div>
      </div>

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between text-emerald-800 text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>{toastMessage}</span>
          </div>
          <button
            onClick={() => setToastMessage('')}
            className="text-emerald-600 hover:text-emerald-900 font-bold"
          >
            ×
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
            Total Registered
          </span>
          <span className="text-2xl font-bold text-gray-900 mt-2 block">
            {organizations.length}
          </span>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
            Approved & Active
          </span>
          <span className="text-2xl font-bold text-emerald-600 mt-2 block">
            {organizations.filter((o) => o.status === 'approved' || o.status === 'active').length}
          </span>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
            Pending Approval
          </span>
          <span className="text-2xl font-bold text-amber-600 mt-2 block">
            {organizations.filter((o) => o.status === 'pending').length}
          </span>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
            Suspended
          </span>
          <span className="text-2xl font-bold text-rose-600 mt-2 block">
            {organizations.filter((o) => o.status === 'suspended').length}
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80 lg:w-96">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, reg ID, email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-9 pr-4 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 px-3 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary w-full sm:w-auto flex-1 md:flex-none"
          >
            <option value="all">All Statuses</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
            <option value="suspended">Suspended</option>
            <option value="rejected">Rejected</option>
          </select>

          {categories.length > 0 && (
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 px-3 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary w-full sm:w-auto flex-1 md:flex-none"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Organizations Table */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden min-w-0 max-w-full">
        {filteredOrgs.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Building2}
              title="No Organizations Found"
              message={
                organizations.length === 0
                  ? 'No organizations have registered yet.'
                  : 'No organizations match your current search and filter criteria.'
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase">
                  <th className="py-3 px-4">Organization Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Branches</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Registered Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredOrgs.map((org) => {
                  const branchCount = branches.filter(
                    (b) => String(b.organizationId) === String(org.id)
                  ).length;

                  return (
                    <tr key={org.id} className="hover:bg-gray-50 transition">
                      <td className="py-3.5 px-4 font-medium text-gray-900">
                        <div>{org.name}</div>
                        <div className="text-xs text-gray-400">
                          {org.registrationNumber || 'ID: ' + org.id}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700 font-medium">
                          {org.category || 'General'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-gray-600">
                        <div>{org.email || 'N/A'}</div>
                        <div className="text-gray-400">{org.phone || ''}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-gray-700">
                        {branchCount} {branchCount === 1 ? 'branch' : 'branches'}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={org.status} />
                      </td>
                      <td className="py-3.5 px-4 text-xs text-gray-500">
                        {formatDate(org.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedOrg(org);
                              setDetailsModalOpen(true);
                            }}
                            className="h-9 px-3 rounded-lg border border-gray-200 hover:bg-gray-100 text-gray-700 text-xs inline-flex items-center gap-1.5 font-medium transition cursor-pointer whitespace-nowrap"
                            title="View Full Profile"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Details</span>
                          </button>

                          {org.status === 'approved' || org.status === 'active' ? (
                            <button
                              onClick={() => handleSuspend(org.id)}
                              className="h-9 px-3 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs inline-flex items-center gap-1.5 font-medium transition cursor-pointer whitespace-nowrap"
                              title="Suspend Operations"
                            >
                              <PauseCircle className="w-3.5 h-3.5" />
                              <span>Suspend</span>
                            </button>
                          ) : org.status === 'suspended' ? (
                            <button
                              onClick={() => handleActivate(org.id)}
                              className="h-9 px-3 rounded-lg border border-emerald-200 hover:bg-emerald-50 text-emerald-600 text-xs inline-flex items-center gap-1.5 font-medium transition cursor-pointer whitespace-nowrap"
                              title="Reactivate"
                            >
                              <PlayCircle className="w-3.5 h-3.5" />
                              <span>Activate</span>
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Organization Details Modal */}
      {selectedOrg && (
        <Modal
          isOpen={detailsModalOpen}
          onClose={() => {
            setDetailsModalOpen(false);
            setSelectedOrg(null);
          }}
          title={selectedOrg.name}
          size="lg"
        >
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl border border-gray-200 text-sm">
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Category</span>
                <span className="font-medium text-gray-900">{selectedOrg.category || 'General'}</span>
              </div>
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Registration Number</span>
                <span className="font-medium text-gray-900">{selectedOrg.registrationNumber || 'Not provided'}</span>
              </div>
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Email</span>
                <span className="font-medium text-gray-900">{selectedOrg.email || 'N/A'}</span>
              </div>
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Phone</span>
                <span className="font-medium text-gray-900">{selectedOrg.phone || 'N/A'}</span>
              </div>
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Status</span>
                <StatusBadge status={selectedOrg.status} />
              </div>
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Joined Date</span>
                <span className="font-medium text-gray-900">{formatDate(selectedOrg.createdAt)}</span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-xs text-gray-400 uppercase font-semibold block">Official Address</span>
                <span className="font-medium text-gray-900">{selectedOrg.address || 'N/A'}</span>
              </div>
              {selectedOrg.description && (
                <div className="sm:col-span-2">
                  <span className="text-xs text-gray-400 uppercase font-semibold block">Description</span>
                  <span className="text-gray-700">{selectedOrg.description}</span>
                </div>
              )}
            </div>

            {/* Operational Branches */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-1.5">
                <GitBranch className="w-4 h-4 text-primary" />
                <span>Configured Branches ({orgBranches.length})</span>
              </h3>
              {orgBranches.length === 0 ? (
                <p className="text-xs text-gray-500 italic bg-gray-50 p-3 rounded-lg border border-gray-100">
                  No branches configured yet by this organization admin.
                </p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {orgBranches.map((b) => (
                    <div
                      key={b.id}
                      className="p-3 bg-white border border-gray-200 rounded-lg flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-gray-900">{b.name}</div>
                        <div className="text-gray-500">{b.city || b.address || 'No location'}</div>
                      </div>
                      <StatusBadge status={b.status || 'Active'} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default OrganizationManagement;
