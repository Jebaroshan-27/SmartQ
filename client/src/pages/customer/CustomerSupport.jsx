import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import supportService from '../../services/support.service';
import storage, { STORAGE_KEYS } from '../../services/storage';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { formatDate, formatTime } from '../../utils/formatters';

export default function CustomerSupport() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState({
    subject: '',
    category: 'General Support',
    priority: 'medium',
    message: '',
  });
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [replyMessage, setReplyMessage] = useState('');

  const loadTickets = () => {
    if (user) {
      setTickets(supportService.getByUser(user.id));
    }
  };

  useEffect(() => {
    loadTickets();
    const unsub = storage.subscribe(({ key }) => {
      if (key === STORAGE_KEYS.SUPPORT_TICKETS) loadTickets();
    });
    return () => unsub();
  }, [user]);

  const handleCreate = (e) => {
    e.preventDefault();
    if (!formData.subject || !formData.message) return;

    supportService.createTicket({
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
      subject: formData.subject,
      category: formData.category,
      priority: formData.priority,
      message: formData.message,
    });

    setFormData({ subject: '', category: 'General Support', priority: 'medium', message: '' });
    setShowCreateModal(false);
    loadTickets();
  };

  const handleSendReply = (e) => {
    e.preventDefault();
    if (!replyMessage.trim() || !selectedTicket) return;

    supportService.addReply(selectedTicket.id, {
      senderId: user.id,
      senderName: user.name,
      senderRole: user.role,
      message: replyMessage,
    });

    setReplyMessage('');
    setSelectedTicket(supportService.getById(selectedTicket.id));
    loadTickets();
  };

  return (
    <div className="flex flex-col gap-6 max-w-[1040px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-on-surface">Help & Support</h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Submit inquiries, report queue anomalies, or follow up on support tickets.
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 h-10 px-4 rounded bg-primary text-on-primary font-label text-sm font-semibold hover:bg-primary-hover transition-colors shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">add_circle</span>
          <span>New Support Ticket</span>
        </button>
      </div>

      {/* Ticket List or Thread */}
      {selectedTicket ? (
        <div className="bg-surface-white border border-outline rounded-xl p-6 flex flex-col gap-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-outline pb-4">
            <button
              onClick={() => setSelectedTicket(null)}
              className="text-xs font-label font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              Back to Tickets
            </button>
            <StatusBadge status={selectedTicket.status} />
          </div>

          <div>
            <span className="text-xs font-mono text-on-surface-muted">{selectedTicket.ticketNumber}</span>
            <h2 className="font-title text-xl font-bold text-on-surface mt-1">{selectedTicket.subject}</h2>
            <span className="text-xs text-on-surface-muted">Category: {selectedTicket.category}</span>
          </div>

          <div className="p-4 bg-surface-ivory rounded-lg border border-outline/60 text-sm font-body text-on-surface leading-relaxed">
            {selectedTicket.message}
          </div>

          {/* Conversation Thread */}
          <div className="flex flex-col gap-3 pt-3 border-t border-outline">
            <h4 className="font-title text-xs font-semibold uppercase text-on-surface-muted">
              Replies & Resolution Notes ({selectedTicket.replies?.length || 0})
            </h4>

            {(!selectedTicket.replies || selectedTicket.replies.length === 0) ? (
              <p className="text-xs text-on-surface-muted py-2">No replies yet. Platform support will respond shortly.</p>
            ) : (
              selectedTicket.replies.map((r) => (
                <div
                  key={r.id}
                  className={`p-3 rounded-lg border text-xs flex flex-col gap-1 ${
                    r.senderRole === 'super_admin'
                      ? 'bg-surface-lavender border-primary/20 text-on-surface'
                      : 'bg-surface-ivory border-outline text-on-surface'
                  }`}
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span>{r.senderName} ({r.senderRole})</span>
                    <span className="text-[10px] text-on-surface-muted">{formatDate(r.createdAt)} {formatTime(r.createdAt)}</span>
                  </div>
                  <p className="font-body text-xs">{r.message}</p>
                </div>
              ))
            )}
          </div>

          {/* Add Reply */}
          <form onSubmit={handleSendReply} className="flex flex-col sm:flex-row gap-2 pt-3 border-t border-outline">
            <input
              type="text"
              required
              value={replyMessage}
              onChange={(e) => setReplyMessage(e.target.value)}
              placeholder="Type your message reply..."
              className="flex-1 h-10 px-3.5 rounded-lg border border-outline bg-surface-white font-body text-body-sm focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              className="h-10 px-4 rounded-lg bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-hover transition-colors cursor-pointer shrink-0"
            >
              Send Reply
            </button>
          </form>
        </div>
      ) : (
        <div className="bg-surface-white border border-outline rounded-xl overflow-hidden shadow-xs min-w-0 max-w-full">
          {tickets.length === 0 ? (
            <EmptyState
              icon="help"
              title="No support tickets opened"
              description="Have an inquiry or issue? Create a support ticket to get help from platform administrators."
              actionLabel="Create Ticket"
              onAction={() => setShowCreateModal(true)}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-body text-body-sm">
                <thead className="bg-surface-ivory/60 border-b border-outline text-on-surface-muted font-label text-xs uppercase">
                  <tr>
                    <th className="py-3 px-4">Ticket #</th>
                    <th className="py-3 px-4">Subject</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline/60">
                  {tickets.map((t) => (
                    <tr key={t.id} className="hover:bg-surface-ivory/40">
                      <td className="py-3.5 px-4 font-mono font-semibold text-primary">{t.ticketNumber}</td>
                      <td className="py-3.5 px-4 font-medium text-on-surface">{t.subject}</td>
                      <td className="py-3.5 px-4 text-xs text-on-surface-muted">{t.category}</td>
                      <td className="py-3.5 px-4 text-xs capitalize">{t.priority}</td>
                      <td className="py-3.5 px-4"><StatusBadge status={t.status} /></td>
                      <td className="py-3.5 px-4 text-xs text-on-surface-muted">{formatDate(t.createdAt)}</td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => setSelectedTicket(t)}
                          className="text-xs font-label font-semibold text-primary hover:underline cursor-pointer"
                        >
                          View Thread
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-surface-dark/40 backdrop-blur-xs overflow-y-auto">
          <div className="bg-surface-white border border-outline rounded-xl p-5 sm:p-6 max-w-lg w-full shadow-xl max-h-[90vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-outline mb-4">
              <h3 className="font-title text-lg font-bold text-on-surface">New Support Ticket</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="w-9 h-9 rounded-lg border border-outline flex items-center justify-center text-on-surface-muted hover:text-on-surface hover:bg-surface-ivory cursor-pointer"
                aria-label="Close modal"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              <div>
                <label className="block font-label text-xs font-medium text-on-surface mb-1">Subject *</label>
                <input
                  type="text"
                  required
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  placeholder="e.g. Question regarding Ration Token position"
                  className="w-full h-10 px-3 rounded border border-outline bg-surface-white font-body text-body-sm focus:border-primary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-label text-xs font-medium text-on-surface mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full h-10 px-3 rounded border border-outline bg-surface-white font-body text-body-sm focus:border-primary focus:outline-none"
                  >
                    <option value="General Support">General Support</option>
                    <option value="Token / Queue Issue">Token / Queue Issue</option>
                    <option value="Booking Correction">Booking Correction</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block font-label text-xs font-medium text-on-surface mb-1">Priority</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="w-full h-10 px-3 rounded border border-outline bg-surface-white font-body text-body-sm focus:border-primary focus:outline-none"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-label text-xs font-medium text-on-surface mb-1">Description *</label>
                <textarea
                  required
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Detail your question or experience..."
                  className="w-full p-3 rounded border border-outline bg-surface-white font-body text-body-sm focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-outline">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="h-10 px-4 rounded border border-outline text-on-surface text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                >
                  Submit Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
