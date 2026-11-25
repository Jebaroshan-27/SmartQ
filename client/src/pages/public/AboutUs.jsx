import React from 'react';
import { Link } from 'react-router-dom';

export default function AboutUs() {
  const pillars = [
    {
      title: 'Time Valuation',
      desc: 'We believe citizens and customers should never have their valuable daytime hours consumed standing in unorganized lines.',
      icon: 'hourglass_empty',
    },
    {
      title: 'Civil Equity & Access',
      desc: 'Designed with high accessibility in mind, supporting public ration distribution, hospitals, clinics, and municipal facilities.',
      icon: 'diversity_3',
    },
    {
      title: 'Counter Staff Agility',
      desc: 'Provides counter operators and clerks with simple, unambiguous one-click workflows to call, serve, pause, and complete tokens.',
      icon: 'support_agent',
    },
    {
      title: 'Data-Driven Transparency',
      desc: 'All wait times, throughput rates, and queue movements are calculated directly from real transaction data without guesswork.',
      icon: 'analytics',
    },
  ];

  return (
    <div className="py-12 bg-surface-white">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-12 sm:gap-16">
        {/* Hero */}
        <div className="text-center max-w-2xl mx-auto flex flex-col items-center gap-3">
          <span className="font-label text-label-sm uppercase text-primary font-semibold tracking-wider">
            OUR PURPOSE
          </span>
          <h1 className="font-display text-4xl font-bold text-on-surface">
            About SmartQ Platform
          </h1>
          <p className="font-body text-body-lg text-on-surface-muted">
            Building the next generation of civil and commercial queue management where people arrive only when it is their turn.
          </p>
        </div>

        {/* Mission Card */}
        <div className="bg-surface-ivory rounded-2xl border border-outline p-8 sm:p-12 flex flex-col md:flex-row gap-8 items-center">
          <div className="flex-1 flex flex-col gap-4">
            <span className="font-label text-xs uppercase px-2.5 py-1 rounded bg-primary text-on-primary w-fit font-semibold">
              The Mission
            </span>
            <h2 className="font-headline text-3xl font-bold text-on-surface">
              Eliminating physical queues across essential services.
            </h2>
            <p className="font-body text-body-md text-on-surface-muted leading-relaxed">
              Every day, millions of people lose hours standing in line for essential services: ration distribution, healthcare consultations, civic permits, and banking. SmartQ bridges customers, staff, and administrators with an intuitive, unified digital platform.
            </p>
          </div>
          <div className="w-full md:w-80 p-6 bg-surface-white rounded-xl border border-outline flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-success"></span>
              <span className="font-label text-sm font-semibold">Zero Paper Wasted</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-primary"></span>
              <span className="font-label text-sm font-semibold">Real-Time Counter Sync</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-accent-violet"></span>
              <span className="font-label text-sm font-semibold">Persistent LocalStorage</span>
            </div>
          </div>
        </div>

        {/* 4 Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {pillars.map((p, i) => (
            <div
              key={i}
              className="p-8 rounded-xl border border-outline bg-surface-white flex gap-5 items-start hover:border-primary/40 transition-colors shadow-xs"
            >
              <div className="w-12 h-12 rounded-lg bg-surface-lavender text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-2xl">{p.icon}</span>
              </div>
              <div className="flex flex-col gap-2">
                <h3 className="font-title text-lg font-semibold text-on-surface">
                  {p.title}
                </h3>
                <p className="font-body text-body-sm text-on-surface-muted leading-relaxed">
                  {p.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Roles Supported */}
        <div className="border-t border-outline pt-12 flex flex-col gap-6">
          <h2 className="font-headline text-2xl font-bold text-center text-on-surface">
            Engineered For Every Role
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                role: 'Customers',
                desc: 'Explore services, book digital tokens, track position live, and view past history.',
              },
              {
                role: 'Staff Counters',
                desc: 'View assigned branches, call next token, pause or complete services seamlessly.',
              },
              {
                role: 'Organization Admins',
                desc: 'Manage multiple branches, add staff, configure counters, and analyze throughput.',
              },
              {
                role: 'Super Admins',
                desc: 'Approve or suspend organizations, manage platform categories, and monitor health.',
              },
            ].map((r, i) => (
              <div key={i} className="p-5 rounded-lg border border-outline bg-surface-ivory/40 flex flex-col gap-2">
                <h4 className="font-title text-base font-semibold text-primary">{r.role}</h4>
                <p className="font-body text-body-sm text-on-surface-muted">{r.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
