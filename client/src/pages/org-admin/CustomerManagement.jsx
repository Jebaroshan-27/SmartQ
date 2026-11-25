import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import organizationService from '../../services/organization.service';
import tokenService from '../../services/token.service';
import storage, { STORAGE_KEYS } from '../../services/storage';
import EmptyState from '../../components/common/EmptyState';
import { formatDate } from '../../utils/formatters';

export default function CustomerManagement() {
  const { user } = useAuth();
  const [org, setOrg] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');

  const loadData = () => {
    if (!user) return;
    const currentOrg = organizationService.getByAdminId(user.id);
    setOrg(currentOrg || null);

    if (currentOrg) {
      const orgTokens = tokenService.getByOrganization(currentOrg.id);

      // Aggregate customers from actual token history
      const customerMap = {};
      orgTokens.forEach((t) => {
        if (!customerMap[t.customerId]) {
          customerMap[t.customerId] = {
            id: t.customerId,
            name: t.customerName,
            phone: t.customerPhone,
            email: t.customerEmail,
            totalTokens: 0,
            completedTokens: 0,
            lastVisit: t.bookedAt,
            lastService: t.serviceName,
          };
        }
        customerMap[t.customerId].totalTokens++;
        if (t.status === 'completed') customerMap[t.customerId].completedTokens++;
        if (new Date(t.bookedAt) > new Date(customerMap[t.customerId].lastVisit)) {
          customerMap[t.customerId].lastVisit = t.bookedAt;
          customerMap[t.customerId].lastService = t.serviceName;
        }
      });

      setCustomers(Object.values(customerMap));
    }
  };

  useEffect(() => {
    loadData();
    const unsub = storage.subscribe(({ key }) => {
      if (key === STORAGE_KEYS.TOKENS || key === STORAGE_KEYS.ORGANIZATIONS) {
        loadData();
      }
    });
    return () => unsub();
  }, [user]);

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    return (
      !q ||
      c.name?.toLowerCase().includes(q) ||
      c.phone?.includes(q) ||
      c.email?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex flex-col gap-6 max-w-[1160px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-on-surface">Customer Directory</h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Inspect real customer profiles and token booking histories at {org?.name || 'your facility'}.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-muted text-[18px]">
          search
        </span>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by customer name, phone or email..."
          className="w-full h-10 pl-9 pr-3 rounded border border-outline bg-surface-white font-body text-body-sm focus:border-primary focus:outline-none"
        />
      </div>

      {/* Customer Table */}
      <div className="bg-surface-white border border-outline rounded-xl overflow-hidden shadow-xs min-w-0 max-w-full">
        {filtered.length === 0 ? (
          <EmptyState
            icon="group"
            title="No customer records found"
            description="Customers will automatically appear in this directory as they generate queue tokens."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body text-body-sm">
              <thead className="bg-surface-ivory/60 border-b border-outline text-on-surface-muted font-label text-xs uppercase">
                <tr>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Total Tokens</th>
                  <th className="py-3 px-4">Completed</th>
                  <th className="py-3 px-4">Last Service</th>
                  <th className="py-3 px-4">Last Visit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/60">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-surface-ivory/40">
                    <td className="py-3.5 px-4 font-semibold text-on-surface flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-surface-lavender text-primary flex items-center justify-center font-bold text-xs uppercase">
                        {c.name?.slice(0, 2) || 'CU'}
                      </div>
                      <span>{c.name}</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-on-surface-muted">{c.phone || 'N/A'}</td>
                    <td className="py-3.5 px-4 text-xs text-on-surface-muted">{c.email || 'N/A'}</td>
                    <td className="py-3.5 px-4 font-bold text-primary">{c.totalTokens}</td>
                    <td className="py-3.5 px-4 font-bold text-success">{c.completedTokens}</td>
                    <td className="py-3.5 px-4 text-xs text-on-surface">{c.lastService || '—'}</td>
                    <td className="py-3.5 px-4 text-xs text-on-surface-muted">{formatDate(c.lastVisit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
