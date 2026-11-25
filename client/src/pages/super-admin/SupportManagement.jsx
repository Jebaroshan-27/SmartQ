import React, { useState, useEffect } from 'react';
import {
  LifeBuoy,
  MessageSquare,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  Eye,
  Send,
  User,
  Tag,
} from 'lucide-react';
import supportService from '../../services/support.service';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatDateTime } from '../../utils/formatters';

const SupportManagement = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  const loadData = () => {
    setTickets(supportService.getAll());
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

  const handleSendReply = (e) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedTicket) return;

    try {
      const updated = supportService.addReply(selectedTicket.id, {
        authorId: user.id,
        authorName: user.name || 'Super Admin',
        role: 'super_admin',
        message: replyText.trim(),
        createdAt: new Date().toISOString(),
      });
      setSelectedTicket(updated);
      setReplyText('');
      setToastMessage('Reply submitted to support ticket.');
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUpdateStatus = (status) => {
    if (!selectedTicket) return;
    try {
      const updated = supportService.updateStatus(selectedTicket.id, status);
      setSelectedTicket(updated);
      setToastMessage(`Ticket marked as ${status}.`);
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const totalTickets = tickets.length;
  const openTickets = tickets.filter((t) => t.status?.toLowerCase() === 'open').length;
  const inProgressTickets = tickets.filter((t) => t.status?.toLowerCase() === 'in progress').length;
  const resolvedTickets = tickets.filter((t) => t.status?.toLowerCase() === 'resolved').length;

  const filteredTickets = tickets.filter((t) => {
    const matchesSearch =
      t.subject?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.userName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.id?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' || t.status?.toLowerCase() === statusFilter.toLowerCase();
    const matchesPriority =
      priorityFilter === 'all' || t.priority?.toLowerCase() === priorityFilter.toLowerCase();

    return matchesSearch && matchesStatus && matchesPriority;
  });

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 tracking-tight">
          Support Desk Management
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Respond to user inquiries, technical reports, and organization assistance tickets.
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
              Total Inquiries
            </span>
            <span className="text-2xl font-bold text-gray-900 mt-1 block">
              {totalTickets}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-primary flex items-center justify-center">
            <LifeBuoy className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
              Open Tickets
            </span>
            <span className="text-2xl font-bold text-amber-600 mt-1 block">
              {openTickets}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
              In Progress
            </span>
            <span className="text-2xl font-bold text-primary mt-1 block">
              {inProgressTickets}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-primary flex items-center justify-center">
            <MessageSquare className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
              Resolved Tickets
            </span>
            <span className="text-2xl font-bold text-emerald-600 mt-1 block">
              {resolvedTickets}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2. Filter & Search */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80 lg:w-96">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search tickets by subject, user or ID..."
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
            <option value="open">Open</option>
            <option value="in progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-10 px-3 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary w-full sm:w-auto flex-1 md:flex-none"
          >
            <option value="all">All Priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {/* 3. Tickets Table */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden min-w-0 max-w-full">
        {filteredTickets.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={LifeBuoy}
              title="No Support Tickets"
              message={
                tickets.length === 0
                  ? 'No support inquiries have been opened yet.'
                  : 'No tickets match your filter criteria.'
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase">
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredTickets.map((t) => (
                  <tr key={t.id} className="hover:bg-gray-50 transition">
                    <td className="py-3.5 px-4 font-medium text-gray-900">
                      <div>{t.subject}</div>
                      <div className="text-xs text-gray-400 font-mono">ID: {t.id}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-600">
                      <div className="font-semibold text-gray-900">{t.userName || 'Anonymous'}</div>
                      <div className="text-gray-400">{t.userRole || 'User'}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700">
                        {t.category || 'General'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-semibold uppercase ${
                          t.priority?.toLowerCase() === 'high'
                            ? 'bg-rose-100 text-rose-700'
                            : t.priority?.toLowerCase() === 'medium'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {t.priority || 'Normal'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={t.status || 'Open'} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-500">
                      {formatDateTime(t.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedTicket(t);
                          setIsModalOpen(true);
                        }}
                        className="h-9 px-3 rounded-lg border border-gray-200 hover:bg-gray-100 text-gray-700 text-xs inline-flex items-center gap-1.5 font-medium transition cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect & Reply</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Ticket Reply Modal */}
      {selectedTicket && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedTicket(null);
          }}
          title={selectedTicket.subject}
          size="lg"
        >
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-gray-50 border border-gray-200 rounded-lg text-xs">
              <div>
                <span className="text-gray-400 block">Submitted By</span>
                <span className="font-semibold text-gray-900">
                  {selectedTicket.userName || 'User'} ({selectedTicket.userRole || 'customer'})
                </span>
              </div>
              <div>
                <span className="text-gray-400 block">Priority</span>
                <span className="font-semibold text-gray-900 uppercase">
                  {selectedTicket.priority || 'Normal'}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block">Status</span>
                <StatusBadge status={selectedTicket.status || 'Open'} />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleUpdateStatus('In Progress')}
                  className="h-9 px-3 rounded-lg bg-indigo-50 text-primary border border-indigo-200 font-medium hover:bg-indigo-100 transition cursor-pointer"
                >
                  Mark In Progress
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateStatus('Resolved')}
                  className="h-9 px-3 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium hover:bg-emerald-100 transition cursor-pointer"
                >
                  Mark Resolved
                </button>
              </div>
            </div>

            {/* Conversation Thread */}
            <div className="space-y-3 max-h-72 overflow-y-auto p-1">
              <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 text-sm">
                <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
                  <span className="font-semibold text-gray-700">Initial Issue Description</span>
                  <span>{formatDateTime(selectedTicket.createdAt)}</span>
                </div>
                <p className="text-gray-800 whitespace-pre-wrap">{selectedTicket.message}</p>
              </div>

              {selectedTicket.replies?.map((r, i) => (
                <div
                  key={i}
                  className={`p-3.5 rounded-xl border text-sm ${
                    r.role === 'super_admin'
                      ? 'bg-indigo-50/60 border-indigo-200 ml-4'
                      : 'bg-white border-gray-200 mr-4'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                    <span className="font-bold text-gray-900">
                      {r.authorName} {r.role === 'super_admin' && '(Super Admin)'}
                    </span>
                    <span>{formatDateTime(r.createdAt)}</span>
                  </div>
                  <p className="text-gray-800 whitespace-pre-wrap">{r.message}</p>
                </div>
              ))}
            </div>

            {/* Reply Input Form */}
            <form onSubmit={handleSendReply} className="space-y-3 pt-3 border-t border-gray-200">
              <label className="block text-xs font-semibold text-gray-700 uppercase">
                Add Official Admin Response
              </label>
              <textarea
                rows="3"
                required
                placeholder="Type your resolution instructions or response..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="w-full text-sm p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              ></textarea>
              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="h-10 px-4 text-sm text-gray-600 hover:text-gray-900 border border-gray-200 rounded-lg font-medium cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 h-10 px-4 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover shadow-sm transition cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Send Response</span>
                </button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default SupportManagement;
