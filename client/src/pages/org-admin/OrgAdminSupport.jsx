import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import supportService from '../../services/support.service';
import storage, { STORAGE_KEYS } from '../../services/storage';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDate } from '../../utils/formatters';

export default function OrgAdminSupport() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (user) setTickets(supportService.getByUser(user.id));
    const unsub = storage.subscribe(({ key }) => {
      if (key === STORAGE_KEYS.SUPPORT_TICKETS && user) {
        setTickets(supportService.getByUser(user.id));
      }
    });
    return () => unsub();
  }, [user]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!subject || !message) return;

    supportService.createTicket({
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      userRole: 'org_admin',
      subject,
      category: 'Organization Inquiries',
      priority: 'high',
      message,
    });

    setSubject('');
    setMessage('');
    setSent(true);
    setTimeout(() => setSent(false), 4000);
  };

  return (
    <div className="max-w-[800px] mx-auto flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-2xl font-bold text-on-surface">Organization Support</h1>
        <p className="font-body text-body-md text-on-surface-muted">
          Contact platform administrators regarding organization approvals, policy changes, or system limits.
        </p>
      </div>

      {sent && (
        <div className="p-3.5 bg-success-tint border border-success/30 rounded-lg text-success text-xs font-body">
          Ticket submitted successfully to Platform Super Admins.
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-surface-white border border-outline rounded-xl p-6 flex flex-col gap-4 shadow-xs">
        <h3 className="font-title text-base font-bold text-on-surface">Create Support Inquiry</h3>
        <div>
          <label className="block text-xs font-label font-medium mb-1">Subject *</label>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g. Branch expansion verification"
            className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-label font-medium mb-1">Message *</label>
          <textarea
            required
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your inquiry..."
            className="w-full p-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="h-10 px-5 rounded bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-hover transition-colors w-fit cursor-pointer"
        >
          Submit Ticket
        </button>
      </form>

      <div className="bg-surface-white border border-outline rounded-xl p-6 flex flex-col gap-3 shadow-xs">
        <h3 className="font-title text-base font-bold text-on-surface">Inquiry History</h3>
        {tickets.length === 0 ? (
          <p className="text-xs text-on-surface-muted py-4">No support inquiries on record.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {tickets.map((t) => (
              <div key={t.id} className="p-3 rounded-lg border border-outline flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="font-mono text-primary font-semibold block">{t.ticketNumber}</span>
                  <span className="font-medium text-on-surface block truncate">{t.subject}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-on-surface-muted">{formatDate(t.createdAt)}</span>
                  <StatusBadge status={t.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
