import React, { useState } from 'react';
import supportService from '../../services/support.service';
import { useAuth } from '../../context/AuthContext';

export default function ContactUs() {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    subject: '',
    category: 'General Support',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [ticketNumber, setTicketNumber] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) return;

    const ticket = supportService.createTicket({
      userId: user?.id || 'guest',
      userName: formData.name,
      userEmail: formData.email,
      userRole: user?.role || 'guest',
      subject: formData.subject || 'Support Request',
      category: formData.category,
      message: formData.message,
    });

    setTicketNumber(ticket.ticketNumber);
    setSubmitted(true);
    setFormData({ name: '', email: '', subject: '', category: 'General Support', message: '' });
  };

  return (
    <div className="py-12 bg-surface-ivory min-h-[calc(100vh-64px)]">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left: Contact Info */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <span className="font-label text-label-sm uppercase text-primary font-semibold tracking-wider">
              WE ARE HERE TO HELP
            </span>
            <h1 className="font-headline text-3xl sm:text-4xl font-bold text-on-surface">
              Contact SmartQ
            </h1>
            <p className="font-body text-body-lg text-on-surface-muted">
              Have questions about deploying SmartQ in your branch or experiencing a queue issue? Submit a ticket directly to platform support.
            </p>

            <div className="bg-surface-white rounded-xl border border-outline p-6 flex flex-col gap-5 mt-2">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-surface-lavender text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">email</span>
                </div>
                <div>
                  <h4 className="font-title text-sm font-semibold text-on-surface">Email Support</h4>
                  <p className="font-body text-xs text-on-surface-muted">support@smartq.local</p>
                  <p className="font-body text-xs text-on-surface-muted">Response within 24 business hours</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-surface-lavender text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">schedule</span>
                </div>
                <div>
                  <h4 className="font-title text-sm font-semibold text-on-surface">Operating Hours</h4>
                  <p className="font-body text-xs text-on-surface-muted">Monday – Friday: 9:00 AM – 6:00 PM</p>
                  <p className="font-body text-xs text-on-surface-muted">Emergency counter support available 24/7</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-surface-lavender text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">storage</span>
                </div>
                <div>
                  <h4 className="font-title text-sm font-semibold text-on-surface">Persistent Storage</h4>
                  <p className="font-body text-xs text-on-surface-muted">Your ticket is saved in SmartQ LocalStorage and instantly visible to Super Admins.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Contact Form */}
          <div className="lg:col-span-7 bg-surface-white border border-outline rounded-2xl p-6 sm:p-10 shadow-xs">
            {submitted ? (
              <div className="p-8 text-center flex flex-col items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-success-tint text-success flex items-center justify-center">
                  <span className="material-symbols-outlined text-3xl">check_circle</span>
                </div>
                <h3 className="font-title text-2xl font-bold text-on-surface">Ticket Created!</h3>
                <p className="font-body text-body-md text-on-surface-muted max-w-md">
                  Thank you for reaching out. Your ticket reference number is{' '}
                  <span className="font-semibold text-primary">{ticketNumber}</span>. It has been recorded in the platform support ledger.
                </p>
                <button
                  onClick={() => setSubmitted(false)}
                  className="mt-2 h-10 px-5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-primary-hover transition-colors"
                >
                  Submit Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <h2 className="font-title text-xl font-bold text-on-surface">
                  Send Us a Message
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-label text-label-md text-on-surface mb-1">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Jane Doe"
                      className="w-full h-11 px-3.5 rounded border border-outline bg-surface-white font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-label text-label-md text-on-surface mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="jane@example.com"
                      className="w-full h-11 px-3.5 rounded border border-outline bg-surface-white font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-label text-label-md text-on-surface mb-1">
                      Category
                    </label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full h-11 px-3.5 rounded border border-outline bg-surface-white font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    >
                      <option value="General Support">General Support</option>
                      <option value="Token / Queue Issue">Token / Queue Issue</option>
                      <option value="Organization Onboarding">Organization Onboarding</option>
                      <option value="Technical Bug">Technical Bug</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-label text-label-md text-on-surface mb-1">
                      Subject
                    </label>
                    <input
                      type="text"
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      placeholder="Brief topic..."
                      className="w-full h-11 px-3.5 rounded border border-outline bg-surface-white font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-label text-label-md text-on-surface mb-1">
                    Message *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Describe your inquiry or issue..."
                    className="w-full p-3.5 rounded border border-outline bg-surface-white font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full h-11 rounded bg-primary text-on-primary font-label text-label-md font-medium hover:bg-primary-hover transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">send</span>
                  <span>Submit Ticket</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
