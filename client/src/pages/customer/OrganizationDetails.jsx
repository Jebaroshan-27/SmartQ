import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import organizationService from '../../services/organization.service';
import branchService from '../../services/branch.service';
import serviceManagementService from '../../services/service.service';
import storage, { STORAGE_KEYS } from '../../services/storage';

export default function OrganizationDetails() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const orgId = searchParams.get('id');

  const [org, setOrg] = useState(null);
  const [branches, setBranches] = useState([]);
  const [services, setServices] = useState([]);

  useEffect(() => {
    if (!orgId) return;
    const load = () => {
      setOrg(organizationService.getById(orgId));
      setBranches(branchService.getByOrganization(orgId));
      setServices(serviceManagementService.getByOrganization(orgId));
    };
    load();
    const unsub = storage.subscribe(({ key }) => {
      if (
        key === STORAGE_KEYS.ORGANIZATIONS ||
        key === STORAGE_KEYS.BRANCHES ||
        key === STORAGE_KEYS.SERVICES
      ) {
        load();
      }
    });
    return () => unsub();
  }, [orgId]);

  if (!org) {
    return (
      <div className="p-8 text-center bg-surface-white rounded-xl border border-outline">
        <h3 className="font-title text-lg font-bold text-on-surface">Organization Not Found</h3>
        <p className="font-body text-body-sm text-on-surface-muted mt-1 mb-4">
          The requested organization does not exist or has not been approved.
        </p>
        <button
          onClick={() => navigate('/customer/explore')}
          className="h-10 px-4 rounded bg-primary text-on-primary font-label text-sm"
        >
          Back to Services
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 max-w-[1040px] mx-auto">
      {/* Top Banner */}
      <div className="bg-surface-white border border-outline rounded-xl p-6 sm:p-8 flex flex-col gap-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="font-label text-xs uppercase px-2.5 py-0.5 rounded-full bg-surface-lavender text-primary font-semibold w-fit">
              {org.category || 'General'}
            </span>
            <h1 className="font-headline text-3xl font-bold text-on-surface">
              {org.name}
            </h1>
            <p className="font-body text-body-md text-on-surface-muted max-w-xl">
              {org.description || 'Verified organization offering organized queue services.'}
            </p>
          </div>
          <button
            onClick={() => navigate(`/customer/book?orgId=${org.id}`)}
            className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded bg-primary text-on-primary font-label text-label-md font-semibold hover:bg-primary-hover transition-colors shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            <span>Book Token</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-outline text-xs text-on-surface-muted">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">location_on</span>
            <span>{org.address ? `${org.address}, ${org.city}` : org.city || 'Address on file'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">schedule</span>
            <span>Hours: {org.operatingHours || '9:00 AM - 5:00 PM'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">call</span>
            <span>{org.phone || 'Phone on file'}</span>
          </div>
        </div>
      </div>

      {/* Available Services */}
      <div className="flex flex-col gap-4">
        <h2 className="font-headline text-xl font-bold text-on-surface">
          Services Offered ({services.length})
        </h2>

        {services.length === 0 ? (
          <div className="bg-surface-white border border-outline border-dashed rounded-xl p-8 text-center text-on-surface-muted font-body text-sm">
            No active services registered for this organization yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {services.map((svc) => (
              <div
                key={svc.id}
                className="bg-surface-white border border-outline rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 shadow-xs"
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <h4 className="font-title text-base font-semibold text-on-surface">
                    {svc.name}
                  </h4>
                  <p className="font-body text-xs text-on-surface-muted line-clamp-2 sm:line-clamp-1">
                    {svc.description || 'Standard queue service.'}
                  </p>
                  <span className="text-xs text-primary font-medium flex items-center gap-1 mt-1">
                    <span className="material-symbols-outlined text-[14px]">timer</span>
                    Est. {svc.estimatedDurationMinutes || 15} mins per turn
                  </span>
                </div>
                <button
                  onClick={() => navigate(`/customer/book?orgId=${org.id}&serviceId=${svc.id}`)}
                  className="w-full sm:w-auto h-10 px-4 rounded-lg bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-hover transition-colors shrink-0 cursor-pointer"
                >
                  Book Token
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Branches */}
      <div className="flex flex-col gap-4">
        <h2 className="font-headline text-xl font-bold text-on-surface">
          Branches ({branches.length})
        </h2>
        {branches.length === 0 ? (
          <div className="bg-surface-white border border-outline border-dashed rounded-xl p-6 text-center text-on-surface-muted font-body text-sm">
            Main office branch active.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {branches.map((b) => (
              <div key={b.id} className="bg-surface-white border border-outline rounded-xl p-4 flex flex-col gap-1">
                <span className="font-title text-sm font-semibold text-on-surface">{b.name}</span>
                <span className="text-xs text-on-surface-muted">{b.address || 'Central Address'}, {b.city || ''}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
