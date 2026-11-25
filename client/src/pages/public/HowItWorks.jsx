import React from 'react';
import { Link } from 'react-router-dom';

export default function HowItWorks() {
  const steps = [
    {
      num: '01',
      title: 'Browse & Select an Organization',
      desc: 'Explore active civil ration offices, clinics, hospital OPDs, civic centers, or banking service counters right from your phone or browser.',
      icon: 'explore',
    },
    {
      num: '02',
      title: 'Pick a Branch and Service',
      desc: 'Select the specific counter service you require (e.g. Ration Quota Collection, General Consultation, Document Verification) and view estimated wait times.',
      icon: 'store',
    },
    {
      num: '03',
      title: 'Generate Your Unique Token',
      desc: 'SmartQ generates an authenticated token number (e.g. A042) registered in the live queue ledger without needing a paper slip.',
      icon: 'confirmation_number',
    },
    {
      num: '04',
      title: 'Track Live Queue Position',
      desc: 'Watch the token tracker live. You can see how many people are ahead of you and which token is currently being served at each counter.',
      icon: 'sync_alt',
    },
    {
      num: '05',
      title: 'Receive Notification & Be Served',
      desc: 'When the counter staff calls your token, you receive an instant alert indicating the exact counter number to proceed to.',
      icon: 'check_circle',
    },
  ];

  const comparison = [
    {
      feature: 'Waiting Location',
      traditional: 'Forced to stand physically in crowded lines for hours',
      smartq: 'Wait comfortably from home, car, or nearby café',
    },
    {
      feature: 'Queue Visibility',
      traditional: 'Opaque; you never know how long each person takes',
      smartq: 'Transparent live queue position and estimated time',
    },
    {
      feature: 'Token Medium',
      traditional: 'Easily lost paper slips or physical token cards',
      smartq: 'Persistent digital token on your phone/browser',
    },
    {
      feature: 'Staff Counter Flow',
      traditional: 'Chaotic verbal calling and shouting over crowds',
      smartq: 'Single-click digital calling, auto-advancing queues',
    },
  ];

  return (
    <div className="py-12 bg-surface-white">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-12 sm:gap-16">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto flex flex-col items-center gap-3">
          <span className="font-label text-label-sm uppercase text-primary font-semibold tracking-wider">
            ARCHITECTURE & WORKFLOW
          </span>
          <h1 className="font-display text-4xl font-bold text-on-surface">
            How SmartQ Transforms Queueing
          </h1>
          <p className="font-body text-body-lg text-on-surface-muted">
            A centralized, role-based platform connecting citizens, staff counters, and organization administrators in real time.
          </p>
        </div>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {steps.map((st, i) => (
            <div
              key={i}
              className="p-6 rounded-xl border border-outline bg-surface-ivory/50 flex flex-col gap-4 relative"
            >
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-lg bg-surface-lavender text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-2xl">{st.icon}</span>
                </div>
                <span className="font-display text-2xl font-bold text-primary">
                  {st.num}
                </span>
              </div>
              <h3 className="font-title text-lg font-semibold text-on-surface">
                {st.title}
              </h3>
              <p className="font-body text-body-sm text-on-surface-muted leading-relaxed">
                {st.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Comparison Section */}
        <div className="bg-surface-ivory rounded-2xl border border-outline p-5 sm:p-10 min-w-0 max-w-full">
          <div className="text-center max-w-xl mx-auto mb-8">
            <h2 className="font-headline text-2xl font-bold text-on-surface mb-2">
              Traditional Lines vs. SmartQ
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted">
              Why public services, ration platforms, and clinics switch to digital queueing.
            </p>
          </div>

          <div className="w-full overflow-x-auto min-w-0">
            <table className="w-full text-left font-body text-body-sm min-w-[500px]">
              <thead>
                <tr className="border-b border-outline text-on-surface font-label text-label-sm">
                  <th className="py-3 px-4">Feature</th>
                  <th className="py-3 px-4 text-danger">Traditional Physical Queue</th>
                  <th className="py-3 px-4 text-primary">SmartQ Platform</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/60">
                {comparison.map((row, idx) => (
                  <tr key={idx} className="hover:bg-surface-white/60">
                    <td className="py-3.5 px-4 font-semibold text-on-surface">{row.feature}</td>
                    <td className="py-3.5 px-4 text-on-surface-muted">{row.traditional}</td>
                    <td className="py-3.5 px-4 text-on-surface font-medium flex items-center gap-2">
                      <span className="material-symbols-outlined text-success text-[18px]">check_circle</span>
                      <span>{row.smartq}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="text-center flex flex-col items-center gap-4">
          <h3 className="font-headline text-2xl font-bold text-on-surface">
            Experience it yourself
          </h3>
          <p className="font-body text-body-md text-on-surface-muted max-w-md">
            Register as a customer to book tokens or register your organization to set up counters.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full sm:w-auto">
            <Link
              to="/explore"
              className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-lg bg-primary text-on-primary font-label text-label-md hover:bg-primary-hover transition-colors"
            >
              <span>Explore Services</span>
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-lg border border-outline bg-surface-white text-on-surface font-label text-label-md hover:bg-surface-ivory transition-colors"
            >
              <span>Create Account</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
