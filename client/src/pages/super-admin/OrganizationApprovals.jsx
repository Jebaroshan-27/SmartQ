import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  Eye,
  Check,
  X,
  Building2,
  FileText,
  Mail,
  Phone,
  MapPin,
  Calendar,
} from 'lucide-react';
import organizationService from '../../services/organization.service';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatDateTime, formatDate } from '../../utils/formatters';

const OrganizationApprovals = () => {
  const { user } = useAuth();
  const [organizations, setOrganizations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('pending');

  const [selectedOrg, setSelectedOrg] = useState(null);
  const [reviewDrawerOpen, setReviewDrawerOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const loadData = () => {
    const orgs = organizationService.getAll();
    setOrganizations(orgs);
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

  const handleApprove = (orgId) => {
    try {
      organizationService.approve(orgId, user);
      setToastMessage('Organization approved successfully.');
      setReviewDrawerOpen(false);
      setSelectedOrg(null);
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleReject = () => {
    if (!selectedOrg) return;
    try {
      organizationService.reject(selectedOrg.id, rejectionReason, user);
      setToastMessage('Organization registration rejected.');
      setReviewDrawerOpen(false);
      setSelectedOrg(null);
      setIsRejecting(false);
      setRejectionReason('');
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const pendingCount = organizations.filter((o) => o.status === 'pending').length;
  const approvedCount = organizations.filter((o) => o.status === 'approved').length;
  const rejectedCount = organizations.filter((o) => o.status === 'rejected').length;

  const filteredOrgs = organizations.filter((org) => {
    const matchesSearch =
      org.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      org.registrationNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      org.email?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      categoryFilter === 'all' || org.category?.toLowerCase() === categoryFilter.toLowerCase();

    const matchesStatus =
      statusFilter === 'all' || org.status?.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const categories = Array.from(new Set(organizations.map((o) => o.category).filter(Boolean)));

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 tracking-tight">
          Organization Approvals
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Review, approve, or reject new organization registration submissions.
        </p>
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

      {/* 1. Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
              Total Submissions
            </span>
            <span className="text-2xl font-bold text-gray-900 mt-1 block">
              {organizations.length}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-primary flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
              Pending Review
            </span>
            <span className="text-2xl font-bold text-amber-600 mt-1 block">
              {pendingCount}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
              Approved
            </span>
            <span className="text-2xl font-bold text-emerald-600 mt-1 block">
              {approvedCount}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
              Rejected
            </span>
            <span className="text-2xl font-bold text-rose-600 mt-1 block">
              {rejectedCount}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
            <XCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2. Search & Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80 lg:w-96">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by organization name or reg ID..."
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
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          {categories.length > 0 && (
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 px-3 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary w-full sm:w-auto flex-1 md:flex-none"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* 3. Approvals Table */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden min-w-0 max-w-full">
        {filteredOrgs.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={ShieldCheck}
              title="No Requests Match Filter"
              message="No organization registration requests match your current filters."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase">
                  <th className="py-3 px-4">Organization Name</th>
                  <th className="py-3 px-4">Registration No.</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Official Contact</th>
                  <th className="py-3 px-4">Submitted Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredOrgs.map((org) => (
                  <tr key={org.id} className="hover:bg-gray-50 transition">
                    <td className="py-3.5 px-4 font-medium text-gray-900">
                      <div>{org.name}</div>
                      <div className="text-xs text-gray-400">{org.city || org.address || ''}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-gray-600">
                      {org.registrationNumber || 'N/A'}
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
                    <td className="py-3.5 px-4 text-xs text-gray-500">
                      {formatDateTime(org.createdAt)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={org.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => {
                            setSelectedOrg(org);
                            setReviewDrawerOpen(true);
                          }}
                          className="h-9 px-3 rounded-lg border border-gray-200 hover:bg-gray-100 text-gray-700 text-xs inline-flex items-center gap-1.5 font-medium transition cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Review</span>
                        </button>
                        {org.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleApprove(org.id)}
                              className="w-9 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs inline-flex items-center justify-center transition cursor-pointer shrink-0"
                              title="Quick Approve"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Review Drawer Modal */}
      {selectedOrg && (
        <Modal
          isOpen={reviewDrawerOpen}
          onClose={() => {
            setReviewDrawerOpen(false);
            setSelectedOrg(null);
            setIsRejecting(false);
          }}
          title={`Review Submission: ${selectedOrg.name}`}
          size="lg"
        >
          <div className="space-y-6">
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Organization Name</span>
                <span className="font-semibold text-gray-900">{selectedOrg.name}</span>
              </div>
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Registration Number</span>
                <span className="font-mono text-gray-800">{selectedOrg.registrationNumber || 'Not provided'}</span>
              </div>
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Category</span>
                <span className="font-medium text-gray-900">{selectedOrg.category || 'General'}</span>
              </div>
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Official Email</span>
                <span className="font-medium text-gray-900">{selectedOrg.email || 'N/A'}</span>
              </div>
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Phone</span>
                <span className="font-medium text-gray-900">{selectedOrg.phone || 'N/A'}</span>
              </div>
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Current Status</span>
                <StatusBadge status={selectedOrg.status} />
              </div>
              <div className="sm:col-span-2">
                <span className="text-xs text-gray-400 uppercase font-semibold block">Address / Location</span>
                <span className="font-medium text-gray-900">{selectedOrg.address || 'N/A'}</span>
              </div>
              {selectedOrg.description && (
                <div className="sm:col-span-2">
                  <span className="text-xs text-gray-400 uppercase font-semibold block">Description & Services</span>
                  <span className="text-gray-700">{selectedOrg.description}</span>
                </div>
              )}
              {selectedOrg.rejectionReason && (
                <div className="sm:col-span-2 p-3 bg-rose-50 border border-rose-200 rounded-lg">
                  <span className="text-xs text-rose-600 uppercase font-bold block">Rejection Reason</span>
                  <span className="text-xs text-rose-800">{selectedOrg.rejectionReason}</span>
                </div>
              )}
            </div>

            {isRejecting ? (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl space-y-3">
                <div className="text-sm font-semibold text-rose-800">
                  State Reason for Rejection
                </div>
                <textarea
                  rows="3"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Provide clarity to the organization administrator on what needs rectification..."
                  className="w-full text-sm p-3 border border-rose-300 rounded-lg focus:ring-rose-500 focus:border-rose-500"
                ></textarea>
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2">
                  <button
                    onClick={() => setIsRejecting(false)}
                    className="h-10 px-4 text-xs text-gray-600 hover:text-gray-900 border border-gray-200 rounded-lg font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleReject}
                    className="h-10 px-4 text-xs bg-rose-600 hover:bg-rose-700 text-white font-medium rounded-lg cursor-pointer"
                  >
                    Confirm Rejection
                  </button>
                </div>
              </div>
            ) : selectedOrg.status === 'pending' ? (
              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3 pt-4 border-t border-gray-200">
                <button
                  onClick={() => setIsRejecting(true)}
                  className="h-10 px-4 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-lg text-sm font-medium transition cursor-pointer"
                >
                  Reject Submission
                </button>
                <button
                  onClick={() => handleApprove(selectedOrg.id)}
                  className="h-10 px-5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition cursor-pointer"
                >
                  Approve Organization
                </button>
              </div>
            ) : null}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default OrganizationApprovals;
