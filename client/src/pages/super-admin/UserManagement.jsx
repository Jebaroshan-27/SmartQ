import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Filter,
  UserCheck,
  ShieldAlert,
  Building2,
  Mail,
  Phone,
  Calendar,
  Eye,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import userService from '../../services/user.service';
import organizationService from '../../services/organization.service';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatDate } from '../../utils/formatters';

const UserManagement = () => {
  const { user: currentAdmin } = useAuth();
  const [users, setUsers] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [selectedUser, setSelectedUser] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const loadData = () => {
    setUsers(userService.getAll());
    setOrganizations(organizationService.getAll());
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

  const handleToggleStatus = (u) => {
    if (u.id === currentAdmin?.id) {
      alert('You cannot deactivate your own Super Admin account.');
      return;
    }
    const newStatus = u.status === 'Active' || u.status === 'active' || !u.status ? 'Inactive' : 'Active';
    try {
      userService.update(u.id, { status: newStatus });
      setToastMessage(`User status changed to ${newStatus}.`);
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.phone?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && (u.status === 'Active' || u.status === 'active' || !u.status)) ||
      (statusFilter === 'inactive' && (u.status === 'Inactive' || u.status === 'inactive'));

    return matchesSearch && matchesRole && matchesStatus;
  });

  const customersCount = users.filter((u) => u.role === 'customer').length;
  const staffCount = users.filter((u) => u.role === 'staff').length;
  const orgAdminCount = users.filter((u) => u.role === 'org_admin').length;
  const superAdminCount = users.filter((u) => u.role === 'super_admin').length;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 tracking-tight">
          User Management
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Platform-wide accounts directory for customers, counter staff, and administrative personnel.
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

      {/* 1. Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
              Total Customers
            </span>
            <span className="text-2xl font-bold text-gray-900 mt-1 block">
              {customersCount}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-primary flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
              Staff Members
            </span>
            <span className="text-2xl font-bold text-emerald-600 mt-1 block">
              {staffCount}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
              Organization Admins
            </span>
            <span className="text-2xl font-bold text-primary mt-1 block">
              {orgAdminCount}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-primary flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
              Super Admins
            </span>
            <span className="text-2xl font-bold text-gray-900 mt-1 block">
              {superAdminCount}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-gray-100 text-gray-700 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2. Filter & Search */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80 lg:w-96">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-9 pr-4 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-10 px-3 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary w-full sm:w-auto flex-1 md:flex-none"
          >
            <option value="all">All Roles</option>
            <option value="customer">Customers</option>
            <option value="staff">Staff</option>
            <option value="org_admin">Organization Admins</option>
            <option value="super_admin">Super Admins</option>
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

      {/* 3. Users Table */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden min-w-0 max-w-full">
        {filteredUsers.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Users}
              title="No Users Found"
              message={
                users.length === 0
                  ? 'No users have registered yet.'
                  : 'No users match your current filter criteria.'
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Contact Phone</th>
                  <th className="py-3 px-4">Organization / Branch</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Joined Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredUsers.map((u) => {
                  const org = organizations.find((o) => String(o.id) === String(u.organizationId));

                  return (
                    <tr key={u.id} className="hover:bg-gray-50 transition">
                      <td className="py-3.5 px-4 font-medium text-gray-900">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-100 text-primary flex items-center justify-center font-bold text-xs uppercase">
                            {u.name ? u.name.charAt(0) : 'U'}
                          </div>
                          <div>
                            <div className="font-semibold">{u.name}</div>
                            <div className="text-xs text-gray-400">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-xs uppercase font-semibold bg-gray-100 text-gray-700">
                          {u.role.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-gray-600">
                        {u.phone || 'N/A'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-gray-600">
                        {org ? org.name : u.role === 'customer' ? 'Public Citizen' : 'Global Platform'}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={u.status || 'Active'} />
                      </td>
                      <td className="py-3.5 px-4 text-xs text-gray-500">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedUser(u);
                              setDetailsModalOpen(true);
                            }}
                            className="w-9 h-9 rounded-lg border border-gray-200 hover:bg-gray-100 text-gray-700 text-xs inline-flex items-center justify-center font-medium transition cursor-pointer shrink-0"
                            title="View User Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {u.id !== currentAdmin?.id && (
                            <button
                              onClick={() => handleToggleStatus(u)}
                              className={`w-9 h-9 rounded-lg border text-xs font-medium inline-flex items-center justify-center transition cursor-pointer shrink-0 ${
                                u.status === 'Inactive' || u.status === 'inactive'
                                  ? 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                                  : 'border-rose-200 text-rose-600 hover:bg-rose-50'
                              }`}
                              title={
                                u.status === 'Inactive' || u.status === 'inactive'
                                  ? 'Activate Account'
                                  : 'Deactivate Account'
                              }
                            >
                              {u.status === 'Inactive' || u.status === 'inactive' ? (
                                <CheckCircle2 className="w-4 h-4" />
                              ) : (
                                <XCircle className="w-4 h-4" />
                              )}
                            </button>
                          )}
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

      {/* Details Modal */}
      {selectedUser && (
        <Modal
          isOpen={detailsModalOpen}
          onClose={() => {
            setDetailsModalOpen(false);
            setSelectedUser(null);
          }}
          title="User Account Details"
          size="md"
        >
          <div className="space-y-4 text-sm">
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3">
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Full Name</span>
                <span className="font-semibold text-gray-900">{selectedUser.name}</span>
              </div>
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Email</span>
                <span className="font-medium text-gray-900">{selectedUser.email}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-xs text-gray-400 uppercase font-semibold block">Role</span>
                  <span className="font-semibold text-primary uppercase text-xs">
                    {selectedUser.role.replace('_', ' ')}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-gray-400 uppercase font-semibold block">Status</span>
                  <StatusBadge status={selectedUser.status || 'Active'} />
                </div>
              </div>
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Phone</span>
                <span className="text-gray-700">{selectedUser.phone || 'N/A'}</span>
              </div>
              <div>
                <span className="text-xs text-gray-400 uppercase font-semibold block">Account Created</span>
                <span className="text-gray-700">{formatDate(selectedUser.createdAt)}</span>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default UserManagement;
