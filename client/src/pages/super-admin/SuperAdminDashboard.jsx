import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  GitBranch,
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  Activity,
  Layers,
  ShieldCheck,
  Check,
  X,
  Eye,
} from 'lucide-react';
import reportService from '../../services/report.service';
import organizationService from '../../services/organization.service';
import branchService from '../../services/branch.service';
import userService from '../../services/user.service';
import activityService from '../../services/activity.service';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatDateTime } from '../../utils/formatters';

const SuperAdminDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalOrganizations: 0,
    approvedOrganizations: 0,
    pendingOrganizations: 0,
    rejectedOrganizations: 0,
    totalBranches: 0,
    totalUsers: 0,
    customersCount: 0,
    staffCount: 0,
    orgAdminsCount: 0,
    totalTokens: 0,
    todayTokens: 0,
  });

  const [pendingOrgs, setPendingOrgs] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedOrg, setSelectedOrg] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const loadData = () => {
    try {
      const reportData = reportService.getPlatformAnalytics();
      if (reportData) setStats(reportData);

      const allOrgs = organizationService.getAll() || [];
      const pending = allOrgs.filter((o) => o && o.status === 'pending');
      setPendingOrgs(pending);

      let logs = [];
      if (activityService && typeof activityService.getRecent === 'function') {
        logs = activityService.getRecent(8);
      } else if (activityService && typeof activityService.getAll === 'function') {
        logs = activityService.getAll().slice(0, 8);
      }
      setRecentLogs(logs || []);
    } catch (err) {
      console.error('Error loading SuperAdminDashboard data:', err);
    }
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
      setReviewModalOpen(false);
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
      setReviewModalOpen(false);
      setSelectedOrg(null);
      setIsRejecting(false);
      setRejectionReason('');
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 tracking-tight">
            Super Admin Dashboard
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Global monitoring and administrative management across the SmartQ ecosystem.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/super-admin/approvals"
            className="inline-flex items-center justify-center gap-2 h-10 px-4 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover shadow-sm transition whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Pending Approvals ({stats.pendingOrganizations})</span>
          </Link>
        </div>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between gap-3 text-emerald-800 text-sm">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{toastMessage}</span>
          </div>
          <button
            onClick={() => setToastMessage('')}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-emerald-600 hover:text-emerald-900 font-bold shrink-0 cursor-pointer"
            aria-label="Close toast"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 1. Stat Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Total Organizations
            </span>
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-primary flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-gray-900 tracking-tight">
              {stats.totalOrganizations}
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs text-emerald-600 font-medium">
              <span>{stats.approvedOrganizations} Active & Approved</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Pending Approvals
            </span>
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-amber-600 tracking-tight">
              {stats.pendingOrganizations}
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
              <span>Requires immediate review</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Platform Branches
            </span>
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-primary flex items-center justify-center">
              <GitBranch className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-gray-900 tracking-tight">
              {stats.totalBranches}
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
              <span>Active operational branches</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Total Registered Users
            </span>
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-primary flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-gray-900 tracking-tight">
              {stats.totalUsers}
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
              <span>{stats.customersCount} Customers · {stats.staffCount} Staff</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Middle Row: Pending Approvals & Status Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Pending Organizations Queue */}
        <div className="lg:col-span-8 bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden flex flex-col min-w-0 max-w-full">
          <div className="p-5 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                Pending Organization Registrations
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Organizations waiting for administrative onboarding approval
              </p>
            </div>
            <Link
              to="/super-admin/approvals"
              className="text-xs font-semibold text-primary hover:text-primary-hover flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex-1 overflow-x-auto">
            {pendingOrgs.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  icon={CheckCircle2}
                  title="No Pending Approvals"
                  message="All organization registrations have been reviewed. New onboarding requests will appear here."
                />
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase">
                    <th className="py-3 px-4">Organization</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Admin Contact</th>
                    <th className="py-3 px-4">Registered</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {pendingOrgs.slice(0, 5).map((org) => (
                    <tr key={org.id} className="hover:bg-gray-50 transition">
                      <td className="py-3.5 px-4 font-medium text-gray-900">
                        <div>{org.name}</div>
                        <div className="text-xs text-gray-400">{org.registrationNumber || 'No Reg No.'}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700">
                          {org.category || 'General'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-gray-600">
                        <div>{org.adminEmail || org.email || 'N/A'}</div>
                        <div className="text-gray-400">{org.phone || ''}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-gray-500">
                        {formatDateTime(org.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedOrg(org);
                              setReviewModalOpen(true);
                            }}
                            className="h-9 px-3 rounded-lg border border-gray-200 hover:bg-gray-100 text-gray-700 text-xs inline-flex items-center gap-1.5 font-medium transition cursor-pointer"
                            title="Review Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Review</span>
                          </button>
                          <button
                            onClick={() => handleApprove(org.id)}
                            className="w-9 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs inline-flex items-center justify-center transition cursor-pointer shrink-0"
                            title="Approve"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Platform Status Distribution Card */}
        <div className="lg:col-span-4 bg-white border border-gray-200 rounded-xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-gray-900">
              Ecosystem Overview
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Breakdown of entities across SmartQ
            </p>

            <div className="mt-5 space-y-3.5">
              <div className="flex items-center justify-between text-sm py-2 border-b border-gray-100">
                <span className="text-gray-600 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  Active Organizations
                </span>
                <span className="font-bold text-gray-900">{stats.approvedOrganizations}</span>
              </div>

              <div className="flex items-center justify-between text-sm py-2 border-b border-gray-100">
                <span className="text-gray-600 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                  Pending Organizations
                </span>
                <span className="font-bold text-amber-600">{stats.pendingOrganizations}</span>
              </div>

              <div className="flex items-center justify-between text-sm py-2 border-b border-gray-100">
                <span className="text-gray-600 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                  Rejected Organizations
                </span>
                <span className="font-bold text-rose-600">{stats.rejectedOrganizations}</span>
              </div>

              <div className="flex items-center justify-between text-sm py-2 border-b border-gray-100">
                <span className="text-gray-600 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary"></span>
                  Active Staff Members
                </span>
                <span className="font-bold text-gray-900">{stats.staffCount}</span>
              </div>

              <div className="flex items-center justify-between text-sm py-2">
                <span className="text-gray-600 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-400"></span>
                  Total Tokens Issued
                </span>
                <span className="font-bold text-gray-900">{stats.totalTokens}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-gray-100">
            <Link
              to="/super-admin/reports"
              className="w-full inline-flex items-center justify-center gap-2 h-10 px-4 bg-gray-50 hover:bg-gray-100 text-gray-700 text-xs font-semibold rounded-lg border border-gray-200 transition"
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Explore Platform Analytics</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 3. Platform Activity Log */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden min-w-0 max-w-full">
        <div className="p-5 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Activity className="w-5 h-5 text-primary shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-gray-900">
                Recent System Activity Log
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Real audit trail of platform events and administrator operations
              </p>
            </div>
          </div>
          <span className="text-xs font-medium text-gray-500 shrink-0">
            {recentLogs.length} events recorded
          </span>
        </div>

        <div className="p-4 sm:p-5">
          {recentLogs.length === 0 ? (
            <div className="py-6 text-center text-sm text-gray-400">
              No platform activity recorded yet. Events will appear here as users register and manage queues.
            </div>
          ) : (
            <div className="space-y-3">
              {recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-4 p-3 bg-gray-50 rounded-lg border border-gray-100 text-sm"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 text-primary flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      {log.userName ? log.userName.charAt(0).toUpperCase() : 'S'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-gray-900 break-words">
                        {log.details || log.action}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        By <span className="font-semibold text-gray-700">{log.userName || 'System'}</span> ({log.userRole || 'super_admin'})
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-gray-400 shrink-0 pl-11 sm:pl-0">
                    {formatDateTime(log.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Review Modal */}
      {selectedOrg && (
        <Modal
          isOpen={reviewModalOpen}
          onClose={() => {
            setReviewModalOpen(false);
            setSelectedOrg(null);
            setIsRejecting(false);
          }}
          title={`Review Organization: ${selectedOrg.name}`}
          size="lg"
        >
          <div className="space-y-5">
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Organization Name</span>
                <span className="font-medium text-gray-900">{selectedOrg.name}</span>
              </div>
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Registration Number</span>
                <span className="font-medium text-gray-900">{selectedOrg.registrationNumber || 'Not provided'}</span>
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
                <span className="text-xs text-gray-400 uppercase font-semibold block">Status</span>
                <StatusBadge status={selectedOrg.status} />
              </div>
              <div className="sm:col-span-2">
                <span className="text-xs text-gray-400 uppercase font-semibold block">Address</span>
                <span className="font-medium text-gray-900">{selectedOrg.address || 'N/A'}</span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-xs text-gray-400 uppercase font-semibold block">Description</span>
                <span className="text-gray-700">{selectedOrg.description || 'No description provided.'}</span>
              </div>
            </div>

            {isRejecting ? (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl space-y-3">
                <div className="text-sm font-semibold text-rose-800">
                  Provide Reason for Rejection
                </div>
                <textarea
                  rows="3"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="State the requirement or documentation missing..."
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
            ) : (
              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3 pt-4 border-t border-gray-200">
                <button
                  onClick={() => setIsRejecting(true)}
                  className="h-10 px-4 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-lg text-sm font-medium transition cursor-pointer"
                >
                  Reject Organization
                </button>
                <button
                  onClick={() => handleApprove(selectedOrg.id)}
                  className="h-10 px-5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition cursor-pointer"
                >
                  Approve Organization
                </button>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default SuperAdminDashboard;
