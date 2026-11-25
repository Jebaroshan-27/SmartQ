import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  BarChart2,
  Calendar,
  Download,
  Clock,
  CheckCircle2,
  XCircle,
  Users,
  Building2,
  GitBranch,
  Layers,
} from 'lucide-react';
import reportService from '../../services/report.service';
import organizationService from '../../services/organization.service';
import tokenService from '../../services/token.service';
import { formatTime, formatDate } from '../../utils/formatters';

const SuperAdminReportsAnalytics = () => {
  const [analytics, setAnalytics] = useState({
    totalOrganizations: 0,
    approvedOrganizations: 0,
    pendingOrganizations: 0,
    rejectedOrganizations: 0,
    totalBranches: 0,
    totalUsers: 0,
    customersCount: 0,
    staffCount: 0,
    totalServices: 0,
    totalTokens: 0,
    todayTokens: 0,
    completedTokens: 0,
    waitingTokens: 0,
    servingTokens: 0,
    cancelledTokens: 0,
    avgWaitMinutes: 0,
    completionRate: 0,
  });

  const [organizations, setOrganizations] = useState([]);
  const [tokens, setTokens] = useState([]);
  const [selectedOrgFilter, setSelectedOrgFilter] = useState('all');

  const loadData = () => {
    const reportData = reportService.getPlatformAnalytics();
    setAnalytics(reportData);
    setOrganizations(organizationService.getAll());
    setTokens(tokenService.getAll());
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

  const handleExportJSON = () => {
    const exportData = {
      timestamp: new Date().toISOString(),
      platformSummary: analytics,
      totalRecordedTokens: tokens.length,
      organizations: organizations.map((o) => ({
        id: o.id,
        name: o.name,
        category: o.category,
        status: o.status,
      })),
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartq-analytics-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 tracking-tight">
            Platform Reports & Analytics
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Real dynamic metrics computed directly from stored token records, queue sessions and users.
          </p>
        </div>
        <button
          onClick={handleExportJSON}
          className="inline-flex items-center justify-center gap-2 h-10 px-4 bg-white border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 shadow-sm transition cursor-pointer self-start md:self-auto shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>Export Analytics JSON</span>
        </button>
      </div>

      {/* 1. Primary Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Total Tokens Issued
            </span>
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-primary flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-gray-900 tracking-tight">
              {analytics.totalTokens}
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {analytics.todayTokens} booked today
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Completion Rate
            </span>
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-emerald-600 tracking-tight">
              {analytics.completionRate}%
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {analytics.completedTokens} tokens successfully served
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Average Wait Time
            </span>
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-primary flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-gray-900 tracking-tight">
              {analytics.avgWaitMinutes} <span className="text-lg font-normal text-gray-500">mins</span>
            </div>
            <div className="text-xs text-gray-500 mt-1">
              Computed from completed tokens
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Active Queues
            </span>
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-amber-600 tracking-tight">
              {analytics.waitingTokens + analytics.servingTokens}
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {analytics.servingTokens} currently serving · {analytics.waitingTokens} waiting
            </div>
          </div>
        </div>
      </div>

      {/* 2. Detailed Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Token Status Distribution */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h2 className="text-base font-semibold text-gray-900 mb-1">
            Token Status Breakdown
          </h2>
          <p className="text-xs text-gray-500 mb-6">
            Real count of tokens grouped by their lifecycle status
          </p>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-sm mb-1.5 font-medium">
                <span className="flex items-center gap-2 text-gray-700">
                  <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
                  Completed & Served
                </span>
                <span className="text-gray-900 font-bold">{analytics.completedTokens}</span>
              </div>
              <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                  style={{
                    width: `${analytics.totalTokens > 0 ? (analytics.completedTokens / analytics.totalTokens) * 100 : 0}%`,
                  }}
                ></div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-sm mb-1.5 font-medium">
                <span className="flex items-center gap-2 text-gray-700">
                  <span className="w-3 h-3 rounded-full bg-amber-500"></span>
                  Currently Waiting in Queue
                </span>
                <span className="text-gray-900 font-bold">{analytics.waitingTokens}</span>
              </div>
              <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full transition-all duration-500"
                  style={{
                    width: `${analytics.totalTokens > 0 ? (analytics.waitingTokens / analytics.totalTokens) * 100 : 0}%`,
                  }}
                ></div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-sm mb-1.5 font-medium">
                <span className="flex items-center gap-2 text-gray-700">
                  <span className="w-3 h-3 rounded-full bg-primary"></span>
                  Currently at Counter (Serving)
                </span>
                <span className="text-gray-900 font-bold">{analytics.servingTokens}</span>
              </div>
              <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-500"
                  style={{
                    width: `${analytics.totalTokens > 0 ? (analytics.servingTokens / analytics.totalTokens) * 100 : 0}%`,
                  }}
                ></div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-sm mb-1.5 font-medium">
                <span className="flex items-center gap-2 text-gray-700">
                  <span className="w-3 h-3 rounded-full bg-rose-500"></span>
                  Cancelled
                </span>
                <span className="text-gray-900 font-bold">{analytics.cancelledTokens}</span>
              </div>
              <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-rose-500 rounded-full transition-all duration-500"
                  style={{
                    width: `${analytics.totalTokens > 0 ? (analytics.cancelledTokens / analytics.totalTokens) * 100 : 0}%`,
                  }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Organizations Volume Table */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-gray-900 mb-1">
              Token Volume by Organization
            </h2>
            <p className="text-xs text-gray-500 mb-4">
              Real traffic distribution across registered institutions
            </p>

            {organizations.length === 0 ? (
              <div className="py-12 text-center text-sm text-gray-400">
                No organizations registered yet.
              </div>
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto">
                {organizations.map((org) => {
                  const orgTokenCount = tokens.filter(
                    (t) => String(t.organizationId) === String(org.id)
                  ).length;

                  return (
                    <div
                      key={org.id}
                      className="p-3 bg-gray-50 rounded-lg border border-gray-100 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-gray-900 truncate">{org.name}</div>
                        <div className="text-xs text-gray-400 truncate">{org.category || 'General'}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-bold text-primary">{orgTokenCount} tokens</div>
                        <div className="text-xs text-gray-500">
                          {analytics.totalTokens > 0
                            ? Math.round((orgTokenCount / analytics.totalTokens) * 100)
                            : 0}
                          % share
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminReportsAnalytics;
