import React, { useState, useEffect } from 'react';
import { providerApi } from '../api/providerApi';
import { CareNavigationResponse, Provider } from '../types';
import { CareMap } from '../components/map/CareMap';
import {
  Compass,
  UserCheck,
  Building,
  Phone,
  Star,
  MapPin,
  Video,
  HelpCircle,
  Search,
  ArrowRight,
  Navigation,
  Crosshair,
  Map as MapIcon,
  Filter
} from 'lucide-react';

// Haversine formula to compute distance in km
function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

const DISEASE_QUICK_FILTERS = [
  { label: 'All Providers', value: 'ALL', icon: '🩺' },
  { label: 'Hospitals & Emergency', value: 'HOSPITAL', icon: '🏥' },
  { label: 'Heart & BP (Cardiology)', value: 'Cardiology', icon: '❤️' },
  { label: 'Kidney & Dialysis (Nephrology)', value: 'Nephrology', icon: '🫘' },
  { label: 'Diabetes & General Medicine', value: 'General Medicine', icon: '🩸' },
  { label: 'Lungs & Asthma (Chest)', value: 'Pulmonary Medicine', icon: '🫁' },
  { label: 'Brain & Spine (Neurology)', value: 'Neurology', icon: '🧠' },
  { label: 'Bones & Joints (Orthopedics)', value: 'Orthopedics', icon: '🦴' },
  { label: 'Skin & Allergy (Dermatology)', value: 'Dermatology', icon: '🧴' },
  { label: 'Child Care (Pediatrics)', value: 'Pediatrics', icon: '👶' },
  { label: 'Women & Maternity (Gynecology)', value: 'Obstetrics & Gynecology', icon: '🤰' },
  { label: 'Cancer Care (Oncology)', value: 'Oncology', icon: '🎗️' },
  { label: 'ENT (Kaan, Naak, Gala)', value: 'ENT', icon: '👂' },
  { label: 'Eye Care (Ophthalmology)', value: 'Ophthalmology', icon: '👁️' },
  { label: 'Kidney Stones (Urology)', value: 'Urology', icon: '🩺' },
  { label: 'Mental Health (Psychiatry)', value: 'Psychiatry', icon: '🧘' },
];

