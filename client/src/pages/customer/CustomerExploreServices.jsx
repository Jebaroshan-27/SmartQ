import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import organizationService from '../../services/organization.service';
import branchService from '../../services/branch.service';
import serviceManagementService from '../../services/service.service';
import storage, { STORAGE_KEYS } from '../../services/storage';

export default function CustomerExploreServices() {
  const navigate = useNavigate();

  // Directory state
  const [organizations, setOrganizations] = useState([]);
  const [branches, setBranches] = useState([]);
  const [services, setServices] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Discovery Mode: 'all' | 'nearby'
  const [discoveryMode, setDiscoveryMode] = useState('all');

  // Nearby Discovery state
  const [searchRadius, setSearchRadius] = useState(10000); // Default 10 KM
  const [coords, setCoords] = useState(null); // { lat, lng }
  const [locationStatus, setLocationStatus] = useState('idle'); // 'idle' | 'requesting' | 'granted' | 'denied' | 'unavailable' | 'timeout'
  const [locationError, setLocationError] = useState('');
  const [loading, setLoading] = useState(false);
  const [nearbyResults, setNearbyResults] = useState([]);

  // Load baseline services and branches
  useEffect(() => {
    const loadStatic = () => {
      setBranches(branchService.getAll());
      setServices(serviceManagementService.getAll());
    };
    loadStatic();

    const unsub = storage.subscribe(({ key }) => {
      if (key === STORAGE_KEYS.BRANCHES || key === STORAGE_KEYS.SERVICES) {
        loadStatic();
      }
    });
    return () => unsub();
  }, []);

  // Load All Organizations
  const loadAllOrganizations = useCallback(async () => {
    setLoading(true);
    try {
      const orgs = await organizationService.fetchApproved();
      setOrganizations(orgs);
    } catch {
      setOrganizations(organizationService.getApproved());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllOrganizations();
  }, [loadAllOrganizations]);

  // Request browser location and fetch nearby organizations
  const fetchNearby = useCallback(async (latitude, longitude, radiusMeters, cat, searchTerm) => {
    setLoading(true);
    try {
      const result = await organizationService.getNearby({
        lat: latitude,
        lng: longitude,
        radius: radiusMeters,
        category: cat !== 'All' ? cat : '',
        search: searchTerm ? searchTerm.trim() : '',
      });
      setNearbyResults(result.organizations || []);
    } catch (err) {
      console.error('[CustomerExploreServices] Error fetching nearby organizations:', err);
      setNearbyResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleRequestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationStatus('unavailable');
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }

    setLocationStatus('requesting');
    setLocationError('');
    setLoading(true);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const userLat = pos.coords.latitude;
        const userLng = pos.coords.longitude;
        setCoords({ lat: userLat, lng: userLng });
        setLocationStatus('granted');
        fetchNearby(userLat, userLng, searchRadius, categoryFilter, search);
      },
      (err) => {
        setLoading(false);
        if (err.code === 1) {
          setLocationStatus('denied');
          setLocationError('Location access was denied. Please allow location permissions in your browser or explore all organizations globally.');
        } else if (err.code === 2) {
          setLocationStatus('unavailable');
          setLocationError('Your location is currently unavailable. Please verify device location settings and try again.');
        } else {
          setLocationStatus('timeout');
          setLocationError('Location request timed out. Please click retry to attempt again.');
        }
      },
      { timeout: 12000, enableHighAccuracy: true }
    );
  }, [fetchNearby, searchRadius, categoryFilter, search]);

  const handleSelectNearbyMode = () => {
    setDiscoveryMode('nearby');
    if (coords) {
      fetchNearby(coords.lat, coords.lng, searchRadius, categoryFilter, search);
    } else {
      handleRequestLocation();
    }
  };

  const handleSelectAllMode = () => {
    setDiscoveryMode('all');
  };

  const handleRadiusChange = (newRadius) => {
    setSearchRadius(newRadius);
    if (coords) {
      fetchNearby(coords.lat, coords.lng, newRadius, categoryFilter, search);
    }
  };

  useEffect(() => {
    if (discoveryMode === 'nearby' && coords && locationStatus === 'granted') {
      const delay = setTimeout(() => {
        fetchNearby(coords.lat, coords.lng, searchRadius, categoryFilter, search);
      }, 250);
      return () => clearTimeout(delay);
    }
  }, [discoveryMode, coords, locationStatus, searchRadius, categoryFilter, search, fetchNearby]);

  // Available categories list (always include all categories so customer can switch between them)
  const sourceForCategories = organizations.length > 0 ? organizations : nearbyResults;
  const categories = ['All', ...new Set(sourceForCategories.map((o) => o.category).filter(Boolean))];

  const filteredOrgs = discoveryMode === 'all'
    ? organizations.filter((org) => {
        const matchCat = categoryFilter === 'All' || org.category === categoryFilter;
        const q = search.toLowerCase();
        const matchSearch =
          !q ||
          org.name?.toLowerCase().includes(q) ||
          org.city?.toLowerCase().includes(q) ||
          org.category?.toLowerCase().includes(q);
        return matchCat && matchSearch;
      })
    : nearbyResults;

  const radiusOptions = [
    { label: '5 KM', value: 5000 },
    { label: '10 KM', value: 10000 },
    { label: '25 KM', value: 25000 },
    { label: '50 KM', value: 50000 },
  ];

  return (
    <div className="flex flex-col gap-6 max-w-[1120px] mx-auto">
      {/* Title Header */}
      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-2xl font-bold text-on-surface">
          Explore Services & Providers
        </h1>
        <p className="font-body text-body-md text-on-surface-muted">
          Browse active providers, check operating hours, and book a digital token.
        </p>
      </div>

      {/* Discovery Mode Selector & Search Controls Card */}
      <div className="flex flex-col gap-4 bg-surface-white border border-outline rounded-2xl p-4 sm:p-5 shadow-xs">
        {/* Mode Switcher + Radius Picker */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline/60">
          <div className="flex flex-wrap sm:inline-flex items-center p-1 rounded-xl bg-surface-ivory border border-outline w-full sm:w-auto gap-1">
            <button
              type="button"
              id="cust-mode-all-orgs-btn"
              onClick={handleSelectAllMode}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 sm:gap-2 h-10 px-3 sm:px-4 rounded-lg font-label text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                discoveryMode === 'all'
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'text-on-surface-muted hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">domain</span>
              <span>All Organizations</span>
            </button>

            <button
              type="button"
              id="cust-mode-nearby-orgs-btn"
              onClick={handleSelectNearbyMode}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 sm:gap-2 h-10 px-3 sm:px-4 rounded-lg font-label text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                discoveryMode === 'nearby'
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'text-on-surface-muted hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">near_me</span>
              <span>Nearby Organizations</span>
            </button>
          </div>

          {/* Radius Selector in Nearby Mode */}
          {discoveryMode === 'nearby' && (
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto animate-in fade-in duration-200">
              <span className="text-xs font-label font-medium text-on-surface-muted flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px]">radar</span>
                Radius:
              </span>
              <div className="inline-flex flex-wrap items-center p-0.5 rounded-lg bg-surface-ivory border border-outline gap-0.5">
                {radiusOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleRadiusChange(opt.value)}
                    className={`h-8 px-2.5 text-xs font-label font-semibold rounded-md transition-colors cursor-pointer ${
                      searchRadius === opt.value
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-muted hover:text-on-surface'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Search Bar & Categories */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-muted text-[20px]">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                discoveryMode === 'nearby'
                  ? `Search facilities within ${searchRadius / 1000} KM...`
                  : 'Search organizations or facilities...'
              }
              className="w-full h-11 pl-10 pr-4 rounded-lg border border-outline bg-surface-white font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCategoryFilter(c)}
                className={`px-3.5 py-1.5 rounded-full font-label text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  categoryFilter === c
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-white text-on-surface border border-outline hover:bg-surface-lavender'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Location Status Alerts */}
      {discoveryMode === 'nearby' && locationStatus === 'requesting' && (
        <div className="p-4 rounded-xl border border-outline bg-surface-white text-on-surface flex items-center gap-3 shadow-xs">
          <span className="material-symbols-outlined text-primary animate-spin text-[22px]">progress_activity</span>
          <div className="text-sm font-body">
            <strong>Detecting location...</strong> Please approve location access in your browser.
          </div>
        </div>
      )}

      {discoveryMode === 'nearby' && (locationStatus === 'denied' || locationStatus === 'unavailable' || locationStatus === 'timeout') && (
        <div className="p-4 sm:p-5 rounded-xl border border-warning/40 bg-warning-tint/40 text-on-surface flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined text-warning text-[24px] shrink-0 mt-0.5">location_disabled</span>
            <div>
              <h4 className="font-title text-sm font-bold text-on-surface">Location Access Required for Nearby Search</h4>
              <p className="font-body text-xs text-on-surface-muted mt-0.5">{locationError}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRequestLocation}
              className="h-9 px-3.5 rounded-lg bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
            >
              Retry Location
            </button>
            <button
              type="button"
              onClick={handleSelectAllMode}
              className="h-9 px-3.5 rounded-lg border border-outline bg-surface-white text-on-surface font-label text-xs font-semibold hover:bg-surface-ivory transition-colors cursor-pointer"
            >
              View All Organizations
            </button>
          </div>
        </div>
      )}

      {/* Loading Spinner */}
      {loading && (
        <div className="py-12 flex flex-col items-center justify-center gap-3">
          <span className="material-symbols-outlined text-4xl text-primary animate-spin">progress_activity</span>
          <span className="font-body text-sm text-on-surface-muted">
            {discoveryMode === 'nearby' ? 'Finding facilities near your current location...' : 'Loading organizations directory...'}
          </span>
        </div>
      )}

      {/* Grid of Providers */}
      {!loading && filteredOrgs.length === 0 ? (
        <div className="bg-surface-white border border-outline border-dashed rounded-xl p-12 text-center flex flex-col items-center">
          <span className="material-symbols-outlined text-4xl text-on-surface-muted mb-2">
            {discoveryMode === 'nearby' ? 'near_me_disabled' : 'search_off'}
          </span>
          <h3 className="font-title text-title-md font-semibold text-on-surface">
            {discoveryMode === 'nearby'
              ? `No organizations found within ${searchRadius / 1000} KM`
              : 'No matching organizations found'}
          </h3>
          <p className="font-body text-body-sm text-on-surface-muted max-w-md mt-1 mb-4">
            {discoveryMode === 'nearby'
              ? `There are no organizations registered within ${searchRadius / 1000} KM of your current location. Try expanding your search radius to 25 KM or 50 KM.`
              : 'No active providers match your search criteria.'}
          </p>
          {discoveryMode === 'nearby' && searchRadius < 50000 && (
            <button
              type="button"
              onClick={() => handleRadiusChange(searchRadius === 5000 ? 10000 : searchRadius === 10000 ? 25000 : 50000)}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-hover cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">zoom_out_map</span>
              <span>Expand Search Radius</span>
            </button>
          )}
        </div>
      ) : !loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredOrgs.map((org) => {
            const orgBranches = branches.filter((b) => String(b.organizationId) === String(org.id || org._id));
            const orgServices = services.filter((s) => String(s.organizationId) === String(org.id || org._id));
            const targetOrgId = org.id || org._id;

            return (
              <div
                key={targetOrgId}
                className="bg-surface-white border border-outline rounded-xl p-6 flex flex-col justify-between gap-5 shadow-xs hover:border-primary/50 transition-colors"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-xs uppercase px-2.5 py-0.5 rounded-full bg-surface-lavender text-primary font-semibold truncate">
                      {org.category || 'General'}
                    </span>

                    {/* Distance Badge in Nearby Mode */}
                    {discoveryMode === 'nearby' && org.distanceKm !== undefined ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-primary-tint text-primary border border-primary/20 shrink-0">
                        <span className="material-symbols-outlined text-[14px]">near_me</span>
                        <span>{org.distanceKm} km away</span>
                      </span>
                    ) : (
                      <span className="text-xs text-on-surface-muted truncate">
                        {org.city || 'City Center'}
                      </span>
                    )}
                  </div>

                  <h3 className="font-title text-xl font-bold text-on-surface">
                    {org.name}
                  </h3>

                  <p className="font-body text-body-sm text-on-surface-muted line-clamp-2">
                    {org.description || 'Verified organization offering organized queue services.'}
                  </p>

                  <div className="flex flex-col gap-1.5 pt-2 text-xs text-on-surface-muted border-t border-outline/60">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] shrink-0 text-primary">location_on</span>
                      <span className="truncate">{org.address ? `${org.address}, ${org.city || ''}` : org.city || 'Address on file'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] shrink-0">schedule</span>
                      <span>{org.operatingHours || '9:00 AM - 5:00 PM'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] shrink-0">room_service</span>
                      <span>{orgServices.length} Services available across {orgBranches.length || 1} Branch(es)</span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 pt-2 border-t border-outline">
                  <button
                    onClick={() => navigate(`/customer/org-details?id=${targetOrgId}`)}
                    className="flex-1 h-10 rounded border border-outline text-on-surface font-label text-xs font-semibold hover:bg-surface-ivory transition-colors cursor-pointer"
                  >
                    View Details
                  </button>
                  <button
                    onClick={() => navigate(`/customer/book?orgId=${targetOrgId}`)}
                    className="flex-1 h-10 rounded bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-hover transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">add_circle</span>
                    <span>Book Token</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
