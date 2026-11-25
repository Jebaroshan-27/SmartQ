import React, { useState, useEffect } from 'react';
import {
  Settings,
  Save,
  CheckCircle2,
  AlertTriangle,
  Download,
  Upload,
  RefreshCw,
  Trash2,
  ShieldAlert,
  Server,
  Globe,
  Mail,
  Clock,
} from 'lucide-react';
import storage, { STORAGE_KEYS } from '../../services/storage';
import { useAuth } from '../../context/AuthContext';

const PlatformSettings = () => {
  const { user } = useAuth();
  const [settings, setSettings] = useState({
    platformName: 'SmartQ Platform',
    supportEmail: 'support@smartq.io',
    contactPhone: '+91 98765 43210',
    timezone: 'Asia/Kolkata (IST)',
    maintenanceMode: false,
    defaultTokenPrefix: 'TQ',
    maxTokensPerDay: 500,
    allowGuestBrowsing: true,
  });

  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    const saved = storage.get(STORAGE_KEYS.SETTINGS, null);
    if (saved) {
      setSettings((prev) => ({ ...prev, ...saved }));
    }
  }, []);

  const handleSave = (e) => {
    e.preventDefault();
    try {
      storage.set(STORAGE_KEYS.SETTINGS, settings);
      setToastMessage('Platform settings saved successfully.');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleExportAllData = () => {
    const fullBackup = {};
    Object.values(STORAGE_KEYS).forEach((key) => {
      fullBackup[key] = storage.get(key, []);
    });

    const blob = new Blob([JSON.stringify(fullBackup, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartq-full-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetData = () => {
    if (
      !window.confirm(
        'WARNING: This will clear organizations, branches, services, and tokens while preserving your active Super Admin session. Proceed?'
      )
    ) {
      return;
    }

    try {
      // Clear all except current super admin user and session
      const currentUser = storage.get(STORAGE_KEYS.SESSION, null);
      const allUsers = storage.get(STORAGE_KEYS.USERS, []);
      const superAdmins = allUsers.filter((u) => u.role === 'super_admin');

      storage.set(STORAGE_KEYS.ORGANIZATIONS, []);
      storage.set(STORAGE_KEYS.BRANCHES, []);
      storage.set(STORAGE_KEYS.SERVICES, []);
      storage.set(STORAGE_KEYS.COUNTERS, []);
      storage.set(STORAGE_KEYS.STAFF_ASSIGNMENTS, []);
      storage.set(STORAGE_KEYS.TOKENS, []);
      storage.set(STORAGE_KEYS.NOTIFICATIONS, []);
      storage.set(STORAGE_KEYS.SUPPORT_TICKETS, []);
      storage.set(STORAGE_KEYS.ACTIVITY_LOGS, []);
      storage.set(STORAGE_KEYS.USERS, superAdmins);

      setToastMessage('Platform data reset to clean initial state.');
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 tracking-tight">
          Platform Settings
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Configure ecosystem parameters, support contacts, and manage persistent storage backups.
        </p>
      </div>

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between text-emerald-800 text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>{toastMessage}</span>
          </div>
          <button
            onClick={() => setToastMessage('')}
            className="text-emerald-600 hover:text-emerald-900 font-bold"
          >
            ×
          </button>
        </div>
      )}

      {/* 1. General Platform Information */}
      <form onSubmit={handleSave} className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-6">
        <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
          <Globe className="w-4 h-4 text-primary" />
          <span>General Platform Configuration</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
              Platform Brand Name
            </label>
            <input
              type="text"
              value={settings.platformName}
              onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
              className="w-full text-sm px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
              Support Desk Email
            </label>
            <input
              type="email"
              value={settings.supportEmail}
              onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
              className="w-full text-sm px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
              Helpdesk Hotline Phone
            </label>
            <input
              type="text"
              value={settings.contactPhone}
              onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })}
              className="w-full text-sm px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
              System Timezone
            </label>
            <input
              type="text"
              value={settings.timezone}
              onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
              className="w-full text-sm px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>
        </div>

        {/* Queue Policy Settings */}
        <div className="pt-4 border-t border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">
            Token & Queue Policies
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                Default Token Prefix
              </label>
              <input
                type="text"
                value={settings.defaultTokenPrefix}
                onChange={(e) => setSettings({ ...settings, defaultTokenPrefix: e.target.value })}
                className="w-full text-sm px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent uppercase font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                Max Tokens Per Branch / Day
              </label>
              <input
                type="number"
                value={settings.maxTokensPerDay}
                onChange={(e) => setSettings({ ...settings, maxTokensPerDay: Number(e.target.value) })}
                className="w-full text-sm px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Maintenance Toggle */}
        <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-gray-900">Maintenance Mode</div>
            <div className="text-xs text-gray-500">
              When enabled, customer token booking will be temporarily restricted.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.maintenanceMode}
            onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
            className="w-5 h-5 text-primary rounded border-gray-300 focus:ring-primary shrink-0 cursor-pointer"
          />
        </div>

        <div className="pt-4 border-t border-gray-100 flex justify-end">
          <button
            type="submit"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-5 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover shadow-sm transition cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Settings</span>
          </button>
        </div>
      </form>

      {/* 2. Storage & Backup Operations */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-5">
        <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
          <Server className="w-4 h-4 text-primary" />
          <span>Data Storage & Backup Management</span>
        </h2>
        <p className="text-xs text-gray-500">
          All SmartQ application data is persistently preserved in your browser's LocalStorage. You can export a snapshot backup file or reset testing data anytime.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={handleExportAllData}
            className="inline-flex items-center justify-center gap-2 h-11 px-4 bg-white border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 shadow-sm transition cursor-pointer"
          >
            <Download className="w-4 h-4 text-primary shrink-0" />
            <span>Download Complete Platform JSON Backup</span>
          </button>

          <button
            type="button"
            onClick={handleResetData}
            className="inline-flex items-center justify-center gap-2 h-11 px-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium rounded-lg hover:bg-rose-100 transition cursor-pointer"
          >
            <Trash2 className="w-4 h-4 text-rose-600 shrink-0" />
            <span>Reset Demo Queues & Test Records</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default PlatformSettings;
