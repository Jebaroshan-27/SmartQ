import React, { useState, useEffect } from 'react';
import {
  GitBranch,
  Building2,
  Search,
  Filter,
  MapPin,
  Clock,
  Phone,
  Eye,
  CheckCircle2,
} from 'lucide-react';
import branchService from '../../services/branch.service';
import organizationService from '../../services/organization.service';
import counterService from '../../services/counter.service';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatTime } from '../../utils/formatters';

const SuperAdminBranchManagement = () => {
  const [branches, setBranches] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [counters, setCounters] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [orgFilter, setOrgFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [selectedBranch, setSelectedBranch] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  const loadData = () => {
    setBranches(branchService.getAll());
    setOrganizations(organizationService.getAll());
    setCounters(counterService.getAll());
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

  const totalBranches = branches.length;
  const activeBranches = branches.filter((b) => b.status === 'Active' || b.status === 'active' || !b.status).length;
  const inactiveBranches = totalBranches - activeBranches;

  const filteredBranches = branches.filter((b) => {
    const matchesSearch =
      b.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.city?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesOrg = orgFilter === 'all' || String(b.organizationId) === String(orgFilter);
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && (b.status === 'Active' || b.status === 'active' || !b.status)) ||
      (statusFilter === 'inactive' && (b.status === 'Inactive' || b.status === 'inactive'));

    return matchesSearch && matchesOrg && matchesStatus;
  });

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 tracking-tight">
          Platform Branch Management
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Directory of all operational branches, facilities, and service centres across organizations.
        </p>
      </div>

      {/* 1. Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
              Total Branches
            </span>
            <span className="text-2xl font-bold text-gray-900 mt-1 block">
              {totalBranches}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-primary flex items-center justify-center">
            <GitBranch className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
              Active Branches
            </span>
            <span className="text-2xl font-bold text-emerald-600 mt-1 block">
              {activeBranches}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
              Inactive Branches
            </span>
            <span className="text-2xl font-bold text-gray-500 mt-1 block">
              {inactiveBranches}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-gray-50 text-gray-500 flex items-center justify-center border border-gray-200">
            <GitBranch className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2. Filters & Search */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80 lg:w-96">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search branches by name, city or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-9 pr-4 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <select
            value={orgFilter}
            onChange={(e) => setOrgFilter(e.target.value)}
            className="h-10 px-3 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary w-full sm:w-auto flex-1 md:flex-none"
          >
            <option value="all">All Organizations</option>
            {organizations.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 px-3 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary w-full sm:w-auto flex-1 md:flex-none"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* 3. Branch Directory Table */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden min-w-0 max-w-full">
        {filteredBranches.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={GitBranch}
              title="No Branches Found"
              message={
                branches.length === 0
                  ? 'No branches have been registered by organizations yet.'
                  : 'No branches match your current filter criteria.'
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase">
                  <th className="py-3 px-4">Branch Name</th>
                  <th className="py-3 px-4">Organization</th>
                  <th className="py-3 px-4">Location / City</th>
                  <th className="py-3 px-4">Operating Hours</th>
                  <th className="py-3 px-4">Counters</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredBranches.map((branch) => {
                  const org = organizations.find(
                    (o) => String(o.id) === String(branch.organizationId)
                  );
                  const branchCounters = counters.filter(
                    (c) => String(c.branchId) === String(branch.id)
                  );

                  return (
                    <tr key={branch.id} className="hover:bg-gray-50 transition">
                      <td className="py-3.5 px-4 font-medium text-gray-900">
                        <div>{branch.name}</div>
                        <div className="text-xs text-gray-400">{branch.code || branch.id}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-primary">
                        {org ? org.name : 'Unknown Organization'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-gray-600">
                        <div>{branch.city || 'N/A'}</div>
                        <div className="text-gray-400 truncate max-w-xs">{branch.address || ''}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-gray-600">
                        {branch.openingTime && branch.closingTime
                          ? `${formatTime(branch.openingTime)} - ${formatTime(branch.closingTime)}`
                          : 'Standard Hours'}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-gray-700">
                        {branchCounters.length} {branchCounters.length === 1 ? 'counter' : 'counters'}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={branch.status || 'Active'} />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedBranch(branch);
                            setDetailsModalOpen(true);
                          }}
                          className="h-9 px-3 rounded-lg border border-gray-200 hover:bg-gray-100 text-gray-700 text-xs inline-flex items-center gap-1.5 font-medium transition cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Details</span>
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

      {/* Details Modal */}
      {selectedBranch && (
        <Modal
          isOpen={detailsModalOpen}
          onClose={() => {
            setDetailsModalOpen(false);
            setSelectedBranch(null);
          }}
          title={selectedBranch.name}
          size="md"
        >
          <div className="space-y-4 text-sm">
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3">
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Organization</span>
                <span className="font-semibold text-gray-900">
                  {organizations.find((o) => String(o.id) === String(selectedBranch.organizationId))?.name || 'N/A'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-xs text-gray-400 uppercase font-semibold block">Branch Code</span>
                  <span className="font-medium text-gray-900">{selectedBranch.code || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-xs text-gray-400 uppercase font-semibold block">City</span>
                  <span className="font-medium text-gray-900">{selectedBranch.city || 'N/A'}</span>
                </div>
              </div>
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Full Address</span>
                <span className="text-gray-700">{selectedBranch.address || 'N/A'}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-xs text-gray-400 uppercase font-semibold block">Phone</span>
                  <span className="text-gray-700">{selectedBranch.phone || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-xs text-gray-400 uppercase font-semibold block">Status</span>
                  <StatusBadge status={selectedBranch.status || 'Active'} />
                </div>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default SuperAdminBranchManagement;