export const CareNavigatorPage: React.FC = () => {
  const [data, setData] = useState<CareNavigationResponse | null>(null);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [telehealthOnly, setTelehealthOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  // Map & Location State
  // Default Agra coordinates
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number }>({
    lat: 27.1850,
    lng: 78.0050,
  });
  const [selectedProviderId, setSelectedProviderId] = useState<string | null>(null);
  const [locatingUser, setLocatingUser] = useState(false);
  const [sortBy, setSortBy] = useState<'DISTANCE' | 'RATING' | 'REVIEWS'>('DISTANCE');

  useEffect(() => {
    loadCareNavigation();
    detectLiveLocation();
  }, []);

  const detectLiveLocation = () => {
    if ('geolocation' in navigator) {
      setLocatingUser(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
          setLocatingUser(false);
        },
        (err) => {
          console.warn('Geolocation denied or unavailable, using Agra central reference:', err.message);
          // Keep default Agra
          setLocatingUser(false);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  };

  const loadCareNavigation = async () => {
    try {
      setLoading(true);
      const res = await providerApi.getCareNavigation();
      setData(res);
      setProviders(res.nearbyProviders || []);
    } catch (err) {
      console.error('Failed to load care navigation', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = async (spec: string, query: string, teleOnly: boolean) => {
    setSelectedSpecialty(spec);
    setSearchQuery(query);
    setTelehealthOnly(teleOnly);

    try {
      const filtered = await providerApi.searchProviders({
        specialty: spec === 'ALL' ? undefined : spec,
        query: query.trim() || undefined,
        telehealthOnly: teleOnly,
      });
      setProviders(filtered);
    } catch (err) {
      console.error('Failed to filter providers', err);
    }
  };

  // Compute live distances from user's location
  const providersWithDistance = providers.map((p) => {
    let distance = p.distanceMiles;
    if (userLocation && p.latitude && p.longitude) {
      distance = calculateDistanceKm(userLocation.lat, userLocation.lng, p.latitude, p.longitude);
    }
    return { ...p, distanceMiles: distance };
  });

  // Sort providers
  const sortedProviders = [...providersWithDistance].sort((a, b) => {
    if (sortBy === 'DISTANCE') {
      return (a.distanceMiles || 999) - (b.distanceMiles || 999);
    } else if (sortBy === 'RATING') {
      return (b.rating || 0) - (a.rating || 0);
    } else {
      return (b.reviewCount || 0) - (a.reviewCount || 0);
    }
  });

  const handleSelectOnMap = (p: Provider) => {
    setSelectedProviderId(p.id);
    // Smooth scroll to map if on mobile
    const mapEl = document.getElementById('care-map-container');
    if (mapEl && window.innerWidth < 768) {
      mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto py-24 text-center text-sm text-slate-500 flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
        <span className="font-semibold text-slate-700">Loading Agra Clinical Doctors, Hospitals & Interactive Map...</span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-16">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-emerald-300 text-xs font-bold uppercase tracking-wider mb-2">
              <Compass className="h-4 w-4 text-emerald-400" />
              <span>Agra Public Healthcare & Verified Medical Directory</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Clinical Care Navigator & Specialist Map
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 mt-2 max-w-2xl leading-relaxed">
              Find the best doctors and hospitals in Agra tailored directly to your medical lab anomalies. View exact distances, clinic locations, and navigate via Google Maps.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <button
              onClick={detectLiveLocation}
              disabled={locatingUser}
              className="inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold backdrop-blur-sm border border-white/20 transition shadow-xs"
            >
              <Crosshair className={`w-4 h-4 text-emerald-300 ${locatingUser ? 'animate-spin' : ''}`} />
              <span>{locatingUser ? 'Detecting Location...' : 'Detect My Location'}</span>
            </button>
            <a
              href="https://www.google.com/maps/search/hospitals+and+doctors+in+Agra"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition shadow-xs"
            >
              <Navigation className="w-4 h-4 text-slate-950" />
              <span>Open in Google Maps</span>
            </a>
          </div>
        </div>
      </div>

      {/* Disease-Based AI Recommendation Cards (Bimari ke hisab se best doctors) */}
      {data && data.recommendations.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <UserCheck className="h-5 w-5 text-emerald-600" />
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Recommended Doctors (Based on Your Diagnostic Findings)
              </h2>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
              Lab-Derived Routing
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.recommendations.map((rec, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200 hover:border-emerald-300 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-extrabold text-base text-slate-900">
                      {rec.specialty} Specialist
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      rec.urgency === 'URGENT' 
                        ? 'bg-rose-100 text-rose-700 animate-pulse border border-rose-200' 
                        : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {rec.urgency} CONSULT
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 mb-3 leading-relaxed">
                    {rec.clinicalReason}
                  </p>

                  {rec.triggeringBiomarkers.length > 0 && (
                    <div className="mb-3">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                        Triggering Out-of-Range Lab Biomarkers:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {rec.triggeringBiomarkers.map((b, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200/60 rounded-md text-[11px] font-semibold"
                          >
                            {b}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="p-3 bg-slate-50 rounded-xl text-xs border border-slate-100">
                    <span className="font-bold text-slate-800 flex items-center mb-1 text-[11px]">
                      <HelpCircle className="h-3.5 w-3.5 mr-1 text-emerald-600 flex-shrink-0" />
                      Suggested Questions to ask your Doctor:
                    </span>
                    <p className="text-slate-600 text-[11px] italic leading-normal">
                      "{rec.suggestedQuestionsForDoctor}"
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 font-medium">
                    Verified Agra Faculty & Consultants
                  </span>
                  <button
                    type="button"
                    onClick={() => handleFilterChange(rec.specialty, '', false)}
                    className="inline-flex items-center space-x-1 text-xs font-bold text-emerald-700 hover:text-emerald-800"
                  >
                    <span>View {rec.specialty} Doctors</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Map & Directory Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center space-x-2">
              <MapIcon className="w-5 h-5 text-emerald-600" />
              <span>Interactive Healthcare Map (Agra Region)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Live distance and visual coordinates for S.N. Medical College, Saket Hospital, Agra Heart Centre, District Hospital, and all accredited clinics.
            </p>
          </div>

          <div className="flex items-center space-x-2 text-xs">
            <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-bold border border-blue-200">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping mr-1"></span>
              <span>You: {userLocation.lat.toFixed(3)}, {userLocation.lng.toFixed(3)}</span>
            </span>
          </div>
        </div>

        {/* Map Container */}
        <div id="care-map-container" className="relative">
          <CareMap
            providers={sortedProviders}
            userLocation={userLocation}
            selectedProviderId={selectedProviderId}
            onSelectProvider={handleSelectOnMap}
            className="h-[440px] w-full rounded-3xl overflow-hidden shadow-xs border border-slate-200"
          />
        </div>
      </div>

      {/* Disease & Specialty Quick Filter Pills */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1">
            <Filter className="w-3.5 h-3.5 text-emerald-600" />
            <span>Filter by Medical Condition / Disease / Specialty:</span>
          </span>
          <span className="text-xs text-slate-500 font-medium">
            Showing {sortedProviders.length} facilities
          </span>
        </div>

        <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-thin">
          {DISEASE_QUICK_FILTERS.map((f) => {
            const isSelected = selectedSpecialty === f.value;
            return (
              <button
                key={f.value}
                onClick={() => handleFilterChange(f.value, searchQuery, telehealthOnly)}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all shadow-2xs ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-xs font-bold'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <span>{f.icon}</span>
                <span>{f.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search Bar & Sorting Controls */}
      <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Keyword Search */}
          <div className="md:col-span-6 relative">
            <Search className="h-4 w-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search by doctor name, hospital, symptom (e.g. dil, sugar, haddi, fever)..."
              value={searchQuery}
              onChange={(e) => handleFilterChange(selectedSpecialty, e.target.value, telehealthOnly)}
              className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
            />
          </div>

          {/* Sort By Dropdown */}
          <div className="md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-200 bg-white text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
            >
              <option value="DISTANCE">Sort by: Nearest to Me (Distance)</option>
              <option value="RATING">Sort by: Highest Rated (Rating ★)</option>
              <option value="REVIEWS">Sort by: Most Patient Reviews</option>
            </select>
          </div>

          {/* Telehealth Filter */}
          <div className="md:col-span-3 flex items-center pl-2">
            <label className="flex items-center space-x-2 cursor-pointer text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={telehealthOnly}
                onChange={(e) => handleFilterChange(selectedSpecialty, searchQuery, e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 border-slate-300 focus:ring-emerald-500"
              />
              <span className="flex items-center">
                <Video className="w-3.5 h-3.5 text-emerald-600 mr-1" />
                Telehealth Consultations Only
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* Providers Cards Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
            <span>Verified Agra Medical Facilities & Practitioners ({sortedProviders.length})</span>
          </h3>
          <span className="text-xs text-slate-500 font-medium">
            Live GPS Distance from You
          </span>
        </div>

        {sortedProviders.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 shadow-xs">
            <Compass className="h-12 w-12 text-slate-400 mx-auto mb-3" />
            <h4 className="text-base font-bold text-slate-800">
              No doctors or hospitals match your search
            </h4>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Try choosing "All Providers" or searching by medical term (e.g. "Cardiology", "Saket", "Nephrology", "Sugar").
            </p>
            <button
              onClick={() => handleFilterChange('ALL', '', false)}
              className="mt-4 px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {sortedProviders.map((p) => {
              const isHospital = p.type === 'HOSPITAL';
              const isSelected = p.id === selectedProviderId;
              const mapsUrl = p.googleMapsUrl || `https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`;

              return (
                <div
                  key={p.id}
                  className={`bg-white rounded-3xl p-5 shadow-xs border transition-all flex flex-col justify-between space-y-4 ${
                    isSelected
                      ? 'border-emerald-600 ring-2 ring-emerald-600/20 shadow-md'
                      : 'border-slate-200 hover:border-emerald-300 hover:shadow-sm'
                  }`}
                >
                  <div>
                    {/* Top Row: Type Badge, Name & Rating */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center space-x-1.5 mb-1">
                          <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full tracking-wider ${
                            isHospital 
                              ? 'bg-rose-100 text-rose-800 border border-rose-200' 
                              : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          }`}>
                            {isHospital ? '🏥 HOSPITAL' : `🩺 ${p.specialty}`}
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-slate-900 line-clamp-1">
                          {p.name}
                        </h4>
                        <p className="text-xs text-emerald-700 font-semibold line-clamp-1 mt-0.5">
                          {p.title}
                        </p>
                      </div>

                      <div className="flex items-center text-xs font-bold text-amber-500 bg-amber-50 px-2 py-1 rounded-lg border border-amber-100 flex-shrink-0">
                        <Star className="h-3.5 w-3.5 fill-amber-400 mr-1 text-amber-400" />
                        <span>{p.rating}</span>
                        <span className="text-[10px] text-slate-400 font-normal ml-1">({p.reviewCount})</span>
                      </div>
                    </div>

                    {/* Facility Address & Live Distance */}
                    <div className="mt-3.5 space-y-2 text-xs text-slate-600">
                      <div className="flex items-start space-x-2">
                        <Building className="h-4 w-4 text-slate-400 flex-shrink-0 mt-0.5" />
                        <span className="font-bold text-slate-800">{p.clinicName}</span>
                      </div>

                      <div className="flex items-start space-x-2">
                        <MapPin className="h-4 w-4 text-slate-400 flex-shrink-0 mt-0.5" />
                        <span className="text-slate-600">{p.address}, {p.city}</span>
                      </div>

                      {p.distanceMiles !== undefined && (
                        <div className="flex items-center space-x-2 text-emerald-700 font-bold bg-emerald-50/70 px-2.5 py-1 rounded-lg border border-emerald-100">
                          <Navigation className="h-3.5 w-3.5 flex-shrink-0 text-emerald-600" />
                          <span>Approx. {p.distanceMiles} km from your current position</span>
                        </div>
                      )}

                      <div className="flex items-center space-x-2">
                        <Phone className="h-4 w-4 text-slate-400 flex-shrink-0" />
                        <span className="font-mono text-[11px]">{p.phone}</span>
                      </div>
                    </div>

                    {/* Clinical Interests / Special Services */}
                    {p.clinicalInterests && p.clinicalInterests.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                          Key Clinical Focus / Services:
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {p.clinicalInterests.slice(0, 3).map((item, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[10px] font-medium"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions: Map Focus, Google Maps Directions & Call */}
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectOnMap(p)}
                        className={`flex-1 py-2 text-xs font-bold rounded-xl text-center flex items-center justify-center space-x-1.5 transition ${
                          isSelected
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                        }`}
                      >
                        <MapIcon className="w-3.5 h-3.5" />
                        <span>{isSelected ? 'Viewing on Map' : 'Show on Map'}</span>
                      </button>

                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl text-center flex items-center justify-center space-x-1.5 transition shadow-xs"
                      >
                        <Navigation className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Directions</span>
                      </a>
                    </div>

                    <a
                      href={`tel:${p.phone.replace(/[^0-9+]/g, '')}`}
                      className="w-full py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl text-center flex items-center justify-center space-x-1.5 transition border border-emerald-200"
                    >
                      <Phone className="w-3 h-3 text-emerald-600" />
                      <span>Call Facility / OPD</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Disclaimer */}
      {data?.statutoryDisclaimer && (
        <div className="text-xs text-slate-500 bg-slate-100/70 p-4 rounded-2xl border border-slate-200/80 leading-relaxed">
          <p className="font-semibold text-slate-700 mb-1">Notice & Clinical Disclaimer:</p>
          {data.statutoryDisclaimer}
        </div>
      )}
    </div>
  );
};

export default CareNavigatorPage;
