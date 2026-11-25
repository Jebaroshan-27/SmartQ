import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import organizationService from '../../services/organization.service';

export default function OrganizationSettings() {
  const { user } = useAuth();
  const [org, setOrg] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    regNumber: '',
    description: '',
    address: '',
    city: '',
    phone: '',
    email: '',
    latitude: '',
    longitude: '',
    operatingHours: '9:00 AM - 5:00 PM',
  });
  const [detecting, setDetecting] = useState(false);
  const [toast, setToast] = useState('');

  const loadOrg = () => {
    if (!user) return;
    const currentOrg = organizationService.getByAdminId(user.id);
    if (currentOrg) {
      setOrg(currentOrg);
      setFormData({
        name: currentOrg.name || '',
        category: currentOrg.category || 'General',
        regNumber: currentOrg.regNumber || '',
        description: currentOrg.description || '',
        address: currentOrg.address || '',
        city: currentOrg.city || '',
        phone: currentOrg.phone || '',
        email: currentOrg.email || '',
        latitude: currentOrg.latitude ?? (currentOrg.location?.coordinates?.[1] ?? ''),
        longitude: currentOrg.longitude ?? (currentOrg.location?.coordinates?.[0] ?? ''),
        operatingHours: currentOrg.operatingHours || '9:00 AM - 5:00 PM',
      });
    }
  };

  useEffect(() => {
    loadOrg();
  }, [user]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported by your browser.');
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFormData((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setDetecting(false);
        showToast('Coordinates detected from current device location.');
      },
      (err) => {
        setDetecting(false);
        showToast(`Could not detect location: ${err.message}`);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!org) return;

    await organizationService.update(org.id, {
      name: formData.name.trim(),
      category: formData.category,
      regNumber: formData.regNumber.trim(),
      description: formData.description.trim(),
      address: formData.address.trim(),
      city: formData.city.trim(),
      phone: formData.phone.trim(),
      email: formData.email.trim(),
      latitude: formData.latitude !== '' ? parseFloat(formData.latitude) : null,
      longitude: formData.longitude !== '' ? parseFloat(formData.longitude) : null,
      operatingHours: formData.operatingHours.trim(),
    });

    showToast('Organization settings updated successfully.');
    loadOrg();
  };

  return (
    <div className="flex flex-col gap-6 max-w-[880px] mx-auto">
      {toast && (
        <div className="p-3.5 rounded-lg border border-success/30 bg-success-tint text-success font-body text-body-sm flex items-center justify-between shadow-xs">
          <span>{toast}</span>
          <button onClick={() => setToast('')} className="cursor-pointer">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-2xl font-bold text-on-surface">Organization Settings</h1>
        <p className="font-body text-body-md text-on-surface-muted">
          Manage your organization profile, registration parameters, and public details.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-surface-white border border-outline rounded-xl p-6 sm:p-8 flex flex-col gap-5 shadow-xs"
      >
        <h3 className="font-title text-base font-bold text-on-surface border-b border-outline pb-3">
          Organization Profile
        </h3>

        <div>
          <label className="block text-xs font-label font-medium mb-1">Facility Name *</label>
          <input
            type="text"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-label font-medium mb-1">Category</label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
            >
              <option value="Healthcare">Healthcare / Hospital</option>
              <option value="Ration / Civil Supplies">Ration / Civil Supplies</option>
              <option value="Banking & Finance">Banking & Finance</option>
              <option value="Government Services">Government Services</option>
              <option value="Education">Education</option>
              <option value="General Retail">General Retail</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-label font-medium mb-1">Registration Number</label>
            <input
              type="text"
              value={formData.regNumber}
              onChange={(e) => setFormData({ ...formData, regNumber: e.target.value })}
              className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-label font-medium mb-1">Public Description</label>
          <textarea
            rows={3}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="w-full p-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-label font-medium mb-1">Operating Hours</label>
            <input
              type="text"
              value={formData.operatingHours}
              onChange={(e) => setFormData({ ...formData, operatingHours: e.target.value })}
              placeholder="e.g. 9:00 AM - 5:00 PM"
              className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-label font-medium mb-1">Phone</label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-label font-medium mb-1">Address</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-label font-medium mb-1">City / District</label>
            <input
              type="text"
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        {/* Geographic Coordinates for Nearby Discovery */}
        <div className="p-4 rounded-xl border border-outline bg-surface-ivory/50 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="font-label text-xs font-bold text-on-surface uppercase tracking-wider block">
                Facility Geographic Coordinates
              </span>
              <span className="text-xs text-on-surface-muted block">
                Required for customer Nearby Search discovery.
              </span>
            </div>
            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={detecting}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border border-primary/40 bg-surface-white text-primary hover:bg-surface-lavender text-xs font-semibold cursor-pointer shrink-0 self-start sm:self-auto"
            >
              <span className="material-symbols-outlined text-[16px]">my_location</span>
              <span>{detecting ? 'Detecting...' : 'Detect from Device'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-label font-medium mb-1">Latitude</label>
              <input
                type="number"
                step="any"
                placeholder="e.g. 9.5100"
                value={formData.latitude}
                onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-label font-medium mb-1">Longitude</label>
              <input
                type="number"
                step="any"
                placeholder="e.g. 77.6322"
                value={formData.longitude}
                onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-outline flex justify-end">
          <button
            type="submit"
            className="w-full sm:w-auto h-11 px-6 rounded-lg bg-primary text-on-primary font-label text-xs sm:text-sm font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
          >
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
