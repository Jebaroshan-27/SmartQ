import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import serviceManagementService from '../../services/service.service';
import tokenService from '../../services/token.service';
import storage, { STORAGE_KEYS } from '../../services/storage';
import StatusBadge from '../../components/common/StatusBadge';

export default function ServiceManagement() {
  const { user } = useAuth();
  const [services, setServices] = useState([]);
  const [tokens, setTokens] = useState([]);
  const [toast, setToast] = useState('');

  const effectiveOrgId = user?.organizationId || 'main_org';
  const effectiveBranchId = user?.branchId || 'main_branch';

  const loadData = () => {
    setServices(serviceManagementService.getByOrganization(effectiveOrgId));
    setTokens(tokenService.getByBranch(effectiveBranchId));
  };

  useEffect(() => {
    loadData();
    const unsub = storage.subscribe(({ key }) => {
      if (key === STORAGE_KEYS.SERVICES || key === STORAGE_KEYS.TOKENS) loadData();
    });
    return () => unsub();
  }, [user]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const handleToggleStatus = (serviceId, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
    serviceManagementService.update(serviceId, { status: newStatus });
    showToast(`Service set to ${newStatus}.`);
    loadData();
  };

  return (
    <div className="flex flex-col gap-6 max-w-[1040px] mx-auto">
      {toast && (
        <div className="p-3.5 rounded-lg border border-primary/30 bg-primary-tint text-primary font-body text-body-sm flex items-center justify-between shadow-xs">
          <span>{toast}</span>
          <button onClick={() => setToast('')} className="cursor-pointer">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-2xl font-bold text-on-surface">Service Management</h1>
        <p className="font-body text-body-md text-on-surface-muted">
          Review counter services, view active queues per service, and toggle availability.
        </p>
      </div>

      <div className="bg-surface-white border border-outline rounded-xl overflow-hidden shadow-xs">
        {services.length === 0 ? (
          <div className="p-10 text-center text-xs text-on-surface-muted">
            No services configured for this branch. Please ask your Organization Admin to configure services.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body text-body-sm">
              <thead className="bg-surface-ivory/60 border-b border-outline text-on-surface-muted font-label text-xs uppercase">
                <tr>
                  <th className="py-3 px-4">Service Name</th>
                  <th className="py-3 px-4">Prefix</th>
                  <th className="py-3 px-4">Est. Turn Duration</th>
                  <th className="py-3 px-4">Waiting in Queue</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Toggle Availability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/60">
                {services.map((svc) => {
                  const waitingCount = tokens.filter(
                    (t) => String(t.serviceId) === String(svc.id) && t.status === 'waiting'
                  ).length;

                  return (
                    <tr key={svc.id} className="hover:bg-surface-ivory/40">
                      <td className="py-3.5 px-4 font-semibold text-on-surface">
                        {svc.name}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-primary">
                        {svc.prefixLetter || svc.name.charAt(0)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-on-surface-muted">
                        ~{svc.estimatedDurationMinutes || 15} mins
                      </td>
                      <td className="py-3.5 px-4 font-bold text-primary">
                        {waitingCount}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={svc.status || 'active'} />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleToggleStatus(svc.id, svc.status || 'active')}
                          className={`h-9 px-3.5 rounded-lg text-xs font-label font-semibold cursor-pointer transition-colors ${
                            svc.status === 'active'
                              ? 'border border-danger/30 text-danger hover:bg-danger-tint'
                              : 'bg-success text-white hover:bg-success/90'
                          }`}
                        >
                          {svc.status === 'active' ? 'Disable' : 'Enable'}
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
    </div>
  );
}
