import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import organizationService from '../../services/organization.service';
import serviceManagementService from '../../services/service.service';
import storage, { STORAGE_KEYS } from '../../services/storage';

export default function LandingPage() {
  const [organizations, setOrganizations] = useState([]);
  const [services, setServices] = useState([]);

  useEffect(() => {
    const loadData = () => {
      setOrganizations(organizationService.getApproved());
      setServices(serviceManagementService.getAll());
    };
    loadData();
    const unsub = storage.subscribe(({ key }) => {
      if (key === STORAGE_KEYS.ORGANIZATIONS || key === STORAGE_KEYS.SERVICES) {
        loadData();
      }
    });
    return () => unsub();
  }, []);

  return (
    <div className="flex flex-col">
      {/* HERO SECTION */}
      <section className="bg-surface-ivory py-10 md:py-20 border-b border-outline">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column */}
            <div className="lg:col-span-5 flex flex-col items-start gap-4 sm:gap-6">
              <span className="font-label text-xs sm:text-label-sm uppercase tracking-wider text-primary font-semibold">
                SMARTER QUEUES. BETTER EXPERIENCES.
              </span>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-display-lg text-on-surface font-bold leading-tight tracking-tight">
                Skip the Queue.<br className="hidden sm:inline" /> Save Your Time.
              </h1>

              <p className="font-body text-sm sm:text-base lg:text-body-lg text-on-surface-muted max-w-md leading-relaxed">
                Find services, book your digital token and track your live turn effortlessly from anywhere.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1 w-full sm:w-auto">
                <Link
                  to="/explore"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-primary text-on-primary font-label text-sm sm:text-base hover:bg-primary-hover transition-colors duration-state-change font-medium shadow-xs"
                >
                  <span>Explore Services</span>
                  <span className="material-symbols-outlined text-[18px]">explore</span>
                </Link>

                <Link
                  to="/how-it-works"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-surface-white text-on-surface border border-outline font-label text-sm sm:text-base hover:border-outline-hover hover:bg-surface-lavender transition-colors duration-state-change font-medium"
                >
                  <span>How It Works</span>
                </Link>
              </div>

              <p className="font-body text-xs sm:text-body-sm text-on-surface-muted">
                One platform. Multiple services. Zero wasted hours.
              </p>
            </div>

            {/* Right Column: Hero Queue System Graphic */}
            <div className="lg:col-span-7">
              <div className="rounded-xl border border-outline bg-surface-lavender/40 p-4 sm:p-6 shadow-sm">
                <div className="bg-surface-white rounded-lg border border-outline p-4 sm:p-6 flex flex-col gap-5 sm:gap-6">
                  {/* Digital Token Preview */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline pb-4">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded bg-primary text-on-primary flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[18px]">confirmation_number</span>
                      </div>
                      <span className="font-title text-base sm:text-title-md font-semibold text-on-surface truncate">
                        Smart Digital Token
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-tint text-success font-label text-xs font-semibold shrink-0">
                      <span className="w-2 h-2 rounded-full bg-success animate-pulse"></span>
                      <span>Live Queue Active</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 sm:gap-4 text-center py-2">
                    <div className="p-2 sm:p-3 bg-surface-ivory rounded-lg border border-outline/60">
                      <span className="block font-body text-[11px] sm:text-xs text-on-surface-muted mb-1 truncate">Your Token</span>
                      <span className="block font-title text-base sm:text-2xl font-bold text-primary">A042</span>
                    </div>
                    <div className="p-2 sm:p-3 bg-surface-lavender rounded-lg border border-outline/60">
                      <span className="block font-body text-[11px] sm:text-xs text-on-surface-muted mb-1 truncate">Now Serving</span>
                      <span className="block font-title text-base sm:text-2xl font-bold text-on-surface">A038</span>
                    </div>
                    <div className="p-2 sm:p-3 bg-surface-ivory rounded-lg border border-outline/60">
                      <span className="block font-body text-[11px] sm:text-xs text-on-surface-muted mb-1 truncate">Est. Wait</span>
                      <span className="block font-title text-base sm:text-2xl font-bold text-on-surface">~8 mins</span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div>
                    <div className="flex justify-between text-xs text-on-surface-muted mb-1.5 font-body">
                      <span>4 people ahead of you</span>
                      <span>Counter 02</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-surface-grey overflow-hidden">
                      <div className="h-full w-3/4 rounded-full bg-primary"></div>
                    </div>
                  </div>

                  {/* Supported service types */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                    {[
                      { icon: 'storefront', name: 'Ration & Civil' },
                      { icon: 'local_hospital', name: 'Clinics & Labs' },
                      { icon: 'account_balance', name: 'Banks & Escrow' },
                      { icon: 'apartment', name: 'Civic Services' },
                    ].map((item, i) => (
                      <div key={i} className="flex items-center gap-2 p-2 rounded bg-surface-ivory/60 border border-outline/40 text-xs font-medium">
                        <span className="material-symbols-outlined text-[18px] text-primary">{item.icon}</span>
                        <span className="truncate">{item.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS TEASER */}
      <section className="py-12 sm:py-16 bg-surface-white border-b border-outline">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
            <span className="font-label text-xs sm:text-label-sm uppercase text-primary font-semibold tracking-wider">
              SIMPLE 3-STEP PROCESS
            </span>
            <h2 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface mt-1.5 mb-2">
              How SmartQ Works
            </h2>
            <p className="font-body text-sm sm:text-base text-on-surface-muted">
              Say goodbye to unorganized lines, lost token paper stubs, and guessing when you will be called.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                icon: 'search',
                title: 'Discover & Choose',
                desc: 'Browse verified organizations and pick the specific service and branch nearest to you.',
              },
              {
                step: '02',
                icon: 'qr_code_2',
                title: 'Get Digital Token',
                desc: 'Instantly generate an authenticated queue token stored safely on your device.',
              },
              {
                step: '03',
                icon: 'notifications_active',
                title: 'Track & Be Called',
                desc: 'View real-time counter calls and position updates. Arrive right when your turn begins.',
              },
            ].map((card, idx) => (
              <div
                key={idx}
                className="p-6 rounded-xl border border-outline bg-surface-ivory/40 flex flex-col items-start gap-4 hover:border-primary/40 transition-colors"
              >
                <div className="flex items-center justify-between w-full">
                  <div className="w-12 h-12 rounded-lg bg-surface-lavender text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-2xl">{card.icon}</span>
                  </div>
                  <span className="font-headline text-2xl font-bold text-outline">
                    {card.step}
                  </span>
                </div>
                <h3 className="font-title text-title-md font-semibold text-on-surface">
                  {card.title}
                </h3>
                <p className="font-body text-body-sm text-on-surface-muted leading-relaxed">
                  {card.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED / REAL ORGANIZATIONS IN LOCALSTORAGE */}
      <section className="py-12 sm:py-16 bg-surface-ivory border-b border-outline">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
            <div>
              <span className="font-label text-xs sm:text-label-sm uppercase text-primary font-semibold tracking-wider">
                AVAILABLE ORGANIZATIONS
              </span>
              <h2 className="font-headline text-xl sm:text-2xl lg:text-3xl font-bold text-on-surface mt-1">
                Explore Active Providers
              </h2>
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1 font-label text-sm sm:text-label-md text-primary hover:text-primary-hover font-medium"
            >
              <span>View all services</span>
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </Link>
          </div>

          {organizations.length === 0 ? (
            <div className="bg-surface-white border border-outline border-dashed rounded-xl p-6 sm:p-10 text-center flex flex-col items-center">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-surface-lavender text-primary flex items-center justify-center mb-3">
                <span className="material-symbols-outlined text-xl sm:text-2xl">domain_disabled</span>
              </div>
              <h3 className="font-title text-base sm:text-title-md font-semibold text-on-surface mb-1">
                No Registered Organizations Yet
              </h3>
              <p className="font-body text-xs sm:text-body-sm text-on-surface-muted max-w-md mb-5">
                Are you an administrator of a hospital, clinic, ration outlet, or government service branch? Register your organization to start managing digital queues.
              </p>
              <Link
                to="/register"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-primary text-on-primary font-label text-sm hover:bg-primary-hover transition-colors font-medium"
              >
                <span className="material-symbols-outlined text-[18px]">domain_add</span>
                <span>Register Organization</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {organizations.slice(0, 3).map((org) => (
                <div
                  key={org.id}
                  className="bg-surface-white border border-outline rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-xs hover:border-primary/50 transition-colors"
                >
                  <div className="flex flex-col gap-2">
                    <span className="font-label text-[11px] sm:text-xs uppercase px-2 py-0.5 rounded bg-surface-lavender text-primary w-fit font-medium">
                      {org.category || 'General'}
                    </span>
                    <h4 className="font-title text-base sm:text-lg font-semibold text-on-surface">
                      {org.name}
                    </h4>
                    <p className="font-body text-xs sm:text-body-sm text-on-surface-muted line-clamp-2">
                      {org.description || 'Verified organization offering organized queue services.'}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-outline flex items-center justify-between text-xs text-on-surface-muted">
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px]">schedule</span>
                      {org.operatingHours || '9:00 AM - 5:00 PM'}
                    </span>
                    <Link
                      to={`/customer/explore?orgId=${org.id}`}
                      className="font-label font-semibold text-primary hover:underline"
                    >
                      View & Book &rarr;
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA BANNER */}
      <section className="py-12 sm:py-16 bg-surface-dark text-on-dark border-t border-outline">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 text-center flex flex-col items-center gap-4 sm:gap-5">
          <span className="font-label text-[11px] sm:text-xs uppercase tracking-widest text-accent-violet font-semibold">
            TRANSFORM YOUR QUEUE EXPERIENCE
          </span>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-on-dark max-w-xl text-balance leading-snug tracking-tight">
            Ready for a streamlined, organized waiting experience?
          </h2>
          <p className="font-body text-xs sm:text-sm md:text-base text-on-dark-muted max-w-md leading-relaxed">
            Join SmartQ today as a customer or register your service facility to eliminate queues.
          </p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full sm:w-auto pt-2">
            <Link
              to="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-primary text-on-primary font-label text-sm sm:text-base hover:bg-primary-hover transition-colors font-medium shadow-sm"
            >
              <span>Create Free Account</span>
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </Link>
            <Link
              to="/contact"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg border border-outline-dark text-on-dark font-label text-sm sm:text-base hover:bg-white/10 transition-colors font-medium"
            >
              <span>Contact Support</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
