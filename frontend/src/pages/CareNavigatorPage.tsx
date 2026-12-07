import React, { useState, useEffect } from 'react';
import { providerApi } from '../api/providerApi';
import { appointmentApi } from '../api/appointmentApi';
import { CareNavigationResponse, Provider, Appointment, AppointmentSlot } from '../types';
import { CareMap } from '../components/map/CareMap';
import {
  Compass,
  UserCheck,
  Building,
  Phone,
  Star,
  MapPin,
  Search,
  ArrowRight,
  Navigation,
  Crosshair,
  Map as MapIcon,
  CheckCircle,
  Clock,
  Calendar,
  X,
  AlertCircle,
  ShieldCheck,
  CreditCard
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

const INDIAN_CITY_PRESETS = [
  { name: 'Agra (UP)', city: 'Agra', pin: '282002', lat: 27.1850, lng: 78.0050, zoom: 13 },
  { name: 'All India', city: '', lat: 20.5937, lng: 78.9629, zoom: 5 },
  { name: 'Delhi NCR', city: 'Delhi', pin: '110001', lat: 28.6139, lng: 77.2090, zoom: 11 },
  { name: 'Mumbai (MH)', city: 'Mumbai', pin: '400001', lat: 19.0760, lng: 72.8777, zoom: 11 },
  { name: 'Bengaluru (KA)', city: 'Bengaluru', pin: '560001', lat: 12.9716, lng: 77.5946, zoom: 11 },
  { name: 'Lucknow (UP)', city: 'Lucknow', pin: '226001', lat: 26.8467, lng: 80.9462, zoom: 12 },
  { name: 'Jaipur (RJ)', city: 'Jaipur', pin: '302001', lat: 26.9124, lng: 75.7873, zoom: 12 },
  { name: 'Hyderabad (TS)', city: 'Hyderabad', pin: '500001', lat: 17.3850, lng: 78.4867, zoom: 12 },
  { name: 'Chennai (TN)', city: 'Chennai', pin: '600001', lat: 13.0827, lng: 80.2707, zoom: 12 },
  { name: 'Kolkata (WB)', city: 'Kolkata', pin: '700001', lat: 22.5726, lng: 88.3639, zoom: 12 },
  { name: 'Pune (MH)', city: 'Pune', pin: '411001', lat: 18.5204, lng: 73.8567, zoom: 12 },
];

const AGRA_ZONE_PRESETS = [
  { name: '📍 All Agra City', query: '', lat: 27.1850, lng: 78.0050, zoom: 13, tag: 'City Overview' },
  { name: '🏥 S.N. Medical College (M.G. Road)', query: 'S.N. Medical College', lat: 27.1875, lng: 78.0106, zoom: 16, tag: 'Apex Govt Hospital' },
  { name: '🏥 Pushpanjali Hospital (Delhi Gate)', query: 'Pushpanjali', lat: 27.1970, lng: 77.9973, zoom: 16, tag: 'Super Specialty' },
  { name: '🏥 Synergy & Rainbow (Sikandra NH-19)', query: 'Rainbow', lat: 27.2115, lng: 77.9622, zoom: 15, tag: 'Highway Trauma' },
  { name: '🏥 Agra Heart Centre (Civil Lines)', query: 'Agra Heart Centre', lat: 27.1985, lng: 78.0055, zoom: 16, tag: 'Cardiac Cath Lab' },
  { name: '🏥 Saket Hospital (Shahganj)', query: 'Saket', lat: 27.1815, lng: 77.9834, zoom: 16, tag: 'Renal & Surgery' },
  { name: '🏥 District Hospital (Deen Dayal)', query: 'District Hospital', lat: 27.1708, lng: 78.0104, zoom: 16, tag: '24x7 Emergency' },
  { name: '🏥 IMHH Mental Hospital (Billochpura)', query: 'Mental Hospital', lat: 27.2009, lng: 77.9862, zoom: 15, tag: 'Psychiatry Institute' },
  { name: '🏥 Jalma Institute (Tajganj)', query: 'Jalma', lat: 27.1688, lng: 78.0509, zoom: 15, tag: 'National Research' },
  { name: '🎓 HCST / Farah Border (Highway)', query: '', lat: 27.3230, lng: 77.7550, zoom: 13, tag: 'Farah-Agra Border' }
];

const DISEASE_QUICK_FILTERS = [
  { label: 'All Specialties', value: 'ALL', icon: '🩺' },
  { label: 'Hospitals & Emergency', value: 'HOSPITAL', icon: '🏥' },
  { label: 'Heart & BP (Cardiology)', value: 'Cardiology', icon: '❤️' },
  { label: 'Kidney & Dialysis (Nephrology)', value: 'Nephrology', icon: '🫘' },
  { label: 'Diabetes & General Medicine', value: 'General Medicine', icon: '🩸' },
  { label: 'Lungs & Asthma (Pulmonology)', value: 'Pulmonology', icon: '🫁' },
  { label: 'Brain & Spine (Neurology)', value: 'Neurology', icon: '🧠' },
  { label: 'Bones & Joints (Orthopedics)', value: 'Orthopedics', icon: '🦴' },
  { label: 'Digestive & Liver (Gastro)', value: 'Gastroenterology', icon: '🫀' },
  { label: 'Skin & Allergy (Dermatology)', value: 'Dermatology', icon: '🧴' },
  { label: 'Child Care (Pediatrics)', value: 'Pediatrics', icon: '👶' },
  { label: 'Women & Maternity (Gynecology)', value: 'Obstetrics & Gynecology', icon: '🤰' },
  { label: 'Cancer Care (Oncology)', value: 'Oncology', icon: '🎗️' },
  { label: 'ENT (Ear, Nose, Throat)', value: 'ENT', icon: '👂' },
  { label: 'Eye Care (Ophthalmology)', value: 'Ophthalmology', icon: '👁️' },
  { label: 'Mental Health (Psychiatry)', value: 'Psychiatry', icon: '🧘' },
];

export const CareNavigatorPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'DISCOVERY' | 'APPOINTMENTS'>('DISCOVERY');
  const [data, setData] = useState<CareNavigationResponse | null>(null);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters State - Default to Agra
  const [selectedCityPreset, setSelectedCityPreset] = useState<string>('Agra (UP)');
  const [manualLocationInput, setManualLocationInput] = useState<string>('Agra');
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [telehealthOnly, setTelehealthOnly] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [radiusKm, setRadiusKm] = useState<number>(30);

  // Map & Coordinates State (Default: Agra Central Coordinates)
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>({ lat: 27.1850, lng: 78.0050 });
  const [mapCenter, setMapCenter] = useState<[number, number]>([27.1850, 78.0050]);
  const [mapZoom, setMapZoom] = useState<number>(13);
  const [selectedAgraZone, setSelectedAgraZone] = useState<string>('📍 All Agra City');
  const [selectedProviderId, setSelectedProviderId] = useState<string | null>(null);
  const [locatingUser, setLocatingUser] = useState(false);
  const [locationName, setLocationName] = useState<string>('Agra, Uttar Pradesh (Central Reference)');
  const [sortBy, setSortBy] = useState<'DISTANCE' | 'RATING' | 'REVIEWS'>('DISTANCE');

  // Appointment Modal State
  const [bookingDoctor, setBookingDoctor] = useState<Provider | null>(null);
  const [bookingDate, setBookingDate] = useState<string>(
    new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [availableSlots, setAvailableSlots] = useState<AppointmentSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<AppointmentSlot | null>(null);
  const [consultationType, setConsultationType] = useState<'IN_PERSON' | 'TELEHEALTH'>('IN_PERSON');
  const [patientNotes, setPatientNotes] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [bookingSuccessData, setBookingSuccessData] = useState<Appointment | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Patient Appointments State
  const [myAppointments, setMyAppointments] = useState<Appointment[]>([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    loadCareNavigation();
    loadMyAppointments();
  }, []);

  const handleAgraZoneClick = (zone: typeof AGRA_ZONE_PRESETS[0]) => {
    setSelectedAgraZone(zone.name);
    setMapCenter([zone.lat, zone.lng]);
    setMapZoom(zone.zoom);
    if (zone.query) {
      setSearchQuery(zone.query);
      fetchFilteredProviders(selectedSpecialty, zone.query, 'Agra', '', zone.lat, zone.lng, radiusKm, telehealthOnly, verifiedOnly);
    } else {
      setSearchQuery('');
      fetchFilteredProviders(selectedSpecialty, '', 'Agra', '', zone.lat, zone.lng, radiusKm, telehealthOnly, verifiedOnly);
    }
  };

  const detectLiveLocation = () => {
    if ('geolocation' in navigator) {
      setLocatingUser(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setUserLocation({ lat, lng });
          setLocationName(`Current GPS Position (${lat.toFixed(2)}, ${lng.toFixed(2)})`);
          setSelectedCityPreset('Custom GPS');
          setLocatingUser(false);
          // Refetch with lat/lng
          fetchFilteredProviders(selectedSpecialty, searchQuery, '', '', lat, lng, radiusKm, telehealthOnly, verifiedOnly);
        },
        (err) => {
          console.warn('Geolocation denied or unavailable:', err.message);
          setLocatingUser(false);
          // Default to Agra
          setUserLocation({ lat: 27.1850, lng: 78.0050 });
          setLocationName('Agra Central (Default Reference)');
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
      // Automatically load Agra providers
      const agraResults = await providerApi.searchProviders({
        city: 'Agra',
        lat: 27.1850,
        lon: 78.0050,
        radiusKm: 35
      });
      setProviders(agraResults && agraResults.length > 0 ? agraResults : (res.nearbyProviders || []));
    } catch (err) {
      console.error('Failed to load care navigation', err);
    } finally {
      setLoading(false);
    }
  };

  const loadMyAppointments = async () => {
    try {
      setLoadingAppointments(true);
      const appts = await appointmentApi.getMyAppointments();
      setMyAppointments(appts);
    } catch (err) {
      // Ignore if not logged in
    } finally {
      setLoadingAppointments(false);
    }
  };

  const fetchFilteredProviders = async (
    spec: string,
    query: string,
    city: string,
    pin: string,
    lat?: number,
    lon?: number,
    rad?: number,
    tele?: boolean,
    verif?: boolean
  ) => {
    try {
      setLoading(true);
      const results = await providerApi.searchProviders({
        specialty: spec === 'ALL' ? undefined : spec,
        query: query.trim() || undefined,
        city: city || undefined,
        pinCode: pin || undefined,
        lat: lat,
        lon: lon,
        radiusKm: rad && rad < 500 ? rad : undefined,
        telehealthOnly: tele,
        verifiedOnly: verif,
      });
      setProviders(results);
    } catch (err) {
      console.error('Error filtering providers', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCityPresetClick = (preset: typeof INDIAN_CITY_PRESETS[0]) => {
    setSelectedCityPreset(preset.name);
    setManualLocationInput(preset.pin || preset.city);
    setUserLocation({ lat: preset.lat, lng: preset.lng });
    setMapCenter([preset.lat, preset.lng]);
    setMapZoom(preset.zoom);
    setLocationName(preset.name === 'All India' ? 'All-India Overview' : `${preset.name} (${preset.lat.toFixed(2)}, ${preset.lng.toFixed(2)})`);

    fetchFilteredProviders(
      selectedSpecialty,
      searchQuery,
      preset.city,
      preset.pin || '',
      preset.lat,
      preset.lng,
      radiusKm,
      telehealthOnly,
      verifiedOnly
    );
  };

  const handleManualLocationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualLocationInput.trim()) return;

    fetchFilteredProviders(
      selectedSpecialty,
      searchQuery,
      manualLocationInput.trim(),
      manualLocationInput.trim(),
      userLocation?.lat,
      userLocation?.lng,
      radiusKm,
      telehealthOnly,
      verifiedOnly
    );
  };

  const handleSpecialtyClick = (spec: string) => {
    setSelectedSpecialty(spec);
    fetchFilteredProviders(
      spec,
      searchQuery,
      manualLocationInput,
      '',
      userLocation?.lat,
      userLocation?.lng,
      radiusKm,
      telehealthOnly,
      verifiedOnly
    );
  };

  const openBookingModal = async (doctor: Provider) => {
    setBookingDoctor(doctor);
    setBookingSuccessData(null);
    setBookingError(null);
    setSelectedSlot(null);
    setPatientNotes('');

    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    setBookingDate(tomorrow);
    await fetchSlotsForDate(doctor.id, tomorrow);
  };

  const fetchSlotsForDate = async (doctorId: string, date: string) => {
    try {
      setLoadingSlots(true);
      const slots = await providerApi.getProviderSlots(doctorId, date);
      setAvailableSlots(slots);
      setSelectedSlot(null);
    } catch (err: any) {
      console.error('Failed to load slots', err);
      setAvailableSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleDateChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const newDate = e.target.value;
    setBookingDate(newDate);
    if (bookingDoctor) {
      await fetchSlotsForDate(bookingDoctor.id, newDate);
    }
  };

  const handleConfirmBooking = async () => {
    if (!bookingDoctor || !selectedSlot) return;

    try {
      setSubmittingBooking(true);
      setBookingError(null);

      const idempotencyKey = `bk_${bookingDoctor.id}_${Date.now()}_${Math.random().toString(36).substring(7)}`;

      const confirmedAppt = await appointmentApi.bookAppointment({
        providerId: bookingDoctor.id,
        slotTime: selectedSlot.startTime,
        consultationType: consultationType,
        patientNotes: patientNotes.trim() || undefined,
        idempotencyKey,
      });

      setBookingSuccessData(confirmedAppt);
      // Refresh user's appointments
      loadMyAppointments();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to book appointment. Please try again.';
      setBookingError(msg);
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleCancelAppointment = async (apptId: string) => {
    if (!window.confirm('Are you sure you want to cancel this appointment with the medical facility?')) {
      return;
    }

    try {
      setCancellingId(apptId);
      await appointmentApi.cancelAppointment(apptId, 'Cancelled by patient from portal');
      await loadMyAppointments();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Could not cancel appointment.');
    } finally {
      setCancellingId(null);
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
      return (a.distanceMiles || 9999) - (b.distanceMiles || 9999);
    } else if (sortBy === 'RATING') {
      return (b.rating || 0) - (a.rating || 0);
    } else {
      return (b.reviewCount || 0) - (a.reviewCount || 0);
    }
  });

  const handleSelectOnMap = (p: Provider) => {
    setSelectedProviderId(p.id);
    const mapEl = document.getElementById('care-map-container');
    if (mapEl) {
      mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-16">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-sm border border-emerald-800/40">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>National Medical Council (NMC) & State Council Verified Directory</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              All-India Doctor Finder & Verified Appointment Booking
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 max-w-3xl leading-relaxed">
              Discover accredited physicians, surgeons, and multispecialty hospitals across India. Filter by city, PIN code, medical specialty, and verified registration numbers. Book genuine confirmed appointments or get direct OPD contact.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
            <button
              onClick={detectLiveLocation}
              disabled={locatingUser}
              className="inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold backdrop-blur-sm border border-white/20 transition shadow-xs"
            >
              <Crosshair className={`w-4 h-4 text-emerald-300 ${locatingUser ? 'animate-spin' : ''}`} />
              <span>{locatingUser ? 'Detecting GPS...' : 'My Live GPS'}</span>
            </button>

            <button
              onClick={() => setActiveTab(activeTab === 'DISCOVERY' ? 'APPOINTMENTS' : 'DISCOVERY')}
              className="inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition shadow-xs"
            >
              <Calendar className="w-4 h-4 text-slate-950" />
              <span>
                {activeTab === 'DISCOVERY' ? `My Appointments (${myAppointments.length})` : 'Find Doctors'}
              </span>
            </button>
          </div>
        </div>

        {/* Location Status Pill */}
        <div className="mt-5 pt-4 border-t border-emerald-800/60 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-200">
          <div className="flex items-center space-x-2">
            <MapPin className="w-4 h-4 text-emerald-400" />
            <span>Active Location Reference:</span>
            <span className="font-bold text-white bg-emerald-800/80 px-2.5 py-0.5 rounded-full border border-emerald-600/50">
              {locationName}
            </span>
          </div>

          <div className="flex items-center space-x-4">
            <span className="flex items-center space-x-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Verified Council Roster</span>
            </span>
            <span className="flex items-center space-x-1">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>Real-Time Slot Verification</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('DISCOVERY')}
          className={`py-3 px-6 font-bold text-sm border-b-2 transition flex items-center space-x-2 ${
            activeTab === 'DISCOVERY'
              ? 'border-emerald-600 text-emerald-700 bg-emerald-50/50 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>Doctor Discovery & Map ({sortedProviders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('APPOINTMENTS')}
          className={`py-3 px-6 font-bold text-sm border-b-2 transition flex items-center space-x-2 ${
            activeTab === 'APPOINTMENTS'
              ? 'border-emerald-600 text-emerald-700 bg-emerald-50/50 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>My Booked Appointments ({myAppointments.length})</span>
        </button>
      </div>

      {activeTab === 'APPOINTMENTS' ? (
        /* ======================================================== */
        /* TAB 2: MY APPOINTMENTS VIEW                             */
        /* ======================================================== */
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-emerald-600" />
              <span>Your Confirmed Medical Consultations</span>
            </h2>
            <button
              onClick={() => setActiveTab('DISCOVERY')}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200"
            >
              + Book New Doctor
            </button>
          </div>

          {loadingAppointments ? (
            <div className="p-12 text-center text-slate-500">
              <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
              <span>Loading your appointments...</span>
            </div>
          ) : myAppointments.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 shadow-xs">
              <Calendar className="h-12 w-12 text-slate-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800">No appointments booked yet</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Search verified doctors across India, choose an available OPD slot, and get your confirmed booking reference number.
              </p>
              <button
                onClick={() => setActiveTab('DISCOVERY')}
                className="mt-4 px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition"
              >
                Find Doctors Now
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {myAppointments.map((appt) => {
                const isConfirmed = appt.status === 'CONFIRMED';
                const isCancelled = appt.status === 'CANCELLED';
                const apptDate = new Date(appt.appointmentDateTime);

                return (
                  <div
                    key={appt.id}
                    className={`bg-white rounded-3xl p-6 shadow-xs border transition flex flex-col justify-between ${
                      isCancelled ? 'border-slate-200 opacity-75' : 'border-emerald-200 ring-1 ring-emerald-100'
                    }`}
                  >
                    <div className="space-y-4">
                      {/* Top Bar: Status & Booking Reference */}
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full tracking-wider ${
                            isConfirmed
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : isCancelled
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {appt.status}
                        </span>

                        <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                          Ref: {appt.providerBookingReference || 'N/A'}
                        </span>
                      </div>

                      {/* Doctor & Facility Info */}
                      <div>
                        <h4 className="font-extrabold text-base text-slate-900">{appt.providerName}</h4>
                        <p className="text-xs font-semibold text-emerald-700">{appt.providerSpecialty}</p>
                        <div className="mt-2 text-xs text-slate-600 space-y-1">
                          <p className="font-bold text-slate-800 flex items-center space-x-1.5">
                            <Building className="w-3.5 h-3.5 text-slate-400" />
                            <span>{appt.clinicName}</span>
                          </p>
                          <p className="flex items-center space-x-1.5 text-slate-500">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            <span className="line-clamp-1">{appt.clinicAddress}</span>
                          </p>
                        </div>
                      </div>

                      {/* Appointment Time & Type */}
                      <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 space-y-2 text-xs">
                        <div className="flex items-center justify-between font-bold text-slate-800">
                          <span className="flex items-center space-x-1.5 text-emerald-700">
                            <Calendar className="w-4 h-4" />
                            <span>{apptDate.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
                          </span>
                          <span className="flex items-center space-x-1.5">
                            <Clock className="w-4 h-4 text-slate-400" />
                            <span>{apptDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-slate-600 pt-2 border-t border-slate-200/60">
                          <span>Consultation Mode:</span>
                          <span className="font-bold uppercase text-[11px] text-slate-800">
                            {appt.consultationType === 'TELEHEALTH' ? '📱 Video Telehealth' : '🏥 In-Person OPD'}
                          </span>
                        </div>

                        {appt.consultationFee && (
                          <div className="flex items-center justify-between text-slate-600">
                            <span>OPD Fee:</span>
                            <span className="font-bold text-emerald-800">₹{appt.consultationFee}</span>
                          </div>
                        )}
                      </div>

                      {appt.cancellationReason && (
                        <p className="text-xs text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-100">
                          <strong>Cancellation Reason:</strong> {appt.cancellationReason}
                        </p>
                      )}
                    </div>

                    {/* Actions */}
                    {isConfirmed && appt.canCancel && (
                      <div className="pt-4 border-t border-slate-100 mt-4">
                        <button
                          onClick={() => handleCancelAppointment(appt.id)}
                          disabled={cancellingId === appt.id}
                          className="w-full py-2 text-xs font-bold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 rounded-xl transition border border-rose-200"
                        >
                          {cancellingId === appt.id ? 'Cancelling...' : 'Cancel Appointment'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* ======================================================== */
        /* TAB 1: DOCTOR DISCOVERY & MAP VIEW                      */
        /* ======================================================== */
        <div className="space-y-8">
          {/* Diagnostic Routing Recommendations Banner */}
          {data && data.recommendations.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <UserCheck className="h-5 w-5 text-emerald-600" />
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">
                    Recommended Doctor Specialties (Derived from Your Medical Lab Results)
                  </h2>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                  Lab-Guided Referral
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
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            rec.urgency === 'URGENT'
                              ? 'bg-rose-100 text-rose-700 animate-pulse border border-rose-200'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {rec.urgency} CONSULT
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 mb-3 leading-relaxed">{rec.clinicalReason}</p>

                      {rec.triggeringBiomarkers.length > 0 && (
                        <div className="mb-3">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                            Triggering Out-of-Range Biomarkers:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {rec.triggeringBiomarkers.map((b, bIdx) => (
                              <span
                                key={bIdx}
                                className="px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-100 rounded-md text-[10px] font-medium"
                              >
                                {b}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSpecialtyClick(rec.specialty)}
                      className="mt-3 w-full py-2 bg-slate-50 hover:bg-emerald-50 text-emerald-700 hover:text-emerald-800 text-xs font-bold rounded-xl flex items-center justify-center space-x-1 border border-slate-200 hover:border-emerald-200 transition"
                    >
                      <span>Show {rec.specialty} Doctors on Map</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Location & City Filter Section */}
          <div className="bg-white rounded-3xl p-6 shadow-xs border border-slate-200 space-y-4">
            <div>
              <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider block mb-2">
                1. Select Location (Indian Metros or Custom City / PIN Code)
              </span>

              {/* City Presets Chips */}
              <div className="flex flex-wrap gap-2 mb-3">
                {INDIAN_CITY_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => handleCityPresetClick(preset)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 ${
                      selectedCityPreset === preset.name
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    <MapPin className="w-3 h-3" />
                    <span>{preset.name}</span>
                  </button>
                ))}
              </div>

              {/* Manual Input Form */}
              <form onSubmit={handleManualLocationSubmit} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={manualLocationInput}
                    onChange={(e) => setManualLocationInput(e.target.value)}
                    placeholder="Enter Indian City, Area or 6-digit PIN Code (e.g. 110029, 282002, Gomti Nagar, Bandra)..."
                    className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition shadow-xs"
                >
                  Locate
                </button>
              </form>

              {/* Keyword / Doctor Name Search */}
              <div className="pt-2">
                <div className="relative">
                  <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      fetchFilteredProviders(selectedSpecialty, e.target.value, manualLocationInput, '', userLocation?.lat, userLocation?.lng, radiusKm, telehealthOnly, verifiedOnly);
                    }}
                    placeholder="Search by doctor name, hospital, condition, or keyword (e.g. Dr. Ashok Seth, Medanta, Heart, Kidney)..."
                    className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            </div>

            {/* Radius Slider & Sort Controls */}
            <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
              <div className="space-y-1">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>Distance Filter:</span>
                  <span className="text-emerald-700 font-extrabold">{radiusKm >= 500 ? 'All India' : `Within ${radiusKm} km`}</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="500"
                  step="10"
                  value={radiusKm}
                  onChange={(e) => {
                    const r = Number(e.target.value);
                    setRadiusKm(r);
                    fetchFilteredProviders(selectedSpecialty, searchQuery, manualLocationInput, '', userLocation?.lat, userLocation?.lng, r, telehealthOnly, verifiedOnly);
                  }}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="verified-only"
                  checked={verifiedOnly}
                  onChange={(e) => {
                    setVerifiedOnly(e.target.checked);
                    fetchFilteredProviders(selectedSpecialty, searchQuery, manualLocationInput, '', userLocation?.lat, userLocation?.lng, radiusKm, telehealthOnly, e.target.checked);
                  }}
                  className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                />
                <label htmlFor="verified-only" className="font-bold text-slate-700 cursor-pointer flex items-center space-x-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>NMC / State Verified</span>
                </label>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="telehealth-only"
                  checked={telehealthOnly}
                  onChange={(e) => {
                    setTelehealthOnly(e.target.checked);
                    fetchFilteredProviders(selectedSpecialty, searchQuery, manualLocationInput, '', userLocation?.lat, userLocation?.lng, radiusKm, e.target.checked, verifiedOnly);
                  }}
                  className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                />
                <label htmlFor="telehealth-only" className="font-bold text-slate-700 cursor-pointer">
                  <span>📱 Video Telehealth</span>
                </label>
              </div>

              <div className="flex items-center justify-end space-x-2">
                <span className="font-bold text-slate-700">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="px-2 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white"
                >
                  <option value="DISTANCE">Nearest First</option>
                  <option value="RATING">Highest Rating</option>
                  <option value="REVIEWS">Most Reviewed</option>
                </select>
              </div>
            </div>
          </div>

          {/* Specialty Quick Filter Chips */}
          <div className="space-y-2">
            <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider block">
              2. Filter by Clinical Specialty
            </span>
            <div className="flex flex-wrap gap-1.5">
              {DISEASE_QUICK_FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => handleSpecialtyClick(f.value)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1 ${
                    selectedSpecialty === f.value
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                  }`}
                >
                  <span>{f.icon}</span>
                  <span>{f.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Map Pane */}
          <div id="care-map-container" className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <MapIcon className="w-5 h-5 text-emerald-600" />
                <span>Geographic Clinical Map & Facilities</span>
              </h3>
              <span className="text-xs text-slate-500">
                Click any marker to view qualifications and book an appointment
              </span>
            </div>

            <CareMap
              providers={sortedProviders}
              userLocation={userLocation}
              selectedProviderId={selectedProviderId}
              onSelectProvider={(p) => setSelectedProviderId(p.id)}
              center={userLocation ? [userLocation.lat, userLocation.lng] : [28.6139, 77.2090]}
              zoom={selectedCityPreset === 'All India' ? 5 : 12}
            />
          </div>

          {/* Doctor Cards Grid */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <span>Verified Practitioners & Medical Facilities ({sortedProviders.length})</span>
              </h3>
              <span className="text-xs text-slate-500 font-medium">
                Live distances computed from selected location
              </span>
            </div>

            {loading ? (
              <div className="p-12 text-center text-slate-500">
                <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                <span>Filtering verified practitioners...</span>
              </div>
            ) : sortedProviders.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 shadow-xs">
                <Compass className="h-12 w-12 text-slate-400 mx-auto mb-3" />
                <h4 className="text-base font-bold text-slate-800">No doctors match your criteria</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  Try widening the distance slider, choosing "All India", or searching for a different specialty.
                </p>
                <button
                  onClick={() => handleCityPresetClick(INDIAN_CITY_PRESETS[0])}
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
                  const isOnlineBooking = p.onlineBookingAvailable;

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
                        {/* Badges: Registration Council & Verification */}
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <span
                            className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full tracking-wider ${
                              isHospital
                                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            }`}
                          >
                            {isHospital ? '🏥 HOSPITAL' : `🩺 ${p.specialty}`}
                          </span>

                          <div className="flex items-center text-xs font-bold text-amber-500 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-100">
                            <Star className="h-3 w-3 fill-amber-400 mr-1 text-amber-400" />
                            <span>{p.rating}</span>
                            <span className="text-[10px] text-slate-400 font-normal ml-1">({p.reviewCount})</span>
                          </div>
                        </div>

                        {/* Name & Sourced Qualifications */}
                        <div>
                          <h4 className="font-bold text-sm text-slate-900 line-clamp-1">{p.name}</h4>
                          <p className="text-xs text-emerald-700 font-semibold mt-0.5 line-clamp-1">
                            {p.title}
                          </p>
                          {p.qualifications && (
                            <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                              <strong>Degrees:</strong> {p.qualifications}
                            </p>
                          )}
                        </div>

                        {/* Medical Registration & Verification Badge */}
                        {p.registrationNumber && (
                          <div className="mt-2.5 p-2 bg-emerald-50/60 rounded-xl border border-emerald-100 flex items-center space-x-1.5 text-[11px] text-emerald-900">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                            <span className="font-bold">Reg:</span>
                            <span className="font-mono">{p.registrationNumber}</span>
                            <span className="text-[10px] text-emerald-700">({p.registrationCouncil})</span>
                          </div>
                        )}

                        {/* Facility Details & Consultation Fee */}
                        <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                          <div className="flex items-start space-x-2">
                            <Building className="h-3.5 w-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                            <span className="font-bold text-slate-800">{p.clinicName}</span>
                          </div>

                          <div className="flex items-start space-x-2">
                            <MapPin className="h-3.5 w-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                            <span className="text-slate-600">{p.address}, {p.city}</span>
                          </div>

                          {p.distanceMiles !== undefined && (
                            <div className="flex items-center space-x-2 text-emerald-700 font-bold bg-emerald-50/70 px-2.5 py-1 rounded-lg border border-emerald-100">
                              <Navigation className="h-3.5 w-3.5 flex-shrink-0 text-emerald-600" />
                              <span>Approx. {p.distanceMiles} km away</span>
                            </div>
                          )}

                          <div className="flex items-center justify-between pt-1">
                            {p.consultationFee ? (
                              <span className="font-bold text-slate-800 flex items-center space-x-1 text-xs">
                                <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
                                <span>OPD Fee: ₹{p.consultationFee}</span>
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-500 italic">Subsidized / Walk-in</span>
                            )}

                            {p.experienceYears && (
                              <span className="text-[11px] text-slate-600 font-medium">
                                {p.experienceYears}+ yrs exp.
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Clinical Focus */}
                        {p.clinicalInterests && p.clinicalInterests.length > 0 && (
                          <div className="mt-2.5 pt-2 border-t border-slate-100">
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

                      {/* Actions: Map, Directions & Booking */}
                      <div className="pt-3 border-t border-slate-100 space-y-2">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleSelectOnMap(p)}
                            className={`flex-1 py-1.5 text-xs font-bold rounded-xl text-center flex items-center justify-center space-x-1 transition ${
                              isSelected
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                            }`}
                          >
                            <MapIcon className="w-3 h-3" />
                            <span>Map</span>
                          </button>

                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl text-center flex items-center justify-center space-x-1 transition shadow-xs"
                          >
                            <Navigation className="w-3 h-3 text-emerald-400" />
                            <span>Directions</span>
                          </a>
                        </div>

                        {/* Booking or Call Button */}
                        {isOnlineBooking ? (
                          <button
                            type="button"
                            onClick={() => openBookingModal(p)}
                            className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl text-center flex items-center justify-center space-x-1.5 transition shadow-xs"
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Book OPD Appointment</span>
                          </button>
                        ) : (
                          <a
                            href={`tel:${p.phone?.replace(/[^0-9+]/g, '')}`}
                            className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl text-center flex items-center justify-center space-x-1.5 transition border border-slate-200"
                            title="Online booking unavailable for this government / walk-in facility. Call directly."
                          >
                            <Phone className="w-3.5 h-3.5 text-slate-500" />
                            <span>Call Facility / Walk-in OPD</span>
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      /* APPOINTMENT BOOKING MODAL                                */
      /* ======================================================== */
      {bookingDoctor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-5 animate-in fade-in duration-200 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Confirmed Online Slot Booking
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">{bookingDoctor.name}</h3>
                <p className="text-xs text-emerald-700 font-semibold">{bookingDoctor.specialty} • {bookingDoctor.clinicName}</p>
              </div>
              <button
                onClick={() => setBookingDoctor(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {bookingSuccessData ? (
              /* Success Screen */
              <div className="p-6 bg-emerald-50 rounded-2xl border border-emerald-200 text-center space-y-3">
                <CheckCircle className="w-12 h-12 text-emerald-600 mx-auto" />
                <h4 className="text-lg font-bold text-emerald-950">Appointment Confirmed!</h4>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  Your appointment has been successfully scheduled and registered in the healthcare system.
                </p>

                <div className="bg-white p-4 rounded-xl border border-emerald-100 text-left text-xs space-y-1.5">
                  <p><strong>Booking Ref ID:</strong> <span className="font-mono text-emerald-700 font-bold">{bookingSuccessData.providerBookingReference}</span></p>
                  <p><strong>Doctor:</strong> {bookingSuccessData.providerName}</p>
                  <p><strong>Time:</strong> {new Date(bookingSuccessData.appointmentDateTime).toLocaleString('en-IN')}</p>
                  <p><strong>Consultation:</strong> {bookingSuccessData.consultationType}</p>
                  {bookingSuccessData.consultationFee && (
                    <p><strong>Fee:</strong> ₹{bookingSuccessData.consultationFee}</p>
                  )}
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    onClick={() => {
                      setBookingDoctor(null);
                      setActiveTab('APPOINTMENTS');
                    }}
                    className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition"
                  >
                    View My Appointments
                  </button>
                  <button
                    onClick={() => setBookingDoctor(null)}
                    className="py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              /* Slot Selection Form */
              <div className="space-y-4">
                {bookingError && (
                  <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-xs text-rose-700 flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{bookingError}</span>
                  </div>
                )}

                {/* Date Picker */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Select Consultation Date:
                  </label>
                  <input
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    value={bookingDate}
                    onChange={handleDateChange}
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  />
                </div>

                {/* Slots Grid */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Available Verified OPD Slots:
                  </label>
                  {loadingSlots ? (
                    <div className="py-6 text-center text-xs text-slate-500">
                      <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                      <span>Verifying slot availability with clinic system...</span>
                    </div>
                  ) : availableSlots.length === 0 ? (
                    <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-200">
                      No online slots available on this date. Please pick another date or call the clinic directly at {bookingDoctor.phone}.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {availableSlots.map((slot) => (
                        <button
                          key={slot.slotId}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => setSelectedSlot(slot)}
                          className={`p-2.5 rounded-xl text-xs font-semibold text-center border transition ${
                            !slot.available
                              ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through'
                              : selectedSlot?.slotId === slot.slotId
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                              : 'bg-white hover:bg-emerald-50 text-slate-800 border-slate-200'
                          }`}
                        >
                          <div>{slot.displayTime}</div>
                          {slot.fee && <div className="text-[10px] opacity-80 mt-0.5">₹{slot.fee}</div>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Consultation Type */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Consultation Mode:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConsultationType('IN_PERSON')}
                      className={`p-2.5 rounded-xl text-xs font-bold text-center border transition ${
                        consultationType === 'IN_PERSON'
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-900 ring-1 ring-emerald-500'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      🏥 In-Person OPD
                    </button>
                    <button
                      type="button"
                      onClick={() => setConsultationType('TELEHEALTH')}
                      className={`p-2.5 rounded-xl text-xs font-bold text-center border transition ${
                        consultationType === 'TELEHEALTH'
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-900 ring-1 ring-emerald-500'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      📱 Video Telehealth
                    </button>
                  </div>
                </div>

                {/* Patient Notes */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Symptoms or Reason for Consultation (Optional):
                  </label>
                  <textarea
                    rows={2}
                    value={patientNotes}
                    onChange={(e) => setPatientNotes(e.target.value)}
                    placeholder="E.g. Reviewing out-of-range lipid & creatinine blood report..."
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Modal Actions */}
                <div className="pt-3 border-t border-slate-100 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setBookingDoctor(null)}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!selectedSlot || submittingBooking}
                    onClick={handleConfirmBooking}
                    className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed shadow-xs"
                  >
                    {submittingBooking ? 'Confirming...' : 'Confirm Appointment'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Statutory Clinical Notice */}
      <div className="text-xs text-slate-500 bg-slate-100/70 p-4 rounded-2xl border border-slate-200/80 leading-relaxed">
        <p className="font-semibold text-slate-700 mb-1">Notice & Clinical Routing Disclaimer:</p>
        MediLens AI care navigation suggestions and directory listings are compiled for informational routing and connecting patients with accredited practitioners. Appointment booking relies on verified authorized schedules. In case of acute medical emergencies, please visit the nearest hospital emergency department immediately.
      </div>
    </div>
  );
};

export default CareNavigatorPage;
